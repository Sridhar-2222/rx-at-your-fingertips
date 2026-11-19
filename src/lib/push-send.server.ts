import { createClient } from "@supabase/supabase-js";
import { istNow, message, plan, type PlanDose, type PlanMed, type Profile } from "./push-plan";
import { sendPush } from "./web-push";
// Medicine reminders sender (owner, 19 Nov 2026, step 7c). Called every 15 minutes by the scheduler with
// Authorization: Bearer PUSH_CRON_SECRET. Credentials are deployment secrets only (never VITE_*):
// VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, PUSH_CRON_SECRET, RXF_SERVICE_KEY (Supabase secret key;
// SUPABASE_SERVICE_ROLE_KEY also accepted). SUPABASE_URL falls back to the app's public VITE_SUPABASE_URL.
// It reads only what the reminder needs (times, today's ticks, reminder choices); the message names no medicine.

const no = (status: number, error: string) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
async function same(a: string, b: string) {
  const d = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([d(a), d(b)]); let m = 0; for (let i = 0; i < x.length; i++) m |= x[i]! ^ y[i]!; return m === 0;
}

/** Which settings are missing or look wrong (names only). */
export function setupProblems(x: { secret?: string | undefined; pub: string | null; rawPub?: string | undefined; priv?: string | undefined; url: string; service?: string | undefined }): string[] {
  const out: string[] = [];
  if (!x.secret) out.push("PUSH_CRON_SECRET");
  if (!x.rawPub) out.push("VAPID_PUBLIC_KEY");
  else if (!x.pub) out.push("VAPID_PUBLIC_KEY (looks wrong: should be the long ~87-character value)");
  if (!x.priv) out.push("VAPID_PRIVATE_KEY");
  else if (!/^[A-Za-z0-9_-]{40,50}$/.test(x.priv)) out.push("VAPID_PRIVATE_KEY (looks wrong: should be the short ~43-character value)");
  if (!x.url) out.push("SUPABASE_URL");
  if (!x.service) out.push("RXF_SERVICE_KEY");
  return out;
}

export function pushPublicKey(): string | null {
  const k = process.env["VAPID_PUBLIC_KEY"];
  return k && /^[A-Za-z0-9_-]{80,100}$/.test(k) ? k : null;
}

export async function sendDueReminders(request: Request): Promise<Response> {
  const env = process.env;
  const secret = env["PUSH_CRON_SECRET"], pub = pushPublicKey(), priv = env["VAPID_PRIVATE_KEY"], subject = env["VAPID_SUBJECT"] || "mailto:support@rxfinger.com";
  // The project's public Supabase address is not a secret; use the app's own when SUPABASE_URL is not set.
  const url = env["SUPABASE_URL"] || (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) || "";
  // Lovable reserves the SUPABASE_ prefix for its own secrets, so the owner's key may be saved as RXF_SERVICE_KEY.
  const service = env["RXF_SERVICE_KEY"] || env["SUPABASE_SERVICE_ROLE_KEY"];
  const missing = setupProblems({ secret, pub, rawPub: env["VAPID_PUBLIC_KEY"], priv, url, service });
  if (missing.length) {
    // Names only (never values) — and only to the scheduler holding the right secret, or when the secret itself is missing.
    const ok = !!secret && (await same(secret, request.headers.get("authorization")?.replace(/^Bearer /, "") ?? ""));
    return Response.json({ error: "not_configured", ...(ok || !secret ? { missing } : {}) }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  if (!(await same(secret!, request.headers.get("authorization")?.replace(/^Bearer /, "") ?? ""))) return no(401, "unauthorized");
  const db = createClient(url, service!, { auth: { persistSession: false, autoRefreshToken: false } });
  const now = Date.now(), { day } = istNow(now);

  const { data: subs, error } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, lang").order("user_id").limit(2000);
  if (error) return no(503, "load_failed");
  const users = [...new Set((subs ?? []).map((s) => s.user_id as string))];
  if (!users.length) return Response.json({ ok: true, users: 0, sent: 0 });
  const [prof, meds, doses, sent] = await Promise.all([
    db.from("patient_profile").select("user_id, breakfast_at, lunch_at, dinner_at, quiet_from, quiet_to, allow_reminders").in("user_id", users),
    db.from("patient_medicines").select("id, user_id, times, start_on, end_on").in("user_id", users),
    db.from("patient_dose_log").select("user_id, medicine_id, slot").in("user_id", users).eq("day", day),
    db.from("push_sent").select("user_id, slot").in("user_id", users).eq("day", day),
  ]);
  if (prof.error || meds.error || doses.error || sent.error) return no(503, "load_failed");

  let sentCount = 0, gone = 0, failed = 0;
  for (const u of users) {
    const p = (prof.data ?? []).find((x) => x.user_id === u) as Profile | undefined;
    const m = (meds.data ?? []).filter((x) => x.user_id === u).map((x) => ({ ...x, times: x.times ?? [] })) as PlanMed[];
    const d = (doses.data ?? []).filter((x) => x.user_id === u) as PlanDose[];
    const due = plan({ now, profile: p ?? null, meds: m, doses: d, alreadySent: false });
    if (!due || (sent.data ?? []).some((x) => x.user_id === u && x.slot === due.slot)) continue;
    // Claim first so two overlapping runs never send twice.
    const claim = await db.from("push_sent").insert({ user_id: u, day, slot: due.slot });
    if (claim.error) continue;
    for (const s of (subs ?? []).filter((x) => x.user_id === u)) {
      try {
        const status = await sendPush({ endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth }, message(due.slot, due.count, s.lang === "en" ? "en" : "te"), { publicKey: pub!, privateKey: priv!, subject });
        if (status === 404 || status === 410) { gone++; await db.from("push_subscriptions").delete().eq("id", s.id); }
        else if (status >= 200 && status < 300) { sentCount++; await db.from("push_subscriptions").update({ last_ok_at: new Date().toISOString(), fail_count: 0 }).eq("id", s.id); }
        else { failed++; await db.from("push_subscriptions").update({ fail_count: 1 }).eq("id", s.id); }
      } catch { failed++; }
    }
  }
  return Response.json({ ok: true, users: users.length, sent: sentCount, gone, failed }, { headers: { "cache-control": "no-store" } });
}
