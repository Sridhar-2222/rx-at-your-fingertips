import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { due, istNow, message, type Occurrence, type PlanDose, type PlanMed, type Profile, type Sent } from "./push-plan";
import { b64u, sendPush, unb64u, type Sub } from "./web-push";
import { newRequestAlertBlock, newRequestAlertText } from "./patient-shops";
// Medicine reminders sender (owner, 19 Nov 2026, step 7c; one reminder per medicine since 21 Nov 2026). Called every
// 15 minutes by the scheduler with Authorization: Bearer PUSH_CRON_SECRET. Credentials are deployment secrets only
// (never VITE_*): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, PUSH_CRON_SECRET, RXF_SERVICE_KEY (Supabase
// secret key; SUPABASE_SERVICE_ROLE_KEY also accepted). SUPABASE_URL falls back to the app's public VITE_SUPABASE_URL.
// Each reminder carries a signed answer token (medicine + India day + slot, HMAC with PUSH_CRON_SECRET) so the
// notification's "Taken" button can record that one dose without the phone being signed in (see /api/push-ack).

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
  const k = process.env["VAPID_PUBLIC_KEY"]?.trim();
  return k && /^[A-Za-z0-9_-]{80,100}$/.test(k) ? k : null;
}

/** Everything the sender needs, or the names of what is missing. Values are trimmed (pasting adds spaces). */
export function pushConfig() {
  const env = process.env, tr = (s?: string) => s?.trim() || undefined;
  const secret = tr(env["PUSH_CRON_SECRET"]), pub = pushPublicKey(), priv = tr(env["VAPID_PRIVATE_KEY"]);
  const subject = tr(env["VAPID_SUBJECT"]) || "mailto:support@rxfinger.com";
  // The project's public Supabase address is not a secret; use the app's own when SUPABASE_URL is not set.
  const url = tr(env["SUPABASE_URL"]) || (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) || "";
  // Lovable reserves the SUPABASE_ prefix for its own secrets, so the owner's key may be saved as RXF_SERVICE_KEY.
  const service = tr(env["RXF_SERVICE_KEY"]) || tr(env["SUPABASE_SERVICE_ROLE_KEY"]);
  const missing = setupProblems({ secret, pub, rawPub: tr(env["VAPID_PUBLIC_KEY"]), priv, url, service });
  return { secret, pub, priv, subject, url, service, missing };
}
type Config = ReturnType<typeof pushConfig>;
export const serviceDb = (c: Config) => createClient(c.url, c.service!, { auth: { persistSession: false, autoRefreshToken: false } });

// ---------- answer tokens ----------
async function hmac(secret: string, text: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text))).slice(0, 16);
}
export async function answerToken(secret: string, medicineId: string, day: string, slot: string): Promise<string> {
  const body = `${medicineId}|${day}|${slot}`;
  return `${b64u(new TextEncoder().encode(body))}.${b64u(await hmac(secret, body))}`;
}
export async function readAnswerToken(secret: string, token: string): Promise<{ medicineId: string; day: string; slot: string } | null> {
  const [a, sig] = token.split(".");
  if (!a || !sig || token.length > 300) return null;
  let body: string;
  try { body = new TextDecoder().decode(unb64u(a)); } catch { return null; }
  const want = b64u(await hmac(secret, body));
  if (want.length !== sig.length) return null;
  let m = 0; for (let i = 0; i < want.length; i++) m |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  if (m) return null;
  const [medicineId, day, slot] = body.split("|");
  if (!medicineId || !/^\d{4}-\d{2}-\d{2}$/.test(day ?? "") || !/^(morning|afternoon|evening|night)$/.test(slot ?? "")) return null;
  return { medicineId, day: day!, slot: slot! };
}

/** Sends one payload to one device; removes devices the push service says are gone. */
async function deliver(db: SupabaseClient, c: Config, s: Sub & { id: string }, data: unknown): Promise<"ok" | "gone" | "failed"> {
  try {
    const status = await sendPush(s, data, { publicKey: c.pub!, privateKey: c.priv!, subject: c.subject });
    if (status === 404 || status === 410) { await db.from("push_subscriptions").delete().eq("id", s.id); return "gone"; }
    if (status >= 200 && status < 300) { await db.from("push_subscriptions").update({ last_ok_at: new Date().toISOString(), fail_count: 0 }).eq("id", s.id); return "ok"; }
    await db.from("push_subscriptions").update({ fail_count: 1 }).eq("id", s.id); return "failed";
  } catch { return "failed"; }
}

