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

test("both cloud readers run on each compare product, then stop", () => {
  expect(missingReaders(undefined)).toEqual(["claude", "gemma"]);
  expect(missingReaders({ claude: { failed: "timeout" } })).toEqual(["gemma"]);
  expect(missingReaders({ claude: { fields: {} }, gemma: { fields: {} } })).toEqual([]);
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
  expect(scores.claude).toEqual({ products: 2, failed: 0, right: 7, total: 7 });
  expect(scores.gemma).toEqual({ products: 2, failed: 1, right: 3, total: 7 });
  expect(scores.meta_ai).toEqual({ products: 1, failed: 0, right: 2, total: 4 });
  expect(percent(scores.gemma)).toBe(43);
});

test("every comparison text has Telugu", () => {
  for (const [k, v] of Object.entries(compareUi)) {
    if (k === "names") for (const x of Object.values(v as Record<string, { te: string }>)) expect(x.te.length).toBeGreaterThan(0);
    else expect((v as { te: string }).te.length).toBeGreaterThan(0);
  }
});
