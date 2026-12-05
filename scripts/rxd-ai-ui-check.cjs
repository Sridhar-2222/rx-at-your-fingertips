// Rx Desk AI phone-screen check (job card 5 Dec 2026). The app runs locally; every Supabase request is answered here by a
// small stand-in (same rules as src/lib/rxd-ai.ts), and /api/drug-science returns a canned answer, so the screens, buttons
// and flows are exercised WITHOUT touching the live project or calling any AI. Database rules are tested separately by
// supabase/tests/99zzc_rxd_shop_ai.sql. Run: npx vite dev --port 5181 &  then  node scripts/rxd-ai-ui-check.cjs <out-dir>
const { chromium } = require("playwright");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5181";
const REF = "fsftbvchnifshndssowe";
const SHOP = "33333333-3333-4333-8333-333333333333";
const OWNER = "11111111-1111-4111-8111-111111111111", RAVI = "22222222-2222-4222-8222-222222222222";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 86400;
const sessionFor = (id, email) => {
  const user = { id, aud: "authenticated", role: "authenticated", email, app_metadata: {}, user_metadata: {} };
  const token = `${b64({ alg: "HS256" })}.${b64({ sub: id, role: "authenticated", email, exp })}.x`;
  return { user, session: { access_token: token, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "r", user } };
};
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS", "access-control-expose-headers": "content-range" };
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const weekday = new Date(Date.now() + 5.5 * 3600e3).getUTCDay();
const key = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name)).map((i) => (i.strength != null ? `${i.name} ${i.strength} ${i.unit}` : i.name)).join(" + ");
const PCM = [{ name: "paracetamol", strength: 650, unit: "mg" }];

