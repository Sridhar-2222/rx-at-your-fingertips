import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { toBill } from "./bill-scan";
import {
  computerUi, exportFileName, inPeriod, isNotReady, periodDates, readBillsCsv, stockCsv, toSaveRow, unsynced,
  type SavedBill,
} from "./read-bills";

const saved = (o: Partial<SavedBill>): SavedBill => ({ id: "1", kind: "sale", bill_no: null, bill_date: null, party: null, total: 0, items: [], unsure: false, created_at: "2026-12-05T06:00:00Z", ...o });

describe("read bills go to the shop account", () => {
  test("a bill with a total is sent with only the fields the reader gave", () => {
    const r = toSaveRow({ kind: "sale", bill_no: "S-1", bill_date: "2026-12-01", photo_taken: "2026-12-01T10:00:00.000Z", items: [{ name: "Item A", qty: 2, amount: 50 }], total: 50, unsure: true });
    expect(r).toEqual({ bill_no: "S-1", bill_date: "2026-12-01", total: 50, party: null, unsure: true, photo_taken: "2026-12-01T10:00:00.000Z", items: [{ name: "Item A", qty: 2, amount: 50 }] });
  });
  test("a bill with no total is never sent", () => {
    expect(toSaveRow({ bill_no: "S-2", bill_date: null, items: [], total: null })).toBeNull();
    expect(toSaveRow({ bill_no: "S-2", bill_date: null, items: [], total: -1 })).toBeNull();
  });
  test("the supplier is carried for purchase bills only", () => {
    const p = toBill({ ok: true, bill: { kind: "purchase", bill_no: "P-1", bill_date: "2026-12-01", supplier: " Sri Balaji Agencies ", items: [], total: 900 } }, 0)!;
    expect(p.supplier).toBe("Sri Balaji Agencies");
    expect(toSaveRow(p)!.party).toBe("Sri Balaji Agencies");
    const s = toBill({ ok: true, bill: { kind: "sale", bill_no: "S-1", supplier: "Someone", items: [], total: 9 } }, 0)!;
    expect(s.supplier).toBeUndefined();
  });
  test("only the bills not yet saved are sent again", () => {
    expect(unsynced(["a", "b", "c"], 0)).toEqual(["a", "b", "c"]);
    expect(unsynced(["a", "b", "c"], 2)).toEqual(["c"]);
    expect(unsynced(["a", "b", "c"], 3)).toEqual([]);
    expect(unsynced(["a"], 9)).toEqual([]);
    expect(unsynced(["a"], -4)).toEqual(["a"]);
  });
  test("a missing table or function is told apart from a network failure", () => {
    expect(isNotReady("PGRST202 Could not find the function public.save_read_bills in the schema cache")).toBe(true);
    expect(isNotReady('42P01 relation "public.read_bills" does not exist')).toBe(true);
    expect(isNotReady("Failed to fetch")).toBe(false);
  });
});

describe("period", () => {
  const now = new Date("2026-12-08T10:00:00Z");
  test("India-time months", () => {
    expect(periodDates("this_month", now)).toEqual({ from: "2026-12-01", to: "2027-01-01" });
    expect(periodDates("last_month", now)).toEqual({ from: "2026-11-01", to: "2026-12-01" });
    expect(periodDates("last_month", new Date("2027-01-05T10:00:00Z"))).toEqual({ from: "2026-12-01", to: "2027-01-01" });
    expect(periodDates("this_month", new Date("2026-11-30T19:00:00Z"))).toEqual({ from: "2026-12-01", to: "2027-01-01" }); // 00:30 on 1 Dec in India
    expect(periodDates("all", now)).toEqual({ from: null, to: null });
  });
  test("a bill counts by its written date, else by the day it was saved", () => {
    const dec = periodDates("this_month", now);
    expect(inPeriod(saved({ bill_date: "2026-11-30", created_at: "2026-12-02T06:00:00Z" }), dec)).toBe(false);
    expect(inPeriod(saved({ bill_date: null, created_at: "2026-12-02T06:00:00Z" }), dec)).toBe(true);
    expect(inPeriod(saved({ bill_date: "2026-12-31" }), dec)).toBe(true);
    expect(inPeriod(saved({ bill_date: "2020-01-01" }), periodDates("all", now))).toBe(true);
  });
});

/** One line of the file -> its cells (every cell is quoted; a doubled quote is one quote). */
const cells = (line: string) => [...line.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1]!.replace(/""/g, '"'));
const rowsOf = (text: string) => text.replace(/^﻿/, "").trim().split("\r\n").map(cells);

