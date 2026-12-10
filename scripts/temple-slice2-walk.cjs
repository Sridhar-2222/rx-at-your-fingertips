// Slice 2 walk: Special programmes (six types) and the Sanatana door. Local app, network stubbed.
const pw = require("playwright"); const OUT = process.argv[2] || ".", BASE = "http://127.0.0.1:5190";
(async () => {
  const b = await pw.chromium.launch(); const res = []; const rec = (n, v) => res.push(`${v ? "PASS" : "FAIL"} ${n}`);
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.route(/\/(rest|auth|functions)\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "null" }));
  await p.goto(`${BASE}/temple/space`); await p.waitForTimeout(2500);
  await p.getByRole("button", { name: "ప్రత్యేక కార్యక్రమాలు" }).click(); await p.waitForTimeout(3000);
  await p.screenshot({ path: `${OUT}/special-types.png`, fullPage: true });
  const t = await p.locator('[data-testid="programme-types"]').innerText();
  for (const x of ["నిత్య కార్యక్రమాలు", "నెలవారీ కార్యక్రమాలు", "మాలలు · దీక్షలు", "భజనలు", "యజ్ఞాలు · హోమాలు", "ప్రత్యేక పూజలు"]) rec(`type: ${x}`, t.includes(x));
  rec("exactly six rows", (await p.locator('[data-testid="programme-types"] > *').count()) === 6);
  await p.getByText("యజ్ఞాలు · హోమాలు").click(); await p.waitForTimeout(600); await p.screenshot({ path: `${OUT}/special-yajna-empty.png` });
  await p.goto(`${BASE}/temple/space`); await p.waitForTimeout(2000);
  await p.locator('[data-testid="box-main-dharma"]').click(); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${OUT}/sanatana-door.png`, fullPage: true });
  const d = await p.locator("body").innerText();
  for (const x of ["ధర్మం · గ్రంథాలు", "జీవన విధానం", "Yoga & meditation", "Astrology"]) rec(`sanatana: ${x}`, d.includes(x));
  rec("no Mahadev / Temple Space box inside Sanatana", !d.includes("మహాదేవ్"));
  console.log(res.join("\n")); await b.close();
})();
