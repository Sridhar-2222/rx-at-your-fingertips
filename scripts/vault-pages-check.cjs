// End-to-end test of the Vault pages in Rx Fingertip. Requests for the Vault schema (customer_vault) go to the local
// test server (real database built from the Vault migrations); Fingertip's own requests get a made-up shop.
// Nothing is sent to the live project.
const { chromium } = require("playwright");
const OUT = process.argv[2], BASE = "http://127.0.0.1:5180", LOCAL = "http://127.0.0.1:54321";
const REF = "fsftbvchnifshndssowe";
const SHOP = "22222222-2222-2222-2222-222222222222";
const user = { id: "11111111-1111-1111-1111-111111111111", aud: "authenticated", role: "authenticated", email: "owner@saimedicals.test", app_metadata: {}, user_metadata: {} };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 86400;
const token = `${b64({ alg: "HS256" })}.${b64({ sub: user.id, role: "authenticated", email: user.email, exp })}.x`;
const session = { access_token: token, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "r", user };
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,OPTIONS" };
const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body), headers: cors });
let pass = 0, fail = 0;
(async () => {
  const browser = await browser0();
  async function browser0() { return chromium.launch(); }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const vaultCalls = [];
  await ctx.route(/supabase\.co/, async (route) => {
    const req = route.request(), u = new URL(req.url()), h = req.headers();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const profile = h["accept-profile"] || h["content-profile"];
    if (profile === "customer_vault") {
      vaultCalls.push(u.pathname.replace("/rest/v1/", ""));
      const r = await fetch(LOCAL + u.pathname + u.search, { method: req.method(), headers: Object.fromEntries(Object.entries({ authorization: h["authorization"], "content-type": "application/json", accept: h["accept"] || "application/json", prefer: h["prefer"], "accept-profile": h["accept-profile"], "content-profile": h["content-profile"] }).filter(([, v]) => v)), body: ["GET", "HEAD"].includes(req.method()) ? undefined : req.postData() });
      const body = await r.text(); if (r.status >= 400 || process.env.DEBUG) console.log("  vault", req.method(), u.pathname, r.status, body.slice(0, 200), "auth:", (h["authorization"] || "none").slice(0, 20));
      return route.fulfill({ status: r.status, contentType: "application/json", body, headers: cors });
    }
    const one = /vnd\.pgrst\.object/.test(h["accept"] || "");
    if (u.pathname === "/auth/v1/user") return json(route, user);
    if (u.pathname === "/rest/v1/profiles") return json(route, one ? { email: user.email, full_name: "Sridhar", phone: null, account_type: "chemist" } : [{ account_type: "chemist" }]);
    if (u.pathname === "/rest/v1/business_members") return json(route, [{ business_id: SHOP, role: "owner", businesses: { legal_name: "Sai Medicals", kind: "chemist" } }]);
    if (u.pathname === "/rest/v1/rpc/is_platform_owner") return json(route, false);
    if (u.pathname.startsWith("/rest/v1/rpc/")) return json(route, null);
    return json(route, one ? null : []);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem("rxf-lang", "en"); }, [`sb-${REF}-auth-token`, JSON.stringify(session)]);
  const step = async (name, fn) => { try { await fn(); pass++; console.log("OK  ", name); } catch (e) { fail++; console.log("FAIL", name, String(e).split("\n")[0]); await page.screenshot({ path: `${OUT}/fail-${pass + fail}.png`, fullPage: true }); } };
  await step("Money button opens Profit & GST", async () => {
    await page.goto(BASE + "/reach/chemist-money", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Profit & GST" }).click();
    await page.getByText("Add your shop's GSTIN").waitFor({ timeout: 30000 });
  });
  await step("owner sets the shop GSTIN (checked)", async () => {
    await page.getByLabel("Shop GSTIN").fill("36AAACR5055K1Z9");
    await page.getByRole("button", { name: "Save GSTIN" }).click();
    await page.getByText("That GSTIN is not valid.").waitFor({ timeout: 10000 });
    await page.getByLabel("Shop GSTIN").fill("36AAACR5055K1Z8");
    await page.getByRole("button", { name: "Save GSTIN" }).click();
    await page.getByText("Add your shop's GSTIN").waitFor({ state: "detached", timeout: 10000 });
  });
  await page.screenshot({ path: `${OUT}/1-profit-gst-empty.png`, fullPage: true });
  await step("Sell button opens GST invoice", async () => {
    await page.goto(BASE + "/reach/chemist-sell", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "GST invoice" }).click();
    await page.getByLabel("Customer name").waitFor({ timeout: 30000 });
  });
  await step("invoice checks run live and GST fills from the rate", async () => {
    await page.getByLabel("Customer name").fill("Ravi Traders");
    await page.getByLabel("Invoice number").fill("INV-1");
    await page.getByLabel("Item 1").fill("Paracetamol 650 strip");
    await page.getByLabel("Qty").fill("10");
    await page.getByLabel("Rate ₹").fill("30");
    await page.getByText("Check quantities, rates and the total.").waitFor({ timeout: 5000 });
    await page.getByRole("button", { name: "Fill GST from rates" }).click();
    await page.getByText("All checks pass.").waitFor({ timeout: 5000 });
    if ((await page.getByLabel("Grand total ₹").inputValue()) !== "336") throw new Error("total not 336");
  });
  await page.screenshot({ path: `${OUT}/2-gst-invoice-filled.png`, fullPage: true });
  await step("owner posts it to the books", async () => {
    await page.getByRole("button", { name: "Post to books" }).click();
    await page.getByText("Posted to the books.").waitFor({ timeout: 15000 });
    await page.getByText(/INV-1 ·/).waitFor({ timeout: 10000 });
  });
  await step("Profit & GST shows the sale: ₹300 sales, ₹36 GST to pay", async () => {
    await page.goto(BASE + "/gst-books", { waitUntil: "networkidle" });
    await page.getByText("₹300.00").first().waitFor({ timeout: 20000 });
    await page.getByText("₹36.00").first().waitFor({ timeout: 5000 });
  });
  await page.screenshot({ path: `${OUT}/3-profit-gst-after-sale.png`, fullPage: true });
  console.log(`\n${pass} passed, ${fail} failed; page errors: ${errors.length ? errors.slice(0, 3).join(" | ") : "none"}`);
  console.log("vault calls answered by the local database:", [...new Set(vaultCalls)].join(" "));
  await browser.close();
})();