describe("files for the computer", () => {
  test("sales file: one row per item, total once per bill, oldest first, no customer column", () => {
    const text = readBillsCsv("sale", [
      saved({ id: "2", bill_no: "S-2", bill_date: "2026-12-03", total: 90 }),
      saved({ id: "1", bill_no: "S-1", bill_date: "2026-12-01", total: 300.5, unsure: true, items: [{ name: "Item, A", qty: 2, amount: 100 }, { name: "Item B", qty: 1, amount: 200.5 }] }),
    ]);
    const lines = rowsOf(text);
    expect(lines[0]).toEqual(["Bill date", "Bill no", "Item", "Qty", "Amount", "Bill total", "Check needed", "Saved on"]);
    expect(lines[1]).toEqual(["2026-12-01", "S-1", "Item, A", "2", "100", "300.5", "yes", "2026-12-05"]);
    expect(lines[2]).toEqual(["2026-12-01", "S-1", "Item B", "1", "200.5", "", "yes", "2026-12-05"]);
    expect(lines[3]).toEqual(["2026-12-03", "S-2", "", "", "", "90", "", "2026-12-05"]);
    expect(text.startsWith("﻿")).toBe(true);
    expect(lines[0]!.join(" ")).not.toMatch(/customer|patient|phone/i);
  });
  test("purchase file has the supplier", () => {
    const lines = rowsOf(readBillsCsv("purchase", [saved({ kind: "purchase", bill_no: "P-1", bill_date: "2026-12-02", party: "Sri Balaji Agencies", total: 900 })]));
    expect(lines[0]).toContain("Supplier");
    expect(lines[1]).toEqual(["2026-12-02", "P-1", "Sri Balaji Agencies", "", "", "", "900", "", "2026-12-05"]);
  });
  test("a cell that could run as a formula in Excel is made safe", () => {
    const row = rowsOf(readBillsCsv("sale", [saved({ bill_no: "=1+1", bill_date: "2026-12-01", total: 5 })]))[1]!;
    expect(row[1]!.startsWith("=")).toBe(false);
    expect(row[1]).toContain("=1+1");
  });
  test("stock file is sorted by name", () => {
    const text = stockCsv([
      { product_name: "Zinc", batch: "B2", pack: null, quantity: 4, mrp: 12, expiry_date: "2027-03-31", bin: "R1" },
      { product_name: "Aspirin", batch: null, pack: "10s", quantity: 9, mrp: null, expiry_date: null, bin: null },
    ]);
    expect(rowsOf(text)).toEqual([["Product", "Batch", "Pack", "Quantity", "MRP", "Expiry", "Rack"], ["Aspirin", "", "10s", "9", "", "", ""], ["Zinc", "B2", "", "4", "12", "2027-03-31", "R1"]]);
  });
  test("file names are plain", () => {
    expect(exportFileName("sales-bills", "Mega Pharmacy (Pilot)", "last_month", new Date("2026-12-08T10:00:00Z"))).toBe("mega-pharmacy-pilot-sales-bills-last-month-2026-12-08.csv");
    expect(exportFileName("stock-list", "!!", null, new Date("2026-12-08T10:00:00Z"))).toBe("shop-stock-list-2026-12-08.csv");
  });
  test("every text has both languages", () => {
    for (const v of Object.values(computerUi)) { expect(v.en.length).toBeGreaterThan(0); expect(v.te.length).toBeGreaterThan(0); }
  });
});

describe("the database step and the screens keep the rules", () => {
  const dir = new URL("../../supabase/migrations/", import.meta.url);
  const file = readdirSync(dir).filter((f) => f.endsWith("_read_bills.sql")).sort().pop()!;
  const sql = readFileSync(new URL(file, dir), "utf8").split("\n").filter((l) => !l.trimStart().startsWith("--")).join("\n");
  test("no photo and no customer column; only owner/admin can list", () => {
    expect(sql).not.toMatch(/photo_path|customer|patient|phone/i);
    expect(sql).toContain("using ((select public.is_business_admin(business_id)))");
    expect(sql).toContain("revoke all on public.read_bills from public, anon, authenticated");
  });
  test("it adds only and never touches stock", () => {
    expect(sql).not.toMatch(/stock_movements|shop_stock_entries|record_stock_movement/);
    expect(sql).not.toMatch(/create or replace function/i);
  });
  test("the download screen only reads, and nothing here goes to WhatsApp", () => {
    const page = readFileSync(new URL("../routes/_authenticated/computer-export.tsx", import.meta.url), "utf8");
    expect(page).not.toMatch(/\.insert\(|\.update\(|\.delete\(|\.upsert\(|\.rpc\(/);
    expect(page).not.toMatch(/wa\.me|whatsapp/i);
  });
});
