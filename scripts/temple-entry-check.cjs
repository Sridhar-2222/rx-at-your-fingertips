// Temple entry route/redirect browser check (supervisor round #2, 8 Dec 2026). The app runs locally; every temple_*
// RPC is answered by a stand-in here, so NO live project, no WhatsApp and no real phone is involved. This is a
// SIMULATION (Chromium, Pixel 7 profile), not a real Android/WhatsApp test.
// Run: npx vite dev --port 5182 &  then  node scripts/temple-entry-check.cjs <out-dir>
const { chromium, devices } = require("playwright");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5182";
const KEY = "a".repeat(64), CODE = "0123456789abcdef01234567";
const T1 = "123e4567-e89b-42d3-a456-426614174000", T2 = "223e4567-e89b-42d3-a456-426614174000";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,OPTIONS" };
const temples = [{ id: T1, name: "Sri Rama Temple", town: "Karimnagar" }, { id: T2, name: "Hanuman Temple", town: "Warangal" }];
const pub = (id) => ({ temple: { id, name: temples.find((t) => t.id === id)?.name || "Sri Rama Temple" }, sevas: [], live: [], media: [],
  posts: [{ id: "p1", kind: "special", sub: null, title: `Event of ${temples.find((t) => t.id === id)?.name || "Sri Rama Temple"}`, body: null, place: "Main hall", starts_at: new Date(Date.now() + 3 * 864e5).toISOString(), temple: id, temple_name: temples.find((t) => t.id === id)?.name || "Sri Rama Temple", going: 0 }] });
