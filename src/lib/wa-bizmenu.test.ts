import { describe, expect, test } from "bun:test";
import { BACK_WORDS, MENU, memberName, parseLogin, pickBusiness, routeChoice, type Member } from "./wa-bizmenu";

const BASE = "https://app.example";
const OWNER: Member = { kind: "owner" };
const WORKER1: Member = { kind: "worker", n: 1 };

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

describe("generic menu", () => {
  test("one menu of 9 numbered items for everyone", () => {
    expect(MENU.map((i) => i.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  test("member names are owner or worker N", () => {
    expect(memberName(OWNER)).toBe("Owner");
    expect(memberName(WORKER1)).toBe("Worker 1");
  });
  test("bot items answer in chat", () => {
    expect(routeChoice("Mega Pharmacy", OWNER, "1", BASE).kind).toBe("bot");
  });
  test("app items send the link and a back word, no data", () => {
    const r = routeChoice("Mega Pharmacy", WORKER1, "3", BASE);
    expect(r.kind).toBe("app");
    if (r.kind === "app") {
      expect(r.url).toBe("https://app.example/shop-stock");
      expect(r.text).toContain("send 0");
      expect(r.text).not.toMatch(/₹|\d+\s?(mg|ml|tab)/i);
    }
  });
  test("medicine items are always app-only", () => {
    for (const m of MENU.filter((x) => x.medicine)) expect(m.mode).toBe("app");
  });
  test("team is owner-only: worker is refused, owner gets the bot reply", () => {
    expect(routeChoice("Mega Pharmacy", WORKER1, "8", BASE).kind).toBe("denied");
    expect(routeChoice("Mega Pharmacy", OWNER, "8", BASE).kind).toBe("bot");
  });
  test("back words return to the menu", () => {
    for (const w of BACK_WORDS) expect(routeChoice("Mega Pharmacy", WORKER1, w, BASE).kind).toBe("menu");
  });
  test("numbers outside 1–9 and text are refused", () => {
    expect(routeChoice("Mega Pharmacy", OWNER, "12", BASE).kind).toBe("unknown");
    expect(routeChoice("Mega Pharmacy", OWNER, "abc", BASE).kind).toBe("unknown");
  });
});
