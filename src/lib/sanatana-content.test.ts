import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { DINACHARYA, FESTIVALS, FUN_ACTIVITIES, JEEVANA, KNOWLEDGE, KNOWLEDGE_REFS, PRACTICES, TEMPLE_FACTS, TEMPLE_REFS } from "./sanatana-content";

describe("Sanatana content", () => {
  test("every teaching section has text for every item", () => {
    for (const s of [...JEEVANA, ...KNOWLEDGE, ...TEMPLE_FACTS, ...FESTIVALS, ...DINACHARYA]) {
      expect(s.items.length).toBeGreaterThan(0);
      for (const i of s.items) {
        expect(i.te.length).toBeGreaterThan(1);
        expect(i.note.length).toBeGreaterThan(1);
      }
    }
  });
  test("way of life has 100+ distinct fun activities", () => {
    expect(FUN_ACTIVITIES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(FUN_ACTIVITIES).size).toBe(FUN_ACTIVITIES.length);
  });
  test("20 daily practices, each with steps and who it suits", () => {
    expect(PRACTICES.length).toBe(20);
    for (const x of PRACTICES) expect(x.how.length > 10 && x.who.length > 3).toBe(true);
  });
  test("festivals give a tithi rule, never a fixed calendar date", () => {
    for (const i of FESTIVALS[0]!.items) expect(/20\d\d/.test(i.note)).toBe(false);
  });
  test("27 nakshatras and 12 rashis are all listed once", () => {
    const pan = KNOWLEDGE.find((x) => x.title.startsWith("పంచాంగం"))!;
    const naks = pan.items.filter((i) => i.te.startsWith("27")).flatMap((i) => i.note.split(", "));
    expect(naks.length).toBe(27);
    expect(new Set(naks).size).toBe(27);
    expect(pan.items.find((i) => i.te === "12 రాశులు")!.note.split(", ").length).toBe(12);
  });
  test("references are https links, each once, with Telugu text", () => {
    const all = [...KNOWLEDGE_REFS, ...TEMPLE_REFS];
    expect(new Set(all.map((r) => r.url)).size).toBe(all.length);
    for (const r of all) {
      expect(r.url.startsWith("https://")).toBe(true);
      expect(/[\u0C00-\u0C7F]/.test(r.te + r.note)).toBe(true);
    }
  });
  test("each list lives in its own place (owner, 8 Dec 2026): temples, life lessons, scriptures", () => {
    const body = (file: string, fn: string) => {
      const src = readFileSync(`src/components/temple/space/${file}`, "utf8");
      const at = src.indexOf(`export function ${fn}(`);
      return src.slice(at, src.indexOf("\nexport function", at + 1));
    };
    const temples = body("space-views.tsx", "TemplesView");
    const jeevana = body("space-reference.tsx", "JeevanaView");
    const knowledge = body("space-views.tsx", "KnowledgeView");
    expect(temples).toContain("list={TEMPLE_FACTS}");
    expect(temples).toContain("list={TEMPLE_REFS}");
    for (const l of ["JEEVANA}", "DINACHARYA}", "FESTIVALS}", "PRACTICES.", "<NityaBhakti />"]) expect(jeevana).toContain(l);
    expect(knowledge).toContain("list={KNOWLEDGE}");
    expect(knowledge).toContain("list={KNOWLEDGE_REFS}");
    for (const l of ["TEMPLE_", "JEEVANA", "DINACHARYA", "FESTIVALS", "NityaBhakti"]) expect(knowledge).not.toContain(l);
    for (const l of ["TEMPLE_", "KNOWLEDGE"]) expect(jeevana).not.toContain(l);
    // Temple lists are not mixed into the scripture lists.
    for (const s of KNOWLEDGE) expect(/జ్యోతిర్లింగ|పంచభూత|చార్ ధామ్/.test(s.title)).toBe(false);
  });
});
