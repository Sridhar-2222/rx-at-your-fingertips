// Trade circle browser check. The app runs locally; sign-in and every database answer are stand-ins here
// (a fake saved session + routed Supabase answers), so no real account or data is touched.
// Run: npx vite dev --host 127.0.0.1 --port 5191 &   then   node scripts/trade-circle-ui-check.cjs <out-dir>
let pw;
try { pw = require("playwright"); } catch { pw = require(process.env.PW || "playwright-core"); }
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5191";
const REF = process.env.SB_REF || "fsftbvchnifshndssowe";
const UID = "00000000-0000-4000-8000-000000000001", BIZ = "00000000-0000-4000-8000-0000000000c1";
const C1 = "00000000-0000-4000-8000-00000000c101", C2 = "00000000-0000-4000-8000-00000000c102";
const D1 = "00000000-0000-4000-8000-0000000000d1", D2 = "00000000-0000-4000-8000-0000000000d2";
const now = Date.now();
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "chemist@example.test", app_metadata: {}, user_metadata: {}, created_at: new Date(now - 9e8).toISOString() };
const session = { access_token: "test-access", refresh_token: "test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user };
let linked = false, asked = false;
const calls = [];
const RPC = {
  is_platform_owner: () => false,
  tc_my: () => [{ circle_id: C1, name: "Karimnagar Trade", area: "Karimnagar", circle_status: "active", status: "active" },
    ...(asked ? [{ circle_id: C2, name: "Warangal Trade", area: null, circle_status: "active", status: "pending" }] : [])],
  tc_list: () => [{ circle_id: C1, name: "Karimnagar Trade", area: "Karimnagar", status: "active", chemists: 12, distributors: 3 },
    { circle_id: C2, name: "Warangal Trade", area: null, status: "active", chemists: 4, distributors: 2 }],
  tc_partners: () => [{ partner_id: D1, partner_name: "Sri Balaji Agencies", link_status: linked ? "active" : "none" },
    { partner_id: D2, partner_name: "Venkateswara Pharma Distributors", link_status: "revoked" }],
  tc_connect: () => { linked = true; return "ok"; },
  tc_request_join: () => { asked = true; return "ok"; },
};
(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME });
  const results = []; const ok = (name, cond) => results.push(`${cond ? "PASS" : "FAIL"} ${name}`);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(([k, s, u]) => { localStorage.setItem(k, s); localStorage.setItem("rxf-lang", "en"); sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), UID]);
  await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().url().includes("/user") ? user : session) }));
  await p.route(/\/rest\/v1\//, (r) => {
    const u = new URL(r.request().url()); const name = u.pathname.split("/").pop(); calls.push(name);
    let body = [];
    if (u.pathname.includes("/rpc/")) body = RPC[name] ? RPC[name]() : null;
    else if (name === "business_members") body = [{ business_id: BIZ, role: "owner", businesses: { legal_name: "Mega Pharmacy", kind: "chemist" } }];
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  await p.goto(`${BASE}/trade-circle`);
  try { await p.getByText("Karimnagar Trade").first().waitFor({ timeout: 90000 }); }
  catch (e) { console.log(p.url(), "\n", (await p.evaluate(() => document.body.innerText)).slice(0, 500), "\ncalls:", calls.join(",")); await p.screenshot({ path: `${OUT}/trade-circle-fail.png` }); throw e; }
  await p.screenshot({ path: `${OUT}/trade-circle-1-list.png`, fullPage: true });
  ok("my circle is listed with an Open button", (await p.getByRole("button", { name: /^(Open|తెరవండి)$/ }).count()) === 1);
  ok("the other circle is offered to join, with member counts", (await p.getByText("Warangal Trade").count()) === 1 && (await p.getByText(/4 · 2/).count()) === 1);
  await p.getByRole("button", { name: /Ask to join|చేరడానికి అడగండి/ }).click();
  ok("joining without a licence number is refused on the screen", (await p.getByRole("alert").count()) >= 1 && !calls.includes("tc_request_join"));
  await p.locator("input").first().fill("DL-20B-001");
  await p.getByRole("button", { name: /Ask to join|చేరడానికి అడగండి/ }).click();
  await p.getByText(/Waiting for approval|ఆమోదం కోసం/).waitFor({ timeout: 20000 });
  ok("after asking, the circle shows as waiting for approval", calls.includes("tc_request_join"));
  await p.getByRole("button", { name: /^(Open|తెరవండి)$/ }).click();
  await p.getByText("Sri Balaji Agencies").waitFor({ timeout: 20000 });
  ok("inside the circle: distributors are listed by name only", (await p.getByText("Venkateswara Pharma Distributors").count()) === 1 && !(await p.evaluate(() => /DL-|\d{10}/.test(document.body.innerText))));
  ok("a refused pair shows Not available, with no button", (await p.getByText(/Not available|అందుబాటులో లేదు/).count()) === 1);
  await p.screenshot({ path: `${OUT}/trade-circle-2-partners.png`, fullPage: true });
  await p.getByRole("button", { name: /^(Connect|కనెక్ట్)$/ }).click();
  await p.getByRole("link", { name: /^(Order|ఆర్డర్)$/ }).waitFor({ timeout: 20000 });
  ok("one tap on Connect turns into an Order link to the order page", (await p.getByRole("link", { name: /^(Order|ఆర్డర్)$/ }).getAttribute("href") || "").startsWith("/orders"));
  ok("the screen never sent an order itself", !calls.includes("submit_order"));
  await p.screenshot({ path: `${OUT}/trade-circle-3-linked.png`, fullPage: true });
  console.log(results.join("\n"));
  await browser.close();
  if (results.some((r) => r.startsWith("FAIL"))) process.exit(1);
})().catch((e) => { console.error(e.message); process.exit(1); });
