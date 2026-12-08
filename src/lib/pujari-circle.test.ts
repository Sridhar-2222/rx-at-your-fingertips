import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PUJARI_GROUPS, PUJARI_STEPS, circleErr, circleLine, membersText } from "./pujari-circle";

describe("Pujari at the centre", () => {
  test("every Pujari tool sits in exactly one group, and the circle is one of them", () => {
    const all = PUJARI_GROUPS.flatMap((g) => g.tools);
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(15);
    expect(all).toContain("circle");
  });
  test("the menu screen handles every grouped tool", () => {
    const src = readFileSync("src/components/temple/space/space-pujari.tsx", "utf8");
    for (const t of PUJARI_GROUPS.flatMap((g) => g.tools)) expect(src).toContain(`tool === "${t}"`);
  });
  test("circle lines: live first, then the next item, else nothing new", () => {
    expect(circleLine({ live: 1, next: { title: "Deepam", kind: "notice", starts_at: null } })).toContain("ప్రత్యక్ష");
    expect(circleLine({ live: 0, next: { title: "Deepam", kind: "special", starts_at: null } })).toBe("🪔 Deepam");
    expect(circleLine({ live: 0, next: null })).toBe("కొత్త ప్రకటనలు లేవు");
  });
  test("member counts and errors are plain Telugu, never raw database text", () => {
    expect(membersText(0)).toBe("ఇంకా ఎవరూ లేరు");
    expect(membersText(12)).toBe("12 మంది భక్తులు");
    expect(circleErr(new Error("too_many"))).toContain("20");
    expect(circleErr(new Error("function public.temple_space_circle_do does not exist"))).toContain("ప్రారంభం కాలేదు");
  });
  test("Pujari steps name the bot word, no medicine words, no 'app'", () => {
    expect(PUJARI_STEPS[0]).toContain("పూజారి");
    expect(JSON.stringify(PUJARI_STEPS)).not.toMatch(/medicine|prescription|మందు|\bapp\b/i);
  });
  test("migration is additive, keeps phones out of the members list and is recorded in the register", () => {
    const sql = readFileSync("supabase/migrations/20261208031325_temple_pujari_circle.sql", "utf8");
    expect(sql).not.toMatch(/\bdrop table\b(?![^\n]*if exists public\.temple_space_circle;)/i);
    expect(sql).toMatch(/revoke all on public\.temple_space_circle from anon, authenticated/);
    expect(sql).not.toMatch(/'phone'/);
    expect(readFileSync("docs/RELEASE-REGISTER.md", "utf8")).toContain("temple_pujari_circle (repo file 20261208031325");
  });
});

describe("open pages", () => {
  test("both open pages exist, stay open in bot-only mode and are linked from Home", async () => {
    const tree = readFileSync("src/routeTree.gen.ts", "utf8");
    expect(tree).toContain("'/temple/yatra'");
    expect(tree).toContain("'/temple/jyotisha'");
    const { pageStays } = await import("./bot-only");
    expect(pageStays("/temple/yatra")).toBe(true);
    expect(pageStays("/temple/jyotisha")).toBe(true);
    const { DOORS } = await import("./sanatana");
    const hrefs = DOORS.flatMap((d) => d.items.map((i) => i.href));
    expect(hrefs).toContain("/temple/yatra");
    expect(hrefs).toContain("/temple/jyotisha");
  });
  test("astronomy page lists only real consultation categories and shows no Panchangam rules", async () => {
    const { CATEGORIES } = await import("./consultations");
    const src = readFileSync("src/components/temple/open/open-pages.tsx", "utf8");
    for (const id of ["jyotisha", "khagola", "muhurta", "panchanga"]) expect(CATEGORIES.some((c) => c.id === id)).toBe(true);
    expect(src).not.toMatch(/medicine|prescription|మందు/i);
    expect(src).toContain("పండితులు సరిచూసిన తర్వాతే");
  });
});
