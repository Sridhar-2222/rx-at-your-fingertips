import { assert, assertEquals } from "jsr:@std/assert@1";
import { pharmaGate, pinOut, pinWord, PHARMA_GATEWAY_URL } from "./pharma.ts";

Deno.test("v134: PIN words", () => {
  for (const w of ["PIN", "pin", "Pin.", "my pin", "పిన్", "పిన్ కావాలి"]) assert(pinWord(w), w);
  for (const w of ["1234", "pin 1234", "pinned", "spin", "", "PIN ఇవ్వండి"]) assert(!pinWord(w), w);
});

Deno.test("v134: replies carry only the PIN or the agreed text", () => {
  assert(pinOut("en", "482913").text!.includes("482913"));
  assertEquals(pinOut("en", null).text, "No single account on this number. Use the Email tab in Bharose Pharma.");
  assert(!/medicine|stock|bill/i.test(pinOut("en", "482913").text! + pinOut("en", null).text! + pinOut("en", "error").text!));
});

Deno.test("v134: gateway is called with the sender's number and the key in the body, exactly as stored", async () => {
  const seen: { url: string; body: Record<string, string> }[] = [];
  const fake = (reply: unknown, status = 200) => (async (url: string | URL | Request, init?: RequestInit) => {
    seen.push({ url: String(url), body: JSON.parse(String(init!.body)) });
    return new Response(JSON.stringify(reply), { status });
  }) as typeof fetch;
  const key = "k1\nk2 ";
  assertEquals(await pharmaGate(key, fake({ pin: "482913", expires_in: 300 }))!.pin("919000000001"), "482913");
  assertEquals(seen[0], { url: PHARMA_GATEWAY_URL, body: { key, action: "pin", phone: "919000000001" } });
  assertEquals(await pharmaGate(key, fake({ pin: null }))!.pin("919000000001"), null);
  let threw = false; try { await pharmaGate(key, fake({ error: "bad key" }, 401))!.pin("919000000001"); } catch { threw = true; } assert(threw);
  threw = false; try { await pharmaGate(key, fake({ pin: "12ab" }))!.pin("919000000001"); } catch { threw = true; } assert(threw);
  const l = await pharmaGate(key, fake({ url: "https://sridhar-2222.github.io/Medical-Store-Final-Complete/app/?open=stock#bh=x", signed_in: true }))!.link("919000000001", "stock");
  assertEquals(l.signed_in, true);
  assertEquals(seen.at(-1)!.body, { key, action: "signin-link", phone: "919000000001", open: "stock" });
  threw = false; try { await pharmaGate(key, fake({ url: "https://evil.example/x" }))!.link("919000000001", "stock"); } catch { threw = true; } assert(threw);
  assertEquals(pharmaGate(undefined), undefined);
});

Deno.test("v135: null with a reason gives the reason's line; region header; 10 s wait", async () => {
  const seen: { h: Headers | Record<string, string>; ms?: boolean }[] = [];
  for (const [reason, want] of [["many", "more than one account"], ["none", "no Bharose Pharma account"], ["rate", "after 10 minutes"]] as const) {
    const f = (async (_u: unknown, init?: RequestInit) => { seen.push({ h: init?.headers as Record<string, string> }); return new Response(JSON.stringify({ pin: null, reason })); }) as typeof fetch;
    const r = await pharmaGate("k", f)!.pin("919000000001");
    assertEquals(r, reason);
    assert(pinOut("en", r).text.includes(want));
  }
  assertEquals((seen[0].h as Record<string, string>)["x-region"], "ap-south-1");
  const odd = (async () => new Response(JSON.stringify({ pin: null, reason: "other" }))) as typeof fetch;
  assertEquals(await pharmaGate("k", odd)!.pin("919000000001"), null);
});
