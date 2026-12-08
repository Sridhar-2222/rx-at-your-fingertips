// Sanatani Consultations phone-screen check (6 Dec 2026). The app runs locally; every sc_* call is answered by a small
// stand-in here and /api/sanatani-assist returns a canned answer, so the screens and flows run WITHOUT the live project
// or any AI. Database rules are tested by supabase/tests/99zzf_sanatani_consultations.sql.
// Run: npx vite dev --port 5182 &  then  node scripts/sanatani-consult-ui-check.cjs <out-dir>
const { chromium, devices } = require("playwright");
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5182";
const KEY = "a".repeat(64);
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,OPTIONS" };
let me = { consultant: null, name: "Lakshmi", bookings: [], following: [] };
const page0 = { word: "vastu-rao", name: "Rao garu", title: "వాస్తు నిపుణులు", town: "Karimnagar", languages: ["తెలుగు"], categories: ["vastu", "muhurta"],
  experience_years: 20, has_photo: false, services: 1, followers: 3, live_now: true, about: "ఇళ్ల వాస్తు పరిశీలన.", hours: "ఉదయం 9–12", photo: null, ai_on: true,
  service_list: [{ id: "s1", category: "vastu", title: "ఇంటి వాస్తు పరిశీలన", details: null, modes: ["in_person", "phone"], minutes: 60, fee_paise: 150000, active: true }],
  posts: [{ id: "p1", kind: "live", audience: "all", title: "వాస్తు ప్రశ్నోత్తరాలు", body: null, youtube_id: "abcdefghijk", starts_at: new Date().toISOString(), created_at: new Date().toISOString(), hidden: false }],
  pinned: null };
