import { describe, expect, test } from "bun:test";
import { defaultTemple, keepTemplePick, readTemplePick } from "./temple-pick";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("temple pick", () => {
  test("remembered temple wins when still listed", () => expect(defaultTemple([], [A, B], B)).toBe(B));
  test("remembered temple that is gone is ignored", () => expect(defaultTemple([], [A], B)).toBe(A));
  test("admin temple beats the first listed when nothing remembered", () => expect(defaultTemple([B], [A, B], null)).toBe(B));
  test("empty lists give null", () => expect(defaultTemple([], [], null)).toBeNull());
  test("only valid ids are stored or read", () => {
    const s = mem();
    keepTemplePick("not-an-id", s);
    expect(readTemplePick(s)).toBeNull();
    keepTemplePick(A, s);
    expect(readTemplePick(s)).toBe(A);
  });
  test("storage that throws never breaks", () => {
    const bad = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
    expect(readTemplePick(bad)).toBeNull();
    expect(() => keepTemplePick(A, bad)).not.toThrow();
  });
});

import { eventsBox } from "./temple-pick";
import { DOORS } from "./sanatana";
describe("D2 events box and D1 door layout (owner, 9 Dec 2026)", () => {
  test("no temple chosen asks to choose, never says there are no events", () => {
    expect(eventsBox(null, 0)).toBe("choose");
    expect(eventsBox(null, 5)).toBe("choose");
  });
  test("a chosen temple lists its events or honestly says none", () => {
    expect(eventsBox("t1", 2)).toBe("list");
    expect(eventsBox("t1", 0)).toBe("none");
  });
  test("Pujari and devotee (మన గుడి) doors are side by side in one row, neither first", () => {
    const ids = DOORS.map((d) => d.id);
    const p = ids.indexOf("pujari"), g = ids.indexOf("gudi");
    expect(ids[0]).not.toBe("pujari");
    expect(Math.floor(p / 2)).toBe(Math.floor(g / 2));
    expect(Math.abs(p - g)).toBe(1);
  });
  test("the screen asks with the exact Telugu label and a placeholder option", async () => {
    const src = await Bun.file(new URL("../components/temple/space/space-screen.tsx", import.meta.url)).text();
    expect(src).toContain("గుడిని ఎంచుకోండి");
    expect(src).toContain('data-testid="home-choose-temple"');
  });
});

describe("O18 sign-out ends the key on the server", () => {
  test("space sign-out calls temple_web_signout and still clears the phone first", async () => {
    const src = await Bun.file(new URL("../components/temple/space/space-screen.tsx", import.meta.url)).text();
    expect(src).toContain("serverSignOut");
    const i = src.indexOf("const signOut = () =>");
    const body = src.slice(i, i + 500);
    expect(body.indexOf("keepKey(null)")).toBeLessThan(body.indexOf("serverSignOut(k)"));
  });
});

import { readFileSync } from "node:fs";
describe("D2 choose-temple button leads to a screen with a chooser", () => {
  const screen = readFileSync("src/components/temple/space/space-screen.tsx", "utf8");
  test("button goes to the Temples view, which is rendered by TemplesView", () => {
    expect(screen).toMatch(/data-testid="home-choose-temple" onClick=\{\(\) => go\("temples"\)\}/);
    expect(screen).toMatch(/view === "temples" && <TemplesView/);
  });
  test("the Temples view is a temple-chooser screen (select shown there)", () => {
    const m = screen.match(/TEMPLE_VIEWS[^=]*=\s*\[([\s\S]*?)\]/);
    expect(m).not.toBeNull();
    expect(m![1]).toContain('"temples"');
    expect(screen).toMatch(/TEMPLE_VIEWS\.includes\(view\)[\s\S]{0,120}<select/);
  });
});
