import { describe, expect, test } from "bun:test";
import { parseShortageLine, parseShortageText, shortageRowsToLines } from "./shortage-bulk";

describe("shortage list lines", () => {
  test("common handwritten / typed forms", () => {
    expect(parseShortageLine("Dolo 650 - 10")).toEqual({ name: "Dolo 650", qty: 10, note: "" });
    expect(parseShortageLine("Dolo 650 x 10")).toEqual({ name: "Dolo 650", qty: 10, note: "" });
    expect(parseShortageLine("Pan 40 | 5 | urgent")).toEqual({
      name: "Pan 40",
      qty: 5,
      note: "urgent",
    });
    expect(parseShortageLine("Azithral 500, 3 strips")).toEqual({
      name: "Azithral 500",
      qty: 3,
      note: "",
    });
    expect(parseShortageLine("10 x Crocin")).toEqual({ name: "Crocin", qty: 10, note: "" });
    expect(parseShortageLine("1. Augmentin 625")).toEqual({
      name: "Augmentin 625",
      qty: 1,
      note: "",
    });
    expect(parseShortageLine("• Shelcal 500: 2")).toEqual({
      name: "Shelcal 500",
      qty: 2,
      note: "",
    });
  });
  test("strength stays in the name when no quantity is given", () => {
    expect(parseShortageLine("Dolo 650")).toEqual({ name: "Dolo 650", qty: 1, note: "" });
    expect(parseShortageLine("Dolo-650")).toEqual({ name: "Dolo-650", qty: 1, note: "" });
    expect(parseShortageLine("Pan-D 40")).toEqual({ name: "Pan-D 40", qty: 1, note: "" });
    expect(parseShortageLine("Dolo-650 - 4")).toEqual({ name: "Dolo-650", qty: 4, note: "" });
  });
  test("skips blanks, headers and chat words", () => {
    expect(
      parseShortageText(
        "Here is the list:\nmedicine name | quantity\nDolo 650 | 10\n\nPan 40 | 2\n```",
      ),
    ).toEqual([
      { name: "Dolo 650", qty: 10, note: "" },
      { name: "Pan 40", qty: 2, note: "" },
    ]);
  });
  test("sheet with a header row in any order", () => {
    expect(
      shortageRowsToLines([
        ["Qty", "Medicine", "Remarks"],
        [4, "Dolo 650", "fast"],
        ["", "Pan 40", ""],
      ]),
    ).toEqual([
      { name: "Dolo 650", qty: 4, note: "fast" },
      { name: "Pan 40", qty: 1, note: "" },
    ]);
  });
  test("sheet without a header row", () => {
    expect(shortageRowsToLines([["Dolo 650", "10"], ["Pan 40"]])).toEqual([
      { name: "Dolo 650", qty: 10, note: "" },
      { name: "Pan 40", qty: 1, note: "" },
    ]);
  });
});
