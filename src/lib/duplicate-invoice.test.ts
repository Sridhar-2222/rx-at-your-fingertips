import { expect, test } from "bun:test";
import { invoiceKey, sameInvoice, type InvoiceDraft } from "./duplicate-invoice";

const dr = (id: string, supplier: string, invoice: string, recorded_at: string | null = null): InvoiceDraft => ({ id, status: recorded_at ? "recorded" : "draft", recorded_at, created_at: "2026-12-01T00:00:00Z", details: { supplier, invoice } });

test("invoice key ignores case, spaces, punctuation and leading zeros; needs both parts", () => {
  expect(invoiceKey("Sai Agencies", "INV-0042")).toBe(invoiceKey(" sai  agencies. ", "inv 42"));
  expect(invoiceKey("Sai Agencies", "")).toBe("");
  expect(invoiceKey("", "42")).toBe("");
  expect(invoiceKey("Sai Agencies", "42")).not.toBe(invoiceKey("Mehta Pharma", "42"));
});

test("finds earlier bills with the same supplier and number, newest first, never the open draft", () => {
  const list = [dr("a", "Sai Agencies", "INV-42", "2026-12-10T05:00:00Z"), dr("b", "Sai Agencies", "43"), dr("self", "Sai Agencies", "42"), dr("c", "sai agencies", "0042", "2026-12-15T05:00:00Z")];
  expect(sameInvoice(list, "self", "Sai Agencies", "42").map((x) => x.id)).toEqual(["c", "a"]);
  expect(sameInvoice(list, "self", "Sai Agencies", "")).toEqual([]);
  expect(sameInvoice([{ id: "z", status: "draft", recorded_at: null, created_at: "x", details: null }], "self", "A", "1")).toEqual([]);
});
