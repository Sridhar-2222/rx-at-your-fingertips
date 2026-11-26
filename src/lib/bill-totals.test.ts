import { expect, test } from "bun:test";
import { fromBillRead, spokenSummary, totalBills, type ReadBill } from "./bill-totals";

const NOW = Date.parse("2026-11-26T12:00:00+05:30");
const bill = (b: Partial<ReadBill>): ReadBill => ({
  bill_no: null, bill_date: "2026-11-20", items: [], total: null, unsure: false, ...b,
});

test("adds in paise, groups by day, lists empty days", () => {
  const r = totalBills(
    [
      bill({ bill_no: "1", total: 240.5, items: [{ name: "a", qty: 2, amount: 240.5 }] }),
      bill({ bill_no: "2", total: 0.1 }),
      bill({ bill_no: "3", bill_date: "2026-11-22", total: 1000 }),
    ],
    { now: NOW },
  );
  expect(r.total).toBe(1240.6);
  expect(r.count).toBe(3);
  expect(r.byDay).toEqual({ "2026-11-20": 240.6, "2026-11-22": 1000 });
  expect(r.daysWithNoBills).toEqual(["2026-11-21"]);
  expect(r.needsCheck).toEqual([]);
});

test("uses the photo's India day when the bill has no date, and says so", () => {
  const r = totalBills([bill({ bill_date: null, total: 50, photo_taken: "2026-11-20T23:30:00Z" })], { now: NOW });
  expect(r.byDay).toEqual({ "2026-11-21": 50 });
  expect(r.needsCheck[0]!.reasons).toEqual(["date_from_photo"]);
});

test("flags doubtful bills without dropping them; duplicates are not added twice", () => {
  const r = totalBills(
    [
      bill({ bill_no: "7", total: 100, unsure: true }),
      bill({ bill_no: "7", total: 100 }),
      bill({ total: 300, items: [{ name: "x", qty: 1, amount: 200 }] }),
      bill({ total: null, items: [{ name: "y", qty: 1, amount: 40 }] }),
      bill({ bill_date: "2026-12-01", total: 5 }),
      bill({ bill_date: null, total: 9 }),
    ],
    { now: NOW },
  );
  expect(r.needsCheck.map((c) => c.reasons)).toEqual([
    ["unsure"], ["duplicate"], ["items_differ"], ["no_total"], ["future_date"], ["no_date"],
  ]);
  expect(r.count).toBe(5);
  expect(r.total).toBe(100 + 300 + 40 + 5 + 9);
});

test("period from options", () => {
  const r = totalBills([bill({ total: 1 })], { from: "2026-11-19", to: "2026-11-21", now: NOW });
  expect(r.daysWithNoBills).toEqual(["2026-11-19", "2026-11-21"]);
});

test("spoken summary in Telugu and English", () => {
  const r = totalBills([bill({ total: 1240 }), bill({ bill_date: "2026-11-22", total: 10, unsure: true })], { now: NOW });
  expect(spokenSummary(r, "en")).toBe("2 bills, total 1250 rupees. Please check 1 bill. 1 day has no bills.");
  expect(spokenSummary(r, "te")).toBe("2 బిల్లులు, మొత్తం 1250 రూపాయలు. 1 బిల్లులు ఒకసారి చూడండి. 1 రోజులు బిల్లులు లేవు.");
  expect(spokenSummary(totalBills([]), "te")).toBe("బిల్లులు ఏవీ లేవు.");
});

test("a read purchase bill becomes a total with its unclear fields flagged", () => {
  const r = totalBills(
    [fromBillRead({ number: "INV-9", date: "2026-11-20", items: [{ qty: 2, ratePaise: 12050 }], totalPaise: 28000, unclear: ["gst"] })],
    { now: NOW },
  );
  expect(r.total).toBe(280);
  expect(r.byDay).toEqual({ "2026-11-20": 280 });
  expect(r.needsCheck[0]!.reasons).toEqual(["unsure", "items_differ"]);
});

test("taxed lines add up to the grand total, so a normal GST bill is not flagged", () => {
  const r = totalBills(
    [fromBillRead({ number: "G-1", date: "2026-11-20", items: [{ qty: 10, ratePaise: 8500, gstRate: 12 }, { qty: 5, ratePaise: 12000, gstRate: 5 }], totalPaise: 95200 + 63000, unclear: [] })],
    { now: NOW },
  );
  expect(r.needsCheck).toEqual([]);
  expect(r.total).toBe(1582);
});
