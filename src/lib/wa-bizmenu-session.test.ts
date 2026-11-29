import { describe, expect, test } from "bun:test";
import { findLogin, handleMessage, startState, type Business } from "./wa-bizmenu-session";

const BASE = "https://app.example";
const DEMO: Business[] = [
  {
    name: "Mega Pharmacy",
    members: [
      { code: "1234", member: { kind: "owner" } },
      { code: "2345", member: { kind: "worker", n: 1 } },
    ],
  },
  { name: "City Medicals", members: [{ code: "5555", member: { kind: "owner" } }] },
];

describe("login and menu session", () => {
  test("wrong text asks again for name and code", () => {
    const t = handleMessage(startState(), "hello", DEMO, BASE);
    expect(t.state.stage).toBe("login");
    expect(t.replies[0]).toContain("4-digit code");
  });
  test("unknown name or code is refused", () => {
    const t = handleMessage(startState(), "Mega Pharmacy 0000", DEMO, BASE);
    expect(t.state.stage).toBe("login");
    expect(t.replies[0]).toContain("not found");
  });
  test("owner logs in and gets the menu", () => {
    const t = handleMessage(startState(), "Mega Pharmacy 1234", DEMO, BASE);
    expect(t.state).toEqual({ stage: "menu", business: "Mega Pharmacy", member: { kind: "owner" } });
    expect(t.replies[1]).toContain("Owner");
  });
  test("worker logs in with their own code and is refused Team", () => {
    const s = handleMessage(startState(), "Mega Pharmacy 2345", DEMO, BASE).state;
    const t = handleMessage(s, "4", DEMO, BASE);
    expect(t.replies[0]).toContain("Only the owner");
  });
  test("app item sends the link and keeps the menu state", () => {
    const s = handleMessage(startState(), "Mega Pharmacy 1234", DEMO, BASE).state;
    const t = handleMessage(s, "1", DEMO, BASE);
    expect(t.replies[0]).toContain("https://app.example/purchase-invoice");
    expect(t.state.stage).toBe("menu");
  });
  test("findLogin needs both name and code", () => {
    expect(findLogin(DEMO, "City Medicals", "1234")).toBeNull();
    expect(findLogin(DEMO, "City Medicals", "5555")?.business).toBe("City Medicals");
  });
});
