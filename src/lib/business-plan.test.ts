import { describe, expect, test } from "bun:test";
import { parseUntil, priceText } from "./business-plan";

describe("business plan", () => {
  test("price is 'to be set' until chosen", () => {
    expect(priceText(null).en).toBe("Price to be set");
    expect(priceText(299).en).toBe("₹299 a month");
  });
  test("until date", () => {
    expect(parseUntil("")).toBeNull();
    expect(parseUntil("2026-12-31")).toBe("2026-12-31");
    expect(parseUntil("2026-02-30")).toBeUndefined();
    expect(parseUntil("31/12/2026")).toBeUndefined();
  });
});
