// Chemist code browser check. The site runs locally; sign-in and every database answer are stand-ins here
// (a fake saved session + routed Supabase answers), so no real account or data is touched.
// Run: npx vite dev --host 127.0.0.1 --port 5193 &   then   node scripts/chemist-code-ui-check.cjs <out-dir>
let pw;
try { pw = require("playwright"); } catch { pw = require(process.env.PW || "playwright-core"); }
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5193";
const REF = process.env.SB_REF || "fsftbvchnifshndssowe";
const UID = "00000000-0000-4000-8000-000000000001", BIZ = "00000000-0000-4000-8000-0000000000c1", BIZ2 = "00000000-0000-4000-8000-0000000000c2";
const now = Date.now();
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "person@example.test", app_metadata: {}, user_metadata: {}, created_at: new Date(now - 9e8).toISOString() };
const session = { access_token: "test-access", refresh_token: "test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user };

async function open(browser, mode, state) {
  const calls = [];
  const RPC = {
    is_platform_owner: () => mode === "owner",
    cc_mine: () => state.mine,
    cc_preview: (a) => (a.p_code === "MEGA-4821" ? [{ business_id: BIZ, business_name: "Mega Pharmacy" }] : []),
    cc_activate: () => { state.mine = [{ business_id: BIZ, business_name: "Mega Pharmacy", showing: true, last_used_at: new Date().toISOString() }]; return "Mega Pharmacy"; },
    cc_remove: () => { state.mine = []; return "ok"; },
    cc_my_code: () => [{ code: "MEGA-4821", status: "active" }],
    cc_list: () => state.list,
    cc_issue: (a) => { state.list = state.list.map((r) => (r.business_id === a.p_business ? { ...r, code: `${a.p_word}-7310`, status: "active" } : r)); return `${a.p_word}-7310`; },
    cc_cancel: (a) => { state.list = state.list.map((r) => (r.business_id === a.p_business ? { ...r, status: "cancelled" } : r)); return "ok"; },
  };
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(([k, s, u]) => { localStorage.setItem(k, s); localStorage.setItem("rxf-lang", "en"); sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), UID]);
  await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().url().includes("/user") ? user : session) }));
  await p.route(/\/rest\/v1\//, (r) => {
    const u = new URL(r.request().url()); const name = u.pathname.split("/").pop(); calls.push(name);
    let body = [];
    if (u.pathname.includes("/rpc/")) { let args = {}; try { args = JSON.parse(r.request().postData() || "{}"); } catch { /* none */ } body = RPC[name] ? RPC[name](args) : null; }
    else if (name === "business_members") body = mode === "chemist" ? [{ business_id: BIZ, role: "owner", businesses: { legal_name: "Mega Pharmacy", kind: "chemist" } }] : [];
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  return { p, calls };
}
const header = (p) => p.locator("header a").first();

