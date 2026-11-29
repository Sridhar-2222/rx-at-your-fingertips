import { describe, expect, test } from "bun:test";
import { handleMessage, startState } from "./wa-bizmenu-session";
import { toBusinesses } from "./wa-bizmenu-real";

const BIZ = [{ id: "b1", legal_name: "Mega Pharmacy" }];
const MEMBERS = [
  { business_id: "b1", user_id: "u-owner", role: "owner" as const },
  { business_id: "b1", user_id: "u-staff1", role: "staff" as const },
  { business_id: "b1", user_id: "u-staff2", role: "staff" as const },
];
const CODES: Record<string, string> = { "u-owner": "1234", "u-staff1": "2345" };

describe("real rows to bot list", () => {
  test("owner and staff map to owner and worker N; no code means no login", () => {
    const list = toBusinesses(BIZ, MEMBERS, (u) => CODES[u] ?? null);
    expect(list[0]!.name).toBe("Mega Pharmacy");
    expect(list[0]!.members).toEqual([
      { code: "1234", member: { kind: "owner" } },
      { code: "2345", member: { kind: "worker", n: 1 } },
    ]);
  });
  test("end to end: staff code logs in, app item answers with the link, team refused", () => {
    const list = toBusinesses(BIZ, MEMBERS, (u) => CODES[u] ?? null);
    const s = handleMessage(startState(), "Mega Pharmacy 2345", list, "https://app.example").state;
    const app = handleMessage(s, "1", list, "https://app.example");
    expect(app.replies[0]).toContain("https://app.example/purchase-invoice");
    const denied = handleMessage(app.state, "4", list, "https://app.example");
    expect(denied.replies[0]).toContain("Only the owner");
  });
  test("a person without a code cannot log in", () => {
    const list = toBusinesses(BIZ, MEMBERS, (u) => CODES[u] ?? null);
    const t = handleMessage(startState(), "Mega Pharmacy 9999", list, "https://app.example");
    expect(t.state.stage).toBe("login");
  });
});
