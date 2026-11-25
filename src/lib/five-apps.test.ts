import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { FIVE_APPS, homeFor, ORDERS_TRANSPORT } from "./five-apps";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const exists = (to: string) => tree.includes(`'${to}'`) || tree.includes(`"${to}"`);

describe("five apps home", () => {
  test("exactly five apps, unique ids and links", () => {
    expect(FIVE_APPS.map((a) => a.id)).toEqual([
      "business",
      "customer-vault",
      "care",
      "patient-vault",
      "orders-transport",
    ]);
    expect(new Set(FIVE_APPS.map((a) => a.to)).size).toBe(5);
  });
  test("every tile opens an existing screen", () => {
    for (const a of [...FIVE_APPS, ...ORDERS_TRANSPORT]) expect(exists(a.to)).toBe(true);
    expect(exists("/simple")).toBe(true);
  });
  test("every name has English and Telugu", () => {
    for (const a of [...FIVE_APPS, ...ORDERS_TRANSPORT]) {
      expect(a.name.en.length).toBeGreaterThan(0);
      expect(a.name.te.length).toBeGreaterThan(0);
    }
  });
  test("signed-in people go to their own app", () => {
    expect(homeFor([])).toBe("/my-health");
    expect(homeFor([null])).toBe("/my-health");
    expect(homeFor(["chemist"])).toBe("/simple");
    expect(homeFor(["distributor", "hospital"])).toBe("/simple");
    expect(homeFor(["hospital"])).toBe("/pharmacy");
    expect(homeFor(["clinic"])).toBe("/pharmacy");
    expect(homeFor(["sarees"])).toBe("/business-app");
  });
});