(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME });
  const results = []; const ok = (name, cond) => results.push(`${cond ? "PASS" : "FAIL"} ${name}`);

  // 1. A customer opens the chemist's link, checks the code and adds it.
  const cState = { mine: [] };
  const c = await open(browser, "customer", cState);
  await c.p.goto(`${BASE}/c/mega4821`);
  try { await c.p.getByText("Mega Pharmacy").first().waitFor({ timeout: 90000 }); }
  catch (e) { console.log(c.p.url(), "\n", (await c.p.evaluate(() => document.body.innerText)).slice(0, 500), "\ncalls:", c.calls.join(",")); await c.p.screenshot({ path: `${OUT}/chemist-code-fail.png` }); throw e; }
  ok("the chemist's link opens My chemist with the code filled in and the shop named", c.p.url().endsWith("/my-chemist") && (await c.p.getByLabel("Chemist's code").inputValue()) === "MEGA-4821");
  ok("nothing is added until the person taps", !c.calls.includes("cc_activate") && (await c.p.getByText("No chemist added yet.").count()) === 1);
  ok("before adding, the header is the ordinary one", !/bharosa/i.test(await header(c.p).innerText()));
  await c.p.screenshot({ path: `${OUT}/chemist-code-1-check.png`, fullPage: true });
  await c.p.getByRole("button", { name: "Yes, show this shop" }).click();
  await c.p.getByText("Showing now").waitFor({ timeout: 20000 });
  await c.p.waitForFunction(() => /@bharosa\.com/.test(document.querySelector("header a")?.textContent || ""), null, { timeout: 20000 });
  const lines = await header(c.p).locator("span span").allInnerTexts();
  ok("after adding, the header reads Mega Pharmacy / @bharosa.com", lines.join("|") === "Mega Pharmacy|@bharosa.com");
  const sizes = await header(c.p).locator("span span").evaluateAll((els) => els.map((e) => getComputedStyle(e).fontSize + getComputedStyle(e).fontWeight));
  ok("both header lines are the same size and weight", sizes.length === 2 && sizes[0] === sizes[1]);
  ok("the page tells the person their PIN is their own", (await c.p.getByText(/Your PIN is your own/).count()) === 1);
  await c.p.screenshot({ path: `${OUT}/chemist-code-2-added.png`, fullPage: true });
  await c.p.getByLabel("Chemist's code").fill("ZZZZ-0000");
  await c.p.getByRole("button", { name: "Check" }).click();
  await c.p.getByText(/That code is not right/).waitFor({ timeout: 20000 });
  ok("a wrong code gets a plain message", true);
  await c.p.getByRole("button", { name: "Remove" }).click();
  await c.p.getByText("No chemist added yet.").waitFor({ timeout: 20000 });
  await c.p.waitForFunction(() => !/@bharosa\.com/.test(document.querySelector("header a")?.textContent || ""), null, { timeout: 20000 });
  ok("removing the chemist puts the ordinary header back", true);
  await c.p.close();

  // 2. A chemist sees only his own code.
  const s = await open(browser, "chemist", { mine: [] });
  await s.p.goto(`${BASE}/my-chemist`);
  await s.p.getByText("MEGA-4821").waitFor({ timeout: 60000 });
  ok("the chemist sees his code and a Send button", (await s.p.getByRole("button", { name: "Send to a customer" }).count()) === 1);
  ok("the chemist is told he gets no list, and the screen asks for none", (await s.p.getByText(/You do not get a list/).count()) === 1 && !s.calls.some((n) => /cc_list|customer|patient_shop_links/.test(n)));
  ok("the chemist cannot give or stop codes", (await s.p.getByRole("button", { name: /Give code|New code|Stop code/ }).count()) === 0);
  await s.p.screenshot({ path: `${OUT}/chemist-code-3-shop.png`, fullPage: true });
  await s.p.close();

  // 3. The platform owner gives and stops codes.
  const oState = { mine: [], list: [
    { business_id: BIZ, business_name: "Mega Pharmacy", code: "MEGA-4821", status: "active", issued_at: new Date().toISOString(), customers: 14 },
    { business_id: BIZ2, business_name: "Sri Sai Medicals", code: null, status: null, issued_at: null, customers: 0 },
  ] };
  const o = await open(browser, "owner", oState);
  await o.p.goto(`${BASE}/my-chemist`);
  await o.p.getByText("Codes for chemists (owner)").waitFor({ timeout: 60000 });
  ok("the owner sees each shop with its code and a count only", (await o.p.getByText(/14 customers used it/).count()) === 1);
  ok("a shop with no code gets a suggested word", (await o.p.getByLabel(/Sri Sai Medicals/).inputValue()) === "SRI");
  await o.p.getByLabel(/Sri Sai Medicals/).fill("sai");
  await o.p.getByRole("button", { name: "Give code" }).click();
  await o.p.getByText("SAI-7310").waitFor({ timeout: 20000 });
  ok("Give code makes a code from the word", o.calls.includes("cc_issue"));
  await o.p.getByRole("button", { name: "Stop code" }).first().click();
  await o.p.getByText(/Stopped/).first().waitFor({ timeout: 20000 });
  ok("Stop code marks it stopped", o.calls.includes("cc_cancel"));
  await o.p.screenshot({ path: `${OUT}/chemist-code-4-owner.png`, fullPage: true });

  console.log(results.join("\n"));
  await browser.close();
  if (results.some((r) => r.startsWith("FAIL"))) process.exit(1);
})().catch((e) => { console.error(e.message); process.exit(1); });
