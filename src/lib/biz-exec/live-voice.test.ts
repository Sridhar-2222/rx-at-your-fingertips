import { describe, expect, test } from "bun:test";
import { CALL_MINUTES, FALLBACK_CAP, LIVE_MODEL, TOKEN_USES, liveEnv, liveGate, liveInstruction, liveSwitch, tokenBody, tokenFrom, validWord } from "./live-voice";

const kb = [
  { topic: "hours", title: "hours", body: "OP 9 AM to 1 PM", keywords: [] },
  { topic: "price", title: "consult_fee", body: "Consultation ₹300", keywords: [] },
];

describe("switch", () => {
  test("off unless switched on with a daily cap", () => {
    expect(liveSwitch({})).toEqual({ on: false, why: "off" });
    expect(liveSwitch({ BIZ_LIVE_VOICE: "on" })).toEqual({ on: false, why: "no_cap" });
    expect(liveSwitch({ BIZ_LIVE_VOICE: "on", LIVE_VOICE_DAILY_CAP: "0" })).toEqual({ on: false, why: "no_cap" });
    expect(liveSwitch({ BIZ_LIVE_VOICE: "on", LIVE_VOICE_DAILY_CAP: "50" })).toEqual({ on: true, cap: 50, model: LIVE_MODEL, words: null });
    expect(liveSwitch({ BIZ_LIVE_VOICE: "on", LIVE_VOICE_DAILY_CAP: "5", LIVE_VOICE_WORDS: " Demo , bad word,x" })).toEqual({ on: true, cap: 5, model: LIVE_MODEL, words: new Set(["demo"]) });
    expect(liveSwitch({ BIZ_LIVE_VOICE: "on", LIVE_VOICE_DAILY_CAP: "50", LIVE_VOICE_MODEL: "gpt; drop" })).toEqual({ on: false, why: "bad_model" });
  });
  test("business word shape", () => {
    expect(validWord("Surya")).toBe(true);
    expect(validWord("ab")).toBe(false);
    expect(validWord("a b c d")).toBe(false);
    expect(validWord(42)).toBe(false);
  });
});

describe("locked instruction", () => {
  test("uses only saved facts and the business rules", () => {
    const s = liveInstruction({ name: "Surya Hospital", kind: "hospital" }, kb)!;
    expect(s).toContain("Surya Hospital");
    expect(s).toContain("OP 9 AM to 1 PM");
    expect(s).toContain("ONLY from the BUSINESS FACTS");
    expect(s).toContain("only a REQUEST");
    expect(s).toContain("108");
    expect(s).toContain("never diagnose");
  });
  test("hotels get no clinical lines; unknown kinds are refused", () => {
    const s = liveInstruction({ name: "Hotel Raga", kind: "hotel" }, kb)!;
    expect(s).not.toContain("108");
    expect(liveInstruction({ name: "X", kind: "casino" }, kb)).toBeNull();
  });
  test("pharmacy is allowed with its own lines", () => {
    const s = liveInstruction({ name: "Demo Pharmacy", kind: "pharmacy" }, kb)!;
    expect(s).toContain("This is a pharmacy");
    expect(s).toContain("Never suggest a medicine, dose or substitute");
    expect(s).toContain("valid prescription");
    expect(s).toContain("108");
    expect(s).not.toContain("never diagnose"); // the hospital line is not repeated
  });
  test("very long knowledge is clipped, never sent whole", () => {
    const big = Array.from({ length: 400 }, (_, i) => ({ topic: "faq", title: `q${i}`, body: "x".repeat(100), keywords: [] }));
    expect(liveInstruction({ name: "Big", kind: "shop" }, big)!.length).toBeLessThan(14000);
  });
});

describe("token request", () => {
  test("3 connections (first + 2 reconnects) within a 30-minute call, config locked", () => {
    const now = Date.parse("2026-12-07T05:00:00Z");
    const b = tokenBody(now, LIVE_MODEL, "rules");
    expect(CALL_MINUTES).toBe(30);
    expect(b.uses).toBe(TOKEN_USES);
    expect(TOKEN_USES).toBe(3);
    expect(b.newSessionExpireTime).toBe("2026-12-07T05:30:00.000Z");
    expect(Date.parse(b.expireTime) - now).toBe(CALL_MINUTES * 60_000);
    expect(b.liveConnectConstraints.config.systemInstruction.parts[0]!.text).toBe("rules");
    expect(b.liveConnectConstraints.config.responseModalities).toEqual(["AUDIO"]);
  });
  test("token is read strictly from Google's answer", () => {
    expect(tokenFrom({ name: "auth_tokens/abc123def456" })).toBe("auth_tokens/abc123def456");
    expect(tokenFrom({ name: "short" })).toBeNull();
    expect(tokenFrom({ name: "has space in it" })).toBeNull();
    expect(tokenFrom(null)).toBeNull();
  });
});

describe("first live test settings", () => {
  test("with no server settings: on, ceiling 2000, no extra word list (the database decides)", () => {
    expect(liveSwitch(liveEnv({}))).toEqual({ on: true, cap: 2000, model: LIVE_MODEL, words: null });
  });
  test("a server setting overrides: off stops calls; blanks are ignored", () => {
    expect(liveSwitch(liveEnv({ BIZ_LIVE_VOICE: "off" }))).toEqual({ on: false, why: "off" });
    expect(liveSwitch(liveEnv({ BIZ_LIVE_VOICE: "  ", LIVE_VOICE_DAILY_CAP: "" }))).toMatchObject({ on: true, cap: 2000 });
    expect(liveSwitch(liveEnv({ LIVE_VOICE_DAILY_CAP: "2" }))).toMatchObject({ on: true, cap: 2 });
  });
});

describe("who gets a live call", () => {
  const sw = { cap: 2000, words: null };
  test("database switch decides once it exists", () => {
    expect(liveGate({ live: true }, "surya", sw)).toEqual({ ok: true, cap: 2000 });
    expect(liveGate({ live: false }, "demo", sw)).toEqual({ ok: false, why: "off" });
  });
  test("before the database switch exists: only the demo pages, 20 a day", () => {
    expect(liveGate({}, "rxdemo", sw)).toEqual({ ok: true, cap: FALLBACK_CAP });
    expect(liveGate({}, "surya", sw)).toEqual({ ok: false, why: "not_allowed" });
  });
  test("an extra word list from a secret still restricts", () => {
    expect(liveGate({ live: true }, "surya", { cap: 50, words: new Set(["demo"]) })).toEqual({ ok: false, why: "not_allowed" });
  });
});
