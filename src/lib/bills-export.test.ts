import { describe, expect, test } from "bun:test";
import { billsCsv, billsFileName, periodRange, type ExportBill } from "./bills-export";

const bill = (o: Partial<ExportBill>): ExportBill => ({
  id: "b1", order_id: "o1", distributor_id: "d1", chemist_id: "c1", bill_number: "INV-1",
  issued_at: "2026-11-10T05:00:00Z", subtotal: 100, tax_total: 12, grand_total: 112, file_path: null, ...o,
});

describe("bills export", () => {
  test("India month boundaries", () => {
    const now = new Date("2026-11-30T20:00:00Z"); // 1 Dec 01:30 IST
    expect(periodRange("this_month", now)).toEqual({ from: "2026-11-30T18:30:00.000Z", to: "2026-12-31T18:30:00.000Z" });
    expect(periodRange("last_month", new Date("2026-01-05T00:00:00Z"))).toEqual({ from: "2025-11-30T18:30:00.000Z", to: "2025-12-31T18:30:00.000Z" });
    expect(periodRange("all", now)).toEqual({ from: null, to: null });
    expect(billsFileName("this_month", now)).toBe("fingertip-bills-2026-12.csv");
    expect(billsFileName("all", now)).toBe("fingertip-bills-all.csv");
  });

  test("one row per item, bill details repeated, formulas neutralised", () => {
    const csv = billsCsv(
      [bill({ order_id: "o2", bill_number: "INV-2", issued_at: "2026-11-12T20:00:00Z", file_path: "x.pdf" }), bill({})],
      {
        o1: [{ product_name: "Dolo 650", confirmed_qty: 10, requested_qty: 12, confirmed_rate: 2.5, gst_percent: 12, batch: "B1", expiry_date: "2027-05-31" }],
        o2: [{ product_name: "=HYPERLINK()", confirmed_qty: null, requested_qty: 3, confirmed_rate: null, gst_percent: null, batch: null, expiry_date: null }],
      },
      (b) => (b.distributor_id === "d1" ? "Megha Agencies" : ""),
    );
    const lines = csv.replace("﻿", "").trim().split("\r\n");
    expect(lines.length).toBe(3);
    expect(lines[1]).toBe('"2026-11-10","INV-1","Megha Agencies","Dolo 650","B1","2027-05-31","10","2.50","12","25.00","100.00","12.00","112.00","No","o1"');
    expect(lines[2]).toBe('"2026-11-13","INV-2","Megha Agencies","\'=HYPERLINK()","","","3","","","","100.00","12.00","112.00","Yes","o2"');
  });

  test("a bill without readable items still appears once", () => {
    const lines = billsCsv([bill({})], {}, () => "X").trim().split("\r\n");
    expect(lines.length).toBe(2);
    expect(lines[1]).toContain('"INV-1","X","","","","","","","","100.00"');
  });
});
