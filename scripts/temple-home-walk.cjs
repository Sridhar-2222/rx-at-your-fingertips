// Revised Temple Circles Home walk (10 Dec 2026). Local app, every network call stubbed (nothing live).
const pw = require("playwright"); const OUT = process.argv[2] || ".", BASE = "http://127.0.0.1:5190";
(async () => {
  const b = await pw.chromium.launch(); const res = []; const rec = (n, v, u) => res.push(`${v ? "PASS" : "FAIL"} ${n}${u ? " -> " + u : ""}`);
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.route(/\/(rest|auth|functions)\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "null" }));
  const home = async () => { await p.goto(`${BASE}/temple/space`); await p.waitForTimeout(2500); };
  await home(); await p.screenshot({ path: `${OUT}/home.png`, fullPage: true });
  rec("Home has exactly four boxes", (await p.locator('[data-testid^="box-main-"]').count()) === 4);
  const txt = await p.locator("body").innerText();
  for (const t of ["మన దేవాలయం", "పుణ్యక్షేత్రాలు", "సనాతన ధర్మం", "సర్కిల్స్", "ప్రత్యేక కార్యక్రమాలు", "దర్శనం", "Yoga & meditation", "Astrology", "Palmistry", "Vastu"]) rec(`text: ${t}`, txt.includes(t));
  const tap = async (label, id, after) => { await home(); await p.locator(`[data-testid="${id}"]`).click(); await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${label}.png` }); rec(`${label} opens`, after ? await after() : true, p.url()); };
  await tap("temple-main", "box-main-temple", async () => /view=pujari/.test(p.url()) || (await p.locator("h1").innerText()).length > 0);
  await tap("pilgrim-main", "box-main-pilgrim");
  await tap("dharma-main", "box-main-dharma");
  await tap("circles-main", "box-main-circles", async () => (await p.locator("body").innerText()).includes("గుడి సర్కిల్స్"));
  await home(); await p.getByRole("button", { name: "దర్శనం" }).click(); await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/darshan.png` });
  await p.getByRole("button", { name: /హోమ్/ }).click(); await p.waitForTimeout(800);
  rec("Home button returns to the four boxes", (await p.locator('[data-testid^="box-main-"]').count()) === 4);
  console.log(res.join("\n")); await b.close();
})();
