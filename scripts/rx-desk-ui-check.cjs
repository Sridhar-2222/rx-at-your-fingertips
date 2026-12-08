// Rx Desk phone-screen check (job card 4 Dec 2026). The app runs locally; every Supabase request is answered here by a
// small stand-in of the rxd_* functions (same rules as rx-desk.ts), so the screens, buttons and flow are exercised
// without touching the live project. The database rules themselves are tested by supabase/tests/99zzb_rx_desk.sql.
// Run: npx vite dev --port 5181 &  then  node scripts/rx-desk-ui-check.cjs <out-dir>
const { chromium } = require("playwright");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5181";
const REF = "fsftbvchnifshndssowe";
const SHOP = "33333333-3333-4333-8333-333333333333";
const OWNER = "11111111-1111-4111-8111-111111111111", RAVI = "22222222-2222-4222-8222-222222222222", LAKSHMI = "44444444-4444-4444-8444-444444444444";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 86400;
const sessionFor = (id, email) => {
  const user = { id, aud: "authenticated", role: "authenticated", email, app_metadata: {}, user_metadata: {} };
  const token = `${b64({ alg: "HS256" })}.${b64({ sub: id, role: "authenticated", email, exp })}.x`;
  return { user, session: { access_token: token, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "r", user } };
};
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS", "access-control-expose-headers": "content-range" };

// ---- stand-in database (only what the screens call) ----
const db = {
  staff: [
    { user_id: OWNER, email: "owner@shop33.test", full_name: "Owner", role: "owner", pharmacist: false },
    { user_id: RAVI, email: "ravi@shop33.test", full_name: "Ravi Kumar", role: "staff", pharmacist: false },
    { user_id: LAKSHMI, email: "lakshmi@shop33.test", full_name: "Lakshmi", role: "staff", pharmacist: true },
  ],
  tasks: [], benefits: [],
};
const KINDS = { expiry_check: { req: ["checked", "near_expiry"] }, availability_check: { req: ["checked", "available", "missing"] }, special_register: { req: ["entries", "problems"], regulated: true } };
function check(kind, ev, photos) {
  const probs = [];
  for (const f of (KINDS[kind] || { req: [] }).req) if (typeof ev[f] !== "number") probs.push(`missing:${f}`);
  if (kind === "expiry_check" && (ev.near_expiry || 0) > 0 && photos < 1) probs.push("photo_missing");
  if (kind === "availability_check" && ev.available + ev.missing !== ev.checked) probs.push("counts_dont_add_up");
  if (ev.unsure) probs.push("staff_unsure");
  return { ok: probs.length === 0, problems: probs };
}
function rpc(me, name, a) {
  const t = a.p_task && db.tasks.find((x) => x.id === a.p_task);
  switch (name) {
    case "rxd_list_staff": return db.staff;
    case "rxd_set_staff": db.staff.find((s) => s.user_id === a.p_user).pharmacist = a.p_pharmacist; return "ok";
    case "rxd_create_task": {
      const s = db.staff.find((x) => x.user_id === a.p_assignee);
      if (KINDS[a.p_kind]?.regulated && !s.pharmacist) throw "needs_pharmacist";
      const id = `aaaaaaaa-0000-4000-8000-${String(db.tasks.length + 1).padStart(12, "0")}`;
      db.tasks.push({ id, business_id: SHOP, kind: a.p_kind, title: a.p_title, note: a.p_note || null, assigned_to: a.p_assignee, created_by: me, due_at: a.p_due, status: "assigned", evidence: null, photos: [], check_result: null, submitted_at: null, reviewed_at: null, review_note: null, sent_back: 0, completed_at: null });
      return id;
    }
    case "rxd_start_task": if (t.assigned_to !== me) throw "not_allowed"; t.status = "in_progress"; return "ok";
    case "rxd_submit_task": if (t.assigned_to !== me) throw "not_allowed"; t.evidence = a.p_evidence; t.photos = a.p_photos; t.check_result = check(t.kind, a.p_evidence, a.p_photos.length); t.status = "submitted"; return t.check_result;
    case "rxd_review_task":
      if (t.assigned_to === me) throw "own_task";
      if (a.p_decision === "verify") { if (!t.check_result.ok && !(a.p_note || "").trim()) throw "reason_needed"; t.status = "verified"; }
      else { t.status = "in_progress"; t.sent_back++; }
      t.review_note = a.p_note || null; return "ok";
    case "rxd_complete_task": t.status = "completed"; return "ok";
    case "rxd_record_benefit": db.benefits.push({ id: `b${db.benefits.length + 1}`, kind: a.p_kind, basis: a.p_basis, amount_paise: a.p_amount_paise, minutes: a.p_minutes, task_id: a.p_task, note: a.p_note, created_at: new Date().toISOString() }); return "ok";
    case "is_platform_owner": return false;
    default: return null;
  }
}

