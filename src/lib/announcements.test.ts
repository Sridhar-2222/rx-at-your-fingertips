import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  addDays,
  annErrorText,
  annUi,
  ANN_KINDS,
  dateRange,
  draftError,
  kindLabel,
  maxDays,
  serverError,
  type AnnDraft,
} from "./announcements";

const TELUGU = /[ఀ-౿]/;
const TODAY = "2026-11-05";
const ok: AnnDraft = {
  kind: "free_opd",
  title: "Free OPD Sunday",
  body: "9 am to 1 pm",
  town: "Hanamkonda",
  phone: "0870 123456",
  startsOn: TODAY,
  endsOn: "2026-11-08",
};

test("a normal notice passes", () => {
  expect(draftError(ok, TODAY)).toBeNull();
});

test("same limits as the database: text, phone, dates, length", () => {
  expect(draftError({ ...ok, title: "X" }, TODAY)).toBe("bad_text");
  expect(draftError({ ...ok, body: "  " }, TODAY)).toBe("bad_text");
  expect(draftError({ ...ok, town: "x".repeat(81) }, TODAY)).toBe("bad_text");
  expect(draftError({ ...ok, phone: "call me" }, TODAY)).toBe("bad_phone");
  expect(draftError({ ...ok, phone: "" }, TODAY)).toBeNull();
  expect(draftError({ ...ok, startsOn: "2026-11-09", endsOn: "2026-11-08" }, TODAY)).toBe(
    "bad_dates",
  );
  expect(draftError({ ...ok, startsOn: "2026-11-01", endsOn: "2026-11-04" }, TODAY)).toBe(
    "bad_dates",
  );
  expect(draftError({ ...ok, startsOn: "2026-02-30", endsOn: "2026-11-08" }, TODAY)).toBe(
    "bad_dates",
  );
  expect(draftError({ ...ok, startsOn: "2027-11-06", endsOn: "2027-11-07" }, TODAY)).toBe(
    "bad_dates",
  );
  expect(draftError({ ...ok, endsOn: addDays(TODAY, 90) }, TODAY)).toBeNull();
  expect(draftError({ ...ok, endsOn: addDays(TODAY, 91) }, TODAY)).toBe("too_long");
});

test("emergency notices: at most 7 days and must be confirmed", () => {
  const er: AnnDraft = { ...ok, kind: "emergency", endsOn: addDays(TODAY, 7) };
  expect(maxDays("emergency")).toBe(7);
  expect(draftError(er, TODAY, true)).toBeNull();
  expect(draftError({ ...er, endsOn: addDays(TODAY, 8) }, TODAY, true)).toBe("too_long");
  expect(draftError(er, TODAY, false)).toBe("confirm_emergency");
  expect(draftError(ok, TODAY, false)).toBeNull();
});

test("server errors map to messages", () => {
  expect(serverError('new row violates... "too_long"')).toBe("too_long");
  expect(serverError("not_allowed")).toBe("not_allowed");
  expect(serverError("Failed to fetch")).toBe("failed");
  expect(serverError(null)).toBe("failed");
});

test("dates", () => {
  expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  expect(dateRange("2026-11-12", "2026-11-12")).toBe("12 Nov 2026");
  expect(dateRange("2026-11-12", "2026-11-15")).toBe("12 Nov – 15 Nov 2026");
});

test("kinds match the database check constraint", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/20261105000318_care_announcements.sql", import.meta.url),
    "utf8",
  );
  expect(sql).toContain(`kind IN (${ANN_KINDS.map((k) => `'${k}'`).join(", ")})`);
});

test("all announcement text has real Telugu", () => {
  for (const s of [
    ...Object.values(annUi),
    ...Object.values(annErrorText),
    ...Object.values(kindLabel),
  ]) {
    expect(s.en.trim().length).toBeGreaterThan(0);
    expect(TELUGU.test(s.te)).toBe(true);
  }
});
