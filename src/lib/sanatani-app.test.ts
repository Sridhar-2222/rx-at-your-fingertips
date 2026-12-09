import { describe, expect, it } from "vitest";
import { codeFromPaste, locationText, voiceAction } from "./sanatani-app";

describe("sign-in inside the app from a pasted WhatsApp link", () => {
  const code = "0123456789abcdef01234567";
  it("finds the code in the full link", () => {
    expect(codeFromPaste(`సనాతన AI: https://rx-fingertip.lovable.app/temple/space?c=${code}`)).toBe(code);
    expect(codeFromPaste(`https://rx-fingertip.lovable.app/temple/space?v=live&c=${code.toUpperCase()}`)).toBe(code);
  });
  it("accepts the bare code", () => expect(codeFromPaste(`  ${code} `)).toBe(code));
  it("refuses anything else", () => {
    expect(codeFromPaste("hello")).toBeNull();
    expect(codeFromPaste(`?c=${code}ff`)).toBeNull(); // too long
    expect(codeFromPaste("?c=0123")).toBeNull();
  });
});

describe("Telugu-first voice commands open real screens", () => {
  const view = (s: string) => { const a = voiceAction(s); return a?.kind === "view" ? a.view : a?.kind ?? null; };
  it.each([
    ["లైవ్ దర్శనం చూపించు", "live"],
    ["సేవలు", "seva"],
    ["తీర్థయాత్ర సహాయం", "pilgrimage"],
    ["ఈరోజు కార్యక్రమాలు", "daily"],
    ["ఉత్సవాలు ఏమున్నాయి", "special"],
    ["శ్లోకాలు వినిపించు", "knowledge"],
    ["గ్రంథాలయం", "knowledge"],
    ["కుటుంబం", "family"],
    ["పూజారి", "pujari"],
    ["ఆలయాలు చూపించు", "temples"],
    ["సహాయం కావాలి", "support"],
    ["హోమ్", "home"],
    ["open live darshan", "live"],
    ["pilgrimage", "pilgrimage"],
  ])("“%s” → %s", (said, want) => expect(view(said)).toBe(want));
  it("actions: location, sign-in, emergency, stop", () => {
    expect(voiceAction("నా లొకేషన్ పంపు")?.kind).toBe("location");
    expect(voiceAction("సైన్ ఇన్ చేయి")?.kind).toBe("signin");
    expect(voiceAction("అంబులెన్స్ కావాలి")?.kind).toBe("call108");
    expect(voiceAction("ఆపు")?.kind).toBe("stop");
    expect(voiceAction("వాస్తు సలహా కావాలి")?.kind).toBe("consult");
    expect(voiceAction("ముహూర్తం చూడాలి")?.kind).toBe("consult");
  });
  it("emergency wins over everything else in the same sentence", () => expect(voiceAction("గుడిలో ఎమర్జెన్సీ")?.kind).toBe("call108"));
  it("never guesses on unclear words", () => {
    expect(voiceAction("")).toBeNull();
    expect(voiceAction("ఏదో ఒకటి")).toBeNull();
    expect(voiceAction("livelihood")).toBeNull(); // English words match whole words only
  });
});

describe("location text", () => {
  it("rounds to about 10 m and gives a maps link", () =>
    expect(locationText(18.438512, 79.128834)).toBe("నా స్థానం / My location: https://www.google.com/maps?q=18.4385,79.1288"));
});

describe("voice routing fixes (9 Dec 2026)", () => {
  it("Shiva worship opens Mahadev, plain worship the prayer view", () => {
    expect(voiceAction("శివ పూజ")).toEqual({ kind: "view", view: "mahadev" });
    expect(voiceAction("పూజ")).toEqual({ kind: "view", view: "sadhana" });
  });
  it("philosophies open Knowledge, plain darshan stays live", () => {
    expect(voiceAction("షడ్దర్శనం")).toEqual({ kind: "view", view: "knowledge" });
    expect(voiceAction("దర్శనం")).toEqual({ kind: "view", view: "live" });
  });
  it("back goes back, home goes home, stop stops", () => {
    expect(voiceAction("వెనక్కి")).toEqual({ kind: "back" });
    expect(voiceAction("హోమ్")).toEqual({ kind: "view", view: "home" });
    expect(voiceAction("ఆపండి")).toEqual({ kind: "stop" });
  });
});

