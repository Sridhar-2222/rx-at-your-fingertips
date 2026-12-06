import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import {
  CATEGORIES, assistPrompt, assistSafe, feeFrom, feeText, liveState, shareText, suggestWord, textAllowed, topicAllowed, youtubeWatch,
  type AssistContext,
} from "./consultations";

const sql = readFileSync(new URL("../../supabase/migrations/20261206130000_sanatani_consultations.sql", import.meta.url), "utf8");

describe("the 13 approved categories", () => {
  it("are exactly the owner's list, in order", () =>
    expect(CATEGORIES.map((c) => c.te)).toEqual([
      "వాస్తు", "జ్యోతిష్యం", "ఖగోళ శాస్త్రం", "ముహూర్తాలు", "పంచాంగం", "క్రతువులు", "పూజా విధానాలు",
      "యోగం · ధ్యానం", "తీర్థయాత్రలు", "ధర్మ సందేహాలు", "జీవన విధానం", "భక్తి సంగీతం", "ఇతర సంప్రదింపులు",
    ]));
  it("match the database list", () => {
    const m = sql.match(/sc_cats\(\)[^$]*\$\$\s*select array\[([^\]]+)\]/);
    expect(m?.[1]!.split(",").map((x) => x.trim().replace(/'/g, ""))).toEqual(CATEGORIES.map((c) => c.id));
  });
  it("leave out Vedas, Sanskrit and Agama Shastra", () => {
    for (const c of CATEGORIES) expect(topicAllowed(`${c.te} ${c.en}`)).toBe(true);
  });
});

describe("excluded topics (consultations only)", () => {
  it.each(["వేద పాఠాలు", "వేదాలు", "సంస్కృతం నేర్పిస్తాను", "ఆగమ శాస్త్రం", "Vedic chanting", "Vedas", "Sanskrit class", "Agama Shastra"])("refuses “%s”", (t) =>
    expect(topicAllowed(t)).toBe(false));
  it.each(["భక్తి సంగీత వేదిక", "Ayurveda diet", "గృహ ప్రవేశ ముహూర్తం", "వాస్తు పరిశీలన"])("allows “%s”", (t) => expect(topicAllowed(t)).toBe(true));
});

describe("free text", () => {
  it("refuses phone numbers and links", () => {
    expect(textAllowed("call 98480 12345")).toBe(false);
    expect(textAllowed("see www.example.com")).toBe(false);
    expect(textAllowed("ఉదయం 9 నుండి 12")).toBe(true);
  });
});

describe("charges are only shown", () => {
  it("reads typed charges", () => {
    expect(feeFrom("1,500")).toBe(150000);
    expect(feeFrom("₹ 501")).toBe(50100);
    expect(feeFrom("")).toBeNull();
    expect(feeFrom("free")).toBe(0);
    expect(feeFrom("abc")).toBeUndefined();
    expect(feeFrom("9999999")).toBeUndefined();
  });
  it("shows them", () => {
    expect(feeText(150000)).toBe("₹1,500");
    expect(feeText(0)).toBe("ఉచితం");
    expect(feeText(null)).toBe("రుసుము అడగండి");
  });
});

describe("share page and promotion", () => {
  it("suggests a share word", () => {
    expect(suggestWord("Rao Garu")).toBe("rao-garu");
    expect(suggestWord("రావు గారు", () => 0)).toBe("guru-100000");
  });
  it("share text has the page link and no phone number", () => {
    const t = shareText({ name: "Rao garu", title: "వాస్తు", word: "rao-garu", categories: ["vastu", "muhurta"] });
    expect(t).toContain("https://rx-fingertip.lovable.app/temple/c/rao-garu");
    expect(t).toContain("వాస్తు, ముహూర్తాలు");
    expect(/\d{10}/.test(t)).toBe(false);
  });
});

describe("YouTube links", () => {
  it.each([
    ["https://youtu.be/abcdefghijk", "abcdefghijk"],
    ["https://www.youtube.com/live/abcdefghijk?si=x", "abcdefghijk"],
    ["https://m.youtube.com/watch?v=abcdefghijk&t=3", "abcdefghijk"],
    ["https://youtube.com/shorts/abcdefghijk", "abcdefghijk"],
  ])("%s", (url, id) => expect(youtubeWatch(url)).toBe(`https://www.youtube.com/watch?v=${id}`));
  it("refuses other sites", () => expect(youtubeWatch("https://example.com/watch?v=abcdefghijk")).toBeNull());
  it("live window", () => {
    const s = "2026-12-06T10:00:00Z";
    expect(liveState(s, new Date("2026-12-06T09:30:00Z"))).toBe("soon");
    expect(liveState(s, new Date("2026-12-06T09:50:00Z"))).toBe("now");
    expect(liveState(s, new Date("2026-12-06T14:00:00Z"))).toBe("over");
  });
});

describe("AI assistant answers only from the consultant's words", () => {
  const c: AssistContext = {
    name: "Rao garu", title: "వాస్తు నిపుణులు", about: null, town: "Karimnagar", hours: "ఉదయం 9 నుండి 12", languages: ["తెలుగు"],
    categories: ["vastu"], notes: "Home visits only on Sundays.",
    services: [{ title: "ఇంటి వాస్తు పరిశీలన", details: null, modes: ["in_person", "phone"], minutes: 60, fee_paise: 150000 }],
  };
  it("the prompt holds the facts and forbids readings", () => {
    const p = assistPrompt(c, "ఫీజు ఎంత?", "te");
    expect(p).toContain("₹1,500");
    expect(p).toContain("NEVER give a prediction");
    expect(p).toContain("in_scope");
  });
  it("accepts answers whose numbers are in the facts", () => expect(assistSafe("ఇంటి వాస్తు పరిశీలన ₹1,500, 60 నిమిషాలు.", c)).toBe(true));
  it("refuses invented numbers, promises and phone numbers", () => {
    expect(assistSafe("Charge is ₹2000.", c)).toBe(false);
    expect(assistSafe("మీ సమస్య తప్పకుండా జరుగుతుంది", c)).toBe(false);
    expect(assistSafe("Call 9848012345", c)).toBe(false);
    expect(assistSafe("", c)).toBe(false);
  });
});
