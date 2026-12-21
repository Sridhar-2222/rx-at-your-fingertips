// Sanatana Dharma walk: nine independent destinations, Back/Home. Local app, network stubbed; nothing live.
const pw = require("playwright"); const OUT = process.argv[2] || ".", BASE = "http://127.0.0.1:5190";
const NINE = ["ధర్మం", "జీవన విధానం", "గ్రంథాలు", "యోగం & ధ్యానం", "జ్యోతిష్య శాస్త్రం", "హస్త సాముద్రికం", "వాస్తు శాస్త్రం", "ఖగోళ శాస్త్రం", "పంచాంగం"];
const IDS = ["dharma", "jeevana", "granthalu", "yoga", "astrology", "palmistry", "vastu", "astronomy", "panchangam"];
(async () => {
  const b = await pw.chromium.launch(); const res = []; const rec = (n, v, u) => res.push(`${v ? "PASS" : "FAIL"} ${n}${u ? " -> " + u : ""}`);
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.route(/\/(rest|auth|functions)\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "null" }));
  const home = async () => { await p.goto(`${BASE}/temple/space`); await p.waitForTimeout(2500); };
  await home(); await p.waitForTimeout(1500); await p.locator('[data-testid="box-main-dharma"]').click(); await p.locator('[data-testid="door-list-sanatani"]').waitFor({ timeout: 15000 }); await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/sanatana-nine.png`, fullPage: true });
  const list = await p.locator('[data-testid="door-list-sanatani"] > li').allInnerTexts();
  rec("exactly nine buttons in the agreed order", JSON.stringify(list.map((x) => x.replace(/[◦›\n]/g, "").trim())) === JSON.stringify(NINE), list.length + " rows");
  for (let i = 0; i < 9; i++) {
    await p.goto(`${BASE}/temple/space?v=sanatani`); await p.waitForTimeout(1800);
    await p.locator('[data-testid="door-list-sanatani"] > li').nth(i).locator("button").click(); await p.waitForTimeout(1200);
    const ok = p.url().includes(`v=${IDS[i]}`) && (await p.locator(`[data-testid="topic-${IDS[i]}"]`).count()) === 1;
    rec(`${NINE[i]} opens its own page`, ok, p.url());
    if (i === 2) { await p.screenshot({ path: `${OUT}/topic-granthalu.png`, fullPage: true }); rec("Gita inside గ్రంథాలు", (await p.locator("body").innerText()).includes("భగవద్గీత")); }
    if (i === 1) { await p.screenshot({ path: `${OUT}/topic-jeevana.png`, fullPage: true }); const t = await p.locator('[data-testid="topic-jeevana"] h2').count(); rec("seven Jeevana subjects", t === 7, t + " sections"); }
    if (i === 4) await p.screenshot({ path: `${OUT}/topic-astrology.png`, fullPage: true });
  }
  await p.goto(`${BASE}/temple/space?v=sanatani`); await p.waitForTimeout(1800);
  await p.locator('[data-testid="door-list-sanatani"] > li').nth(6).locator("button").click(); await p.waitForTimeout(1000);
  await p.getByRole("button", { name: /వెనుకకు/ }).click(); await p.waitForTimeout(1000);
  rec("Back from వాస్తు returns to the Sanatana list", /v=sanatani/.test(p.url()), p.url());
  await p.goto(`${BASE}/temple/space?v=vastu`); await p.waitForTimeout(2000);
  await p.getByRole("button", { name: /హోమ్/ }).click(); await p.waitForTimeout(1200);
  rec("Home returns to the four boxes", (await p.locator('[data-testid^="box-main-"]').count()) === 4);
  await home();
  for (const [name, id] of [["యోగం & ధ్యానం", "yoga"], ["జ్యోతిష్య శాస్త్రం", "astrology"], ["హస్త సాముద్రికం", "palmistry"], ["వాస్తు శాస్త్రం", "vastu"]]) {
    await home(); await p.locator('[data-testid="box-dharma"]').getByRole("button", { name }).click(); await p.waitForTimeout(1000);
    rec(`Home small button ${name} opens ${id}`, p.url().includes(`v=${id}`), p.url());
  }
  console.log(res.join("\n")); await b.close();
})();
