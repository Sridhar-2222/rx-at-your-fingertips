// Door A (Jobs) roadmap browser check (roadmap v1, 7 Dec 2026). The app runs locally; sign-in and every database call
// are stand-ins here (a fake saved session + routed answers for hj_web_*), so no real account or data is touched.
// Walks every page under A the way a person taps: A → A1 → A1.1 … and saves one phone screenshot per page.
// Run: npx vite dev --port 5184 &   then   node scripts/jobs-roadmap-ui-check.cjs <out-dir>
let pw;
try { pw = require("playwright"); } catch { pw = require(process.env.PW || "playwright-core"); }
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5184";
const REF = process.env.SB_REF || "fsftbvchnifshndssowe";
const UID = "00000000-0000-4000-8000-000000000002";
const now = Date.now();
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "wa@example.test", app_metadata: {}, user_metadata: {}, created_at: new Date(now - 9e8).toISOString() };
const session = { access_token: "test-access", refresh_token: "test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(now / 1000) + 3600, user };
const JOBS = [
  { code: "JB-5", title: "లారీ డ్రైవర్", place: "కరీంనగర్", pay: "₹15000", note: "పగలు షిఫ్ట్", mine: false, applied: false },
  { code: "JB-7", title: "సేల్స్ బాయ్", place: "జగిత్యాల", pay: "₹12000", note: "", mine: false, applied: true },
];
const APPS = [
  { id: "a1", code: "JB-7", title: "సేల్స్ బాయ్", place: "జగిత్యాల", pay: "₹12000", status: "shortlisted", open: true },
  { id: "a2", code: "JB-3", title: "డెలివరీ", place: "కరీంనగర్", pay: "", status: "applied", open: true },
];
let profile = null; // starts with no resume, like a first-time person

(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME });
  const results = [];
  const ok = (name, cond) => results.push(`${cond ? "PASS" : "FAIL"} ${name}`);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  // Saved session + this tab's PIN already opened (pin-gate unlockKey), as on a phone after the person typed the PIN.
  await p.addInitScript(([k, s, u]) => { localStorage.setItem(k, s); sessionStorage.setItem(`rxf-pin-open:${u}`, "1"); }, [`sb-${REF}-auth-token`, JSON.stringify(session), UID]);
  await p.route(/\/auth\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().url().includes("/user") ? user : session) }));
  await p.route(/\/rest\/v1\//, (r) => {
    const name = new URL(r.request().url()).pathname.split("/").pop();
    let body = null;
    if (name === "hj_web_me") body = { linked: true, profile, jobs: JOBS, applications: profile ? APPS : [], posted: [] };
    if (name === "hj_web_save_profile") { const a = JSON.parse(r.request().postData() || "{}"); profile = { code: "HJ-1002", status: "pending", profile: a.p_profile, has_proof: false }; body = "HJ-1002"; }
    if (name === "hj_web_apply") body = profile ? "ok" : "no_profile";
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  const shot = async (n) => { await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); };
  const tap = async (id) => { await p.getByRole("button", { name: new RegExp(`^${id.replace(".", "\\.")}\\b`) }).first().click(); await p.waitForTimeout(300); };
  const heading = async () => (await p.locator("h1").first().innerText()).trim();
  const crumb = async () => (await p.getByRole("navigation", { name: /మీరు ఉన్న చోటు/ }).innerText()).replace(/\s+/g, " ").trim();

  await p.goto(`${BASE}/work/me`);
  await p.locator("h1", { hasText: "ఉద్యోగాలు / పని కొరకు" }).waitFor({ timeout: 90000 });
  await shot("A");
  ok("A opens with 5 numbered rows A1–A5", (await p.getByRole("button", { name: /^A[1-5]\b/ }).count()) === 5);
  ok("path line WhatsApp › A", (await crumb()) === "WhatsApp › A");

  await tap("A1"); await shot("A1");
  ok("A1 = Find jobs with A1.1–A1.4", (await heading()) === "ఉద్యోగాలు వెతకండి" && (await p.getByRole("button", { name: /^A1\.[1-4]\b/ }).count()) === 4);
  await tap("A1.1"); await p.getByText("లారీ డ్రైవర్").waitFor({ timeout: 20000 }); await shot("A1.1-no-resume");
  ok("A1.1 shows the jobs list right on the page", (await p.getByText("సేల్స్ బాయ్").count()) === 1);
  ok("A1.1 without a resume says save resume first, with a button to A2.1", (await p.getByRole("button", { name: /రెజ్యూమ్ \(A2\.1\)/ }).count()) === 1);
  await p.getByRole("button", { name: /రెజ్యూమ్ \(A2\.1\)/ }).click(); await p.waitForTimeout(400); await shot("A2.1-new");
  ok("that button opens A2.1 with the resume form", (await heading()) === "రెజ్యూమ్ చూడు / మార్చు" && (await crumb()) === "WhatsApp › A › A2 › A2.1");
  const fill = async (label, v) => p.getByLabel(new RegExp(label)).fill(v);
  await fill("^పేరు", "Ravi"); await fill("ఏ పని కావాలి", "లారీ డ్రైవర్"); await fill("^ఊరు", "కరీంనగర్");
  await p.getByRole("button", { name: /సేవ్/ }).click(); await p.getByText("Ravi · లారీ డ్రైవర్").waitFor({ timeout: 20000 }); await shot("A2.1-saved");
  ok("resume saves and shows the summary", true);
  await p.getByRole("button", { name: "వెనక్కి · Back" }).click(); await p.waitForTimeout(300);
  ok("back from A2.1 goes to A2", (await heading()) === "నా రెజ్యూమ్"); await shot("A2");
  await tap("A2.3"); await shot("A2.3");
  ok("A2.3 shows the code HJ-1002", (await p.getByText("HJ-1002").count()) === 1);
  await p.getByRole("button", { name: "వెనక్కి · Back" }).click(); await p.getByRole("button", { name: "వెనక్కి · Back" }).click(); await p.waitForTimeout(300);
  ok("two backs return to A", (await heading()) === "ఉద్యోగాలు / పని కొరకు");

  await tap("A1"); await tap("A1.1"); await p.getByText("లారీ డ్రైవర్").waitFor();
  await p.getByRole("button", { name: /అప్లై/ }).first().click(); await p.waitForTimeout(500); await shot("A1.1-applied");
  ok("with a resume, Apply works on A1.1", (await p.getByText(/✅/).count()) >= 1);
  await p.getByRole("button", { name: "వెనక్కి · Back" }).click(); await tap("A1.2"); await shot("A1.2-coming");
  ok("A1.2 Part-time says Coming soon (no dead button)", (await p.getByText("త్వరలో వస్తుంది").count()) === 1);

  await p.getByRole("button", { name: "⌂ హోమ్" }).click(); await p.waitForTimeout(300);
  ok("Home returns to A", (await heading()) === "ఉద్యోగాలు / పని కొరకు");
  await tap("A3"); await shot("A3");
  await tap("A3.1"); await shot("A3.1");
  ok("A3.1 Mock interview opens WhatsApp MOCK", (await p.getByRole("link", { name: "తెరవండి · Open" }).getAttribute("href")).endsWith("text=MOCK"));
  await p.getByRole("button", { name: "వెనక్కి · Back" }).click(); await tap("A3.3");
  ok("A3.3 Learn & teach opens /learn-teach", (await p.getByRole("link", { name: "తెరవండి · Open" }).getAttribute("href")) === "/learn-teach");
  await p.getByRole("button", { name: "⌂ హోమ్" }).click(); await tap("A4"); await shot("A4");
  await tap("A4.2"); await p.getByText("సేల్స్ బాయ్").waitFor(); await shot("A4.2");
  ok("A4.2 lists the shortlisted job with Yes / No", (await p.getByRole("button", { name: /అవును/ }).count()) === 1);
  await p.getByRole("button", { name: "వెనక్కి · Back" }).click(); await tap("A4.1"); await shot("A4.1");
  ok("A4.1 lists both applications", (await p.getByText("డెలివరీ").count()) === 1);
  await p.getByRole("button", { name: "⌂ హోమ్" }).click(); await tap("A5"); await shot("A5");
  await tap("A5.1");
  ok("A5.1 My circles opens /circles", (await p.getByRole("link", { name: "తెరవండి · Open" }).getAttribute("href")) === "/circles");
  await p.getByRole("button", { name: "? సహాయం" }).click(); await shot("A5.1-help");
  ok("Help explains the numbered rows", (await p.getByText(/నంబర్ ఉన్న వరుస నొక్కండి/).count()) === 1);

  await p.goto(`${BASE}/work/me?p=B1`);
  const refused = await p.locator("h1", { hasText: "ఉద్యోగాలు / పని కొరకు" }).waitFor({ timeout: 60000 }).then(() => true, () => false);
  if (!refused) console.log("outside-A page shows:", await heading());
  ok("a page outside door A is refused (shows A)", refused);
  console.log(results.join("\n"));
  await browser.close();
  if (results.some((r) => r.startsWith("FAIL"))) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