const calls = [];
function answer(fn, body) {
  calls.push({ fn, op: body.p_op, args: body.p_args });
  if (fn === "sc_browse") return [page0];
  if (fn === "sc_public") return body.p_word === "vastu-rao" ? page0 : null;
  if (fn === "sc_do") {
    const a = body.p_args || {};
    if (body.p_op === "me") return me;
    if (body.p_op === "book") { me.bookings.unshift({ id: "b1", word: "vastu-rao", consultant_name: "Rao garu", service_title: "ఇంటి వాస్తు పరిశీలన", fee_paise: 150000, mode: a.mode, wanted_at: a.wanted_at, confirmed_at: null, note: a.note, reply: null, status: "requested", phone: null }); return { id: "b1" }; }
    if (body.p_op === "follow") { me.following = [page0]; return { following: true }; }
    if (body.p_op === "circle_feed") return [];
    if (body.p_op === "profile_save") {
      if (/వేద|vedic|sanskrit/i.test(a.title || "")) return { __error: "excluded_topic" };
      me.consultant = { ...page0, word: a.word, name: a.name, title: a.title, categories: a.categories, service_list: [], posts: [], status: "draft", hidden: false, hidden_reason: null, ai_on: false, ai_notes: null, reports: 0, visible: false, live_now: false, followers: 0, services: 0 };
      return { word: a.word };
    }
    if (body.p_op === "service_save") { me.consultant.service_list.push({ id: "s9", category: a.category, title: a.title, details: a.details, modes: a.modes, minutes: Number(a.minutes) || null, fee_paise: a.fee_paise === "" ? null : Number(a.fee_paise), active: true }); return { id: "s9" }; }
    if (body.p_op === "set_status") { me.consultant.status = a.status; me.consultant.visible = true; return { status: a.status }; }
    if (body.p_op === "bookings") return [{ id: "b7", service_title: "ఇంటి వాస్తు పరిశీలన", fee_paise: 150000, mode: "phone", wanted_at: new Date().toISOString(), confirmed_at: null, note: "కొత్త ఇల్లు", reply: null, status: "requested", created_at: new Date().toISOString(), name: "Ravi", phone: null }];
    if (body.p_op === "booking_set") return { ok: true };
    if (body.p_op === "followers") return { count: 0, names: [] };
  }
  return null;
}
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript((k) => { try { localStorage.setItem("rxf-temple-key", k); } catch { /* the YouTube frame has no storage */ } }, KEY);
  await page.route(/supabase\.co\/rest\/v1\/rpc\/(sc_[a-z_]+)/, async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const fn = route.request().url().match(/rpc\/(sc_[a-z_]+)/)[1];
    if (process.env.DEBUG) console.log("RPC", fn, route.request().postData());
    const r = answer(fn, JSON.parse(route.request().postData() || "{}"));
    if (r && r.__error) return route.fulfill({ status: 400, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify({ message: r.__error }) });
    return route.fulfill({ status: 200, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(r) });
  });
  await page.route("**/api/sanatani-assist", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, answered: true, answer: "ఫోన్‌లో, నేరుగా రెండూ చేస్తారు. రుసుము ₹1,500." }) }));
  const go = async (u) => { await page.goto(u); await page.waitForLoadState("networkidle"); };
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png`, fullPage: true });
  const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"} ${name}`); if (!cond) process.exitCode = 1; };

  await page.goto(`${BASE}/temple/space`);
  await page.waitForSelector('[data-testid="door-sanatani"]');
  await page.click('[data-testid="door-sanatani"]');
  await page.waitForSelector('[data-testid="door-list-sanatani"] a[href="/temple/consult"]');
  ok("the సనాతని door lists Consultations", await page.isVisible('[data-testid="door-list-sanatani"] a[href="/temple/consult"]'));
  await shot("01-home-tile");
  await page.click('[data-testid="door-list-sanatani"] a[href="/temple/consult"]');
  await page.waitForURL(/\/temple\/consult/);
  await page.waitForLoadState("networkidle"); // let the page come alive before tapping
  for (const t of ["వాస్తు", "జ్యోతిష్యం", "ఖగోళ శాస్త్రం", "ముహూర్తాలు", "పంచాంగం", "క్రతువులు", "పూజా విధానాలు", "యోగం · ధ్యానం", "తీర్థయాత్రలు", "ధర్మ సందేహాలు", "జీవన విధానం", "భక్తి సంగీతం", "ఇతర సంప్రదింపులు"])
    ok(`category shown: ${t}`, await page.getByRole("button", { name: t, exact: false }).first().isVisible());
  ok("no Vedas / Sanskrit / Agama category", !(await page.getByText(/వేదాలు|సంస్కృతం|ఆగమ/).count()));
  await shot("02-categories");
  await page.getByRole("button", { name: "వాస్తు" }).first().click();
  await page.getByText("Rao garu").first().waitFor();
  await shot("03-vastu-list");
  await page.getByText("Rao garu").first().click();
  await page.waitForSelector('[data-testid="consultant-page"]');
  await page.waitForLoadState("networkidle");
  ok("public page shows the charge", await page.getByText("₹1,500").first().isVisible());
  ok("live session marked", await page.getByText("ఇప్పుడు ప్రత్యక్షం").first().isVisible());
  ok("no phone number on the public page", !/\d{10}/.test(await page.locator('[data-testid="consultant-page"]').innerText()));
  await shot("04-consultant-page");
  await page.getByRole("button", { name: /వలయంలో చేరండి/ }).click();
  await page.getByText("✓ వలయంలో చేరారు").waitFor();
  ok("follow works", true);
  await page.getByRole("button", { name: /బుక్ చేయండి/ }).first().click();
  const when = new Date(Date.now() + 2 * 86400e3); const pad = (x) => String(x).padStart(2, "0");
  await page.fill('input[type="datetime-local"]', `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T10:30`);
  await page.getByRole("button", { name: "పంపండి" }).click();
  await page.getByText(/అభ్యర్థన పంపాం/).waitFor();
  ok("booking request sent", calls.some((c) => c.op === "book" && c.args.mode === "in_person"));
  await page.fill('textarea[placeholder^="ఉదా: ఇంటికి"]', "ఫోన్‌లో చెబుతారా?");
  await page.getByRole("button", { name: "అడగండి" }).click();
  await page.getByText(/రుసుము ₹1,500/).last().waitFor();
  ok("AI assistant answers", true);
  await shot("05-booked-and-asked");

  await go(`${BASE}/temple/consult?t=bookings`);
  await page.getByText("⏳ వేచి ఉంది").waitFor();
  ok("my bookings lists the request (no phone before confirm)", !(await page.getByText("📞 కాల్").count()));
  await shot("06-my-bookings");

  await go(`${BASE}/temple/consult?t=desk`);
  await page.getByText("సలహాదారుగా చేరండి").waitFor();
  await page.getByLabel("మీ హోదా", { exact: false }).fill("Vedic scholar");
  await page.getByRole("button", { name: /జ్యోతిష్యం/ }).click();
  await page.getByRole("button", { name: "నా పేజీ తయారు చేయండి" }).click();
  ok("excluded title refused on the phone", await page.getByText("వేదాలు, సంస్కృతం, ఆగమ శాస్త్రం సంప్రదింపుల్లో లేవు").isVisible());
  await page.getByLabel("మీ హోదా", { exact: false }).fill("జ్యోతిష్య సలహాదారు");
  await page.getByLabel("పేజీ పేరు", { exact: false }).fill("lakshmi-jyotisha");
  await page.getByRole("button", { name: "నా పేజీ తయారు చేయండి" }).click();
  await page.getByText("📝 ఇంకా ప్రచురించలేదు").waitFor();
  ok("consultant page created as draft", calls.some((c) => c.op === "profile_save" && c.args.word === "lakshmi-jyotisha"));
  await shot("07-desk");
  await page.getByRole("button", { name: /సేవలు · రుసుము/ }).click();
  await page.fill('input[placeholder^="సేవ పేరు"]', "జాతక పరిశీలన");
  await page.getByLabel(/రుసుము ₹/).fill("501");
  await page.getByRole("button", { name: "భద్రపరచండి" }).click();
  await page.getByText("₹501").waitFor();
  ok("service with charge saved", calls.some((c) => c.op === "service_save" && c.args.fee_paise === "50100"));
  await page.getByRole("button", { name: "← నా డెస్క్" }).click();
  await page.getByRole("button", { name: "🟢 ప్రచురించండి" }).click();
  await page.getByText("🟢 పేజీ అందరికీ కనిపిస్తోంది").waitFor();
  ok("published", true);
  await page.getByRole("button", { name: /అపాయింట్‌మెంట్‌లు/ }).click();
  await page.getByText("Ravi").waitFor();
  await page.getByRole("button", { name: "✅ ఖరారు" }).click();
  await page.getByText("✓ ఖరారు చేశాం").waitFor();
  ok("appointment confirmed", calls.some((c) => c.op === "booking_set" && c.args.status === "confirmed"));
  await shot("08-appointments");
  await page.getByRole("button", { name: "← నా డెస్క్" }).click();
  await page.getByRole("button", { name: /ప్రచారం/ }).click();
  ok("share text has the page link", await page.getByText("/temple/c/lakshmi-jyotisha").first().isVisible());
  await shot("09-promote");
  ok("no page errors", errors.length === 0);
  if (errors.length) console.log(errors.join("\n"));
  await browser.close();
})();
