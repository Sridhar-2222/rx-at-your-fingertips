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
