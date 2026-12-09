import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  NEXT_KEY, NEXT_TTL_MS, TRACE_KEY, TRACE_MAX, legacyTempleTarget, pushTrace, redact, saveNext, spaceUrl,
  takeNext, traceEnabled, upcomingSpecial, type TraceStep,
} from "./temple-entry";

const T = "123e4567-e89b-42d3-a456-426614174000";
const C = "0123456789abcdef01234567";
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("W1 legacy /temple forwards (route matrix)", () => {
  const rows: [string, string | null][] = [
    ["", "/temple/space?r=legacy-home"],
    ["?p=1", "/temple/space?v=pujari&r=legacy-pujari"],
    ["?tab=nitya", "/temple/space?v=jeevana&r=legacy-nitya"],
    [`?p=1&c=${C}`, `/temple/space?v=pujari&c=${C}&r=legacy-pujari`],
    [`?c=${C}`, null], // bot "Temple screen" sign-in lands on My Temple Store
    ["?legacy=1", null],
    ["?p=1&legacy=1", null],
    [`?t=${T}`, null],
    ["?e=ABC123", null],
    [`?d=${"a".repeat(40)}`, null],
    ["?tab=store", null],
    ["?tab=share", null],
    ["?tab=temples", null],
  ];
  for (const [q, want] of rows) test(`/temple${q || "(bare)"} -> ${want ?? "stays"}`, () => expect(legacyTempleTarget(q)).toBe(want));
  test("a bad code is not carried", () => expect(legacyTempleTarget("?p=1&c=zz")).toBe("/temple/space?v=pujari&r=legacy-pujari"));
});

describe("spaceUrl", () => {
  test("keeps temple and view, drops junk", () => {
    expect(spaceUrl({ v: "live", t: T })).toBe(`/temple/space?t=${T}&v=live`);
    expect(spaceUrl({ v: "home", t: "nope" })).toBe("/temple/space");
  });
});

describe("W3 resume after sign-in", () => {
  test("round trip once, then gone", () => {
    const s = mem();
    saveNext(s, { v: "live", t: T }, 1000);
    expect(takeNext(s, 2000)).toEqual({ v: "live", t: T });
    expect(takeNext(s, 2000)).toBeNull();
  });
  test("expires after 30 minutes and ignores bad data", () => {
    const s = mem();
    saveNext(s, { v: "live", t: T }, 0);
    expect(takeNext(s, NEXT_TTL_MS + 1)).toBeNull();
    s.setItem(NEXT_KEY, "{not json");
    expect(takeNext(s, 1)).toBeNull();
  });
  test("a view or temple that is not valid is neutralised", () => {
    const s = mem();
    saveNext(s, { v: "../x", t: "evil" }, 5);
    expect(takeNext(s, 6)).toEqual({ v: "home", t: null });
  });
});

describe("trace redaction", () => {
  test("codes, tokens, phones and PINs never survive", () => {
    const r = redact(`/temple/space?c=${C}&token=abc&pin=1234&x=919876543210&d=${"b".repeat(40)}`);
    expect(r).not.toContain(C);
    expect(r).not.toContain("1234");
    expect(r).not.toContain("919876543210");
    expect(r).not.toContain("bbbbbbbb");
  });
  test("ring buffer keeps the newest TRACE_MAX and redacts on write", () => {
    const s = mem();
    const step = (i: number): TraceStep => ({ id: "x", at: "t", ms: i, step: "open", from: "(none)", to: `/a?c=${C}`, actual: "/a", reason: null, auth: "none", build: "t", sw: "none" });
    let list: TraceStep[] = [];
    for (let i = 0; i < TRACE_MAX + 5; i++) list = pushTrace(s, step(i));
    expect(list.length).toBe(TRACE_MAX);
    expect(list[TRACE_MAX - 1].ms).toBe(TRACE_MAX + 4);
    expect(s.getItem(TRACE_KEY)).not.toContain(C);
  });
  test("tracing: on for previews, off on the published site unless ?trace=1", () => {
    expect(traceEnabled("", mem(), "localhost")).toBe(true);
    expect(traceEnabled("", mem(), "rx-fingertip.lovable.app")).toBe(false);
    const s = mem();
    expect(traceEnabled("?trace=1", s, "rx-fingertip.lovable.app")).toBe(true);
    expect(traceEnabled("", s, "rx-fingertip.lovable.app")).toBe(true);
  });
});

describe("W4 Special Events on Home", () => {
  const now = Date.parse("2026-12-08T00:00:00Z");
  const p = (kind: "special" | "notice", at: string | null) => ({ kind, starts_at: at });
  test("only special, upcoming, soonest first, max 3", () => {
    const out = upcomingSpecial(
      [p("notice", "2026-12-09T00:00:00Z"), p("special", "2026-12-20T00:00:00Z"), p("special", "2026-11-01T00:00:00Z"), p("special", "2026-12-10T00:00:00Z"), p("special", null), p("special", "2026-12-12T00:00:00Z")],
      now,
    );
    expect(out.map((e) => e.starts_at)).toEqual(["2026-12-10T00:00:00Z", "2026-12-12T00:00:00Z", "2026-12-20T00:00:00Z"]);
  });
  test("none -> empty (the screen shows a calm message)", () => expect(upcomingSpecial([], now)).toEqual([]));
});

describe("W5 temple pages never send a person to WhatsApp on their own", () => {
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((f) => {
      const p = join(d, f);
      return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
    });
  const files = [...walk("src/components/temple"), "src/routes/temple.tsx"].filter((f) => !f.endsWith(".test.ts"));
  test("wa.me is only opened by window.open in a new tab (a tap), never by location or redirect", () => {
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      expect(/location\.(href|assign|replace)\s*(=|\()\s*[^;\n]*(wa\.me|whatsapp)/i.test(src)).toBe(false);
      expect(/redirect\([^)]*(wa\.me|whatsapp)/i.test(src)).toBe(false);
      for (const line of src.split("\n")) if (/window\.open\(.*wa\.me/.test(line)) expect(line).toMatch(/_blank/);
    }
  });
  test("space screen: sign-in link opens WhatsApp in a new tab only after a tap, and Home asks for sign-in only on a tap", () => {
    const tools = readFileSync("src/components/temple/space/space-app-tools.tsx", "utf8");
    expect(tools).toMatch(/href=\{spaceSignIn\(\)\} target="_blank"/);
    const screen = readFileSync("src/components/temple/space/space-screen.tsx", "utf8");
    expect(screen).not.toMatch(/view === "home"\)\s*&&\s*<SignInBox/);
    expect(screen).toMatch(/showSignIn && \(\s*<SignInBox/);
  });
  test("expired code keeps a saved key (W2)", () => {
    const screen = readFileSync("src/components/temple/space/space-screen.tsx", "utf8");
    expect(screen).toMatch(/if \(saved\) setKey\(saved\)/);
  });
});
