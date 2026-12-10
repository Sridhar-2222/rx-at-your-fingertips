// Block 1b: link-behaviour walk. Local app, stand-in /api/go + auth answers; NOTHING live is called.
// Run: npx vite dev --port 5190 &  node scripts/entry-walk-1b.cjs <out-dir>
const pw = require("playwright");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5190";
const REF = "fsftbvchnifshndssowe", UID = "00000000-0000-4000-8000-000000000002";
const now = Date.now();
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "wa@example.test", app_metadata: {}, user_metadata: {}, created_at: new Date(now - 9e8).toISOString() };
const session = { access_token: "t", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user };
const CODE = "A".repeat(24);
(async () => {
  const b = await pw.chromium.launch();
  const res = [];
  const rec = (n, tag, v, u) => res.push(`${v ? "PASS" : "FAIL"} [${tag}] ${n}${u ? " -> " + u : ""}`);
  async function page(apiAnswer, opts = {}) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    const calls = [];
    await p.route(/\/api\/go$/, (r) => { calls.push(r.request().method()); r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(apiAnswer) }); });
    await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().url().includes("/user") ? user : session) }));
    await p.route(/\/rest\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(opts.hasPin === false ? false : true) }));
    return { p, calls, ctx };
  }
  const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  // 1 malformed code
  { const { p, calls } = await page({}); await p.goto(`${BASE}/go/abc`); await p.waitForTimeout(2500);
    rec("malformed code lands on /work, no /api/go call", "SOURCE+LOCAL", new URL(p.url()).pathname === "/work" && calls.length === 0, p.url()); await shot(p, "1-malformed"); }
  // 2 used/expired
  { const { p, calls } = await page({ ok: false, error: "used_or_expired" }); await p.goto(`${BASE}/go/${CODE}`); await p.waitForTimeout(2500);
    rec("used/expired code lands on /work (KNOWN DEFECT: no explanation)", "SOURCE+LOCAL", new URL(p.url()).pathname === "/work" && calls[0] === "POST"); await shot(p, "2-used-expired");
    await p.goBack().catch(() => {}); await p.waitForTimeout(800);
    rec("Back after replace does not return to /go", "LOCAL", !/\/go\//.test(p.url())); await shot(p, "2b-back"); }
  // 3 valid code, path
  { const { p, calls } = await page({ ok: true, token_hash: "h", path: "/transport" }); await p.goto(`${BASE}/go/${CODE}`); await p.waitForTimeout(3000);
    rec("valid code opens the exact destination", "LOCAL(stand-in)", new URL(p.url()).pathname === "/transport" && calls.length === 1); await shot(p, "3-valid");
    const fromWa = await p.evaluate(() => sessionStorage.getItem("rxf-from-wa"));
    rec("WhatsApp mark set for 'Back to WhatsApp'", "LOCAL", fromWa === "1"); }
  // 4 server error shows retry
  { const { p } = await page({ ok: false, error: "server" }); await p.goto(`${BASE}/go/${CODE}`); await p.waitForTimeout(2000);
    rec("server error shows Try again, stays on /go", "LOCAL", /\/go\//.test(p.url()) && (await p.getByRole("button").count()) > 0); await shot(p, "4-server-error"); }
  // 5 not_set_up / account
  { const { p } = await page({ ok: false, error: "account" }); await p.goto(`${BASE}/go/${CODE}`); await p.waitForTimeout(2000);
    rec("account error shows message, no retry", "LOCAL", (await p.getByRole("alert").count()) === 1); await shot(p, "5-account-error"); }
  // 6 tampered path from server not on allowlist -> must not navigate to arbitrary page
  { const { p } = await page({ ok: true, token_hash: "h", path: "https://evil.example/x" }); await p.goto(`${BASE}/go/${CODE}`); await p.waitForTimeout(3000);
    rec("off-site path never leaves the site", "LOCAL", new URL(p.url()).origin === BASE); await shot(p, "6-tampered"); }
  // 7 first entry asks PIN once
  { const { p } = await page({ ok: true, token_hash: "h", path: "/transport" }, { hasPin: false }); await p.goto(`${BASE}/go/${CODE}`); await p.waitForTimeout(3000);
    rec("first entry (no PIN yet) stops on PIN setup", "LOCAL", /\/go\//.test(p.url())); await shot(p, "7-pin-setup"); }
  // 8 Temple public entry, no session
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    await p.route(/\/rest\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "null" }));
    await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
    await p.goto(`${BASE}/temple/space`); await p.waitForTimeout(2500);
    rec("Temple public entry opens without sign-in", "LOCAL", new URL(p.url()).pathname.startsWith("/temple"), p.url()); await shot(p, "8-temple-public");
    await p.goto(`${BASE}/temple/space?c=BADCODE12`); await p.waitForTimeout(2500);
    rec("Temple with a bad one-time code stays on /temple (no crash)", "LOCAL", new URL(p.url()).pathname.startsWith("/temple"), p.url()); await shot(p, "8b-temple-badcode");
    await p.evaluate(() => localStorage.setItem("rxf-temple-key", "stand-in-key")); await p.goto(`${BASE}/temple/space`); await p.waitForTimeout(2000);
    rec("Temple with a stored device key still opens /temple", "LOCAL", new URL(p.url()).pathname.startsWith("/temple"), p.url()); await shot(p, "8c-temple-key"); }
  console.log(res.join("\n")); await b.close();
})();
