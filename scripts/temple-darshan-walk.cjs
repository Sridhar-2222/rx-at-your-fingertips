// Darshan screen walk: empty data, then stand-in data. Network stubbed; nothing live.
const pw = require("playwright"); const OUT = process.argv[2] || ".", BASE = "http://127.0.0.1:5190";
const full = { temple: { id: "t1", name: "స్టాండ్-ఇన్ గుడి", town: null, deity: null, about: null, timings: "ఉదయం 6 – 12\nసాయంత్రం 4 – 8", festivals: null },
  sevas: [], posts: [], live: [{ title: "ఉదయ హారతి", youtube_id: "dQw4w9WgXcQ", code: "TD1" }],
  media: [ { id: "p1", kind: "photo", caption: "నేటి అలంకారం", youtube_id: null, temple: "t1", temple_name: "x", image: null },
    { id: "p2", kind: "photo", caption: "గత ఫోటో", youtube_id: null, temple: "t1", temple_name: "x", image: null },
    { id: "v1", kind: "video", caption: "హారతి వీడియో", youtube_id: "dQw4w9WgXcQ", temple: "t1", temple_name: "x" } ] };
(async () => {
  const b = await pw.chromium.launch(); const res = []; const rec = (n, v) => res.push(`${v ? "PASS" : "FAIL"} ${n}`);
  async function open(pub, name) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await p.route(/\/(rest|auth|functions)\/v1\//, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "null" }));
    await p.route(/\/rest\/v1\/rpc\/temple_space_public/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(pub) }));
    await p.route(/\/rest\/v1\/rpc\/temple_web_browse/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ temples: [{ id: "11111111-1111-4111-8111-111111111111", name: "స్టాండ్-ఇన్ గుడి", town: null }], live: [], events: [] }) }));
    await p.addInitScript(() => localStorage.setItem("rxf-temple-pick", "11111111-1111-4111-8111-111111111111"));
    await p.goto(`${BASE}/temple/space?v=live`); await p.waitForTimeout(4000);
    await p.screenshot({ path: `${OUT}/darshan-${name}.png`, fullPage: true }); return p;
  }
  let p = await open(null, "empty"); let t = await p.locator('[data-testid="darshan"]').innerText();
  rec("empty: six sections in order", ["పూజారి వేదిక", "నేటి దర్శనం", "దర్శన వీడియోలు", "ప్రత్యక్ష దర్శనం", "గత దర్శనాలు", "దర్శన సమయాలు"].every((x, i, a) => t.includes(x) && (i === 0 || t.indexOf(x) > t.indexOf(a[i - 1]))));
  rec("empty: no fake content (only 'ఇంకా లేదు'-type lines)", !/స్టాండ్-ఇన్|నేటి అలంకారం/.test(t));
  rec("Pujari Vedika button is first", (await p.locator('[data-testid="darshan"] > *').first().getAttribute("data-testid")) === "darshan-pujari");
  p = await open(full, "data"); t = await p.locator('[data-testid="darshan"]').innerText();
  rec("data: latest photo, video, live, archive, timings shown", ["నేటి అలంకారం", "హారతి వీడియో", "ఉదయ హారతి", "గత ఫోటో", "ఉదయం 6 – 12"].every((x) => t.includes(x)));
  await p.locator('[data-testid="darshan-pujari"]').click(); await p.waitForTimeout(1500);
  rec("Pujari Vedika button opens Pujari space", /v=pujari/.test(p.url())); await p.screenshot({ path: `${OUT}/darshan-to-pujari.png` });
  await p.getByRole("button", { name: /హోమ్/ }).click(); await p.waitForTimeout(1200);
  rec("Home returns to four boxes", (await p.locator('[data-testid^="box-main-"]').count()) === 4);
  await p.goto(`${BASE}/temple/space?v=live`); await p.waitForTimeout(3000); await p.getByRole("button", { name: /వెనుకకు/ }).click(); await p.waitForTimeout(1000);
  rec("Back leaves the Darshan screen", !/v=live/.test(p.url()));
  console.log(res.join("\n")); await b.close();
})();