let claimOk = true;
const answer = (fn, b) => {
  if (fn === "temple_web_browse") return { temples, live: [], poojas: [] };
  if (fn === "temple_space_public") return pub(b.p_temple || T1);
  if (fn === "temple_web_claim") { if (!claimOk) return { __error: "bad_code" }; return { token: KEY, name: "Devotee" }; }
  if (fn === "temple_space_do") return b.p_op === "me" ? { name: "Devotee", admin: [], joined: [] } : null;
  if (fn === "temple_space_since") return null;
  return null;
};
(async () => {
  const browser = await chromium.launch();
  const results = [];
  const ok = (name, cond, extra = "") => { results.push({ name, cond }); console.log(`${cond ? "PASS" : "FAIL"} ${name} ${extra}`); if (!cond) process.exitCode = 1; };
  async function fresh(opts = {}) {
    const ctx = await browser.newContext({ ...devices["Pixel 7"] });
    const page = await ctx.newPage();
    const errs = [], nav = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("framenavigated", (f) => { if (f === page.mainFrame()) nav.push(f.url()); });
    if (opts.key) await page.addInitScript((k) => { try { if (!localStorage.getItem("__seen")) { localStorage.setItem("rxf-temple-key", k); localStorage.setItem("__seen", "1"); } } catch {} }, opts.key);
    await page.route(/supabase\.co\/rest\/v1\/rpc\/(temple_[a-z_]+)/, async (route) => {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const fn = route.request().url().match(/rpc\/(temple_[a-z_]+)/)[1];
      const r = answer(fn, JSON.parse(route.request().postData() || "{}"));
      if (r && r.__error) return route.fulfill({ status: 400, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify({ message: r.__error }) });
      return route.fulfill({ status: 200, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(r) });
    });
    return { ctx, page, errs, nav };
  }
  const settle = async (page) => { await page.waitForLoadState("networkidle"); await page.waitForTimeout(400); };
  const path = (page) => { const u = new URL(page.url()); return u.pathname + u.search; };
  const matrix = [];
  const row = (entry, expect, actual) => matrix.push({ entry, expect, actual });

  // --- W1: legacy forwards (new user, no key)
  for (const [entry, want] of [["/temple?p=1", "/temple/space"], ["/temple?tab=nitya", "/temple/space"], ["/temple", "/temple/space"]]) {
    const s = await fresh(); await s.page.goto(BASE + entry); await settle(s.page);
    const p = new URL(s.page.url()).pathname;
    ok(`W1 ${entry} -> ${want}`, p === want && s.errs.length === 0, path(s.page)); row(entry + " (new user)", want, path(s.page));
    await s.ctx.close();
  }
  // legacy=1 and event/store links stay
  for (const entry of ["/temple?legacy=1", "/temple?e=ABC123", "/temple?tab=store", `/temple?t=${T1}`]) {
    const s = await fresh(); await s.page.goto(BASE + entry); await settle(s.page);
    ok(`W1 ${entry} stays on /temple`, new URL(s.page.url()).pathname === "/temple", path(s.page)); row(entry, "/temple (stays)", path(s.page));
    await s.ctx.close();
  }
  // --- pujari with saved key: lands on pujari view, key kept
  { const s = await fresh({ key: KEY }); await s.page.goto(BASE + "/temple?p=1"); await settle(s.page);
    ok("W1 saved key + /temple?p=1 -> pujari view, key kept", /\/temple\/space\?v=pujari/.test(path(s.page)) && (await s.page.evaluate(() => localStorage.getItem("rxf-temple-key"))) === KEY, path(s.page));
    row("/temple?p=1 (returning user)", "/temple/space?v=pujari", path(s.page)); await s.ctx.close(); }
  // --- W2: expired code must keep saved key
  { claimOk = false; const s = await fresh({ key: KEY }); await s.page.goto(`${BASE}/temple/space?c=${CODE}`); await settle(s.page);
    ok("W2 expired code keeps the saved key", (await s.page.evaluate(() => localStorage.getItem("rxf-temple-key"))) === KEY && !/c=/.test(path(s.page)), path(s.page));
    row("expired ?c= with saved key", "key kept, c removed", path(s.page)); await s.ctx.close();
    const n = await fresh(); await n.page.goto(`${BASE}/temple/space?c=${CODE}`); await settle(n.page);
    ok("W2 expired code, no key -> clear message", await n.page.getByText("లింక్ గడువు ముగిసింది").first().isVisible(), path(n.page));
    await n.ctx.close(); claimOk = true; }
  // --- W3: ?t= kept, Back keeps it, reload keeps it
  { const s = await fresh({ key: KEY }); await s.page.goto(`${BASE}/temple/space?t=${T2}`); await settle(s.page);
    await s.page.getByTestId("door-gudi").click(); await settle(s.page);
    ok("W3 ?t= survives opening a door", path(s.page).includes(`t=${T2}`) && path(s.page).includes("v=gudi"), path(s.page));
    await s.page.reload(); await settle(s.page);
    ok("W3 reload keeps temple + view", path(s.page).includes(`t=${T2}`) && path(s.page).includes("v=gudi"), path(s.page));
    await s.page.goBack(); await settle(s.page);
    ok("W3 Back returns to home with the same temple", new URL(s.page.url()).pathname === "/temple/space" && path(s.page).includes(`t=${T2}`), path(s.page));
    row(`/temple/space?t=<id> → door → reload → back`, "temple kept", path(s.page)); await s.ctx.close(); }
  // --- W3: sign-in code claimed after leaving for WhatsApp resumes the screen
  { const s = await fresh(); await s.page.goto(`${BASE}/temple/space?t=${T2}&v=live`); await settle(s.page);
    await s.page.evaluate(() => { /* simulate tapping the WhatsApp link: only the saved place matters */ });
    // protected action opens the sign-in box
    await s.page.goto(`${BASE}/temple/space?t=${T2}`); await settle(s.page);
    ok("W4 Home shows a sign-in button, not the full sign-in box", (await s.page.getByTestId("home-sign-in").isVisible()) && (await s.page.getByTestId("signin-whatsapp").count()) === 0);
    await s.page.getByTestId("home-sign-in").click();
    ok("W4 sign-in box opens only after a tap", await s.page.getByTestId("signin-whatsapp").isVisible());
    await s.page.evaluate(() => window.open = () => null);
    await s.page.getByTestId("door-gudi").click(); await s.page.getByTestId("signin-whatsapp").first().evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()));
    await s.page.getByTestId("signin-whatsapp").first().click();
    const saved = await s.page.evaluate(() => localStorage.getItem("rxf-temple-next"));
    ok("W3 place saved before WhatsApp", !!saved && saved.includes("gudi") && saved.includes(T2), saved || "");
    await s.page.goto(`${BASE}/temple/space?c=${CODE}`); await settle(s.page);
    ok("W3 after sign-in code the person lands back on the same screen + temple", path(s.page).includes("v=gudi") && path(s.page).includes(`t=${T2}`) && !/c=/.test(path(s.page)), path(s.page));
    row("sign-in → WhatsApp → ?c= return", "back on /temple/space?t=…&v=gudi", path(s.page)); await s.ctx.close(); }
  // --- W4: home order and special events
  { const s = await fresh(); await s.page.goto(`${BASE}/temple/space`); await settle(s.page);
    const ids = await s.page.$$eval('[data-testid^="door-"]', (els) => els.map((e) => e.getAttribute("data-testid")));
    ok("D1 Pujari and devotee (gudi) doors side by side, Pujari not first", ids[0] !== "door-pujari" && ids.indexOf("door-pujari") >= 0, ids.join(","));
    const side = await s.page.evaluate(() => { const a = document.querySelector('[data-testid="door-pujari"]').getBoundingClientRect(), b = document.querySelector('[data-testid="door-gudi"]').getBoundingClientRect(); return Math.abs(a.top - b.top) < 4 && Math.abs(a.width - b.width) < 4 && Math.abs(a.height - b.height) < 4; });
    ok("D1 same row, same size", side);
    const y = await s.page.evaluate(() => { const d = document.querySelector('[data-testid="door-gudi"]').getBoundingClientRect().top, e = document.querySelector('[data-testid="home-special"]').getBoundingClientRect().top; return e > d; });
    ok("W4 Special Events block sits after the doors", y);
    ok("W4 Special Events shows the upcoming event", await s.page.getByText("Event of Sri Rama Temple").first().isVisible());
    await s.page.screenshot({ path: `${OUT}/temple-home.png`, fullPage: true }); await s.ctx.close(); }
  // --- W5: no automatic jump to WhatsApp in any entry
  for (const entry of ["/temple/space", "/temple?p=1", "/temple", `/temple/space?c=${CODE}`, `/temple/space?t=${T1}&v=live`]) {
    const s = await fresh(); await s.page.goto(BASE + entry); await settle(s.page); await s.page.waitForTimeout(1500);
    const bad = s.nav.filter((u) => /wa\.me|whatsapp\.com/.test(u));
    ok(`W5 ${entry} never navigates to WhatsApp`, bad.length === 0, bad.join(",")); await s.ctx.close();
  }
  // --- D2 (supervisor #n): explicit selection among several temples, reload, back; zero temples vs no selection
  { const s = await fresh(); await s.page.goto(`${BASE}/temple/space?v=special`); await settle(s.page);
    const sel = s.page.locator("select").first();
    ok("D2 two temples: chooser is shown on a temple screen", (await sel.count()) === 1);
    await sel.selectOption(T2); await settle(s.page);
    const stored = await s.page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /pick|temple/i.test(k) && k !== "rxf-temple-key")));
    ok("D2 explicit selection of the 2nd temple is kept on the phone", stored.includes(T2), stored.slice(0, 200));
    ok("D2 select shows the chosen temple", (await sel.inputValue()) === T2, await sel.inputValue());
    await s.page.reload(); await settle(s.page);
    ok("D2 reload keeps the chosen temple", (await s.page.locator("select").first().inputValue()) === T2, path(s.page));
    await s.page.goto(`${BASE}/temple/space`); await settle(s.page);
    ok("D2 home after choosing shows the events box (not the choose button)", (await s.page.getByTestId("home-choose-temple").count()) === 0);
    await s.page.getByTestId("door-gudi").click(); await settle(s.page);
    ok("D2 door keeps chosen temple in the address", path(s.page).includes(`t=${T2}`), path(s.page));
    await s.page.goBack(); await settle(s.page);
    ok("D2 back to home keeps the chosen temple", new URL(s.page.url()).pathname === "/temple/space", path(s.page));
    await s.ctx.close(); }
  { const saved = temples.splice(0); const s = await fresh(); await s.page.goto(`${BASE}/temple/space`); await settle(s.page);
    ok("D2 zero temples: choose button shown", (await s.page.getByTestId("home-choose-temple").count()) === 1);
    await s.page.getByTestId("home-choose-temple").click(); await settle(s.page);
    ok("D2 zero temples: button opens the Temples view", path(s.page).includes("v=temples"), path(s.page));
    await s.ctx.close(); temples.push(...saved); }

  // --- D2 events per temple (distinct fixtures): auto vs explicit selection, reload/back, zero/one/multiple
  { const s = await fresh(); await s.page.goto(`${BASE}/temple/space`); await settle(s.page);
    const pick0 = await s.page.evaluate(() => localStorage.getItem("rxf-temple-pick"));
    ok("D2e multiple temples, nothing chosen: AUTO-selected first temple's events shown, nothing stored as explicit", (await s.page.getByText("Event of Sri Rama Temple").count()) > 0 && !pick0, `stored=${pick0}`);
    await s.page.goto(`${BASE}/temple/space?v=special`); await settle(s.page);
    await s.page.locator("select").first().selectOption(T2); await settle(s.page);
    ok("D2e EXPLICIT selection stored", (await s.page.evaluate(() => localStorage.getItem("rxf-temple-pick"))) === T2);
    await s.page.goto(`${BASE}/temple/space`); await settle(s.page);
    ok("D2e home shows the selected temple's events, not the first's", (await s.page.getByText("Event of Hanuman Temple").count()) > 0 && (await s.page.getByText("Event of Sri Rama Temple").count()) === 0);
    await s.page.reload(); await settle(s.page);
    ok("D2e reload keeps the selected temple's events", (await s.page.getByText("Event of Hanuman Temple").count()) > 0);
    await s.page.getByTestId("door-gudi").click(); await settle(s.page); await s.page.goBack(); await settle(s.page);
    ok("D2e back keeps the selected temple's events", (await s.page.getByText("Event of Hanuman Temple").count()) > 0);
    await s.ctx.close(); }
  { const saved = temples.splice(1); const s = await fresh(); await s.page.goto(`${BASE}/temple/space`); await settle(s.page);
    ok("D2e one temple: its events shown, no choose button, no chooser needed", (await s.page.getByText("Event of Sri Rama Temple").count()) > 0 && (await s.page.getByTestId("home-choose-temple").count()) === 0);
    await s.page.goto(`${BASE}/temple/space?v=special`); await settle(s.page);
    ok("D2e one temple: no chooser on a temple screen", (await s.page.locator("select").count()) === 0);
    await s.ctx.close(); temples.push(...saved); }

  // --- trace: records steps, nothing secret
  { const s = await fresh(); await s.page.goto(`${BASE}/temple?p=1&c=${CODE}`); await settle(s.page);
    const tr = await s.page.evaluate(() => sessionStorage.getItem("rxf-temple-trace") || "[]");
    ok("trace: has entries, no sign-in code, has reason", tr.length > 5 && !tr.includes("0123456789abcdef01234567") && /legacy-pujari|open/.test(tr), tr.slice(0, 160)); await s.ctx.close(); }

  require("fs").writeFileSync(`${OUT}/temple-entry-matrix.json`, JSON.stringify({ matrix, results }, null, 2));
  await browser.close();
  console.log(`\n${results.filter((r) => r.cond).length}/${results.length} passed`);
})();
