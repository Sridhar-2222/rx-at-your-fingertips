const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text().slice(0, 200)); });
  await p.goto("http://127.0.0.1:8765/bench.html"); await p.waitForFunction(() => window.ready === true, null, { timeout: 30000 });
  const t0 = Date.now(); const res = await p.evaluate(() => window.runBench()); console.log("images:", res.length, "seconds:", Math.round((Date.now() - t0) / 1000));
  fs.writeFileSync(path.join(__dirname, "reads.json"), JSON.stringify(res)); await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
