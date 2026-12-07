// Browser check for the masked PIN bar (security correction, 7 Dec 2026). Stand-in session and data; nothing real.
// Run: npx vite dev --host 127.0.0.1 --port 5185 &  then  CHROME=/usr/bin/google-chrome BASE=http://127.0.0.1:5185 node scripts/pin-mask-ui-check.cjs <outdir>
const pw = require("playwright");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5185";
const REF = process.env.SB_REF || "fsftbvchnifshndssowe";
const UID = "00000000-0000-4000-8000-000000000002";
const now = Date.now();
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "wa@example.test", app_metadata: {}, user_metadata: {}, created_at: new Date(now - 9e8).toISOString(), last_sign_in_at: new Date(now - 9e8).toISOString() };
const session = { access_token: "test-access", refresh_token: "test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user };
(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME });
  const res = []; const ok = (n, c) => res.push(`${c ? "PASS" : "FAIL"} ${n}`);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(([k, s, u]) => { localStorage.setItem(k, s); sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), UID]);
  await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().url().includes("/user") ? user : session) }));
  await p.route(/\/rest\/v1\//, (r) => {
    const name = new URL(r.request().url()).pathname.split("/").pop();
    let body = null;
    if (name === "my_pin") body = { pin: "5389" };
    if (name === "hj_web_me") body = { linked: true, profile: null, jobs: [], applications: [], posted: [] };
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  await p.goto(`${BASE}/work/me`); await p.waitForTimeout(2500);
  const bar = p.getByTestId("pin-bar-value");
  ok("PIN bar present", await bar.waitFor({ timeout: 10000 }).then(() => true, () => false));
  ok("PIN masked by default", (await bar.innerText()) === "••••");
  ok("digits not on the page", !(await p.locator("body").innerText()).includes("5389"));
  await p.screenshot({ path: `${OUT}/pin-masked.png` });
  await p.getByRole("button", { name: /^(Show|చూపు)$/ }).click(); await p.waitForTimeout(200);
  ok("tap shows digits", (await bar.innerText()) === "5389");
  await p.screenshot({ path: `${OUT}/pin-shown.png` });
  await p.waitForTimeout(10500);
  ok("hides again after 10 s", (await bar.innerText()) === "••••");
  console.log(res.join("\n")); await browser.close();
  process.exit(res.some((x) => x.startsWith("FAIL")) ? 1 : 0);
})();
