// WhatsApp Cloud API bot logic — pure, runtime-agnostic (WebCrypto), unit tested.
// Message bodies never carry medicine names, patient data or prices: only menus and app links.

export type Lang = "te" | "en";
export type Intent = "menu" | "stop" | "start" | "lang_te" | "lang_en" | "search" | "chemist" | "distributor" | "patient" | "doctor" | "unknown";

export function verifyChallenge(q: URLSearchParams, token: string | undefined): string | null {
  if (!token) return null;
  if (q.get("hub.mode") !== "subscribe") return null;
  if (!timingSafeEqualStr(q.get("hub.verify_token") ?? "", token)) return null;
  const c = q.get("hub.challenge");
  return c && /^[A-Za-z0-9_-]{1,200}$/.test(c) ? c : null;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// HMAC over the exact bytes Meta signed. A string is encoded as UTF-8; pass the raw bytes when you have them.
export async function hmacHex(secret: string, body: string | Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = typeof body === "string" ? new TextEncoder().encode(body) : body;
  const sig = await crypto.subtle.sign("HMAC", key, bytes);
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Fails closed: no secret, no header, or a header that is not exactly "sha256=" + 64 hex digits is rejected.
export async function verifySignature(rawBody: string | Uint8Array<ArrayBuffer>, header: string | null, appSecret: string | undefined): Promise<boolean> {
  if (!appSecret || !header) return false;
  const got = /^sha256=([0-9a-fA-F]{64})$/.exec(header.trim())?.[1];
  if (!got) return false;
  const expected = await hmacHex(appSecret, rawBody);
  return timingSafeEqualStr(got.toLowerCase(), expected);
}

export type Inbound = { id: string; from: string; text: string; kind: string; phoneNumberId: string | null };
export type StatusEv = { id: string; status: string; at: string | null; error: string | null };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;
export function parsePayload(p: unknown): { messages: Inbound[]; statuses: StatusEv[] } {
  const messages: Inbound[] = []; const statuses: StatusEv[] = [];
  const entries: Raw[] = (p as Raw)?.entry;
  if (!Array.isArray(entries)) return { messages, statuses };
  for (const e of entries) {
    for (const ch of (Array.isArray(e?.changes) ? e.changes : []) as Raw[]) {
      const v: Raw = ch?.value ?? {};
      const pid: string | null = typeof v.metadata?.phone_number_id === "string" ? v.metadata.phone_number_id : null;
      for (const m of (Array.isArray(v.messages) ? v.messages : []) as Raw[]) {
        if (typeof m?.id !== "string" || typeof m.from !== "string" || !/^\d{6,15}$/.test(m.from)) continue;
        const kind = String(m.type ?? "unknown");
        const text = kind === "text" ? String(m.text?.body ?? "")
          : kind === "interactive" ? String(m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id ?? "")
          : kind === "button" ? String(m.button?.payload ?? "") : "";
        messages.push({ id: m.id, from: m.from, text: text.slice(0, 500), kind, phoneNumberId: pid });
      }
      for (const s of (Array.isArray(v.statuses) ? v.statuses : []) as Raw[]) {
        if (typeof s?.id !== "string") continue;
        const err: Raw = Array.isArray(s.errors) ? s.errors[0] : null;
        const ts = Number(s.timestamp);
        statuses.push({ id: s.id, status: String(s.status ?? ""), at: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : null, error: err ? `${err.code ?? ""} ${err.title ?? ""}`.trim() : null });
      }
    }
  }
  return { messages, statuses };
}

export function intentOf(text: string): Intent {
  const s = text.trim().toLowerCase();
  if (/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(s)) return "stop";
  if (/^(start|subscribe)$/.test(s)) return "start";
  if (/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(s)) return "menu";
  if (s === "lang_te" || s === "తెలుగు" || s === "telugu") return "lang_te";
  if (s === "lang_en" || s === "english") return "lang_en";
  if (s === "1" || s === "search") return "search";
  if (s === "2" || s === "chemist") return "chemist";
  if (s === "3" || s === "distributor") return "distributor";
  if (s === "4" || s === "patient") return "patient";
  if (s === "5" || s === "doctor") return "doctor";
  return "unknown";
}

const LINKS = { search: "/directory", chemist: "/roles/chemist", distributor: "/roles/distributor", patient: "/roles/patient", doctor: "/doctors" } as const;

export function replyFor(intent: Intent, lang: Lang, appUrl: string): string | null {
  const te = lang === "te";
  const u = (p: string) => `${appUrl.replace(/\/$/, "")}${p}`;
  switch (intent) {
    case "stop": return te ? "మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి." : "You will not get more messages. Send START to opt back in.";
    case "start":
    case "menu":
    case "unknown":
      return te
        ? `Rx Fingertip కు స్వాగతం.\n1 – ఆసుపత్రి/సేవల శోధన\n2 – కెమిస్ట్\n3 – డిస్ట్రిబ్యూటర్\n4 – రోగి\n5 – డాక్టర్లు\nEnglish కోసం ENGLISH పంపండి. ఆపడానికి STOP.\nఆర్డర్లు, ఆరోగ్య వివరాలు యాప్‌లోనే: ${u("/")}`
        : `Welcome to Rx Fingertip.\n1 – Search hospitals/services\n2 – Chemist\n3 – Distributor\n4 – Patient\n5 – Doctors\nSend TELUGU for Telugu. Send STOP to opt out.\nOrders and health details stay in the app: ${u("/")}`;
    case "lang_te": return replyFor("menu", "te", appUrl);
    case "lang_en": return replyFor("menu", "en", appUrl);
    case "search": return (te ? "యాప్‌లో వెతకండి: " : "Search in the app: ") + u(LINKS.search);
    case "chemist": return (te ? "కెమిస్ట్ పనులు యాప్‌లో: " : "Chemist tools in the app: ") + u(LINKS.chemist);
    case "distributor": return (te ? "డిస్ట్రిబ్యూటర్ పనులు యాప్‌లో: " : "Distributor tools in the app: ") + u(LINKS.distributor);
    case "patient": return (te ? "రోగుల సేవలు యాప్‌లో. ఆరోగ్య వివరాలు WhatsApp లో పంపవద్దు: " : "Patient services in the app. Please don't send health details on WhatsApp: ") + u(LINKS.patient);
    case "doctor": return (te ? "డాక్టర్లు & ఆసుపత్రులు: " : "Doctors & hospitals: ") + u(LINKS.doctor);
  }
}

// Utility alert templates (must be created and approved in Meta before live use). Params: short order/bill reference only.
export const ALERT_TEMPLATES = {
  order_update: { category: "UTILITY", params: ["order_ref", "status_word"] },
  bill_ready: { category: "UTILITY", params: ["bill_ref"] },
} as const;
export type AlertName = keyof typeof ALERT_TEMPLATES;

export function buildAlert(to: string, name: AlertName, params: string[], lang: Lang) {
  const def = ALERT_TEMPLATES[name];
  if (!/^\d{6,15}$/.test(to)) throw new Error("bad_number");
  if (params.length !== def.params.length || params.some((p) => !/^[A-Za-z0-9 \-#/]{1,40}$/.test(p))) throw new Error("bad_params");
  return { messaging_product: "whatsapp", to, type: "template", template: { name, language: { code: lang === "te" ? "te" : "en" }, components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] } };
}

const RANK: Record<string, number> = { dry_run: 0, accepted: 1, sent: 2, delivered: 3, read: 4, failed: 5 };
export function nextStatus(cur: string, incoming: string): string {
  if (!(incoming in RANK)) return cur;
  return (RANK[incoming] ?? 0) > (RANK[cur] ?? 0) ? incoming : cur;
}

// Orchestration with injectable storage/sender so it can be exercised without Meta.
export type BotStore = {
  claimEvent(id: string, from: string, kind: string): Promise<boolean>; // false = already processed
  finishEvent(id: string, intent: string, error: string | null): Promise<void>;
  getContact(n: string): Promise<{ opted_in: boolean; lang: Lang } | null>;
  upsertContact(n: string, c: { opted_in?: boolean; lang?: Lang }): Promise<void>;
  recordOutbound(o: { to: string; kind: string; reply_to: string; wa_message_id: string | null; status: string; error: string | null }): Promise<void>;
  applyStatus(s: StatusEv): Promise<void>;
};
export type Sender = (body: unknown, phoneNumberId: string | null) => Promise<{ id: string | null; status: string; error: string | null }>;

export async function processPayload(payload: unknown, store: BotStore, send: Sender, appUrl: string) {
  const { messages, statuses } = parsePayload(payload);
  for (const s of statuses) await store.applyStatus(s);
  for (const m of messages) {
    if (!(await store.claimEvent(m.id, m.from, m.kind))) continue;
    const intent = intentOf(m.text);
    try {
      const c = await store.getContact(m.from);
      let lang: Lang = c?.lang ?? "te";
      if (intent === "lang_te") lang = "te"; if (intent === "lang_en") lang = "en";
      if (intent === "stop") await store.upsertContact(m.from, { opted_in: false, lang });
      else if (intent === "start" || !c) await store.upsertContact(m.from, { opted_in: true, lang });
      else await store.upsertContact(m.from, { lang });
      // Opted-out contacts get nothing except the one STOP confirmation.
      if (c && !c.opted_in && intent !== "start" && intent !== "stop") { await store.finishEvent(m.id, intent, null); continue; }
      const text = replyFor(intent, lang, appUrl);
      if (text) {
        const r = await send({ messaging_product: "whatsapp", to: m.from, type: "text", text: { body: text, preview_url: false } }, m.phoneNumberId);
        await store.recordOutbound({ to: m.from, kind: "reply", reply_to: m.id, wa_message_id: r.id, status: r.status, error: r.error });
      }
      await store.finishEvent(m.id, intent, null);
    } catch (e) {
      await store.finishEvent(m.id, intent, String((e as Error).message).slice(0, 300));
      throw e;
    }
  }
  return { messages: messages.length, statuses: statuses.length };
}
