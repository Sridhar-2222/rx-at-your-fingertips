import { describe, expect, test } from "bun:test";
import { freshness } from "./freshness";

const now = new Date("2026-12-03T10:00:00Z");
describe("freshness", () => {
  test("recent notice is fresh", () => expect(freshness({ created_at: "2026-12-01T00:00:00Z" }, now)).toBe("fresh"));
  test("notice older than 14 days asks for confirmation", () => expect(freshness({ created_at: "2026-11-01T00:00:00Z" }, now)).toBe("check"));
  test("event date a day or more ago is past", () => expect(freshness({ created_at: "2026-12-01T00:00:00Z", starts_at: "2026-12-01T00:00:00Z" }, now)).toBe("past"));
  test("upcoming event stays fresh even if posted long ago", () => expect(freshness({ created_at: "2026-10-01T00:00:00Z", starts_at: "2026-12-20T00:00:00Z" }, now)).toBe("fresh"));
  test("bad dates never throw", () => expect(freshness({ created_at: "x", starts_at: "y" }, now)).toBe("fresh"));
});
