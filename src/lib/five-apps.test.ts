import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { APP_MANIFEST, FIVE_APPS, homeFor, OLD_APP_HOME, oldAppHome, ORDERS_TRANSPORT } from "./five-apps";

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
  test("old separate-app links open one of the five apps (step 2)", () => {
    expect(oldAppHome("chemist")).toBe("/pharmacy");
    expect(oldAppHome("doctor")).toBe("/pharmacy");
    expect(oldAppHome("hospital")).toBe("/pharmacy");
    expect(oldAppHome("distributor")).toBe("/orders-transport");
    expect(oldAppHome("patient")).toBe("/my-health");
    expect(oldAppHome("nonsense")).toBe("/");
    const five = new Set(FIVE_APPS.map((a) => a.to));
    for (const to of Object.values(OLD_APP_HOME)) expect(five.has(to)).toBe(true);
    for (const v of Object.keys(OLD_APP_HOME)) {
      const src = readFileSync(new URL(`../routes/${v}.tsx`, import.meta.url), "utf8");
      expect(src).toContain(`oldAppHome("${v}")`);
      expect(src).toContain("throw redirect");
    }
    for (const f of ["apps.tsx", "roles.$role.tsx"])
      expect(readFileSync(new URL(`../routes/${f}`, import.meta.url), "utf8")).toContain("throw redirect");
  });
  test("each app installs from its own manifest, with icons that exist (step 3)", () => {
    for (const a of FIVE_APPS) {
      const m = JSON.parse(readFileSync(new URL(`../../public${APP_MANIFEST[a.id]}`, import.meta.url), "utf8"));
      const start = String(m.start_url).split("?")[0];
      if (a.id === "orders-transport") expect(start).toBe("/transport");
      else expect(start).toBe(a.to);
      expect(m.name.length).toBeGreaterThan(0);
      for (const i of m.icons) expect(existsSync(new URL(`../../public${i.src}`, import.meta.url))).toBe(true);
    }
    expect(new Set(Object.values(APP_MANIFEST)).size).toBe(5);
  });
});
