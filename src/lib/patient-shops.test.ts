import { expect, test } from "bun:test";
import {
  buildPreorder,
  buildShopJoin,
  joinUrl,
  normalizeCode,
  parseItems,
  patientCanCancel,
  prettyCode,
  psErrorText,
  psErrors,
  psUi,
  qrSvg,
  shopActions,
  statusText,
} from "./patient-shops";

test("every text has non-empty English and Telugu", () => {
  for (const group of [psUi, statusText, psErrors]) {
    for (const [k, v] of Object.entries(group)) {
      expect(v.en.trim().length, k).toBeGreaterThan(0);
      expect(v.te.trim().length, k).toBeGreaterThan(0);
      expect(v.te, k).not.toBe(v.en);
    }
  }
});

test("placeholders match in both languages", () => {
  for (const [k, v] of Object.entries(psUi)) {
    expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((v.en.match(/\{\w+\}/g) ?? []).sort());
  }
});

test("shop codes are normalised and validated", () => {
  expect(normalizeCode(" abcd-efgh ")).toBe("ABCDEFGH");
  expect(normalizeCode("ab cd ef 23")).toBe("ABCDEF23");
  expect(normalizeCode("ABCDEFG")).toBeNull(); // too short
  expect(normalizeCode("ABCDEFGI")).toBeNull(); // I is not in the alphabet
  expect(normalizeCode("ABCDEFG0")).toBeNull(); // 0 is not in the alphabet
  expect(normalizeCode("<script>")).toBeNull();
  expect(prettyCode("ABCDEFGH")).toBe("ABCD-EFGH");
  expect(joinUrl("https://rx.example/", "ABCDEFGH")).toBe("https://rx.example/join/ABCDEFGH");
});

test("joining a real pharmacy requires explicit consent even with a valid invitation", () => {
  expect(buildShopJoin("ABCDEFGH", false)).toEqual({ error: "consent_required" });
  expect(buildShopJoin("ABCDEFGH", true)).toEqual({ p_code: "ABCDEFGH", p_consent: true });
});

test("consent never substitutes for a valid eight-character pharmacy invitation", () => {
  expect(buildShopJoin("", true)).toEqual({ error: "bad_code" });
  expect(buildShopJoin("ABCDEFG", true)).toEqual({ error: "bad_code" });
  expect(buildShopJoin("ABCDEFG0", true)).toEqual({ error: "bad_code" });
  expect(buildShopJoin("abcd-efgh", true)).toEqual({ p_code: "ABCDEFGH", p_consent: true });
});

test("pre-order lines: blanks skipped, names tidied, quantities whole 1-1000", () => {
  expect(
    buildPreorder(
      [
        { name: "  Dolo   650 ", qty: "2" },
        { name: "", qty: "" },
      ],
      "",
    ),
  ).toEqual({ items: [{ name: "Dolo 650", qty: 2 }] });
  expect(buildPreorder([{ name: "", qty: "" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "0" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "1.5" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "1001" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "", qty: "3" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "x".repeat(121), qty: "1" }], "")).toEqual({ error: "bad_items" });
  expect(
    buildPreorder(
      Array.from({ length: 21 }, (_, i) => ({ name: `m${i}`, qty: "1" })),
      "",
    ),
  ).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "1" }], "n".repeat(301))).toEqual({
    error: "text_too_long",
  });
});

test("status transitions mirror the database rules", () => {
  expect(shopActions("requested")).toEqual(["ready", "unavailable"]);
  expect(shopActions("ready")).toEqual(["collected", "unavailable"]);
  expect(shopActions("collected")).toEqual([]);
  expect(shopActions("cancelled")).toEqual([]);
  expect(patientCanCancel("ready")).toBe(true);
  expect(patientCanCancel("unavailable")).toBe(false);
  for (const s of ["requested", "ready", "unavailable", "collected", "cancelled"])
    expect(statusText[s]).toBeDefined();
});

test("server errors map to friendly text; unknown falls back", () => {
  expect(psErrorText("ERROR: bad_code").en).toContain("not valid");
  expect(psErrorText("too_many_open").en).toContain("5 pre-orders");
  expect(psErrorText("weird").en).toBe(psErrors.generic!.en);
  expect(psErrorText(undefined).en).toBe(psErrors.generic!.en);
});

test("items JSON is parsed defensively", () => {
  expect(parseItems([{ name: "A", qty: 2 }, { name: 3, qty: 1 }, null, "x"])).toEqual([
    { name: "A", qty: 2 },
  ]);
  expect(parseItems(null)).toEqual([]);
});

test("QR code renders as SVG", () => {
  const svg = qrSvg("https://rx.example/join/ABCDEFGH");
  expect(svg.startsWith("<svg")).toBe(true);
  expect(svg).toContain("<path");
});

import { preorderItems } from "./patient-shops";
test("a request can be just a prescription; empty rows are skipped", () => {
  const blank = { name: "", qty: "1" };
  expect(preorderItems([blank], "", true, "As per prescription")).toEqual({
    items: [{ name: "As per prescription", qty: 1 }],
  });
  expect(preorderItems([blank], "", false, "x")).toEqual({ error: "bad_items" });
  expect(preorderItems([{ name: "Dolo 650", qty: "2" }, blank], "", false, "x")).toEqual({
    items: [{ name: "Dolo 650", qty: 2 }],
  });
  expect(preorderItems([{ name: "Dolo 650", qty: "0" }], "", true, "x")).toEqual({
    error: "bad_items",
  });
});
