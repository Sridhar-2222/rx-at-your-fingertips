// Sign-out semantics (supervisor 7557306482): local logout, online server revocation, offline failure. Isolated fixtures:
// every temple_* RPC is a stand-in (SIMULATION; no live project). Run: vite dev --host 127.0.0.1 --port 5182, then node scripts/temple-signout-check.cjs
const { chromium, devices } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:5182", KEY = "b".repeat(64);
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,OPTIONS" };
(async () => {
  const browser = await chromium.launch(); let bad = 0;
  const ok = (n, c, x = "") => { console.log(`${c ? "PASS" : "FAIL"} ${n} ${x}`); if (!c) bad = 1; };
  for (const mode of ["online", "server-error", "offline"]) {
    const ctx = await browser.newContext({ ...devices["Pixel 7"] }); const page = await ctx.newPage(); const calls = [];
    await page.addInitScript((k) => { if (!localStorage.getItem("__s")) { localStorage.setItem("rxf-temple-key", k); localStorage.setItem("__s", "1"); } }, KEY);
    await page.route(/supabase\.co\/rest\/v1\/rpc\/(temple_[a-z_]+)/, async (route) => {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const fn = route.request().url().match(/rpc\/(temple_[a-z_]+)/)[1]; calls.push(fn);
      if (fn === "temple_web_signout") {
        if (mode === "offline") return route.abort("internetdisconnected");
        if (mode === "server-error") return route.fulfill({ status: 500, headers: { ...cors, "content-type": "application/json" }, body: '{"message":"boom"}' });
      }
      const body = fn === "temple_web_browse" ? { temples: [], live: [], poojas: [] } : fn === "temple_space_do" ? { name: "Devotee", admin: [], joined: [] } : fn === "temple_web_signout" ? true : null;
      return route.fulfill({ status: 200, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(body) });
    });
    await page.goto(BASE + "/temple/space"); await page.waitForLoadState("networkidle"); await page.waitForTimeout(500);
    const btn = page.getByText(/సైన్ అవుట్/).first();
    const visible = await btn.isVisible().catch(() => false);
    ok(`[${mode}] sign-out button visible with a saved key`, visible);
    if (!visible) { await ctx.close(); continue; }
    await btn.click(); await page.waitForTimeout(800);
    const local = await page.evaluate(() => localStorage.getItem("rxf-temple-key"));
    ok(`[${mode}] local key removed at once`, local === null, String(local));
    ok(`[${mode}] server revoke attempted exactly once`, calls.filter((c) => c === "temple_web_signout").length === 1, calls.join(","));
    const before = calls.filter((c) => c === "temple_web_signout").length;
    await page.reload(); await page.waitForLoadState("networkidle"); await page.waitForTimeout(500);
    const after = calls.filter((c) => c === "temple_web_signout").length;
    console.log(`INFO [${mode}] after reload retries=${after - before} (0 = revocation is never retried; key stays valid server-side if the call failed)`);
    await ctx.close();
  }
  await browser.close(); process.exitCode = bad;
})();
