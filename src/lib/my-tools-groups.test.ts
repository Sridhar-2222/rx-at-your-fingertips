import { describe, expect, test } from "bun:test";
import { entryOf } from "./chemist-quadrants";
import { groupTools, TOOL_GROUPS } from "./my-tools-groups";

const all = [...(entryOf("my-tools")?.tools ?? []), ...(entryOf("my-network")?.tools ?? [])];

describe("My tools in groups (owner 13 Dec 2026)", () => {
  for (const isAdmin of [true, false]) {
    const { groups, later } = groupTools(all, isAdmin);
    const shown = [...groups.flatMap((g) => g.tools), ...later];
    test(`${isAdmin ? "owner" : "staff"}: every screen of both lists is shown exactly once`, () => {
      const key = (x: { to?: string; title: { en: string } }) => x.to ?? x.title.en;
      expect(new Set(shown.map(key)).size).toBe(shown.length);
      expect(new Set(shown.map(key))).toEqual(new Set(all.map(key)));
    });
    test(`${isAdmin ? "owner" : "staff"}: short groups, nothing left in "More"`, () => {
      for (const g of groups) expect(g.tools.length).toBeLessThanOrEqual(6);
      expect(groups.find((g) => g.id === "other")).toBeUndefined();
      expect(groups.length).toBeLessThanOrEqual(TOOL_GROUPS.length);
    });
    test(`${isAdmin ? "owner" : "staff"}: things that cannot open here are all in the closed box`, () => {
      for (const x of later) expect(!x.to || x.to === "/learn" || x.to === "/doctors" || (!!x.owner && !isAdmin)).toBe(true);
      expect(later.some((x) => x.title.en === "Counter calculator")).toBe(true);
    });
  }
  test("Staff and Employees (same screen) appear once", () => {
    const { groups } = groupTools(all, true);
    const team = groups.find((g) => g.id === "team")!.tools.map((x) => x.title.en);
    expect(team).toContain("Staff");
    expect(team).not.toContain("Employees");
  });
});