const db = {
  stock: [
    { id: "e1", product_name: "Dolo 650", quantity: 40, mrp: 32, batch: "D1", expiry_date: "2027-06-30", bin: "A3", verified_at: "2026-12-01" },
    { id: "e2", product_name: "Calpol 650", quantity: 12, mrp: 30, batch: "C1", expiry_date: "2027-03-31", bin: "B1", verified_at: "2026-12-01" },
    { id: "e3", product_name: "Old Syrup", quantity: 2, mrp: null, batch: null, expiry_date: "2026-01-31", bin: null, verified_at: null },
  ],
  products: [
    { id: "aaaaaaaa-0000-4000-8000-000000000001", stock_entry_id: "e1", product_name: "Dolo 650", manufacturer: "Micro Labs", form: "tablet", route: "oral", release: "ir", ingredients: PCM, composition_key: key(PCM), purchase_price_paise: 2400, mrp_paise: 3200, rack: "A3", distributor: "Sri Pharma", source: "manual", composition_verified: true, verified_at: "2026-12-01" },
    { id: "aaaaaaaa-0000-4000-8000-000000000002", stock_entry_id: "e2", product_name: "Calpol 650", manufacturer: "GSK", form: "tablet", route: "oral", release: "ir", ingredients: PCM, composition_key: key(PCM), purchase_price_paise: null, mrp_paise: 3000, rack: "B1", distributor: null, source: "manual", composition_verified: true, verified_at: "2026-12-01" },
  ],
  rules: [{ id: "r1", kind: "weekly_check", text: "Check expiry today", params: { weekday, what: "expiry" }, active: true, created_at: "2026-12-01T00:00:00Z", revoked_at: null }],
  questions: [], requests: [],
  patients: [{ id: "pppppppp-0000-4000-8000-000000000001", name: "Ramaiah", phone: "9000000001", age: 64, consent_at: "2026-11-01T00:00:00Z" }],
  purchases: [{ id: "pp1", patient_id: "pppppppp-0000-4000-8000-000000000001", product_name: "Dolo 650", qty: 2, unit: "strip", sold_on: "2026-06-03", note: null, stock_entry_id: "e1", rxd_product_id: null }],
  movements: [{ entry_id: "e1", kind: "sale", qty: -30, rate: 32, party: null, moved_on: today }, { entry_id: "e1", kind: "purchase", qty: 50, rate: 24, party: "Sri Pharma", moved_on: "2026-11-20" }],
  features: ["shop_ai", "drug_science", "i_want", "composition_finder", "purchase_check", "patient_memory", "owner_rules"],
};
let n = 100;
const uid = () => `aaaaaaaa-0000-4000-8000-${String(++n).padStart(12, "0")}`;
function rpc(me, name, a) {
  switch (name) {
    case "rxd_my_features": return db.features.map((k) => ({ key: k, version: 1 }));
    case "rxd_save_product": {
      const p = a.p || {};
      if (a.p_id) { const r = db.products.find((x) => x.id === a.p_id); Object.assign(r, p); if (p.ingredients) { r.composition_key = key(p.ingredients); r.composition_verified = false; } return r.id; }
      const id = uid();
      db.products.push({ id, composition_verified: false, ingredients: [], composition_key: "", form: null, route: null, release: null, rack: null, mrp_paise: null, ...p, composition_key: key(p.ingredients || []) });
      return id;
    }
    case "rxd_verify_product": { const r = db.products.find((x) => x.id === a.p_id); r.composition_verified = true; return "ok"; }
    case "rxd_save_rule": { const id = a.p_id || uid(); db.rules.unshift({ id, kind: a.p_kind, text: a.p_text, params: a.p_params, active: true, created_at: new Date().toISOString(), revoked_at: null }); return id; }
    case "rxd_revoke_rule": { const r = db.rules.find((x) => x.id === a.p_id); r.active = false; r.revoked_at = new Date().toISOString(); return "ok"; }
    case "rxd_ask_owner": db.questions.unshift({ id: uid(), text: a.p_text, status: "open", answer: null, created_at: new Date().toISOString(), asked_by: me }); return "ok";
    case "rxd_answer_question": { const q = db.questions.find((x) => x.id === a.p_id); q.status = "answered"; q.answer = a.p_answer; return "ok"; }
    case "rxd_request_feature": db.requests.unshift({ id: uid(), business_id: SHOP, text: a.p_text, lang: a.p_lang, status: "received", existing_matches: a.p_matches, problem: null, spec: null, team_note: null, feature_key: null, history: [], rating: null, feedback: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }); return "ok";
    case "rxd_add_patient_purchase": db.purchases.unshift({ id: uid(), patient_id: a.p_patient, product_name: a.p_product, qty: a.p_qty, unit: a.p_unit, sold_on: a.p_sold_on, note: null, stock_entry_id: a.p_entry, rxd_product_id: null }); return "ok";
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
    await ctx.route(/\/api\/drug-science/, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, answer: {
      topic: "mechanism", summary: "Metformin lowers glucose mainly by reducing liver glucose output (stand-in answer for the screen check).", points: ["Biguanide class", "Take with food to reduce stomach upset"],
      certainty: "general", sources: ["nfi", "label"], caution: "" } }) }));
    await ctx.route(/supabase\.co/, async (route) => {
      const req = route.request(), u = new URL(req.url()), h = req.headers();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const json = (body, status = 200, extra = {}) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: { ...cors, ...extra } });
      const all = (rows) => json(rows, 200, { "content-range": rows.length ? `0-${rows.length - 1}/${rows.length}` : "*/0" });
      const one = /vnd\.pgrst\.object/.test(h["accept"] || "");
      const p = u.pathname;
      if (p === "/auth/v1/user") return json(user);
      if (p === "/rest/v1/profiles") return json(one ? { email, full_name: "Test", phone: null, account_type: "chemist" } : [{ account_type: "chemist" }]);
      if (p === "/rest/v1/business_members") return json([{ business_id: SHOP, role, businesses: { legal_name: "Shop 33 (test)", kind: "chemist" } }]);
      if (opts.notOn && /rxd_/.test(p)) return json({ code: "PGRST202", message: "Could not find the function public.rxd_my_features" }, 404);
      if (p === "/rest/v1/shop_stock_entries") {
        if (req.method() === "POST") { const b = JSON.parse(req.postData() || "{}"); const row = { id: `e${db.stock.length + 1}`, verified_at: null, ...b }; db.stock.push(row); return json(one ? { id: row.id } : [{ id: row.id }], 201); }
        return all(db.stock);
      }
      if (p === "/rest/v1/rxd_products") return all(db.products);
      if (p === "/rest/v1/rxd_owner_rules") return json(db.rules);
      if (p === "/rest/v1/rxd_questions") return json(role === "staff" ? db.questions.filter((q) => q.asked_by === userId) : db.questions);
      if (p === "/rest/v1/rxd_feature_requests") return json(db.requests);
      if (p === "/rest/v1/rxd_composition_library") return json([]);
      if (p === "/rest/v1/patient_register") return json(db.patients);
      if (p === "/rest/v1/rxd_patient_purchases") return json(db.purchases);
      if (p === "/rest/v1/rxd_tasks") return json([]);
      if (p === "/rest/v1/stock_movements") { const kind = u.searchParams.get("kind")?.replace("eq.", ""); return json(db.movements.filter((m) => !kind || m.kind === kind)); }
      if (p === "/rest/v1/order_items") return json([]);
      if (p === "/rest/v1/shortage_items") return json([], 200, { "content-range": "*/0" });
      if (p.startsWith("/rest/v1/rpc/")) {
        try { return json(rpc(userId, p.slice("/rest/v1/rpc/".length), JSON.parse(req.postData() || "{}"))); }
        catch (e) { return json({ code: "P0001", message: String(e) }, 400); }
      }
      return json(one ? null : []);
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("  page error:", String(e).split("\n")[0]));
    await page.addInitScript(([k, v, lang, u]) => { sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); localStorage.setItem(k, v); localStorage.setItem("rxf-lang", lang); localStorage.setItem("rxf-voice-online", "no"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), opts.lang || "en", userId]);
    return { page, ctx };
  }
  const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  const step = async (page, name, fn) => { try { await fn(); pass++; console.log("OK  ", name); } catch (e) { fail++; console.log("FAIL", name, String(e).split("\n")[0]); await shot(page, `fail-${pass + fail}`); } };
  const typeIn = async (page, text, label = "Or type here") => { const f = page.getByPlaceholder(label).first(); await f.fill(text); await f.press("Enter"); };

  const o = await as(OWNER, "owner@shop33.test", "owner");
  const P = o.page;
  await step(P, "owner home: three AI doors", async () => {
    await P.goto(BASE + "/rx-desk", { waitUntil: "networkidle" });
    await P.getByRole("link", { name: /My Shop Intelligence/ }).waitFor({ timeout: 30000 });
    await P.getByRole("link", { name: /Scientific Intelligence/ }).waitFor();
    await P.getByText("Need a new facility for your shop? Tell us.").waitFor();
  });
  await shot(P, "1-owner-home-doors");
  await step(P, "ask: rack from saved records", async () => {
    await P.getByRole("link", { name: /My Shop Intelligence/ }).click();
    await P.getByText("Ask about your shop").waitFor({ timeout: 15000 });
    await typeIn(P, "where is dolo 650");
    await P.getByText("Dolo 650: rack A3.").waitFor({ timeout: 10000 });
  });
  await step(P, "ask: missing fact said to be missing", async () => {
    await typeIn(P, "old syrup price");
    await P.getByText("Old Syrup: MRP not recorded yet.").waitFor({ timeout: 10000 });
  });
  await shot(P, "2-ask");
  await step(P, "bring in: one spoken product → check → save", async () => {
    await P.getByRole("tab", { name: "Bring my shop in" }).click();
    await typeIn(P, "Pan 40 5 strips rack B2 MRP 155");
    await P.getByText("Check and save").waitFor();
    await P.getByRole("button", { name: "Save", exact: true }).click();
    await P.getByText(/Saved ✓ Pan 40/).waitFor({ timeout: 10000 });
  });
  await step(P, "bring in: pasted list → read → add all", async () => {
    await P.getByPlaceholder(/Or paste a list/).fill("Azee 500 | 6 | 95 | AZ1 | 08/27 | C2 | Azithromycin 500 mg\nShelcal | 10 | 120 | ? | ? | ? | ?");
    await P.getByRole("button", { name: "Read the list" }).click();
    await P.getByText("azithromycin 500 mg (to be verified)").waitFor();
    await P.getByRole("button", { name: /Add all \(2\)/ }).click();
    await P.getByText("Added 2").waitFor({ timeout: 10000 });
  });
  await shot(P, "3-bring-in");
  await step(P, "AI noticed: rule due today, expired stock, missing data", async () => {
    await P.getByRole("tab", { name: "AI noticed" }).click();
    await P.getByText("Today: Check expiry today").waitFor({ timeout: 15000 });
    await P.getByText(/past expiry and still counted/).waitFor();
    await P.getByText(/have no MRP recorded/).waitFor();
  });
  await shot(P, "4-ai-noticed");
  await step(P, "composition finder: Calpol for Dolo, with the regulatory note", async () => {
    await P.goto(BASE + "/rx-desk/products", { waitUntil: "networkidle" });
    await P.getByRole("button", { name: /Dolo 650/ }).first().click();
    await P.getByText("Same composition in your shop").waitFor({ timeout: 10000 });
    await P.getByText(/stock 12 · MRP ₹30 · rack B1/).waitFor();
    await P.getByText(/not permission to change a prescription/).waitFor();
  });
  await shot(P, "5-composition-finder");
  await step(P, "product library: unverified composition waits for the tick", async () => {
    await P.goto(BASE + "/rx-desk/products", { waitUntil: "networkidle" });
    await P.getByRole("button", { name: /Azee 500/ }).first().click();
    await P.getByText(/I checked this composition/).waitFor({ timeout: 10000 });
    await P.getByRole("checkbox").check();
    await P.getByRole("button", { name: /Verify \(owner/ }).click();
    await P.getByText(/Same ingredients, strength, form/).waitFor({ timeout: 10000 });
  });
  await step(P, "check before buying: reasons from records, unknowns listed", async () => {
    await P.goto(BASE + "/rx-desk/buy-check", { waitUntil: "networkidle" });
    await typeIn(P, "Dolo 650");
    await P.getByText(/Last bought \d+ day\(s\) ago: 50 at ₹24 from Sri Pharma/).waitFor({ timeout: 15000 });
    await P.getByText(/Same verified composition already in stock: Calpol 650/).waitFor();
    await P.getByText("No warning found — your decision").waitFor();
  });
  await shot(P, "6-buy-check");
  await step(P, "standing instruction: spoken → understood → saved", async () => {
    await P.goto(BASE + "/rx-desk/rules", { waitUntil: "networkidle" });
    await typeIn(P, "Inform me before purchases above 5000 rupees");
    await P.getByText("I understood:").waitFor({ timeout: 10000 });
    await P.getByRole("button", { name: "Save", exact: true }).click();
    await P.getByText("Tell me above an amount: ₹5000").waitFor({ timeout: 10000 });
  });
  await shot(P, "7-rules");
  await step(P, "patient memory: history, months ago, availability now", async () => {
    await P.goto(BASE + "/rx-desk/patients", { waitUntil: "networkidle" });
    await P.getByRole("button", { name: /Ramaiah/ }).click();
    await P.getByText(/Last purchase/).waitFor({ timeout: 10000 });
    await P.getByText(/month\(s\) ago/).waitFor();
    await P.getByText("in stock 40").waitFor();
    await P.getByText(/not a prescription/).waitFor();
  });
  await shot(P, "8-patient-memory");
  await step(P, "science: AI answer marked not verified, fixed sources", async () => {
    await P.goto(BASE + "/rx-desk/science", { waitUntil: "networkidle" });
    await P.getByRole("button", { name: "How does metformin work?" }).click();
    await P.getByText("AI reference answer").waitFor({ timeout: 10000 });
    await P.getByText("not verified", { exact: true }).waitFor();
    await P.getByRole("link", { name: "National Formulary of India (IPC)" }).waitFor();
  });
  await shot(P, "9-science");
  await step(P, "నాకు కావాలి: existing screens first, then the request with steps", async () => {
    await P.goto(BASE + "/rx-desk/i-want", { waitUntil: "networkidle" });
    await P.getByPlaceholder("Or type here").fill("Every Monday show me my credit customers and dues");
    await P.getByRole("button", { name: "→" }).click();
    await P.getByText(/may already do it/).waitFor({ timeout: 10000 });
    await P.getByRole("button", { name: /send my request/i }).click();
    await P.getByText("Request received ✓ — follow it below.").waitFor({ timeout: 10000 });
    await P.getByText("Problem understood").first().waitFor();
  });
  await shot(P, "10-i-want");

  const s = await as(RAVI, "ravi@shop33.test", "staff");
  await step(s.page, "staff home: doors; ask; escalate to owner", async () => {
    await s.page.goto(BASE + "/rx-desk", { waitUntil: "networkidle" });
    await s.page.getByRole("link", { name: /My Shop Intelligence/ }).click();
    await typeIn(s.page, "zifi 200 price");
    await s.page.getByText(/not in your stock records/).waitFor({ timeout: 10000 });
    await s.page.getByRole("button", { name: /Ask the owner/ }).click();
    await s.page.getByText("Sent to the owner ✓").waitFor({ timeout: 10000 });
  });
  await shot(s.page, "11-staff-ask");
  await step(P, "owner answers the staff question", async () => {
    await P.goto(BASE + "/rx-desk/shop-ai?tab=questions", { waitUntil: "networkidle" });
    await P.getByPlaceholder("Your answer").fill("Order 1 box from Sri Pharma");
    await P.getByPlaceholder("Your answer").press("Enter");
    await P.getByText("↳ Order 1 box from Sri Pharma").waitFor({ timeout: 10000 });
  });

  const te = await as(OWNER, "owner@shop33.test", "owner", { lang: "te" });
  await step(te.page, "Telugu home shows నా షాప్ AI, ఔషధ విజ్ఞానం, నాకు కావాలి", async () => {
    await te.page.goto(BASE + "/rx-desk", { waitUntil: "networkidle" });
    await te.page.getByRole("link", { name: /నా షాప్ AI/ }).waitFor({ timeout: 30000 });
    await te.page.getByRole("link", { name: /ఔషధ విజ్ఞానం/ }).waitFor();
    await te.page.getByText("మీ షాప్‌కు కొత్త సదుపాయం కావాలా? మాకు చెప్పండి.").waitFor();
  });
  await shot(te.page, "12-telugu-home");
  const off = await as(OWNER, "owner@shop33.test", "owner", { notOn: true });
  await step(off.page, "before the database step: honest 'not switched on yet'", async () => {
    await off.page.goto(BASE + "/rx-desk/shop-ai", { waitUntil: "networkidle" });
    await off.page.getByText(/Not switched on yet for this shop/).waitFor({ timeout: 30000 });
  });
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