let pass = 0, fail = 0;
(async () => {
  const browser = await chromium.launch();
  async function as(userId, email, role, opts = {}) {
    const { user, session } = sessionFor(userId, email);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.route(/supabase\.co/, async (route) => {
      const req = route.request(), u = new URL(req.url()), h = req.headers();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: cors });
      const one = /vnd\.pgrst\.object/.test(h["accept"] || "");
      if (u.pathname === "/auth/v1/user") return json(user);
      if (u.pathname.startsWith("/storage/v1/object/rxd-evidence/")) return json({ Key: u.pathname });
      if (u.pathname.startsWith("/storage/v1/object/sign/")) return json({ signedURL: "/favicon.ico" });
      if (u.pathname === "/rest/v1/profiles") return json(one ? { email, full_name: "Test", phone: null, account_type: "chemist" } : [{ account_type: "chemist" }]);
      if (u.pathname === "/rest/v1/business_members") return json([{ business_id: SHOP, role, businesses: { legal_name: "Shop 33 (test)", kind: "chemist" } }]);
      if (opts.notOn && /rxd_/.test(u.pathname)) return json({ code: "PGRST202", message: "Could not find the function public.rxd_list_staff" }, 404);
      if (u.pathname === "/rest/v1/rxd_tasks") return json(role === "staff" ? db.tasks.filter((x) => x.assigned_to === userId) : db.tasks);
      if (u.pathname === "/rest/v1/rxd_benefits") return json(role === "staff" ? [] : db.benefits);
      if (u.pathname === "/rest/v1/shortage_items") return route.fulfill({ status: 200, contentType: "application/json", body: "[]", headers: { ...cors, "content-range": "0-0/4" } });
      if (u.pathname.startsWith("/rest/v1/rpc/")) {
        try { return json(rpc(userId, u.pathname.slice("/rest/v1/rpc/".length), JSON.parse(req.postData() || "{}"))); }
        catch (e) { return json({ code: "P0001", message: String(e) }, 400); }
      }
      return json(one ? null : []);
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("  page error:", String(e).split("\n")[0]));
    await page.addInitScript(([k, v, lang, uid]) => { sessionStorage.setItem(`rxf-pin-open:${uid}`, "1"); localStorage.setItem(k, v); localStorage.setItem("rxf-lang", lang); localStorage.setItem("rxf-voice-online", "no"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), opts.lang || "en", userId]);
    return { page, ctx };
  }
  const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  const step = async (page, name, fn) => { try { await fn(); pass++; console.log("OK  ", name); } catch (e) { fail++; console.log("FAIL", name, String(e).split("\n")[0]); await shot(page, `fail-${pass + fail}`); } };

  // Owner
  const o = await as(OWNER, "owner@shop33.test", "owner");
  await step(o.page, "owner home: six goals, voice assistant, briefing", async () => {
    await o.page.goto(BASE + "/rx-desk", { waitUntil: "networkidle" });
    for (const g of ["Increase sales", "Save money", "Reduce losses", "Delegate work", "Business health", "Free my time"]) await o.page.getByRole("link", { name: new RegExp(g) }).first().waitFor({ timeout: 30000 });
    await o.page.getByText("Ask or tell — tap and speak").waitFor();
    await o.page.getByText("4 items open in the shortage book").waitFor();
  });
  await shot(o.page, "1-owner-home");
  await step(o.page, "goal page lists existing screens and staff work", async () => {
    await o.page.getByRole("link", { name: /Reduce losses/ }).first().click();
    await o.page.getByText("Hand it to staff").waitFor({ timeout: 15000 });
    await o.page.getByRole("link", { name: /Check expiry/ }).waitFor();
  });
  await shot(o.page, "2-goal-losses");
  await step(o.page, "typed instruction fills the task form; regulated work blocked for non-pharmacist", async () => {
    await o.page.goto(BASE + "/rx-desk", { waitUntil: "networkidle" });
    await o.page.getByLabel("Or type here").fill("Ravi check expiry by 5 pm");
    await o.page.getByLabel("Or type here").press("Enter");
    await o.page.getByText("I understood this task").waitFor({ timeout: 15000 });
    await o.page.getByRole("button", { name: /Yes, give this task/ }).click();
    await o.page.getByText("Task given").waitFor({ timeout: 10000 });
  });
  await step(o.page, "register check cannot be given to Ravi", async () => {
    await o.page.getByLabel("What work").selectOption("special_register");
    await o.page.getByText("This work is for a qualified pharmacist only.").waitFor({ timeout: 5000 });
    if (!(await o.page.getByRole("button", { name: /Yes, give this task/ }).isDisabled())) throw new Error("give button should be blocked for a non-pharmacist");
  });
  await shot(o.page, "3-owner-give-task");
  await o.ctx.close();

  // Staff
  const s = await as(RAVI, "ravi@shop33.test", "staff");
  await step(s.page, "staff sees only their own work and submits evidence", async () => {
    await s.page.goto(BASE + "/rx-desk", { waitUntil: "networkidle" });
    await s.page.getByText("My work").first().waitFor({ timeout: 30000 });
    await s.page.getByRole("button", { name: /Start/ }).click();
    await s.page.getByLabel(/Items checked/).fill("40");
    await s.page.getByLabel(/Expiring in 90 days/).fill("3");
    await s.page.getByText("Photo missing").waitFor({ timeout: 10000 });
  });
  await shot(s.page, "4-staff-task-checks");
  await step(s.page, "staff sends it (problems still go to the owner)", async () => {
    await s.page.getByRole("button", { name: /Send to owner/ }).click();
    await s.page.getByText("Waiting for the owner to verify").waitFor({ timeout: 10000 });
  });
  await s.ctx.close();

  // Owner reviews
  const o2 = await as(OWNER, "owner@shop33.test", "owner");
  await step(o2.page, "owner sees the problem first; verify without reason is refused; send back works", async () => {
    await o2.page.goto(BASE + "/rx-desk/tasks", { waitUntil: "networkidle" });
    await o2.page.getByText("Problems — need you").waitFor({ timeout: 30000 });
    await o2.page.getByText("Automatic checks found problems").waitFor();
    await o2.page.getByRole("button", { name: /Verify/ }).click();
    await o2.page.getByText("write why you still accept it").waitFor({ timeout: 10000 });
  });
  await shot(o2.page, "5-owner-review");
  await step(o2.page, "owner verifies with a reason, completes, records a realised benefit", async () => {
    await o2.page.getByPlaceholder("Reason (required)").fill("I saw the 3 strips myself");
    await o2.page.getByRole("button", { name: /Verify/ }).click();
    await o2.page.getByRole("button", { name: /Complete/ }).click({ timeout: 10000 });
    await o2.page.getByRole("link", { name: /Record benefit/ }).first().click({ timeout: 10000 });
    await o2.page.getByPlaceholder("₹").fill("1,250");
    await o2.page.getByPlaceholder(/Where from/).fill("Returned 3 strips to distributor, credit note 118");
    await o2.page.getByRole("button", { name: /Save/ }).click();
    await o2.page.getByText("₹1,250").first().waitFor({ timeout: 10000 });
  });
  await shot(o2.page, "6-benefits");
  await step(o2.page, "briefing page", async () => {
    await o2.page.goto(BASE + "/rx-desk/brief", { waitUntil: "networkidle" });
    await o2.page.getByText("Lost-sales chances").waitFor({ timeout: 30000 });
  });
  await shot(o2.page, "7-briefing");
  await step(o2.page, "All tools lists existing chemist screens", async () => {
    await o2.page.goto(BASE + "/rx-desk/tools", { waitUntil: "networkidle" });
    await o2.page.getByRole("link", { name: /Sales slip/ }).waitFor({ timeout: 30000 });
  });
  await shot(o2.page, "8-all-tools");
  await o2.ctx.close();

  // Telugu, and the honest "not switched on" state before the database step is applied
  const te = await as(OWNER, "owner@shop33.test", "owner", { lang: "te", notOn: true });
  await step(te.page, "Telugu home", async () => {
    await te.page.goto(BASE + "/rx-desk", { waitUntil: "networkidle" });
    await te.page.getByText("అమ్మకాలు పెంచాలి").first().waitFor({ timeout: 30000 });
  });
  await shot(te.page, "9-owner-home-telugu");
  await step(te.page, "before the database step: says not switched on", async () => {
    await te.page.goto(BASE + "/rx-desk/tasks", { waitUntil: "networkidle" });
    await te.page.getByText("ఇంకా ప్రారంభించలేదు").first().waitFor({ timeout: 30000 });
  });
  await shot(te.page, "10-not-switched-on");
  await te.ctx.close();

  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
