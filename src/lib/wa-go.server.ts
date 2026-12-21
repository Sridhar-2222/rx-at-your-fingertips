// Server side of /go/<code> (see src/lib/wa-go.ts). Uses the code once, then makes a one-time sign-in token for that
// person; the browser turns it into a session with verifyOtp. Never returns anything about the person.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { goEmail, goPathOk, validGoCode, type GoAnswer } from "@/lib/wa-go";
import { waNumber } from "@/lib/pin";

const reply = (body: GoAnswer, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

function config() {
  const tr = (s?: string) => s?.trim() || undefined;
  const url = tr(process.env["SUPABASE_URL"]) || (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) || "";
  // Lovable reserves the SUPABASE_ prefix for its own secrets, so the owner's key may be saved as RXF_SERVICE_KEY.
  const service = tr(process.env["RXF_SERVICE_KEY"]) || tr(process.env["SUPABASE_SERVICE_ROLE_KEY"]);
  return url && service ? { url, service } : null;
}

export async function openGoLink(request: Request): Promise<Response> {
  let body: { code?: unknown; pin?: unknown; reset?: unknown } = {};
  try { body = (await request.json()) as typeof body; } catch { /* empty */ }
  const code = body.code;
  if (!validGoCode(code)) return reply({ ok: false, error: "bad_code" }, 400);
  const c = config();
  if (!c) return reply({ ok: false, error: "not_set_up" }, 503);
  const db = createClient(c.url, c.service, { auth: { persistSession: false, autoRefreshToken: false } });

  // Owner, 17 Dec 2026: a person who already made their own PIN types it before the link signs them in. The link is
  // only looked at here (not used), so a wrong PIN never wastes it. "Forgot PIN" (reset) opens it and the page then
  // asks for a new PIN: the link itself came to their own WhatsApp.
  const peeked = await db.rpc("wa_go_peek", { p_code: code });
  if (peeked.error) { console.error("wa_go_peek", peeked.error.message); return reply({ ok: false, error: "server" }, 500); }
  const look = ((peeked.data ?? []) as { user_id: string; path: string; has_pin: boolean; number_end: string | null }[])[0];
  if (!look || !goPathOk(look.path)) return reply({ ok: false, error: "used_or_expired" }, 410);
  if (look.has_pin && body.reset !== true) {
    const ask = (problem?: "wrong" | "locked") => reply({ ok: false, need_pin: true, number_end: look.number_end ?? null, ...(problem ? { problem } : {}) });
    const pin = typeof body.pin === "string" ? body.pin : "";
    if (!/^[0-9]{4}$/.test(pin)) return ask();
    const checked = await db.rpc("wa_pin_check_user", { p_user: look.user_id, p_pin: pin });
    if (checked.error) { console.error("wa_pin_check_user", checked.error.message); return reply({ ok: false, error: "server" }, 500); }
    if (checked.data === "locked") return ask("locked");
    if (checked.data !== null) return ask("wrong");
  }

  const claimed = await db.rpc("wa_go_claim", { p_code: code });
  if (claimed.error) { console.error("wa_go_claim", claimed.error.message); return reply({ ok: false, error: "server" }, 500); }
  const row = ((claimed.data ?? []) as { user_id: string; path: string }[])[0];
  if (!row || !goPathOk(row.path) || row.user_id !== look.user_id) return reply({ ok: false, error: "used_or_expired" }, 410);

  const token_hash = await tokenFor(db, row.user_id);
  if (!token_hash) return reply({ ok: false, error: "account" }, 500);
  return reply({ ok: true, token_hash, path: row.path });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, any, any>;
/** A one-time sign-in token for this person (nothing is emailed). WhatsApp-only accounts get their fixed address once. */
async function tokenFor(db: Db, userId: string): Promise<string | null> {
  const got = await db.auth.admin.getUserById(userId);
  if (got.error || !got.data.user) { console.error("go_user", got.error?.message); return null; }
  // Owner, 17 Dec 2026: the WhatsApp number becomes the account's phone, so a later SMS OTP sign-in opens this same
  // account. Best effort (the database trigger wa_links_set_phone does the same); never blocks the sign-in.
  if (!got.data.user.phone) {
    const l = await db.from("wa_links").select("wa_number").eq("user_id", userId).maybeSingle();
    const n = (l.data as { wa_number?: string } | null)?.wa_number;
    if (n && /^[0-9]{8,15}$/.test(n)) {
      const ph = await db.auth.admin.updateUserById(userId, { phone: n, phone_confirm: true });
      if (ph.error) console.error("go_phone", ph.error.message);
    }
  }
  let email = got.data.user.email;
  if (!email) {
    email = goEmail(userId);
    const set = await db.auth.admin.updateUserById(userId, { email, email_confirm: true });
    if (set.error) { console.error("go_email", set.error.message); return null; }
  }
  const link = await db.auth.admin.generateLink({ type: "magiclink", email });
  const t = link.data?.properties?.hashed_token;
  if (link.error || !t) { console.error("go_link", link.error?.message); return null; }
  return t;
}

/** PIN sign-in: WhatsApp number + 4-digit PIN -> one-time token. Wrong/locked/no PIN never say whether the number exists beyond "no_pin". */
export async function pinSignIn(request: Request): Promise<Response> {
  let b: { number?: unknown; pin?: unknown } = {};
  try { b = (await request.json()) as typeof b; } catch { /* empty */ }
  const number = waNumber(String(b.number ?? ""));
  const pin = String(b.pin ?? "");
  const out = (x: Record<string, unknown>, status = 200) => Response.json(x, { status, headers: { "cache-control": "no-store" } });
  if (!number || !/^[0-9]{4}$/.test(pin)) return out({ ok: false, error: "wrong" }, 400);
  const c = config();
  if (!c) return out({ ok: false, error: "not_set_up" }, 503);
  const db = createClient(c.url, c.service, { auth: { persistSession: false, autoRefreshToken: false } });
  const r = await db.rpc("wa_pin_check", { p_number: number, p_pin: pin });
  if (r.error) { console.error("wa_pin_check", r.error.message); return out({ ok: false, error: "server" }, 500); }
  const row = ((r.data ?? []) as { user_id: string | null; problem: string | null }[])[0];
  if (!row?.user_id) return out({ ok: false, error: row?.problem ?? "wrong" }, 401);
  const token_hash = await tokenFor(db, row.user_id);
  return token_hash ? out({ ok: true, token_hash }) : out({ ok: false, error: "account" }, 500);
}
