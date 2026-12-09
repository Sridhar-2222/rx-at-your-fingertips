import { describe, expect, test } from "bun:test";
import { MAHADEV_LINKS, MAHADEV_PAGES, mahadevSubFrom } from "./mahadev";
import { DOORS, VIEWS } from "./sanatana";

describe("Mahadev screen", () => {
  test("each Shiva page has content from the approved lists", () => {
    for (const p of Object.values(MAHADEV_PAGES)) expect(p.section.items.length).toBeGreaterThan(0);
    expect(MAHADEV_PAGES.jyotirlinga.section.items.some((i) => i.te.includes("కాశీ"))).toBe(true);
  });
  test("panchabhuta page has no Char Dham row", () => {
    const text = JSON.stringify(MAHADEV_PAGES.panchabhuta.section);
    expect(text.includes("చార్ ధామ్")).toBe(false);
    expect(MAHADEV_PAGES.panchabhuta.section.items.length).toBe(3);
  });
  test("festival page is Shivaratri and Karthika only", () => {
    const names = MAHADEV_PAGES.festivals.section.items.map((i) => i.te);
    expect(names.some((n) => n.includes("శివరాత్రి"))).toBe(true);
    expect(names.every((n) => /శివరాత్రి|కార్తీక/.test(n))).toBe(true);
  });
  test("every link goes to an existing view and says whose temple it shows", () => {
    for (const l of MAHADEV_LINKS) {
      expect(VIEWS).toContain(l.view);
      expect(l.sub.includes("మీ ఆలయ")).toBe(true);
    }
  });
  test("Mahadev door item exists", () => {
    expect(DOORS.flatMap((d) => d.items).some((i) => i.view === "mahadev")).toBe(true);
  });
  test("?s= accepts only the three Shiva pages", () => {
    expect(mahadevSubFrom("jyotirlinga")).toBe("jyotirlinga");
    expect(mahadevSubFrom("panchabhuta")).toBe("panchabhuta");
    expect(mahadevSubFrom("festivals")).toBe("festivals");
    for (const bad of [null, undefined, "", "toString", "__proto__", "x"]) expect(mahadevSubFrom(bad)).toBeNull();
  });
});
