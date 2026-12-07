import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  CORRECTION_MARK,
  agoText,
  correctionBody,
  nextRepeat,
  repeatProblem,
  repeatText,
  waitFrom,
  type Repeat,
} from "./temple-updates";

const rep = (o: Partial<Repeat>): Repeat => ({
  id: "r",
  title: "Bhajan",
  place: null,
  rule: "weekly",
  weekday: 6,
  monthday: null,
  at_time: "18:00",
  until_on: null,
  ...o,
});

describe("repeating programmes", () => {
  // Fixed instant: 2026-12-07T06:30Z = Monday 12:00 noon India time.
  const mon = new Date("2026-12-07T06:30:00Z");
  test("weekly: next Saturday 6 pm India time", () => {
    expect(nextRepeat(rep({}), mon)?.toISOString()).toBe("2026-12-12T12:30:00.000Z");
  });
  test("weekly: today, later today counts; earlier today goes to next week", () => {
    expect(nextRepeat(rep({ weekday: 1, at_time: "18:00" }), mon)?.toISOString()).toBe(
      "2026-12-07T12:30:00.000Z",
    );
    expect(nextRepeat(rep({ weekday: 1, at_time: "07:00" }), mon)?.toISOString()).toBe(
      "2026-12-14T01:30:00.000Z",
    );
  });
  test("monthly on a date", () => {
    expect(
      nextRepeat(
        rep({ rule: "monthly", weekday: null, monthday: 11, at_time: "07:30" }),
        mon,
      )?.toISOString(),
    ).toBe("2026-12-11T02:00:00.000Z");
    expect(
      nextRepeat(
        rep({ rule: "monthly", weekday: null, monthday: 2, at_time: "07:30" }),
        mon,
      )?.toISOString(),
    ).toBe("2027-01-02T02:00:00.000Z");
  });
  test("ended programmes have no next date", () => {
    expect(nextRepeat(rep({ until_on: "2026-12-10" }), mon)).toBeNull();
    expect(nextRepeat(rep({ until_on: "2026-12-12" }), mon)).not.toBeNull();
  });
  test("text", () => {
    expect(repeatText(rep({}))).toBe("ప్రతి శనివారం సాయంత్రం 6:00");
    expect(
      repeatText(rep({ rule: "monthly", weekday: null, monthday: 11, at_time: "07:30" })),
    ).toBe("ప్రతి నెల 11వ తేదీ ఉదయం 7:30");
  });
  test("form checks mirror the database", () => {
    const ok = { title: "Bhajan", rule: "weekly", weekday: "6", monthday: "", at_time: "18:00" };
    expect(repeatProblem(ok)).toBeNull();
    expect(repeatProblem({ ...ok, weekday: "" })).not.toBeNull();
    expect(repeatProblem({ ...ok, rule: "monthly", monthday: "31" })).not.toBeNull();
    expect(repeatProblem({ ...ok, title: "ab" })).not.toBeNull();
    const sql = readFileSync(
      new URL(
        "../../supabase/migrations/20261207140000_temple_updates_repeats.sql",
        import.meta.url,
      ),
      "utf8",
    );
    expect(sql).toContain("monthday between 1 and 28");
    expect(sql).toContain("char_length(title) between 3 and 80");
  });
});

describe("updates and corrections", () => {
  test("wait time from typed words", () => {
    expect(waitFrom("45")).toBe(45);
    expect(waitFrom("1.5 గంటలు")).toBe(90);
    expect(waitFrom("2 hours")).toBe(120);
    expect(waitFrom("రద్దీ లేదు")).toBeNull();
    expect(waitFrom("900")).toBeNull();
  });
  test("correction text goes to the help queue with a mark, within its limits", () => {
    expect(correctionBody("abc")).toBeNull();
    expect(correctionBody("  సమయం   తప్పు ఉంది ")).toBe(`${CORRECTION_MARK} సమయం తప్పు ఉంది`);
    expect(correctionBody("x".repeat(400))!.length).toBe(300);
  });
  test("freshness", () => {
    const now = new Date("2026-12-07T06:30:00Z");
    expect(agoText("2026-12-07T06:10:00Z", now)).toBe("20 నిమిషాల క్రితం");
    expect(agoText("2026-12-07T03:30:00Z", now)).toBe("3 గంటల క్రితం");
  });
});
