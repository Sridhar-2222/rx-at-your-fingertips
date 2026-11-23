import { describe, expect, test } from "bun:test";
import { parsePrintRead, printCounts, printLine, printLines, printText, toShortageRows } from "./shortage-print";

describe("shortage print", () => {
  test("lines keep the writing, add qty? and [CHECK]", () => {
    const r = parsePrintRead({
      items: [
        { text: "Shelcal 500", qty: "", unclear: false },
        { text: "Dexolac 1.2 kg", qty: "(1)", unclear: false },
        { text: "Lori[CHECK] AT 300/10", qty: "", unclear: true },
        { text: "Cetabloc 10 mg", qty: "2 strips", unclear: true },
        { text: "", qty: "40", unclear: false },
      ],
      skipped_crossed_out: 3,
      personal_details_seen: true,
    });
    expect(printLines(r.items)).toEqual([
      "Shelcal 500 — 1 (qty?)",
      "Dexolac 1.2 kg — (1)",
      "Lori[CHECK] AT 300/10 — 1 (qty?)",
      "Cetabloc 10 mg — 2 strips [CHECK]",
      "[CHECK] — 40",
    ]);
    expect(r.skipped).toBe(3);
    expect(r.personal).toBe(true);
    expect(r.cutOff).toBe(false);
  });

  test("bad answers are refused or cleaned", () => {
    expect(() => parsePrintRead({ lines: [] })).toThrow();
    const r = parsePrintRead({ items: [null, { text: 650, qty: 2 }], skipped_crossed_out: -4 });
    expect(r.items.map(printLine)).toEqual(["[CHECK] — 1 (qty?)", "650 — 2"]);
    expect(r.skipped).toBe(0);
  });

  test("counts and printed text follow the edited list", () => {
    const text = "Shelcal 500 — 1 (qty?)\n\n  Lori[CHECK] AT — 2  \nPan 40 — 3";
    expect(printCounts(text)).toEqual({ items: 3, check: 1, qty: 1 });
    expect(printText(text, "Monday")).toBe("Monday\n\nShelcal 500 — 1 (qty?)\nLori[CHECK] AT — 2\nPan 40 — 3\n\n(3 items)");
    expect(printText(text, "")).toBe("Shelcal 500 — 1 (qty?)\nLori[CHECK] AT — 2\nPan 40 — 3\n\n(3 items)");
    expect(printText(" \n ", "x")).toBe("");
  });

  test("edited lines become shortage rows", () => {
    expect(toShortageRows("Shelcal 500 — 1 (qty?)\nPan 40 — 3\nDexolac 1.2 kg — (1)\nCetabloc — 2 strips [CHECK]\nJust a name\n — 4")).toEqual([
      { name: "Shelcal 500", qty: 1, note: "qty?", check: false },
      { name: "Pan 40", qty: 3, note: "", check: false },
      { name: "Dexolac 1.2 kg", qty: 1, note: "(1)", check: false },
      { name: "Cetabloc", qty: 2, note: "2 strips [CHECK]", check: true },
      { name: "Just a name", qty: 1, note: "", check: false },
      { name: "— 4", qty: 1, note: "", check: false },
    ]);
  });
});
