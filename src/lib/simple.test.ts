import { describe, expect, test } from "bun:test";
import { missingFromNote, notUploaded, orderBadge, orderItems, orderNote, parseSimpleLines } from "./simple";

describe("simple shortage list", () => {
  const lines = parseSimpleLines([
    { name: "Dolo 650", quantity: 10, confidence: 0.97, unclear: false, raw: "Dolo 650 - 10" },
    { name: "Pan D", quantity: null, confidence: 0.95, unclear: false, raw: "Pan D" },
    { name: "", quantity: 2, confidence: 0.3, unclear: true, raw: "Azi?? 2" },
    { name: "Shelcal", quantity: 5, confidence: 0.5, unclear: false, raw: "Shelcal 5" },
  ]);
  test("unclear or low-confidence lines never go to the distributor", () => {
    expect(orderItems(lines)).toEqual([{ product_name: "Dolo 650", qty: 10 }, { product_name: "Pan D", qty: 1 }]);
  });
  test("every line left out is listed as not uploaded", () => {
    expect(notUploaded(lines)).toEqual(["Azi?? 2", "Shelcal 5"]);
  });
  test("not-uploaded list survives in the order note", () => {
    expect(missingFromNote(orderNote(["Azi?? 2", "Shelcal 5"]))).toEqual(["Azi?? 2", "Shelcal 5"]);
    expect(orderNote([])).toBe("");
    expect(orderNote(Array(100).fill("very long medicine line")).length).toBeLessThanOrEqual(500);
  });
  test("order status badges", () => {
    expect(orderBadge("submitted")).toBe("waiting");
    expect(orderBadge("accepted")).toBe("confirmed");
    expect(orderBadge("part_fulfilled")).toBe("partial");
    expect(orderBadge("rejected")).toBe("notSupplied");
  });
});
import { answerItems } from "./simple";
test("distributor answer: not available lines get 0, others full quantity", () => {
  expect(answerItems([{ id: "a", requested_qty: 10 }, { id: "b", requested_qty: 3 }], new Set(["b"])))
    .toEqual([{ id: "a", confirmed_qty: 10 }, { id: "b", confirmed_qty: 0 }]);
});
import { typedItems } from "./simple";
test("distributor can supply part of a line, never more than asked", () => {
  expect(answerItems([{ id: "a", requested_qty: 10 }], new Set(), { a: 4 })).toEqual([{ id: "a", confirmed_qty: 4 }]);
  expect(answerItems([{ id: "a", requested_qty: 10 }], new Set(), { a: 99 })).toEqual([{ id: "a", confirmed_qty: 10 }]);
});
test("typed missing items: name and optional quantity per line", () => {
  expect(typedItems("Azithral 500 x 2\nPan D\n\nDolo 650")).toEqual([
    { product_name: "Azithral 500", qty: 2 }, { product_name: "Pan D", qty: 1 }, { product_name: "Dolo 650", qty: 1 }]);
});
