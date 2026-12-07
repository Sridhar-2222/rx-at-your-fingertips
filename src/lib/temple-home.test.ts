import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { BOXES, askProblem, datesProblem, editableBoxes, indiaToday, isCommercial, moveBox } from "./temple-home";
import { VIEWS } from "./sanatana";

const sql = readFileSync(new URL("../../supabase/migrations/20261207160000_temple_home_sponsors.sql", import.meta.url), "utf8");

describe("temple home boxes", () => {
  test("every box opens an existing screen, and the list matches the database", () => {
    for (const b of BOXES) if (b.view) expect(VIEWS).toContain(b.view);
    const m = sql.match(/x->>'id' not in \(([^)]+)\)/);
    const dbIds = m![1]!.split(",").map((x) => x.trim().replace(/'/g, ""));
    expect(dbIds.sort()).toEqual(BOXES.map((b) => b.id).sort());
  });
  test("the devotees' space is never a box that can be hidden", () => {
    expect(BOXES.some((b) => (b.id as string) === "devotees" || b.view === "devotees")).toBe(false);
  });
  test("editable boxes keep the saved order, then add the rest switched off", () => {
    const e = editableBoxes({ boxes: [{ id: "seva", on: true }, { id: "live", on: false }], tone: "green", greeting: null });
    expect(e.slice(0, 2).map((b) => b.id)).toEqual(["seva", "live"]);
    expect(e.length).toBe(BOXES.length);
    expect(e.slice(2).every((b) => !b.on)).toBe(true);
    expect(moveBox(e, 1, -1)[0]!.id).toBe("live");
  });
});

describe("sponsorship box", () => {
  test("commercial = an advertisement or anything from a business (same rule as the database)", () => {
    expect(isCommercial({ kind: "ad", from_kind: "devotee" })).toBe(true);
    expect(isCommercial({ kind: "sponsorship", from_kind: "business" })).toBe(true);
    expect(isCommercial({ kind: "programme", from_kind: "artist" })).toBe(false);
    expect(sql).toContain("(x.kind <> 'ad' and x.from_kind <> 'business' or x.commercial_ok_at is not null)");
  });
  test("approach form refuses phone numbers and links, like the database", () => {
    expect(askProblem({ name: "Sri Stores", title: "Pooja items", body: "" })).toBeNull();
    expect(askProblem({ name: "Sri Stores", title: "Call 98765 43210", body: "" })).not.toBeNull();
    expect(askProblem({ name: "Sri Stores", title: "Pooja items", body: "see www.shop.in" })).not.toBeNull();
    expect(askProblem({ name: "S", title: "Pooja items", body: "" })).not.toBeNull();
  });
  test("dates: from today, at most 90 days", () => {
    expect(datesProblem("2026-12-07", "2027-01-06", "2026-12-07")).toBeNull();
    expect(datesProblem("2026-12-06", "2026-12-10", "2026-12-07")).not.toBeNull();
    expect(datesProblem("2026-12-07", "2027-04-07", "2026-12-07")).not.toBeNull();
    expect(datesProblem("2026-12-10", "2026-12-08", "2026-12-07")).not.toBeNull();
    expect(sql).toContain("ends_on <= starts_on + 90");
  });
  test("India date", () => {
    expect(indiaToday(new Date("2026-12-07T20:00:00Z"))).toBe("2026-12-08");
  });
});
