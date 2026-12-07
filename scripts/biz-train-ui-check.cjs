// 🟩 BX AI Training Centre phone-screen check. The app runs locally; every Supabase request is answered here by a small
// stand-in that follows the same rules as 20261207112123_bz_app_owners and 20261207150000_bz_self_service (owner sees
// own business, private facts kept apart, platform owner sets up; owners register themselves, go live when ready,
// platform owner holds/removes). Nothing touches the live project and no AI is called.
// Run: npx vite dev --port 5185 &   then   node scripts/biz-train-ui-check.cjs <out-dir>   (needs playwright or PW=playwright-core + CHROME)
let pw;
try { pw = require("playwright"); } catch { pw = require(process.env.PW || "playwright-core"); }
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5185";
const REF = "fsftbvchnifshndssowe";
const OWNER = "11111111-1111-4111-8111-1111111111bc", ADMIN = "22222222-2222-4222-8222-2222222222bc", NEWBIE = "33333333-3333-4333-8333-3333333333bc";
const GO_LIVE = ["profile", "address", "hours", "contact", "services", "prices"];
const mkWord = (name) => { let w = name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16); if (w.length < 3) w = "biz" + w; while (db.biz.some((b) => b.word === w)) w = w.slice(0, 16) + Math.floor(100 + Math.random() * 900); return w; };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 86400;
const sessionFor = (id, email) => {
  const user = { id, aud: "authenticated", role: "authenticated", email, app_metadata: {}, user_metadata: {} };
  const token = `${b64({ alg: "HS256" })}.${b64({ sub: id, role: "authenticated", email, exp })}.x`;
  return { user, session: { access_token: token, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "r", user } };
};
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS" };
const db = { biz: [{ word: "demohotel", name: "Demo Hotel (test)", kind: "hotel", live: true, cap: 20, owners: [OWNER], facts: [], private: [] }] };

function rpc(uid, fn, a) {
  const mine = (w) => db.biz.find((b) => b.word === w && (b.owners.includes(uid) || uid === ADMIN));
  switch (fn) {
    case "is_platform_owner": return uid === ADMIN;
    case "am_i_tester": return false;
    case "bz_my_businesses": return db.biz.filter((b) => b.active !== false && (b.owners.includes(uid) || uid === ADMIN)).map(({ owners, by, self, active, ...b }) => b);
    case "bz_register": {
      const name = String(a.p_name || "").trim(); if (name.length < 2) return { ok: false, why: "bad_name" };
      if (uid !== ADMIN && db.biz.filter((b) => b.by === uid && b.active !== false).length >= 2) return { ok: false, why: "limit" };
      const word = mkWord(name);
      db.biz.push({ word, name, kind: a.p_kind, live: false, cap: 10, held: false, owners: [uid], by: uid, self: uid !== ADMIN, facts: [], private: [] });
      return { ok: true, word };
    }
    case "bz_owner_go_live": {
      const b = mine(a.p_word); if (!b) return { ok: false, why: "not_owner" }; if (b.held) return { ok: false, why: "held" };
      if (!GO_LIVE.every((k) => b.facts.some((f) => f.key === k)) || !b.private.some((p) => p.key === "escalation")) return { ok: false, why: "not_ready" };
      b.live = true; return { ok: true };
    }
    case "bz_owner_rename": { const b = mine(a.p_word); if (!b) return { ok: false, why: "not_owner" }; b.name = a.p_name; return { ok: true }; }
    case "bz_admin_remove": { if (uid !== ADMIN) return { ok: false, why: "not_allowed" }; const b = db.biz.find((x) => x.word === a.p_word); b.active = false; b.live = false; b.held = true; return { ok: true }; }
    case "bz_owner_save": {
      const b = mine(a.p_word); if (!b) return { ok: false, why: "not_owner" };
      if (a.p_topic === null) { b.private = b.private.filter((p) => p.key !== a.p_key).concat({ key: a.p_key, body: a.p_body }); return { ok: true, private: true }; }
      b.facts = b.facts.filter((f) => f.key !== a.p_key).concat({ key: a.p_key, topic: a.p_topic, body: a.p_body }); return { ok: true, id: 1 };
    }
    case "bz_owner_remove": { const b = mine(a.p_word); if (!b) return { ok: false, why: "not_owner" }; b.facts = b.facts.filter((f) => f.key !== a.p_key); b.private = b.private.filter((p) => p.key !== a.p_key); return { ok: true }; }
    case "bz_owner_live_off": { const b = mine(a.p_word); if (!b) return { ok: false, why: "not_owner" }; b.live = false; return { ok: true }; }
    case "bz_admin_list": return uid === ADMIN ? db.biz.filter((b) => b.active !== false).map((b) => ({ word: b.word, name: b.name, kind: b.kind, active: true, live: b.live, cap: b.cap, held: !!b.held, self: !!b.self,
      by: b.by === NEWBIE ? "new@example.test" : null, facts: b.facts.length, owners: b.owners.map((o) => (o === OWNER ? "owner@example.test" : o === NEWBIE ? "new@example.test" : o)), today: 0 })) : null;
    case "bz_admin_create": {
      if (uid !== ADMIN) return { ok: false, why: "not_allowed" };
      const word = a.p_word ? a.p_word : mkWord(a.p_name);
      if (db.biz.some((b) => b.word === word)) return { ok: false, why: "word_taken" };
      db.biz.push({ word, name: a.p_name, kind: a.p_kind, live: false, cap: 20, owners: [], facts: [], private: [] }); return { ok: true, word };
    }
    case "bz_admin_add_owner": { if (uid !== ADMIN) return { ok: false, why: "not_allowed" }; const b = db.biz.find((x) => x.word === a.p_word); if (a.p_email !== "owner@example.test") return { ok: false, why: "no_account" }; b.owners.push(OWNER); return { ok: true }; }
    case "bz_admin_set_live": { if (uid !== ADMIN) return { ok: false, why: "not_allowed" }; const b = db.biz.find((x) => x.word === a.p_word); b.live = a.p_on; b.held = !a.p_on; b.cap = a.p_cap; return { ok: true }; }
    default: return null;
  }
}

