// "Send to my computer" browser check. The app runs locally; sign-in and every database answer are stand-ins here
// (a fake saved session + routed Supabase answers), so no real account or data is touched.
// Run: npx vite dev --host 127.0.0.1 --port 5192 &   then   node scripts/computer-export-ui-check.cjs <out-dir>
let pw;
try { pw = require("playwright"); } catch { pw = require(process.env.PW || "playwright-core"); }
const fs = require("node:fs");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5192";
const REF = process.env.SB_REF || "fsftbvchnifshndssowe";
const UID = "00000000-0000-4000-8000-000000000001", BIZ = "00000000-0000-4000-8000-0000000000c1";
const now = Date.now(); const iso = (d) => new Date(now - d * 864e5).toISOString();
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "chemist@example.test", app_metadata: {}, user_metadata: {}, created_at: iso(99) };
const session = { access_token: "test-access", refresh_token: "test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user };
const today = new Date(now + 330 * 60000).toISOString().slice(0, 10);
const BILLS = {
  sale: [
    { id: "00000000-0000-4000-8000-00000000b001", kind: "sale", bill_no: "S-101", bill_date: today, party: null, total: 250.5, items: [{ name: "Test item A", qty: 2, amount: 250.5 }], unsure: false, created_at: iso(0) },
    { id: "00000000-0000-4000-8000-00000000b002", kind: "sale", bill_no: null, bill_date: null, party: null, total: 90, items: [], unsure: true, created_at: iso(0) },
    { id: "00000000-0000-4000-8000-00000000b003", kind: "sale", bill_no: "S-001", bill_date: "2020-01-05", party: null, total: 10, items: [], unsure: false, created_at: iso(0) },
  ],
  purchase: [],
};
const calls = []; let role = "owner";
(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME });
  const results = []; const ok = (name, cond) => results.push(`${cond ? "PASS" : "FAIL"} ${name}`);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const p = await ctx.newPage();
  await p.addInitScript(([k, s, u]) => { localStorage.setItem(k, s); localStorage.setItem("rxf-lang", "en"); sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), UID]);
  await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().url().includes("/user") ? user : session) }));
  await p.route(/\/rest\/v1\//, (r) => {
    const req = r.request(); const u = new URL(req.url()); const name = u.pathname.split("/").pop();
    calls.push(`${req.method()} ${u.pathname.includes("/rpc/") ? "rpc:" : ""}${name}`);
    let body = [];
    if (u.pathname.includes("/rpc/")) body = name === "is_platform_owner" ? false : null;
    else if (name === "business_members") body = [{ business_id: BIZ, role, businesses: { legal_name: "Mega Pharmacy", kind: "chemist" } }];
    else if (name === "read_bills") body = BILLS[(u.searchParams.get("kind") || "").replace("eq.", "")] || [];
    else if (name === "shop_stock_entries") body = [{ id: "00000000-0000-4000-8000-00000000e001", product_name: "Test item A", batch: "B1", pack: "10s", quantity: 12, mrp: 45, expiry_date: "2027-06-30", bin: "R2" }];
    // supabase-js sends .range(a, z) as offset + limit in the address
    const off = u.searchParams.get("offset"), lim = u.searchParams.get("limit");
    const from = off ? Number(off) : 0, to = lim ? from + Number(lim) - 1 : (Array.isArray(body) ? body.length : 1) - 1;
    const page = Array.isArray(body) ? body.slice(from, to + 1) : body;
    const total = Array.isArray(body) ? body.length : 0;
    r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "content-range", "content-range": `${total ? `${from}-${Math.min(to, total - 1)}` : "*"}/${total}` }, body: JSON.stringify(page) });
  });
  await p.goto(`${BASE}/computer-export`);
  try { await p.getByRole("button", { name: /Download|డౌన్‌లోడ్/ }).first().waitFor({ timeout: 90000 }); }
  catch (e) { console.log(p.url(), "\n", (await p.evaluate(() => document.body.innerText)).slice(0, 500), "\ncalls:", calls.join(",")); await p.screenshot({ path: `${OUT}/computer-export-fail.png` }); throw e; }
  await p.screenshot({ path: `${OUT}/computer-export-1.png`, fullPage: true });
  ok("three download buttons and two links to existing download screens", (await p.getByRole("button", { name: /^(Download|డౌన్‌లోడ్)$/ }).count()) === 3 && (await p.locator('a[href^="/orders"], a[href="/stock-book"]').count()) === 2);
  const [d1] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), p.getByRole("button", { name: /^(Download|డౌన్‌లోడ్)$/ }).nth(0).click()]);
  const f1 = `${OUT}/${d1.suggestedFilename()}`; await d1.saveAs(f1); const t1 = fs.readFileSync(f1, "utf8");
  ok("sales file for this month: named after the shop, 2 bills, the old bill left out", /^mega-pharmacy-sales-bills-this-month-\d{4}-\d{2}-\d{2}\.csv$/.test(d1.suggestedFilename()) && t1.includes("S-101") && !t1.includes("S-001") && t1.trim().split("\r\n").length === 3);
  ok("the screen says how many bills are in the file", (await p.getByRole("status").innerText()).includes("2"));
  await p.getByRole("button", { name: /^(All|అన్నీ)$/ }).click();
  const [d2] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), p.getByRole("button", { name: /^(Download|డౌన్‌లోడ్)$/ }).nth(0).click()]);
  const f2 = `${OUT}/${d2.suggestedFilename()}`; await d2.saveAs(f2);
  ok("period All includes the old bill", fs.readFileSync(f2, "utf8").includes("S-001"));
  await p.getByRole("button", { name: /^(Download|డౌన్‌లోడ్)$/ }).nth(1).click();
  await p.getByRole("alert").waitFor({ timeout: 20000 });
  ok("no purchase bills: a plain message, no empty file", /Nothing saved|ఏమీ సేవ్ కాలేదు/.test(await p.getByRole("alert").innerText()));
  const [d3] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), p.getByRole("button", { name: /^(Download|డౌన్‌లోడ్)$/ }).nth(2).click()]);
  const f3 = `${OUT}/${d3.suggestedFilename()}`; await d3.saveAs(f3);
  ok("stock file has batch, expiry and rack", /"B1".*"2027-06-30","R2"/.test(fs.readFileSync(f3, "utf8")));
  // the shell asks a few read-only questions (PIN state, bell counts); nothing may write a table or save/remove a bill
  ok("the screen only read data (no table write, no bill saved or removed)", calls.every((c) => c.startsWith("GET ") || (c.startsWith("POST rpc:") && !/save_read_bills|delete_read_bill/.test(c))));
  await p.screenshot({ path: `${OUT}/computer-export-2.png`, fullPage: true });
  role = "staff";
  await p.reload(); await p.getByText(/Only the shop owner or admin|షాప్ ఓనర్ లేదా అడ్మిన్ మాత్రమే/).waitFor({ timeout: 60000 });
  ok("staff see no download buttons", (await p.getByRole("button", { name: /^(Download|డౌన్‌లోడ్)$/ }).count()) === 0);
  console.log(results.join("\n"));
  await browser.close();
  if (results.some((r) => r.startsWith("FAIL"))) process.exit(1);
})().catch((e) => { console.error(e.message); process.exit(1); });
