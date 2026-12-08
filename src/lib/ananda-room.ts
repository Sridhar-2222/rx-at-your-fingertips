// Ananda Vedika private rooms: request shape, error words and links. Rules live in the database (ananda_room_do);
// tests: ananda-room.test.ts. No chat with strangers: a room is reachable only by its code, and only members read it.
export const ROOM_OPS = ["create", "join", "state", "say", "leave"] as const;
export type RoomOp = (typeof ROOM_OPS)[number];
export type RoomAnswer = { ok: true; data: unknown } | { ok: false; error: string };
export type RoomState = {
  game: number; kids: boolean; host: boolean; me: string; expires_at: string;
  members: string[]; moves: { id: string; name: string; text: string; at: string; mine: boolean }[];
};

export function roomBody(raw: unknown): { token: string; op: RoomOp; args: Record<string, unknown> } | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const token = o["token"], op = o["op"], args = o["args"] ?? {};
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return null;
  if (typeof op !== "string" || !(ROOM_OPS as readonly string[]).includes(op)) return null;
  if (!args || typeof args !== "object" || Array.isArray(args) || JSON.stringify(args).length > 1000) return null;
  return { token, op: op as RoomOp, args: args as Record<string, unknown> };
}

export const validRoomCode = (c: unknown): c is string => typeof c === "string" && /^[A-Z2-9]{6}$/.test(c.toUpperCase());

export function roomErr(code: string): string {
  const t: Record<string, string> = {
    not_signed_in: "ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి · Please sign in from WhatsApp first",
    bad_text: "పేరు లేదా మాటలో నంబర్లు, లింకులు వద్దు · No numbers or links please",
    room_gone: "ఈ గది లేదు లేదా గడువు ముగిసింది · This room is gone or has expired",
    room_full: "గది నిండింది · The room is full",
    too_many: "చాలా ఎక్కువ అయింది · Too many",
    not_member: "మొదట గదిలో చేరండి · Join the room first",
    bad_game: "ఈ ఆట గదిలో లేదు · This game has no room",
  };
  return t[code] ?? "ఏదో తప్పు జరిగింది, మళ్ళీ ప్రయత్నించండి · Something went wrong, try again";
}

export const roomLink = (origin: string, code: string) => `${origin}/ananda?room=${code}`;

export async function roomCall<T = unknown>(token: string, op: RoomOp, args: Record<string, unknown> = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api/ananda-room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, op, args }) });
  } catch { throw new Error("offline"); }
  const a = (await r.json().catch(() => ({ ok: false, error: "server" }))) as RoomAnswer;
  if (!a.ok) throw new Error(a.error);
  return a.data as T;
}