const MED_COLS = "id, user_id, name, dose, times, start_on, end_on, take_at, remind_at, repeat, weekday, remind_note";

export async function sendDueReminders(request: Request): Promise<Response> {
  const c = pushConfig();
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "").trim() ?? "";
  if (c.missing.length) {
    // Names only (never values) — and only to the scheduler holding the right secret, or when the secret itself is missing.
    const ok = !!c.secret && (await same(c.secret, given));
    return Response.json({ error: "not_configured", ...(ok || !c.secret ? { missing: c.missing } : {}) }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  if (!(await same(c.secret!, given))) return no(401, "unauthorized");
  const db = serviceDb(c);
  const now = Date.now(), { day } = istNow(now);

  const { data: subs, error } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, lang").order("user_id").limit(2000);
  if (error) return no(503, "load_failed");
  const users = [...new Set((subs ?? []).map((s) => s.user_id as string))];
  if (!users.length) return Response.json({ ok: true, users: 0, sent: 0 });
  const [prof, meds, doses, sent] = await Promise.all([
    db.from("patient_profile").select("user_id, breakfast_at, lunch_at, dinner_at, quiet_from, quiet_to, allow_reminders").in("user_id", users),
    db.from("patient_medicines").select(MED_COLS).in("user_id", users),
    db.from("patient_dose_log").select("user_id, medicine_id, slot").in("user_id", users).eq("day", day),
    db.from("push_dose_sent").select("user_id, medicine_id, slot, sends, last_at").in("user_id", users).eq("day", day),
  ]);
  if (prof.error || meds.error || doses.error || sent.error) return no(503, "load_failed");

  let sentCount = 0, gone = 0, failed = 0;
  for (const u of users) {
    const p = (prof.data ?? []).find((x) => x.user_id === u) as Profile | undefined;
    const m = (meds.data ?? []).filter((x) => x.user_id === u).map((x) => ({ ...x, times: x.times ?? [] })) as PlanMed[];
    const d = (doses.data ?? []).filter((x) => x.user_id === u) as PlanDose[];
    const s = (sent.data ?? []).filter((x) => x.user_id === u) as Sent[];
    for (const { occ, send } of due({ now, profile: p ?? null, meds: m, doses: d, sent: s })) {
      // Claim first so two overlapping runs never send the same reminder twice.
      const claim = send === 1
        ? await db.from("push_dose_sent").insert({ medicine_id: occ.med.id, user_id: u, day, slot: occ.slot, sends: 1 })
        : await db.from("push_dose_sent").update({ sends: send, last_at: new Date().toISOString() }).eq("medicine_id", occ.med.id).eq("day", day).eq("slot", occ.slot).eq("sends", send - 1).select("sends");
      if (claim.error || (send > 1 && !(claim.data as unknown[] | null)?.length)) continue;
      const token = await answerToken(c.secret!, occ.med.id, day, occ.slot);
      for (const sub of (subs ?? []).filter((x) => x.user_id === u)) {
        const r = await deliver(db, c, sub as Sub & { id: string }, { ...message(occ, sub.lang === "en" ? "en" : "te", send), answer: token });
        if (r === "ok") sentCount++; else if (r === "gone") gone++; else failed++;
      }
    }
  }
  return Response.json({ ok: true, users: users.length, sent: sentCount, gone, failed }, { headers: { "cache-control": "no-store" } });
}

/** "Send a test reminder now": only to the signed-in person's own phones, with a sample text (no answer token). */
export async function sendTestReminder(userId: string, lang: "te" | "en"): Promise<Response> {
  const c = pushConfig();
  if (c.missing.length) return no(503, "not_configured");
  const db = serviceDb(c);
  const { data: subs, error } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth, lang").eq("user_id", userId).limit(5);
  if (error) return no(503, "load_failed");
  if (!subs?.length) return no(404, "no_device");
  const occ: Occurrence = { med: { id: "test", name: lang === "te" ? "టెస్ట్ రిమైండర్" : "Test reminder", times: [], start_on: null, end_on: null, remind_note: lang === "te" ? "రిమైండర్లు ఈ ఫోన్‌లో పని చేస్తున్నాయి ✅" : "Reminders work on this phone ✅" }, slot: "morning", at: "08:00", take: null };
  const { url: _url, ...msg } = message(occ, lang);
  let ok = 0;
  for (const s of subs) if ((await deliver(db, c, s as Sub & { id: string }, { ...msg, url: "/medicine-times", tag: "rxf-test" })) === "ok") ok++;
  return ok ? Response.json({ ok: true, sent: ok }, { headers: { "cache-control": "no-store" } }) : no(502, "send_failed");
}

/** A notification button answer: records Taken for exactly the dose in the signed token. */
export async function answerReminder(request: Request): Promise<Response> {
  const c = pushConfig();
  if (c.missing.length) return no(503, "not_configured");
  let body: { answer?: unknown; action?: unknown };
  try { body = (await request.json()) as typeof body; } catch { return no(400, "bad_request"); }
  if (typeof body.answer !== "string" || (body.action !== "taken" && body.action !== "later")) return no(400, "bad_request");
  const t = await readAnswerToken(c.secret!, body.answer);
  if (!t) return no(403, "bad_token");
  const { day } = istNow(Date.now());
  if (t.day !== day) return no(410, "expired"); // only today's reminders; older ones are answered in the app
  if (body.action === "later") return Response.json({ ok: true }); // the next reminder comes on its own in 30 minutes
  const db = serviceDb(c);
  const med = await db.from("patient_medicines").select("user_id").eq("id", t.medicineId).maybeSingle();
  if (med.error) return no(503, "load_failed");
  if (!med.data) return no(404, "gone");
  const { error } = await db.from("patient_dose_log").upsert(
    { user_id: med.data.user_id, medicine_id: t.medicineId, day: t.day, slot: t.slot, status: "taken" },
    { onConflict: "medicine_id,day,slot" },
  );
  return error ? no(503, "save_failed") : Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}

/** Shop marked a patient's request (owner, 21 Nov 2026: WhatsApp may not carry medicine orders, so the patient
 * gets our own phone notification instead). Only a member of that shop, only for a request it has answered
 * (ready / unavailable), and the text names no medicine. */
export async function notifyPreorderPatient(callerId: string, preorderId: string): Promise<Response> {
  const c = pushConfig();
  if (c.missing.length) return no(503, "not_configured");
  if (!/^[0-9a-f-]{36}$/i.test(preorderId)) return no(400, "bad_request");
  const db = serviceDb(c);
  const po = await db.from("patient_preorders").select("id, patient_id, business_id, status").eq("id", preorderId).maybeSingle();
  if (po.error) return no(503, "load_failed");
  if (!po.data) return no(404, "gone");
  const mem = await db.from("business_members").select("user_id").eq("business_id", po.data.business_id).eq("user_id", callerId).maybeSingle();
  if (mem.error) return no(503, "load_failed");
  if (!mem.data) return no(403, "not_member");
  if (po.data.status !== "ready" && po.data.status !== "arranging" && po.data.status !== "unavailable") return no(409, "not_answered");
  const [biz, subs] = await Promise.all([
    db.from("businesses").select("legal_name").eq("id", po.data.business_id).maybeSingle(),
    db.from("push_subscriptions").select("id, endpoint, p256dh, auth, lang").eq("user_id", po.data.patient_id).limit(5),
  ]);
  if (subs.error) return no(503, "load_failed");
  if (!subs.data?.length) return Response.json({ ok: true, sent: 0, reason: "patient_has_no_reminders" }, { headers: { "cache-control": "no-store" } });
  const shop = (biz.data?.legal_name ?? "").slice(0, 60);
  const ready = po.data.status === "ready";
  let ok = 0;
  for (const s of subs.data) {
    const te = s.lang !== "en";
    const msg = {
      title: `🏪 ${shop || (te ? "మీ షాప్" : "Your shop")}`,
      body: ready ? (te ? "మీ ఆర్డర్ సిద్ధంగా ఉంది. చూడడానికి నొక్కండి." : "Your order is ready. Tap to see it.")
        : po.data.status === "arranging" ? (te ? "మీ ఆర్డర్ షాప్ తెప్పిస్తోంది. చూడడానికి నొక్కండి." : "Your shop is arranging your order. Tap to see it.")
        : (te ? "మీ ఆర్డర్‌పై షాప్ జవాబు ఇచ్చింది. చూడడానికి నొక్కండి." : "Your shop replied to your order. Tap to see it."),
      url: "/my-shops", tag: `rxf-order-${po.data.id}`,
    };
    if ((await deliver(db, c, s as Sub & { id: string }, msg)) === "ok") ok++;
  }
  return Response.json({ ok: true, sent: ok }, { headers: { "cache-control": "no-store" } });
}

/** One loop (issue #682): a customer just asked their chemist "Is it available?" → every member of that shop gets our own
 * phone alert. Only the customer who asked, only while it waits, within 10 minutes. No medicine, no customer name. */
export async function notifyPreorderShop(callerId: string, preorderId: string): Promise<Response> {
  const c = pushConfig();
  if (c.missing.length) return no(503, "not_configured");
  if (!/^[0-9a-f-]{36}$/i.test(preorderId)) return no(400, "bad_request");
  const db = serviceDb(c);
  const po = await db.from("patient_preorders").select("id, patient_id, business_id, status, created_at").eq("id", preorderId).maybeSingle();
  if (po.error) return no(503, "load_failed");
  if (!po.data) return no(404, "gone");
  const block = newRequestAlertBlock(po.data as { patient_id: string; status: string; created_at: string }, callerId);
  if (block === "not_yours") return no(403, "not_allowed");
  if (block) return no(409, block);
  const mem = await db.from("business_members").select("user_id").eq("business_id", po.data.business_id).limit(20);
  if (mem.error) return no(503, "load_failed");
  const to = (mem.data ?? []).map((m) => m.user_id as string).filter((id) => id !== callerId);
  if (!to.length) return Response.json({ ok: true, sent: 0, reason: "no_shop_members" }, { headers: { "cache-control": "no-store" } });
  const subs = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth, lang").in("user_id", to).limit(20);
  if (subs.error) return no(503, "load_failed");
  if (!subs.data?.length) return Response.json({ ok: true, sent: 0, reason: "shop_has_no_phone_alerts" }, { headers: { "cache-control": "no-store" } });
  let ok = 0;
  for (const s of subs.data) {
    const msg = { ...newRequestAlertText(s.lang as string | null), tag: `rxf-ask-${po.data.id}` };
    if ((await deliver(db, c, s as Sub & { id: string }, msg)) === "ok") ok++;
  }
  return Response.json({ ok: true, sent: ok }, { headers: { "cache-control": "no-store" } });
}

/**
 * Business app Orders & Quotes: tell the other side through our own phone notification (Rule 00: never WhatsApp).
 * The caller must be the order's customer or a member of its business. The text names no items and no amounts.
 */
export async function notifyBizOrder(callerId: string, orderId: string): Promise<Response> {
  const c = pushConfig();
  if (c.missing.length) return no(503, "not_configured");
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return no(400, "bad_request");
  const db = serviceDb(c);
  const cv = db.schema("customer_vault");
  const o = await cv.from("biz_orders").select("id, business_id, customer_id, number, status").eq("id", orderId).maybeSingle();
  if (o.error) return no(503, "load_failed");
  if (!o.data) return no(404, "gone");
  const members = await cv.from("business_members").select("user_id").eq("business_id", o.data.business_id).limit(20);
  if (members.error) return no(503, "load_failed");
  const staff = (members.data ?? []).map((m) => m.user_id as string);
  const fromCustomer = o.data.customer_id === callerId;
  if (!fromCustomer && !staff.includes(callerId)) return no(403, "not_allowed");
  const to = fromCustomer ? staff : [o.data.customer_id as string];
  const [biz, subs] = await Promise.all([
    cv.from("businesses").select("name").eq("id", o.data.business_id).maybeSingle(),
    to.length ? db.from("push_subscriptions").select("id, endpoint, p256dh, auth, lang").in("user_id", to).limit(20) : Promise.resolve({ data: [], error: null }),
  ]);
  if (subs.error) return no(503, "load_failed");
  if (!subs.data?.length) return Response.json({ ok: true, sent: 0, reason: "no_phone_alerts" }, { headers: { "cache-control": "no-store" } });
  const name = String(biz.data?.name ?? "").slice(0, 60);
  let ok = 0;
  for (const s of subs.data) {
    const te = s.lang !== "en";
    const msg = fromCustomer
      ? { title: `🧾 ${te ? "కొత్త ఆర్డర్" : "New order"} #${o.data.number}`, body: te ? "కస్టమర్ ఆర్డర్ పంపారు. చూడడానికి నొక్కండి." : "A customer sent an order. Tap to see it.", url: "/business-app" }
      : { title: `🏪 ${name || (te ? "మీ షాప్" : "Your shop")}`, body: te ? `ఆర్డర్ #${o.data.number} పై జవాబు వచ్చింది. చూడడానికి నొక్కండి.` : `Order #${o.data.number} has an update. Tap to see it.`, url: "/customer-app" };
    if ((await deliver(db, c, s as Sub & { id: string }, { ...msg, tag: `rxf-biz-${o.data.id}` })) === "ok") ok++;
  }
  return Response.json({ ok: true, sent: ok }, { headers: { "cache-control": "no-store" } });
}

/**
 * Chemist ⇄ distributor orders: a new order alerts the distributor's staff; an answer alerts the chemist's staff.
 * Own phone alert only (Rule 00), naming the other business but no medicines. Caller must belong to one side.
 * A new order is found as the caller's latest submitted order to that distributor in the last 10 minutes.
 */
export async function notifyTradeOrder(callerId: string, input: { order?: string | undefined; chemist?: string | undefined; distributor?: string | undefined }): Promise<Response> {
  const c = pushConfig();
  if (c.missing.length) return no(503, "not_configured");
  const uuid = /^[0-9a-f-]{36}$/i;
  const db = serviceDb(c);
  let q = db.from("orders").select("id, chemist_id, distributor_id, status");
  if (input.order && uuid.test(input.order)) q = q.eq("id", input.order);
  else if (input.chemist && input.distributor && uuid.test(input.chemist) && uuid.test(input.distributor))
    q = q.eq("chemist_id", input.chemist).eq("distributor_id", input.distributor).eq("status", "submitted")
      .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString()).order("created_at", { ascending: false });
  else return no(400, "bad_request");
  const o = await q.limit(1).maybeSingle();
  if (o.error) return no(503, "load_failed");
  if (!o.data) return no(404, "gone");
  const mem = await db.from("business_members").select("user_id, business_id").in("business_id", [o.data.chemist_id, o.data.distributor_id]).limit(40);
  if (mem.error) return no(503, "load_failed");
  const mine = (mem.data ?? []).find((m) => m.user_id === callerId);
  if (!mine) return no(403, "not_allowed");
  const fromChemist = mine.business_id === o.data.chemist_id;
  const toBiz = fromChemist ? o.data.distributor_id : o.data.chemist_id;
  const to = (mem.data ?? []).filter((m) => m.business_id === toBiz).map((m) => m.user_id as string);
  const [name, subs] = await Promise.all([
    db.from("businesses").select("legal_name").eq("id", fromChemist ? o.data.chemist_id : o.data.distributor_id).maybeSingle(),
    to.length ? db.from("push_subscriptions").select("id, endpoint, p256dh, auth, lang").in("user_id", to).limit(20) : Promise.resolve({ data: [], error: null }),
  ]);
  if (subs.error) return no(503, "load_failed");
  const who = String(name.data?.legal_name ?? "").slice(0, 60);
  let ok = 0;
  for (const s of subs.data ?? []) {
    const te = s.lang !== "en";
    const msg = fromChemist
      ? { title: `📦 ${te ? "కొత్త ఆర్డర్" : "New order"}${who ? ` · ${who}` : ""}`, body: te ? "ఆర్డర్ వచ్చింది. జవాబు ఇవ్వడానికి నొక్కండి." : "A chemist sent an order. Tap to answer.", url: "/orders" }
      : { title: `🚚 ${who || (te ? "డిస్ట్రిబ్యూటర్" : "Distributor")}`, body: te ? "మీ ఆర్డర్‌కు జవాబు వచ్చింది. చూడడానికి నొక్కండి." : "Your order was answered. Tap to see it.", url: "/orders" };
    if ((await deliver(db, c, s as Sub & { id: string }, { ...msg, tag: `rxf-trade-${o.data.id}` })) === "ok") ok++;
  }
  return Response.json({ ok: true, sent: ok }, { headers: { "cache-control": "no-store" } });
}
