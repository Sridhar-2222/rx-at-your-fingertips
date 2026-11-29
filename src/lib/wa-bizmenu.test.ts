import { describe, expect, test } from "bun:test";
import { BACK_WORDS, MENUS, parseLogin, pickBusiness, routeChoice } from "./wa-bizmenu";

const BASE = "https://app.example";

describe("login text", () => {
  test("name then 4-digit code", () => {
    expect(parseLogin("Mega Pharmacy 1234")).toEqual({ name: "Mega Pharmacy", code: "1234" });
    expect(parseLogin("Mega Pharmacy, 2345")).toEqual({ name: "Mega Pharmacy", code: "2345" });
  });
  test("no code or no name is not a login", () => {
    expect(parseLogin("Mega Pharmacy")).toBeNull();
    expect(parseLogin("1234")).toBeNull();
  });
});

describe("business pick", () => {
  const list = [
    { name: "Mega Pharmacy", code: "1234" },
    { name: "Mega Pharmacy", code: "9999" },
    { name: "City Medicals", code: "5555" },
  ];
  test("name + right code selects one", () => {
    const r = pickBusiness(list, { name: "mega  pharmacy", code: "9999" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.business.code).toBe("9999");
  });
  test("wrong code is refused, name alone never selects", () => {
    expect(pickBusiness(list, { name: "Mega Pharmacy", code: "0000" })).toEqual({ ok: false, reason: "wrong_code" });
  });
  test("unknown name refused", () => {
    expect(pickBusiness(list, { name: "Nobody", code: "1234" })).toEqual({ ok: false, reason: "no_match" });
  });
});

describe("menu routing", () => {
  test("every role has exactly 9 numbered items", () => {
    for (const role of Object.keys(MENUS) as (keyof typeof MENUS)[]) {
      expect(MENUS[role].map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    }
  });
  test("bot items answer in chat", () => {
    const r = routeChoice("chemist", "Mega Pharmacy", "1", BASE);
    expect(r.kind).toBe("bot");
  });
  test("app items send the link and a back word, no data", () => {
    const r = routeChoice("chemist", "Mega Pharmacy", "3", BASE);
    expect(r.kind).toBe("app");
    if (r.kind === "app") {
      expect(r.url).toBe("https://app.example/shop-stock");
      expect(r.text).toContain("send 0");
      expect(r.text).not.toMatch(/₹|\d+\s?(mg|ml|tab)/i);
    }
  });
  test("medicine items are always app-only", () => {
    for (const m of MENUS.chemist.filter((x) => x.medicine)) expect(m.mode).toBe("app");
    for (const m of MENUS.distributor.filter((x) => x.medicine)) expect(m.mode).toBe("app");
  });
  test("back words return to the menu", () => {
    for (const w of BACK_WORDS) expect(routeChoice("chemist", "Mega Pharmacy", w, BASE).kind).toBe("menu");
  });
  test("numbers outside 1–9 and text are refused", () => {
    expect(routeChoice("chemist", "Mega Pharmacy", "12", BASE).kind).toBe("unknown");
    expect(routeChoice("chemist", "Mega Pharmacy", "abc", BASE).kind).toBe("unknown");
  });
});
