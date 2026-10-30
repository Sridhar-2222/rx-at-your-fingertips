import { expect, test } from "bun:test";
import { cardDate, cardText, mcUi, sortMeds } from "./med-card";

const en = (s: { en: string }) => s.en;

test("all text has English and Telugu with matching placeholders", () => {
  for (const [k, v] of Object.entries(mcUi)) {
    expect(v.en.trim().length, k).toBeGreaterThan(0);
    expect(v.te.trim().length, k).toBeGreaterThan(0);
    expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((v.en.match(/\{\w+\}/g) ?? []).sort());
  }
});

test("dates are locale-independent", () => {
  expect(cardDate("2026-10-29")).toBe("29 Oct 2026");
  expect(cardDate("2026-01-05T10:00:00Z")).toBe("5 Jan 2026");
  expect(cardDate("bad")).toBe("");
});

test("medicines are sorted by name and blanks dropped", () => {
  const r = sortMeds([
    { name: "pan 40", dose: null, every_days: 30, last_refill: "2026-10-01" },
    { name: " ", dose: null, every_days: 30, last_refill: "2026-10-01" },
    { name: "Dolo 650", dose: "1 tab", every_days: 10, last_refill: "2026-10-01" },
  ]);
  expect(r.map((m) => m.name)).toEqual(["Dolo 650", "pan 40"]);
});

test("share text lists medicines, optional name/phone and the disclaimer", () => {
  const txt = cardText(
    [
      { name: "Pan 40", dose: null, every_days: 30, last_refill: "2026-10-01" },
      { name: "Dolo 650", dose: " 1 tab twice ", every_days: 10, last_refill: "2026-10-01" },
    ],
    { name: "Test Patient", phone: "" },
    "2026-10-29",
    en,
  );
  expect(txt).toBe(
    [
      "My medicines card · As of 29 Oct 2026",
      "Name: Test Patient",
      "",
      "1. Dolo 650 — 1 tab twice (Refill every 10 days)",
      "2. Pan 40 (Refill every 30 days)",
      "",
      mcUi.disclaimer.en,
    ].join("\n"),
  );
  expect(cardText([], { name: "", phone: "" }, "2026-10-29", en)).toContain(mcUi.none.en);
});
