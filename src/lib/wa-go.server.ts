// Server side of /go/<code> (see src/lib/wa-go.ts). Uses the code once, then makes a one-time sign-in token for that
// person; the browser turns it into a session with verifyOtp. Never returns anything about the person.
import { createClient } from "@supabase/supabase-js";
import { goEmail, goPathOk, validGoCode, type GoAnswer } from "@/lib/wa-go";

const reply = (body: GoAnswer, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

function config() {
  const tr = (s?: string) => s?.trim() || undefined;
  const url = tr(process.env["SUPABASE_URL"]) || (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) || "";
  // Lovable reserves the SUPABASE_ prefix for its own secrets, so the owner's key may be saved as RXF_SERVICE_KEY.
  const service = tr(process.env["RXF_SERVICE_KEY"]) || tr(process.env["SUPABASE_SERVICE_ROLE_KEY"]);
  return url && service ? { url, service } : null;
}

export async function openGoLink(request: Request): Promise<Response> {
  let code: unknown;
  try { code = ((await request.json()) as { code?: unknown }).code; } catch { code = null; }
  if (!validGoCode(code)) return reply({ ok: false, error: "bad_code" }, 400);
  const c = config();
  if (!c) return reply({ ok: false, error: "not_set_up" }, 503);
  const db = createClient(c.url, c.service, { auth: { persistSession: false, autoRefreshToken: false } });

  const claimed = await db.rpc("wa_go_claim", { p_code: code });
  if (claimed.error) { console.error("wa_go_claim", claimed.error.message); return reply({ ok: false, error: "server" }, 500); }
  const row = ((claimed.data ?? []) as { user_id: string; path: string }[])[0];
  if (!row || !goPathOk(row.path)) return reply({ ok: false, error: "used_or_expired" }, 410);

  const got = await db.auth.admin.getUserById(row.user_id);
  if (got.error || !got.data.user) { console.error("go_user", got.error?.message); return reply({ ok: false, error: "account" }, 500); }
  let email = got.data.user.email;
  if (!email) {
    // A WhatsApp-only account (phone, no email): give it its fixed, confirmed, never-mailed address once.
    email = goEmail(row.user_id);
    const set = await db.auth.admin.updateUserById(row.user_id, { email, email_confirm: true });
    if (set.error) { console.error("go_email", set.error.message); return reply({ ok: false, error: "account" }, 500); }
  }
  // generateLink only MAKES the token; nothing is emailed.
  const link = await db.auth.admin.generateLink({ type: "magiclink", email });
  const token_hash = link.data?.properties?.hashed_token;
  if (link.error || !token_hash) { console.error("go_link", link.error?.message); return reply({ ok: false, error: "account" }, 500); }
  return reply({ ok: true, token_hash, path: row.path });
}
