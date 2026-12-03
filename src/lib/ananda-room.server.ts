// Server side of Ananda Vedika rooms: forwards one operation to ananda_room_do with the service key, which only this
// server holds. The database checks the device key itself. Nothing but the function's answer or a short error code is returned.
import { createClient } from "@supabase/supabase-js";
import { roomBody, type RoomAnswer } from "@/lib/ananda-room";

const reply = (b: RoomAnswer, status = 200) => Response.json(b, { status, headers: { "cache-control": "no-store" } });
const tr = (s?: string) => s?.trim() || undefined;

export async function roomRequest(request: Request): Promise<Response> {
  let raw: unknown;
  try { raw = await request.json(); } catch { raw = null; }
  const b = roomBody(raw);
  if (!b) return reply({ ok: false, error: "bad_request" }, 400);
  const url = tr(process.env["SUPABASE_URL"]) || (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) || "";
  const service = tr(process.env["RXF_SERVICE_KEY"]) || tr(process.env["SUPABASE_SERVICE_ROLE_KEY"]);
  if (!url || !service) return reply({ ok: false, error: "not_set_up" }, 503);
  const db = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const r = await db.rpc("ananda_room_do", { p_token: b.token, p_op: b.op, p_args: b.args });
  if (r.error) {
    const m = r.error.message;
    const known = ["not_signed_in", "bad_text", "bad_game", "too_many", "room_gone", "room_full", "not_member", "bad_op"].find((k) => m.includes(k));
    if (!known) console.error("ananda_room_do", m);
    return reply({ ok: false, error: known ?? "server" }, known === "not_signed_in" ? 401 : known ? 400 : 500);
  }
  return reply({ ok: true, data: r.data });
}
