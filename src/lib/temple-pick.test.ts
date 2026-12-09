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
