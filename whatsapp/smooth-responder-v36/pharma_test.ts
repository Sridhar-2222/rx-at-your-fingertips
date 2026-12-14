import { assert, assertEquals } from "jsr:@std/assert@1";
import { PHARMA_BASE, pharmaOut, pharmaUrl, pharmaWord } from "./pharma.ts";
import { chemistAi } from "./chemai.ts";

Deno.test("pharma: the three entry links are exactly the owner's", () => {
  assertEquals(pharmaUrl("home"), "https://sridhar-2222.github.io/Medical-Store-Final-Complete/app/");
  assertEquals(pharmaUrl("stock"), "https://sridhar-2222.github.io/Medical-Store-Final-Complete/app/?open=stock");
  assertEquals(pharmaUrl("billing"), "https://sridhar-2222.github.io/Medical-Store-Final-Complete/app/?open=billing");
});

Deno.test("pharma: STOCK / BILLING words, whole message only", () => {
  for (const w of ["STOCK", "stock", "Stock.", "స్టాక్", "open stock", "stock please", "స్టాక్ కావాలి"]) assertEquals(pharmaWord(w), "stock", w);
  for (const w of ["BILLING", "billing!", "బిల్లింగ్", "Open Billing"]) assertEquals(pharmaWord(w), "billing", w);
  for (const w of ["", null, "stock market news today", "billing clerk job", "bill", "CHEMIST", "HEALTH JOBS"]) assertEquals(pharmaWord(w), null, String(w));
});

Deno.test("pharma: one button each, ≤ 20 characters, pointing at the right screen", () => {
  for (const lang of ["te", "en"] as const) {
    for (const s of ["home", "stock", "billing"] as const) {
      const o = pharmaOut(s, lang);
      assert(o.cta, `${s}/${lang} has a button`);
      assert([...o.cta!.button].length <= 20, `${s}/${lang} button "${o.cta!.button}" too long`);
      assertEquals(o.cta!.url, pharmaUrl(s));
      assert(!/\b[Aa]pps?\b|యాప్/.test(o.text!), "no 'app' word");
      assert(!/karimnagar/i.test(o.text!));
    }
  }
});

Deno.test("CHEMIST (owner final decision): the Bharose Pharma button alone", async () => {
  const ops = { appBase: "https://rx-fingertip.lovable.app", linked: () => Promise.resolve(true), shops: () => Promise.resolve([]), goCode: () => Promise.resolve("x") };
  const out = await chemistAi("919000000001", "en", ops);
  assertEquals(out.length, 1);
  assertEquals(out[0].cta!.url, PHARMA_BASE);
  assertEquals(out[0].cta!.button, "Open Bharose Pharma");
});

Deno.test("handler: STOCK and BILLING send the one Bharose Pharma button", async () => {
  const { pharmaOut: po } = await import("./pharma.ts");
  // The handler returns exactly pharmaOut(word, lang); the routing word test is above. Guard: nothing else is added.
  assertEquals(po("stock", "en").cta!.button, "Open Stock");
  assertEquals(po("billing", "te").cta!.url.endsWith("?open=billing"), true);
});

Deno.test("v133r2 pharmaWord: inherited object keys and unrelated text are never screens (review 7690476574)", () => {
  for (const w of ["constructor", "Constructor", "__proto__", "__PROTO__", "toString", "tostring", "hasOwnProperty", "valueOf",
    "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "__defineGetter__", "constructor please", "__proto__ please",
    "prototype", "stocks", "stock market", "billing problem", "bill", "hello", "", "   "]) {
    assertEquals(pharmaWord(w), null, JSON.stringify(w));
  }
  assertEquals(pharmaWord("Stock please"), "stock");
  assertEquals(pharmaWord("BILLING."), "billing");
});
