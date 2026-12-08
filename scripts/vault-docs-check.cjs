// Fingertip Store "My documents" check (owner, 5 Dec 2026: upload a dummy photo or PDF, reopen after restarting the app,
// a second account cannot see it). The app runs locally in a phone-sized browser with a SAVED browser profile (so closing
// and opening it again is like restarting the app: IndexedDB and storage survive). Sign-in is a stand-in session for two
// synthetic accounts; every Supabase call is answered here, nothing touches the live project. Files are made here (a
// 1×1 PNG and a one-line PDF). Run: npx vite dev --host 127.0.0.1 --port 5183 &  then
//   BASE=http://127.0.0.1:5183 node scripts/vault-docs-check.cjs <out-dir>
const { chromium } = require("playwright");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5183";
const REF = "fsftbvchnifshndssowe";
const A = { id: "aaaaaaaa-1111-4111-8111-111111111111", email: "test-a@example.invalid" };
const B = { id: "bbbbbbbb-2222-4222-8222-222222222222", email: "test-b@example.invalid" };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 86400;
function sessionFor(u) {
  const user = { id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {} };
  return { user, session: { access_token: `${b64({ alg: "HS256" })}.${b64({ sub: u.id, role: "authenticated", email: u.email, exp })}.x`, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "r", user } };
}
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS", "access-control-expose-headers": "content-range" };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name); } };

async function open(dir, who) {
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const { user, session } = sessionFor(who);
  await ctx.route(/supabase\.co/, (route) => {
    const req = route.request(), p = new URL(req.url()).pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const json = (body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body), headers: { ...cors, "content-range": "*/0" } });
    if (p === "/auth/v1/user") return json(user);
    return json(/vnd\.pgrst\.object/.test(req.headers()["accept"] || "") ? null : []);
  });
  // The account signed in on this "phone" (as after a sign-in): set before the page's own code runs. The Store's phone PIN
  // is marked as already typed for this visit (the PIN screen itself is not what this check is about).
  await ctx.addInitScript(([k, v, u]) => { localStorage.setItem(k, v); localStorage.setItem("rxf-lang", "en"); sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), who.id]);
  const page = ctx.pages()[0] || (await ctx.newPage());
  page.on("pageerror", (e) => console.log("  page error:", String(e).split("\n")[0]));
  await page.goto(`${BASE}/vault/documents`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { level: 1 }).waitFor({ timeout: 30000 });
  return { ctx, page };
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rxf-phone-"));
  // 1. Account A saves a dummy photo and a dummy PDF.
  let { ctx, page } = await open(dir, A);
  await page.locator('input[type="file"]').setInputFiles([
    { name: "dummy-photo.png", mimeType: "image/png", buffer: PNG },
    { name: "dummy-paper.pdf", mimeType: "application/pdf", buffer: PDF },
  ]);
  await page.getByText(/Saved: 2/).waitFor({ timeout: 15000 }).catch(() => undefined);
  ok("A: both dummy files saved", await page.getByText(/Saved: 2/).isVisible());
  ok("A: photo listed", await page.getByText("dummy-photo.png").first().isVisible());
  ok("A: PDF listed", await page.getByText("dummy-paper.pdf").first().isVisible());
  await page.screenshot({ path: `${OUT}/vault-1-saved.png`, fullPage: true });
  await ctx.close();

  // 2. "Restart the app": same profile, new browser process.
  ({ ctx, page } = await open(dir, A));
  await page.getByText("dummy-photo.png").first().waitFor({ timeout: 15000 }).catch(() => undefined);
  ok("A after restart: photo still listed", await page.getByText("dummy-photo.png").first().isVisible());
  ok("A after restart: PDF still listed", await page.getByText("dummy-paper.pdf").first().isVisible());
  // Reopen: the photo shows on the page; the PDF opens as a re-typed copy in a new tab.
  const photoCard = page.locator("li", { hasText: "dummy-photo.png" });
  await photoCard.getByRole("button", { name: "View" }).click();
  await photoCard.locator("img").waitFor({ timeout: 10000 }).catch(() => undefined);
  ok("A after restart: photo opens", await photoCard.locator("img").isVisible());
  // Headless Chromium has no PDF viewer (a PDF tab becomes a download), so the check looks at what the page asks the
  // phone to open: a re-typed application/pdf copy of the saved file.
  await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
  await page.locator("li", { hasText: "dummy-paper.pdf" }).getByRole("button", { name: "View" }).click();
  await page.waitForTimeout(800);
  const opened = await page.evaluate(async () => {
    const u = window.__opened[0];
    if (!u) return null;
    const b = await (await fetch(u)).blob();
    return { type: b.type, start: (await b.text()).slice(0, 8) };
  }).catch(() => null);
  ok("A after restart: PDF opens as a PDF copy", !!opened && opened.type === "application/pdf" && opened.start.startsWith("%PDF"));
  await page.screenshot({ path: `${OUT}/vault-2-after-restart.png`, fullPage: true });
  await ctx.close();

  // 3. A second account signs in on the same phone.
  ({ ctx, page } = await open(dir, B));
  await page.waitForTimeout(2500);
  ok("B: cannot see A's photo", (await page.getByText("dummy-photo.png").count()) === 0);
  ok("B: cannot see A's PDF", (await page.getByText("dummy-paper.pdf").count()) === 0);
  await page.screenshot({ path: `${OUT}/vault-3-second-account.png`, fullPage: true });
  await ctx.close();

  // 4. Back to A: still there.
  ({ ctx, page } = await open(dir, A));
  await page.getByText("dummy-paper.pdf").first().waitFor({ timeout: 15000 }).catch(() => undefined);
  ok("A again: documents still there", await page.getByText("dummy-paper.pdf").first().isVisible());
  await ctx.close();
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
