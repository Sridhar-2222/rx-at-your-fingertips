import { expect, test } from "bun:test";
import { fit, matchLines, norm } from "./stock-say";

const rows = [
  { id: "a", product_name: "DOLO 650 TAB", batch: "B1", quantity: 5 },
  { id: "b", product_name: "Dolo 650 Tab", batch: "B2", quantity: 40 },
  { id: "c", product_name: "PAN 40 TAB", batch: null, quantity: 0 },
  { id: "d", product_name: "Telma 40", batch: null, quantity: 12 },
];

test("filler words are dropped", () => {
  expect(norm("Sold Dolo 650 strips")).toBe("dolo 650");
  expect(norm("అమ్మాను డోలో")).toBe("డోలో");
});

test("every spoken word must start a product word", () => {
  expect(fit("dolo", "DOLO 650 TAB")).toBeGreaterThan(0);
  expect(fit("dolo 500", "DOLO 650 TAB")).toBe(0);
  expect(fit("tel", "Telma 40")).toBeGreaterThan(0);
  expect(fit("xyz", "Telma 40")).toBe(0);
});

test("a sale takes the batch with most stock, a purchase the least", () => {
  const sale = matchLines([{ name: "Dolo 650", qty: 2 }, { name: "Telma", qty: 1 }, { name: "Crocin", qty: 1 }], rows, "sale");
  expect(sale.map((m) => m.row?.id ?? null)).toEqual(["b", "d", null]);
  expect(matchLines([{ name: "dolo", qty: 10 }], rows, "purchase")[0]!.row?.id).toBe("a");
});
