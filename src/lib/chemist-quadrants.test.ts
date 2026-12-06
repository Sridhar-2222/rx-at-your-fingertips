import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ENTRIES, matchProblems, PROBLEMS, QUADRANT_PATHS, QUADRANTS, STEPS } from "./chemist-quadrants";
import { reachAreasFor } from "./reach-home";
import { GOALS } from "./rx-desk";
import { pageStays } from "./bot-only";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const known = (to: string) => {
  const path = to.split("?")[0]!;
  if (tree.includes(`fullPath: '${path}'`)) return true;
  const [, a, b] = path.split("/");
  return tree.includes(`fullPath: '/${a}/$id'`) && !!b;
};

describe("chemist quadrants", () => {
  test("four quadrants, eight entry points, each entry in exactly one quadrant", () => {
    expect(QUADRANTS).toHaveLength(4);
    const ids = QUADRANTS.flatMap((q) => q.entries);
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(8);
    expect(ENTRIES.map((e) => e.id).sort()).toEqual([...ids].sort());
    for (const e of ENTRIES) expect(QUADRANTS.find((q) => q.id === e.quadrant)!.entries).toContain(e.id);
  });

  test("every linked screen is a real route", () => {
    for (const to of [...ENTRIES.flatMap((e) => e.tools), ...PROBLEMS.flatMap((x) => x.solutions)].flatMap((t) => (t.to ? [t.to] : []))) expect([to, known(to)]).toEqual([to, true]);
  });

  test("nothing that worked is lost: every old chemist menu screen and Rx Desk goal tool is reachable from a quadrant", () => {
    const reached = new Set(QUADRANT_PATHS);
    const old = [
      ...reachAreasFor("chemist").flatMap((a) => a.items.flatMap((i) => (i.to ? [i.to.split("?")[0]!] : []))),
      ...GOALS.flatMap((g) => g.tools.flatMap((t) => ("to" in t ? [t.to.split("?")[0]!] : []))),
    ].filter((x) => x !== "/my-health"); // personal Bharose Store, not shop work
    for (const path of new Set(old)) expect([path, reached.has(path) || reached.has(path.replace(/^\/biz\/.*/, "/biz"))]).toEqual([path, true]);
  });

  test("every problem has causes, at least two alternative solutions and a measure", () => {
    expect(new Set(PROBLEMS.map((x) => x.id)).size).toBe(PROBLEMS.length);
    for (const x of PROBLEMS) {
      expect(x.causes.length).toBeGreaterThan(0);
      expect(x.solutions.length).toBeGreaterThanOrEqual(2);
      expect(x.measure.en.length).toBeGreaterThan(3);
      expect(x.title.te.length).toBeGreaterThan(3);
    }
    for (const e of ENTRIES) expect(PROBLEMS.some((x) => x.entry === e.id)).toBe(true);
    expect(STEPS).toHaveLength(8);
  });

  test("not-built items carry no link, and no new text says 'app' or uses yellow", () => {
    for (const t of [...ENTRIES.flatMap((e) => e.tools), ...PROBLEMS.flatMap((x) => x.solutions)]) {
      if (t.how.en === "Not built yet") expect(t.to).toBeUndefined();
      expect(/\bapp\b/i.test(`${t.title.en} ${t.how.en}`)).toBe(false);
    }
    for (const q of QUADRANTS) expect(/^#(?:[0-9a-f]{6})$/i.test(q.tone)).toBe(true);
    const src = readFileSync(new URL("./chemist-quadrants.ts", import.meta.url), "utf8");
    expect(/#e2b341|yellow|amber/i.test(src.replace(/no yellow/gi, ""))).toBe(false);
  });

  test("bot-only mode keeps every quadrant screen open (except personal pages that stay with the bot)", () => {
    for (const path of QUADRANT_PATHS.filter((x) => !["/doctors", "/learn", "/rx-desk/money"].includes(x))) expect([path, pageStays(path)]).toEqual([path, true]);
  });

  test("rules matcher understands English and Telugu words", () => {
    expect(matchProblems("staff cannot find medicines on the rack")[0]?.id).toBe("cannot-find");
    expect(matchProblems("ఎక్స్‌పైరీ మందులతో నష్టం వస్తోంది")[0]?.id).toBe("expiry-loss");
    expect(matchProblems("sales are falling this month")[0]?.id).toBe("sales-down");
    expect(matchProblems("అమ్మకాలు బాగున్నా లాభం లేదు")[0]?.id).toBe("no-profit");
    expect(matchProblems("too much dead stock, capital blocked")[0]?.id).toBe("dead-stock");
    expect(matchProblems("hello")).toEqual([]);
    expect(matchProblems("my counter boy is confused")).toEqual([]); // "count" is not in "counter"
    expect(matchProblems("we keep buying duplicates")[0]?.id).toBe("duplicate-purchase");
  });
});