describe("Shiva and astronomy voice (9 Dec 2026, reviewer table)", () => {
  const sub = (h: string) => { const a = voiceAction(h); return a && a.kind === "mahadev" ? a.sub : a?.kind; };
  const cases: [string, unknown][] = [
    ["జ్యోతిర్లింగాలు", "jyotirlinga"], ["పంచభూత లింగాలు", "panchabhuta"],
    ["మహాశివరాత్రి", "festivals"], ["శివరాత్రి ఉత్సవం", "festivals"], ["కార్తీక మాసం", "festivals"], ["shivaratri", "festivals"],
    ["శివ దర్శనం", "view"], ["శివుని పూజ", "view"],
  ];
  for (const [h, want] of cases) it(`"${h}"`, () => {
    const a = voiceAction(h);
    if (want === "view") expect(a?.kind).toBe("view"); else expect(sub(h)).toBe(want);
  });
  for (const h of ["ఈశ్వరుడు", "శంకరుడు", "పరమేశ్వరుడు", "నటరాజ", "లింగం", "అభిషేకం"])
    it(`"${h}" opens Mahadev`, () => expect(voiceAction(h)).toEqual({ kind: "view", view: "mahadev" }));
  for (const h of ["తిథి ఏమిటి", "నక్షత్రం", "రాహుకాలం", "చంద్రుడు", "సూర్యుడు", "అమావాస్య", "పౌర్ణమి", "moon", "astronomy"])
    it(`"${h}" opens astronomy`, () => expect(voiceAction(h)).toEqual({ kind: "sky" }));
  it("existing: జ్యోతిష still goes to consult", () => expect(voiceAction("జ్యోతిష్యం")?.kind).toBe("consult"));
});

describe("voice rule order fixes (9 Dec 2026, review of 9e19e825)", () => {
  for (const h of ["శివరాత్రి ఆపండి", "చంద్రుడు ఆపు", "జ్యోతిర్లింగాలు చాలు"])
    it(`stop wins: "${h}"`, () => expect(voiceAction(h)).toEqual({ kind: "stop" }));
  it("108 still first", () => expect(voiceAction("108 ఆపు")?.kind).toBe("call108"));
  it("చంద్రశేఖర → Mahadev", () => expect(voiceAction("చంద్రశేఖర")).toEqual({ kind: "view", view: "mahadev" }));
  it("సూర్య నమస్కారం → prayer/practice", () => expect(voiceAction("సూర్య నమస్కారం")).toEqual({ kind: "view", view: "sadhana" }));
  for (const h of ["శంకరాచార్య", "శంకరాభరణం"]) it(`"${h}" → Knowledge`, () => expect(voiceAction(h)).toEqual({ kind: "view", view: "knowledge" }));
  for (const h of ["రామలింగేశ్వర", "మల్లికార్జున", "సోమేశ్వర"]) it(`"${h}" → Mahadev`, () => expect(voiceAction(h)).toEqual({ kind: "view", view: "mahadev" }));
  it("వేంకటేశ్వర is not caught as Mahadev", () => expect(voiceAction("వేంకటేశ్వర")?.kind === "view" && (voiceAction("వేంకటేశ్వర") as { view: string }).view).not.toBe("mahadev"));
  it("plain చంద్రుడు still astronomy", () => expect(voiceAction("చంద్రుడు")).toEqual({ kind: "sky" }));
});

it("ఆపదలో ఉన్నాను → 108", () => expect(voiceAction("ఆపదలో ఉన్నాను")).toEqual({ kind: "call108" }));
