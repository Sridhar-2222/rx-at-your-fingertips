// BX-2b live call browser check. The app runs locally with VITE_BIZ_EXEC=on; the business read, /api/live-token, the
// microphone and the Gemini socket are ALL stand-ins here, so no AI is called and nothing is spent.
// Run: VITE_BIZ_EXEC=on npx vite dev --port 5182 &   then   node scripts/live-call-ui-check.cjs <out-dir>
// Needs playwright (or playwright-core with CHROME=/path/to/chrome).
let pw;
try { pw = require("playwright"); } catch { pw = require(process.env.PW || "playwright-core"); }
const OUT = process.argv[2] || ".", BASE = process.env.BASE || "http://127.0.0.1:5182";
const BIZ = { name: "Demo Hospital", kind: "hospital", kb: [{ topic: "hours", title: "hours", body: "OP 9 to 1", keywords: [] }] };

const fakes = () => {
  window.__sent = []; window.__url = ""; window.__played = 0;
  class FakeWS {
    constructor(url) { this.url = url; window.__url = url; this.readyState = 0; window.__ws = this; (window.__sockets = window.__sockets || []).push(this); this.sent = []; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 50); }
    send(m) { window.__sent.push(m); this.sent.push(m); if (m.includes('"setup"')) setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify({ setupComplete: {} }) }), 50); }
    close() { this.readyState = 3; }
  }
  FakeWS.OPEN = 1;
  window.WebSocket = FakeWS;
  window.__push = (o) => window.__ws.onmessage({ data: JSON.stringify(o) });
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext(); const osc = ctx.createOscillator(); const dst = ctx.createMediaStreamDestination();
    osc.connect(dst); osc.start(); return dst.stream;
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { window.__played++; return start.apply(this, a); };
};

(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME, args: ["--autoplay-policy=no-user-gesture-required"] });
  const results = [];
  const ok = (name, cond) => { results.push(`${cond ? "PASS" : "FAIL"} ${name}`); };
  async function page(tokenAnswer) {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await p.addInitScript(fakes);
    await p.route("**/rest/v1/rpc/biz_talk_read", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(BIZ) }));
    await p.route("**/api/live-token", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tokenAnswer) }));
    await p.goto(`${BASE}/talk/${process.env.WORD || "rxdemo"}`);
    await p.getByRole("button", { name: /లైవ్ కాల్/ }).waitFor({ timeout: 30000 });
    return p;
  }

  const p = await page({ ok: true, token: "auth_tokens/test1234567", model: "models/test-live", ws: "wss://fake.test/live", endsAt: new Date(Date.now() + 900000).toISOString() });
  await p.screenshot({ path: `${OUT}/live-call-1-idle.png` });
  await p.getByRole("button", { name: /లైవ్ కాల్/ }).click();
  await p.getByText(/మధ్యలో ఆపి అడగవచ్చు/).waitFor({ timeout: 10000 });
  await p.waitForTimeout(1200);
  const s = await p.evaluate(() => ({ sent: window.__sent, url: window.__url }));
  ok("socket opened with the token as access_token", s.url === "wss://fake.test/live?access_token=auth_tokens%2Ftest1234567");
  ok("first message is setup with only the model", s.sent[0] === JSON.stringify({ setup: { model: "models/test-live", sessionResumption: {} } }));
  const audio = s.sent.slice(1).map((m) => JSON.parse(m));
  ok("microphone audio streams up as 16 kHz PCM", audio.length > 0 && audio.every((m) => m.realtimeInput?.audio?.mimeType === "audio/pcm;rate=16000" && m.realtimeInput.audio.data.length > 100));
  await p.evaluate(() => window.__push({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: btoa(String.fromCharCode(...new Uint8Array(4800))) } }] } } }));
  await p.waitForTimeout(200);
  ok("AI voice is played", (await p.evaluate(() => window.__played)) >= 1);
  await p.evaluate(() => window.__push({ serverContent: { interrupted: true } }));
  await p.screenshot({ path: `${OUT}/live-call-2-live.png` });
  // Google asks a long call to reconnect: the page must reconnect with the resume handle and stay live.
  await p.evaluate(() => window.__push({ sessionResumptionUpdate: { newHandle: "resume-h1", resumable: true } }));
  await p.evaluate(() => window.__push({ goAway: { timeLeft: "5s" } }));
  await p.waitForTimeout(1500);
  // Only our call sockets (the dev server opens its own socket too).
  const r = await p.evaluate(() => { const c = window.__sockets.filter((x) => x.url.startsWith("wss://fake.test")); return { n: c.length, first: c[1] && c[1].sent[0], more: c[1] ? c[1].sent.length : 0 }; });
  ok("reconnects with the resume handle when Google asks", r.n === 2 && r.first === JSON.stringify({ setup: { model: "models/test-live", sessionResumption: { handle: "resume-h1" } } }));
  ok("microphone keeps streaming after the reconnect", r.more > 1);
  ok("call stays live after the reconnect", await p.getByText(/మధ్యలో ఆపి అడగవచ్చు/).isVisible());
  await p.getByRole("button", { name: /కాల్ ముగించు/ }).click();
  await p.getByText("కాల్ ముగిసింది.").waitFor({ timeout: 5000 });
  ok("end call shows the ended line", true);
  await p.screenshot({ path: `${OUT}/live-call-3-ended.png` });
  await p.close();

  const q = await page({ ok: false, why: "cap" });
  await q.getByRole("button", { name: /లైవ్ కాల్/ }).click();
  await q.getByText(/ఈరోజు కాల్స్ పూర్తయ్యాయి/).waitFor({ timeout: 5000 });
  ok("daily cap reached shows the callback line", true);
  ok("old tap-and-talk mic is still there", await q.getByRole("button", { name: "మాట్లాడండి" }).isVisible());
  await q.screenshot({ path: `${OUT}/live-call-4-cap.png` });
  await browser.close();
  console.log(results.join("\n"));
  process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