let pass = 0, fail = 0;
(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME });
  async function as(userId, email) {
    const { user, session } = sessionFor(userId, email);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.route(/supabase\.co/, async (route) => {
      const req = route.request(), u = new URL(req.url());
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: cors });
      if (u.pathname === "/auth/v1/user") return json(user);
      if (u.pathname.startsWith("/rest/v1/rpc/")) return json(rpc(userId, u.pathname.slice(13), JSON.parse(req.postData() || "{}")));
      return json([]);
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("  page error:", String(e).split("\n")[0]));
    await page.addInitScript(([k, v, u]) => { sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); localStorage.setItem(k, v); localStorage.setItem("rxf-lang", "te"); localStorage.setItem("rxf-voice-online", "no"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), userId]);
    return { page, ctx };
  }
  const step = async (page, name, fn) => { try { await fn(); pass++; console.log("PASS", name); } catch (e) { fail++; console.log("FAIL", name, String(e).split("\n")[0]); await page.screenshot({ path: `${OUT}/fail-${pass + fail}.png`, fullPage: true }); } };

  // Owner trains the hotel.
  const { page, ctx } = await as(OWNER, "owner@example.test");
  await step(page, "owner sees the business on the Training Centre home", async () => {
    await page.goto(`${BASE}/biz-exec`);
    await page.getByText("Demo Hotel (test)").waitFor({ timeout: 30000 });
    await page.getByText("📞 లైవ్ కాల్ ఆన్").waitFor();
  });
  await page.screenshot({ path: `${OUT}/train-1-home.png`, fullPage: true });
  await step(page, "Train opens with the first question (business name)", async () => {
    await page.getByRole("link", { name: /AI కి నేర్పండి/ }).click();
    await page.getByText("🤖 మీ వ్యాపారం పేరు, మీరు ఏం చేస్తారో చెప్పండి.").waitFor({ timeout: 15000 });
  });
  await step(page, "typed answer is shown for checking, then saved; next question appears", async () => {
    await page.getByPlaceholder("ఇక్కడ రాయండి లేదా చెప్పండి").fill("Demo Hotel, rooms and a function hall near the bus stand");
    await page.getByText("ఇది సరైనదేనా?").waitFor();
    await page.getByRole("button", { name: /సరే, సేవ్/ }).click();
    await page.getByText("🤖 మీ చిరునామా, గుర్తు (ల్యాండ్‌మార్క్) చెప్పండి.").waitFor({ timeout: 10000 });
  });
  await step(page, "private question is marked as never shown to customers", async () => {
    await page.getByRole("button", { name: "మార్చండి" }).nth(10).click(); // escalation (11th core question)
    await page.getByText("🔒 కస్టమర్లకు కనిపించదు").first().waitFor();
    await page.getByPlaceholder("ఇక్కడ రాయండి లేదా చెప్పండి").fill("Manager Ravi 90000 00000");
    await page.getByRole("button", { name: /సరే, సేవ్/ }).click();
    await page.getByText("సేవ్ అయింది").waitFor();
  });
  await step(page, "answers are stored apart: public fact vs private", async () => {
    const b = db.biz[0];
    if (!b.facts.some((f) => f.key === "profile" && f.topic === "service")) throw new Error("profile not public");
    if (!b.private.some((p) => p.key === "escalation") || b.facts.some((f) => f.key === "escalation")) throw new Error("escalation not private");
  });
  await page.screenshot({ path: `${OUT}/train-2-question.png`, fullPage: true });
  await step(page, "owner removes an answer", async () => {
    await page.getByRole("button", { name: "తీసేయండి" }).first().click();
    await page.waitForTimeout(800);
    if (db.biz[0].facts.some((f) => f.key === "profile")) throw new Error("not removed");
  });
  await step(page, "owner stops live calls", async () => {
    await page.goto(`${BASE}/biz-exec`);
    await page.getByRole("button", { name: "లైవ్ కాల్ ఆపండి" }).click();
    await page.getByText("లైవ్ కాల్ ఆఫ్").waitFor({ timeout: 10000 });
  });
  await step(page, "owner cannot open the setup page", async () => {
    await page.goto(`${BASE}/biz-exec/admin`);
    await page.getByText("ఇది ప్లాట్‌ఫామ్ యజమాని మాత్రమే చేయగలరు.").waitFor({ timeout: 15000 });
  });
  await ctx.close();

  // A new business owner registers and trains by themselves (self-service).
  const N = await as(NEWBIE, "new@example.test");
  await step(N.page, "new owner sees the register form at once", async () => {
    await N.page.goto(`${BASE}/biz-exec`);
    await N.page.getByText("మీ ఖాతాకు ఇంకా వ్యాపారం లేదు").waitFor({ timeout: 30000 });
    await N.page.getByLabel("వ్యాపారం పేరు").waitFor();
  });
  await N.page.screenshot({ path: `${OUT}/train-4-register.png`, fullPage: true });
  await step(N.page, "register a pharmacy → straight to the first question", async () => {
    await N.page.getByLabel("వ్యాపారం పేరు").fill("Surya Pharmacy");
    await N.page.getByRole("button", { name: "ఫార్మసీ" }).click();
    await N.page.getByRole("button", { name: "నమోదు చేయండి" }).click();
    await N.page.getByText("🤖 మీ వ్యాపారం పేరు, మీరు ఏం చేస్తారో చెప్పండి.").waitFor({ timeout: 15000 });
    const b = db.biz.find((x) => x.by === NEWBIE);
    if (!b || b.word !== "suryapharmacy" || b.kind !== "pharmacy" || b.cap !== 10 || b.live) throw new Error("bad registration " + JSON.stringify(b));
  });
  await step(N.page, "before training: no go-live button, only the 'answer first' note", async () => {
    await N.page.goto(`${BASE}/biz-exec`);
    await N.page.getByText("ముఖ్యమైన జవాబులు ఇచ్చాక లైవ్ కాల్ ఆన్ చేయవచ్చు.").waitFor({ timeout: 15000 });
    if (await N.page.getByRole("button", { name: /లైవ్ కాల్ ఆన్ చేయండి/ }).count()) throw new Error("go-live shown too early");
  });
  await step(N.page, "after the required answers, the owner switches live calls on", async () => {
    const b = db.biz.find((x) => x.by === NEWBIE);
    for (const k of [...GO_LIVE, "order_how"]) b.facts.push({ key: k, topic: "service", body: "answer " + k });
    b.private.push({ key: "escalation", body: "Owner 90000" });
    await N.page.reload();
    await N.page.getByRole("button", { name: /లైవ్ కాల్ ఆన్ చేయండి/ }).click();
    await N.page.getByText("లైవ్ కాల్ ఆన్ అయింది").waitFor({ timeout: 10000 });
    if (!b.live) throw new Error("not live");
  });
  await N.page.screenshot({ path: `${OUT}/train-5-live.png`, fullPage: true });
  await step(N.page, "owner renames the business", async () => {
    await N.page.getByRole("button", { name: /పేరు మార్చండి/ }).click();
    await N.page.getByRole("textbox", { name: "వ్యాపారం పేరు" }).fill("Surya Pharmacy Karimnagar");
    await N.page.getByRole("button", { name: "పేరు సేవ్" }).click();
    await N.page.getByRole("heading", { name: "Surya Pharmacy Karimnagar" }).waitFor({ timeout: 10000 });
  });

  // Platform owner watches: new badge, typed link word, hold, remove.
  const A = await as(ADMIN, "platform@example.test");
  await step(A.page, "admin: link word follows the name typed letter by letter", async () => {
    await A.page.goto(`${BASE}/biz-exec/admin`);
    await A.page.getByLabel("వ్యాపారం పేరు").pressSequentially("Demo College", { delay: 20 });
    if ((await A.page.getByLabel(/లింక్ పదం/).inputValue()) !== "democollege") throw new Error("word did not follow the name");
  });
  await step(A.page, "platform owner creates a business, links the owner, switches live calls on", async () => {
    await A.page.getByLabel("వ్యాపారం రకం").selectOption("education");
    await A.page.getByRole("button", { name: /సృష్టించండి/ }).click();
    await A.page.getByText("/talk/democollege").first().waitFor({ timeout: 10000 });
    const card = A.page.locator("section", { hasText: "/talk/democollege" });
    await card.getByLabel("యజమాని ఇమెయిల్").fill("owner@example.test");
    await card.getByRole("button", { name: "జోడించు" }).click();
    await card.getByText("owner@example.test").waitFor({ timeout: 10000 });
    await card.getByRole("button", { name: /లైవ్ కాల్ ఆన్/ }).click();
    await card.getByText("📞 ON").waitFor({ timeout: 10000 });
  });
  await step(A.page, "self-registered business shows the 🆕 badge and who registered it", async () => {
    const card = A.page.locator("section", { hasText: "/talk/suryapharmacy" });
    await card.getByText("🆕 స్వయం").waitFor({ timeout: 10000 });
    await card.getByText("new@example.test").first().waitFor();
  });
  await step(A.page, "platform owner holds it; the owner then sees 'paused'", async () => {
    const card = A.page.locator("section", { hasText: "/talk/suryapharmacy" });
    await card.getByRole("button", { name: /ఆపు \(హోల్డ్\)/ }).click();
    await card.getByText("⏸️ HELD").waitFor({ timeout: 10000 });
    await N.page.reload();
    await N.page.getByText("⏸️ Fingertip టీమ్ ఆపింది").waitFor({ timeout: 15000 });
    if (await N.page.getByRole("button", { name: /లైవ్ కాల్ ఆన్ చేయండి/ }).count()) throw new Error("held business offers go-live");
  });
  await A.page.screenshot({ path: `${OUT}/train-3-admin.png`, fullPage: true });
  await step(A.page, "remove asks twice, then the business leaves the list", async () => {
    const card = A.page.locator("section", { hasText: "/talk/democollege" });
    await card.getByRole("button", { name: /వ్యాపారం తీసేయి/ }).click();
    await card.getByRole("button", { name: "మళ్లీ నొక్కితే తీసేస్తుంది" }).click();
    await A.page.getByText("/talk/democollege").waitFor({ state: "detached", timeout: 10000 });
  });
  await A.ctx.close();
  await N.ctx.close();
  await browser.close();
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
