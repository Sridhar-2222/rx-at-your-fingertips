import { expect, test } from "bun:test";
import { agreedFields, compareUi, fullName, missingReaders, normal, percent, scoreReaders } from "./reader-compare";

test("names compare the same however the strength is written", () => {
  const a = normal({ product_name: "Dolo", strength: "650 mg" }).name;
  expect(normal({ product_name: "Dolo 650" }).name).toBe(a);
  expect(normal({ product_name: "DOLO-650 MG" }).name).toBe(a);
  expect(fullName({ product_name: "Pan 40", strength: "40 mg" })).toBe("Pan 40");
  expect(normal({ batch: " dob 34 " }).batch).toBe("DOB34");
  expect(normal({ expiry_date: "2027-08-31" }).expiry).toBe("2027-08");
  expect(normal({ mrp: "₹33.6" }).mrp).toBe("33.60");
  expect(normal({ mrp: 33.6 }).mrp).toBe("33.60");
});

test("every automatic reader runs once on each compare product, then stops", () => {
  expect(missingReaders(undefined)).toEqual(["claude", "gemma", "openai", "gvision", "phone_ocr"]);
  expect(missingReaders({ claude: { failed: "timeout" }, openai: { skipped: "not_configured" } })).toEqual(["gemma", "gvision", "phone_ocr"]);
  expect(missingReaders({ claude: { fields: {} }, gemma: { fields: {} }, openai: { fields: {} }, gvision: { fields: {} }, phone_ocr: { failed: "bad_response" } })).toEqual([]);
});

test("a reader that is not set up is left out of the scores, not counted as wrong", () => {
  const s = scoreReaders([{ details: { product_name: "Pan 40", readings: { openai: { skipped: "not_configured" }, gvision: { fields: { product_name: "Pan 40" } } } } }]);
  expect(s.openai.products).toBe(0);
  expect(s.openai.skipped).toBe(1);
  expect(s.gvision).toEqual({ products: 1, failed: 0, right: 1, total: 1, skipped: 0, ms: 0, timed: 0 });
});

test("only details every reader agreed on are filled; disagreements stay empty", () => {
  const f = agreedFields({
    claude: { fields: { product_name: "Dolo", strength: "650 mg", batch: "DOB34", expiry_date: "2027-08-31", mrp: 33.6 } },
    gemma: { fields: { product_name: "Dolo 650", batch: "D0B34", expiry_date: "2027-08-31", mrp: "33.60" } },
  });
  expect(f).toEqual({ product_name: "Dolo", strength: "650 mg", expiry_date: "2027-08-31", mrp: "33.6" });
  // one reader alone never fills anything (no head start)
  expect(agreedFields({ claude: { fields: { product_name: "Dolo" } }, gemma: { failed: "bad_response" } })).toEqual({});
});

test("each reader is scored against what the chemist confirmed", () => {
  const scores = scoreReaders([
    { details: { product_name: "Dolo 650 mg", batch: "DOB34", expiry_date: "2027-08-31", mrp: "33.6", readings: {
      claude: { fields: { product_name: "Dolo", strength: "650 mg", batch: "DOB34", expiry_date: "2027-08-31", mrp: 33.6 } },
      gemma: { fields: { product_name: "Dolo 650", batch: "D0B34", expiry_date: "2027-08-31", mrp: 33.6 } },
      meta_ai: { fields: { product_name: "Dolo 650", batch: "DOB34", expiry_date: "2027-09-30", mrp: "" } },
    } } },
    { details: { product_name: "Pan 40", batch: "", expiry_date: "2027-06-30", mrp: "155", readings: {
      claude: { fields: { product_name: "Pan 40", expiry_date: "2027-06-30", mrp: 155 } },
      gemma: { failed: "bad_response" },
    } } },
    { details: { product_name: "Not compared" } },
  ]);
  expect(scores.claude).toEqual({ products: 2, failed: 0, right: 7, total: 7, skipped: 0, ms: 0, timed: 0 });
  expect(scores.gemma).toEqual({ products: 2, failed: 1, right: 3, total: 7, skipped: 0, ms: 0, timed: 0 });
  expect(scores.meta_ai).toEqual({ products: 1, failed: 0, right: 2, total: 4, skipped: 0, ms: 0, timed: 0 });
  expect(percent(scores.gemma)).toBe(43);
});

test("every comparison text has Telugu", () => {
  for (const [k, v] of Object.entries(compareUi)) {
    if (k === "names") for (const x of Object.values(v as Record<string, { te: string }>)) expect(x.te.length).toBeGreaterThan(0);
    else expect((v as { te: string }).te.length).toBeGreaterThan(0);
  }
});

test("speed: average seconds per product and products per minute allow for parallel reads and pauses", async () => {
  const { perMinute, secondsEach } = await import("./reader-compare");
  const s = scoreReaders([
    { details: { product_name: "A", readings: { claude: { fields: { product_name: "A" }, ms: 2000 }, gemma: { fields: { product_name: "A" }, ms: 9000 } } } },
    { details: { product_name: "B", readings: { claude: { fields: { product_name: "B" }, ms: 4000 }, gemma: { failed: "timeout", ms: 11000 }, meta_ai: { fields: { product_name: "B" } } } } },
  ]);
  expect(secondsEach(s.claude)).toBe(3);
  expect(secondsEach(s.gemma)).toBe(10);
  expect(secondsEach(s.meta_ai)).toBeNull();
  expect(perMinute(s.claude, 3, 300)).toBe(55); // 3 at once, 3.3 s each round
  expect(perMinute(s.gemma, 1, 4000)).toBe(4); // one at a time, 14 s each
});
