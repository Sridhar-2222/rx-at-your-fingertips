// Shop open / closed status screens (8 Dec 2026), from the Bharose Health gallery script. The app runs locally; every Supabase request is
// answered here by a small stand-in with SYNTHETIC data, so the patient ⇄ chemist loop screens can be photographed as a
// signed-in patient and a signed-in chemist WITHOUT touching the live project. Pictures only; no checks of database rules.
// Run: npx vite --host 127.0.0.1 --port 5182 &   then   node scripts/shop-hours-ui-check.cjs <out-dir>
const { chromium } = require("playwright");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5182";
const REF = "fsftbvchnifshndssowe";
const MEGA = "33333333-3333-4333-8333-333333333333";
const OWNER = "11111111-1111-4111-8111-111111111111", PATIENT = "44444444-4444-4444-8444-444444444444";
const CODE = "MEGA2345";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 86400;
const sessionFor = (id, email) => {
  const user = { id, aud: "authenticated", role: "authenticated", email, app_metadata: {}, user_metadata: {} };
  const token = `${b64({ alg: "HS256" })}.${b64({ sub: id, role: "authenticated", email, exp })}.x`;
  return { user, session: { access_token: token, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "r", user } };
};
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS", "access-control-expose-headers": "content-range" };
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const later = (h) => new Date(Date.now() + h * 3600e3).toISOString();
// Synthetic requests (made-up names and medicines; nothing real).
const shopRows = [
  { id: "r1", status: "requested", note: "", shop_reply: null, created_at: ago(0.3), updated_at: ago(0.3), patient_name: "Test Patient A", patient_phone: "9000000001", items: [{ name: "Tablet A 500", qty: 2 }, { name: "Syrup B", qty: 1 }], price_paise: null, collect_by: null },
  { id: "r2", status: "requested", note: "As per prescription", shop_reply: null, created_at: ago(1.5), updated_at: ago(1.5), patient_name: "Test Patient B", patient_phone: "9000000002", items: [{ name: "Capsule C", qty: 10 }], price_paise: null, collect_by: null },
  { id: "r3", status: "arranging", note: "", shop_reply: "Will come from distributor", created_at: ago(26), updated_at: ago(20), patient_name: "Test Patient C", patient_phone: "9000000003", items: [{ name: "Tablet D 40", qty: 15 }], price_paise: 42000, collect_by: later(20) },
  { id: "r4", status: "ready", note: "", shop_reply: null, created_at: ago(50), updated_at: ago(30), patient_name: "Test Patient A", patient_phone: "9000000001", items: [{ name: "Tablet E", qty: 30 }], price_paise: 18550, collect_by: later(4) },
];
const myRows = [
  { id: "m1", business_id: MEGA, shop_name: "Mega Pharmacy", status: "ready", note: "", shop_reply: null, created_at: ago(5), updated_at: ago(1), items: [{ name: "Tablet E", qty: 30 }], price_paise: 18550, collect_by: later(4) },
  { id: "m2", business_id: MEGA, shop_name: "Mega Pharmacy", status: "arranging", note: "", shop_reply: "Will come from distributor", created_at: ago(26), updated_at: ago(20), items: [{ name: "Tablet D 40", qty: 15 }], price_paise: 42000, collect_by: later(20) },
  { id: "m3", business_id: MEGA, shop_name: "Mega Pharmacy", status: "unavailable", note: "", shop_reply: "Not made any more", created_at: ago(70), updated_at: ago(60), items: [{ name: "Syrup F", qty: 1 }], price_paise: null, collect_by: null },
];
function rpc(me, name) {
  switch (name) {
    case "list_shop_preorders": return shopRows;
    case "list_my_preorders": return myRows;
    case "list_my_shops": return [{ business_id: MEGA, shop_name: "Mega Pharmacy", status: "active", joined_at: ago(80) }];
    case "preview_join_code": return [{ business_id: MEGA, shop_name: "Mega Pharmacy" }];
    case "shop_join_code": return CODE;
    case "my_shops_hours":
    case "get_shop_hours": return [{ business_id: MEGA, open_24x7: false, opens: "09:00:00", closes: "22:30:00", closed_days: [0], now_state: null, now_until: null }];
    case "am_i_tester": return true;
    case "is_platform_owner": return false;
    default: return null;
  }
}
(async () => {
  const browser = await chromium.launch();
  async function as(who, lang) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const owner = who === "owner";
    const id = owner ? OWNER : PATIENT, email = owner ? "owner@mega.test" : "patient@test.invalid";
    const { user, session } = sessionFor(id, email);
    await ctx.route(/supabase\.co/, async (route) => {
      const req = route.request(), u = new URL(req.url()), h = req.headers();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: cors });
      const one = /vnd\.pgrst\.object/.test(h["accept"] || "");
      const p = u.pathname;
      if (who === "visitor" && p === "/auth/v1/user") return json({ message: "no session" }, 401);
      if (p === "/auth/v1/user") return json(user);
      if (p === "/rest/v1/profiles") return json(one ? { email, full_name: owner ? "Owner" : "Patient", phone: null, account_type: owner ? "chemist" : "patient" } : [{ account_type: owner ? "chemist" : "patient" }]);
      if (p === "/rest/v1/business_members") return json(owner ? [{ business_id: MEGA, role: "owner", businesses: { legal_name: "Mega Pharmacy", kind: "chemist" } }] : []);
      if (p.startsWith("/rest/v1/rpc/")) return json(rpc(id, p.slice("/rest/v1/rpc/".length)));
      return json(one ? null : []);
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("  page error:", String(e).split("\n")[0]));
    await page.addInitScript(([k, v, l, u]) => {
      if (v) localStorage.setItem(k, v);
      localStorage.setItem("rxf-lang", l); localStorage.setItem("rxf-voice-online", "no");
      sessionStorage.setItem(`rxf-pin-open:${u}`, "1");
    }, [`sb-${REF}-auth-token`, who === "visitor" ? "" : JSON.stringify(session), lang, id]);
    return { page, ctx };
  }
  const shots = [];
  const shot = async (page, name, full = true) => { await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); shots.push(name); console.log("shot", name); };
  const go = (page, path) => page.goto(BASE + path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});

  for (const lang of ["te", "en"]) {
    const pt = await as("patient", lang);
    pt.page.on("request", (r) => { if (/rpc\/(my_shops_hours|list_my_shops)/.test(r.url())) console.log("  rpc", r.url().split("/rpc/")[1]); });
    await go(pt.page, "/my-shops"); await shot(pt.page, `${lang}-sh1-customer-status`, false);
    await pt.ctx.close();
    const ow = await as("owner", lang);
    await go(ow.page, "/patient-orders");
    
    const card = ow.page.locator("details", { hasText: /Shop hours|షాప్ సమయాలు/ }).first();
    await card.locator("summary").click().catch(() => {});
    await card.scrollIntoViewIfNeeded().catch(() => {});
    await ow.page.waitForTimeout(800);
    await card.screenshot({ path: `${OUT}/${lang}-sh2-chemist-hours.png` }).catch((e) => console.log("card", String(e).split("\n")[0]));
    shots.push(`${lang}-sh2-chemist-hours`);
    await ow.ctx.close();
  }
  await browser.close();
  console.log("done", shots.length);
})();
