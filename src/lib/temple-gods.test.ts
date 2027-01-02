import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { SOURCE_TE, findGods, godAt, godSearch, groupOfGod, type GodFacts, type GodGroup } from "./temple-gods";

const dir = new URL("../../public/temple-bank/gods/", import.meta.url).pathname;
const read = <T>(f: string) => JSON.parse(readFileSync(`${dir}${f}.json`, "utf8")) as T;
const groups = read<GodGroup[]>("index");

describe("gods, maharshis and gurus", () => {
  test("every name is listed once and has its details and a source", () => {
    const ids = groups.flatMap((g) => g.l.map((r) => r[0]));
    expect(groups).toHaveLength(14);
    expect(ids).toHaveLength(890);
    expect(new Set(ids).size).toBe(890);
    for (const g of groups) {
      const d = read<Record<string, GodFacts>>(g.sl);
      expect(Object.keys(d).sort()).toEqual(g.l.map((r) => r[0]).sort());
      for (const r of g.l) {
        expect(r[1]).toBeTruthy();
        expect(d[r[0]]!.w).toBeTruthy();
        expect(d[r[0]]!.u).toMatch(/^https?:\/\//);
        expect(SOURCE_TE[d[r[0]]!.s]).toBeTruthy();
        expect(godAt(godSearch("", { n: r[0] })).n).toBe(r[0]);
      }
      expect(godAt(godSearch("?v=x&gn=TMP-GOD-001", { g: g.sl }))).toEqual({ g: g.sl, n: null });
      // no note of ours about the working sheets reaches a visitor
      expect(JSON.stringify(d)).not.toMatch(/your own|temple sheets|not found|on the page/i);
    }
  });
  test("names that wait for a check keep the mark", () => {
    expect(groups.flatMap((g) => g.l).filter((r) => r[4] === 1)).toHaveLength(171);
  });
  test("search in Telugu, in English and by another name; the exact name comes first", () => {
    expect(findGods(groups, "shiva")[0]![2]).toBe("Shiva");
    expect(findGods(groups, "శివుడు")[0]![2]).toBe("Shiva");
    expect(findGods(groups, "Virinchi").map((r) => r[2])).toContain("Brahma");
    expect(findGods(groups, " ")).toEqual([]);
    expect(groupOfGod(groups, findGods(groups, "agastya")[0]![0])!.sl).toBe("rishis");
  });
});
