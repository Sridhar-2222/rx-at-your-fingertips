// Business Home browser check (PR #680). The app runs locally; sign-in and every database read are stand-ins here
// (a fake saved session + routed Supabase answers), so no real account or data is touched and nothing is spent.
// Run: npx vite dev --port 5183 &   then   node scripts/business-home-ui-check.cjs <out-dir>
// Needs playwright (or playwright-core with CHROME=/path/to/chrome).
let pw;
try { pw = require("playwright"); } catch { pw = require(process.env.PW || "playwright-core"); }
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5183";
const REF = process.env.SB_REF || "fsftbvchnifshndssowe";
const UID = "00000000-0000-4000-8000-000000000001", BIZ = "00000000-0000-4000-8000-0000000000b1";
const now = Date.now(), ago = (m) => new Date(now - m * 60000).toISOString();
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "owner@example.test", app_metadata: {}, user_metadata: {}, created_at: ago(9999) };
const session = { access_token: "test-access", refresh_token: "test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user };
const order = (n, status, m, by = "customer", lines = 2, total = null) => ({ id: `o${n}`, business_id: BIZ, customer_id: "c1", number: n, started_by: by, status, lines: Array.from({ length: lines }, (_, i) => ({ name: `Item ${i}`, qty: 1 })), note: null, reply: null, total_paise: total, valid_until: null, cancelled_by: null, created_at: ago(m), updated_at: ago(m - 1) });
const DATA = {
  business_members: [{ business_id: BIZ, role: "owner" }],
  businesses: [{ id: BIZ, name: "Sri Sai Kirana", logo: null, tags: ["Kirana"], phone: null, area: "Karimnagar", join_code: "ABCD1234", created_at: ago(9000) }],
  biz_orders: [order(5, "requested", 5), order(4, "accepted", 50, "customer", 3, 45000), order(3, "ready", 120), order(2, "done", 2000), order(1, "requested", 3000, "business")],
  catalog_items: ["Toor dal 1 kg", "Groundnut oil 1 L", "Sona masoori 25 kg", "Sugar 1 kg"].map((name, i) => ({ id: `i${i}`, business_id: BIZ, name, price_paise: (i + 1) * 9000, unit: null, description: null, photo_path: null, video_path: null, video_url: null, in_stock: true, updated_at: ago(100 + i * 600) })),
  khata_events: [{ id: "k1", kind: "receipt", amount_paise: 120000, status: "posted", created_at: ago(20) }],
};
const RPC = { business_customers: [{ customer_id: "c1", display_name: "Ravi", phone: "9000000001", joined_at: ago(30) }, { customer_id: "c2", display_name: "Lakshmi", phone: "9000000002", joined_at: ago(4000) }], business_join_code: "ABCD1234" };

(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME });
  const results = [];
  const ok = (name, cond) => results.push(`${cond ? "PASS" : "FAIL"} ${name}`);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  // Saved session + this tab's PIN already opened (pin-gate unlockKey), as on a phone after the owner typed the PIN.
  await p.addInitScript(([k, s, u]) => { localStorage.setItem(k, s); sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), UID]);
  const asked = [];
  await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().url().includes("/user") ? user : session) }));
  await p.route(/\/rest\/v1\//, (r) => {
    const u = new URL(r.request().url());
    const name = u.pathname.split("/").pop();
    asked.push(name);
    const body = u.pathname.includes("/rpc/") ? (RPC[name] ?? null) : (DATA[name] ?? []);
    const single = (r.request().headers()["accept"] || "").includes("vnd.pgrst.object");
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(single ? (Array.isArray(body) ? body[0] ?? null : body) : body) });
  });
  await p.route(/\/storage\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));

  // Journey from the main page (bot-only front screen): Bharose Business card → its Open button → Business Home.
  await p.goto(`${BASE}/`);
  await p.getByText("భరోసే బిజినెస్", { exact: true }).waitFor({ timeout: 60000 });
  ok("front page shows the Bharose Business card", true);
  await p.screenshot({ path: `${OUT}/business-home-0-front.png`, fullPage: true });
  ok("the card links to /business-app", (await p.locator('a[href="/business-app"]').count()) >= 1);
  await p.locator('a[href="/business-app"]').last().click();
  await p.waitForURL(/\/business-app/, { timeout: 30000 });
  ok("its Open button goes to /business-app", true);
  try { await p.getByRole("heading", { name: "Sri Sai Kirana" }).waitFor({ timeout: 60000 }); }
  catch (e) { console.log(p.url(), "\n", (await p.evaluate(() => document.body.innerText)).slice(0, 600), "\nasked:", asked.join(",")); await p.screenshot({ path: `${OUT}/business-home-fail.png` }); throw e; }
  await p.getByText("ఆర్డర్ వచ్చింది · #5").first().waitFor({ timeout: 20000 });
  await p.screenshot({ path: `${OUT}/business-home-1.png`, fullPage: true });
  const seeAll = await p.getByRole("button", { name: /^అన్నీ/ }).count();
  ok("home shows 4 preview cards, each with See all", seeAll === 4);
  ok("today's 3 numbers (orders today 3, waiting 3, new customers 1)", await p.evaluate(() => {
    const t = document.body.innerText; return /3\s*నేటి ఆర్డర్లు/.test(t) && /3\s*వేచి ఉన్నవి/.test(t) && /1\s*కొత్త కస్టమర్లు/.test(t);
  }));
  ok("catalogue preview shows only 3 of 4 items", (await p.getByText("Sona masoori 25 kg").count()) === 1 && (await p.getByText("Sugar 1 kg").count()) === 0);
  ok("orders preview shows only 3 of 5 orders", (await p.getByText(/^#1 ·/).count()) === 0 && (await p.getByText(/^#5 ·/).count()) === 1);
  ok("old tile grid is gone (no full lists on Home)", (await p.getByText("Lakshmi").count()) === 1 && (await p.getByRole("heading", { name: /ఖాతా · Khata|Khata \/ Payments/ }).count()) === 0);
  ok("More row, Suggest box and bottom bar present", (await p.getByText("మరిన్ని").count()) >= 1 && (await p.getByLabel("మార్పు సూచించండి").count()) === 1 && (await p.getByRole("button", { name: "అలర్ట్స్" }).count()) === 1);

  await p.getByRole("button", { name: /^అన్నీ/ }).nth(2).click();
  await p.getByRole("heading", { name: "కార్యకలాపాలు" }).waitFor({ timeout: 10000 });
  await p.screenshot({ path: `${OUT}/business-home-2-activities.png`, fullPage: true });
  ok("Activities page opens with 5 filters", (await p.getByRole("button", { name: /^(అన్నీ|ఆర్డర్లు|పేమెంట్లు|కస్టమర్లు|క్యాటలాగ్)$/ }).count()) === 5);
  await p.getByRole("button", { name: "పేమెంట్లు" }).click();
  ok("Payments filter shows only the money line", (await p.getByText("డబ్బు వచ్చింది · ₹1,200").count()) === 1 && (await p.getByText(/ఆర్డర్ వచ్చింది/).count()) === 0);

  await p.getByRole("button", { name: "హోమ్" }).click();
  await p.getByRole("button", { name: /^అన్నీ/ }).first().click();
  await p.getByText("Sugar 1 kg").first().waitFor({ timeout: 10000 });
  ok("Catalogue See all opens the full list", true);
  await p.screenshot({ path: `${OUT}/business-home-3-catalogue.png`, fullPage: true });

  console.log(results.join("\n"));
  await browser.close();
  process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
