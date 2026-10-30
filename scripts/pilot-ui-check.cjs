// Live UI check on the published site: guest entry, session survives reload and app restart, sign-out locks
// private pages again (shared phone). Run: NODE_PATH=$(npm root -g) node scripts/pilot-ui-check.cjs [url]
const { chromium } = require("playwright");
const BASE = (process.argv[2] || "https://rx-fingertip.lovable.app").replace(/\/$/, "");
let fails = 0;
const ok = (name, cond, note = "") => { if (!cond) fails++; console.log(`${cond ? "PASS" : "FAIL"}  [UI] ${name}${!cond && note ? " — " + note : ""}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 } });
  const p = await ctx.newPage();
  await p.goto(BASE + "/pharmacy", { waitUntil: "networkidle" });
  ok("private page sends a visitor to sign-in", p.url().includes("/auth"), p.url());
  const guest = p.getByRole("button", { name: /ఈ పరికరంలో కొనసాగండి|Continue on this device/ });
  ok("guest button is shown", await guest.isVisible());
  await guest.click();
  await p.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 20000 }).catch(() => {});
  ok("guest enters without email (lands on welcome/home)", /\/(welcome|pharmacy)/.test(p.url()), p.url());
  await p.reload({ waitUntil: "networkidle" });
  ok("still signed in after reload", !p.url().includes("/auth"), p.url());
  const state = await ctx.storageState();
  await ctx.close();
  const ctx2 = await b.newContext({ viewport: { width: 360, height: 780 }, storageState: state });
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + "/pharmacy", { waitUntil: "networkidle" });
  ok("still signed in after closing and reopening the app", !p2.url().includes("/auth"), p2.url());
  const out = p2.getByRole("button", { name: /లాగ్ అవుట్|Sign out/ });
  if (await out.isVisible()) {
    await out.click();
    await p2.waitForTimeout(1500);
    await p2.goto(BASE + "/pharmacy", { waitUntil: "networkidle" });
    ok("after sign-out, private pages need sign-in again (shared phone)", p2.url().includes("/auth"), p2.url());
  } else ok("sign-out button visible", false);
  const ctx3 = await b.newContext();
  const p3 = await ctx3.newPage();
  await p3.goto(BASE + "/pharmacy", { waitUntil: "networkidle" });
  ok("a different browser on the same site is not signed in as that guest", p3.url().includes("/auth"), p3.url());
  await b.close();
  console.log(fails ? `${fails} UI check(s) failed` : "All UI checks passed");
  process.exit(fails ? 1 : 0);
})();
