import { expect, test } from "bun:test";
import { buildImport, filterDirectory, guessMapping, isVerified, mUi, parseCsv, parseExpiry, refillDue, telHref, vaultFileOk, type DirRow } from "./modules";
import { classifyStockFreshness, STOCK_FRESHNESS_WINDOWS, visibleReportedQuantity } from "./stock-freshness";

test("csv parser handles quotes and CRLF", () => {
  expect(parseCsv('a,b\r\n"x, y",2\n\n')).toEqual([["a", "b"], ["x, y", "2"]]);
});

test("column guessing finds common distributor headers", () => {
  expect(guessMapping(["Item Name", "Batch No", "Exp", "Closing Stock", "MRP", "PTR", "GST%"])).toEqual({ name: 0, batch: 1, expiry: 2, qty: 3, mrp: 4, rate: 5, gst: 6 });
});

test("expiry formats; month-only means last day of month", () => {
  expect(parseExpiry("05/27")).toBe("2027-05-31");
  expect(parseExpiry("02/2028")).toBe("2028-02-29");
  expect(parseExpiry("31/12/2026")).toBe("2026-12-31");
  expect(parseExpiry("MAY-27")).toBe("2027-05-31");
  expect(parseExpiry("2027-04-30")).toBe("2027-04-30");
  expect(parseExpiry("")).toBeNull();
  expect(parseExpiry("31/02/2027")).toBe("bad");
  expect(parseExpiry("soon")).toBe("bad");
});

test("import validates rows and merges duplicate name+batch", () => {
  const rows = [["Name", "Batch", "Qty", "Exp", "GST"], ["Dolo 650", "B1", "10", "05/27", "12"], ["dolo 650", "b1", "5", "05/27", ""], ["", "x", "1", "", ""], ["Pan 40", "", "-2", "", ""], ["Azee", "", "3", "13/27", ""], ["Crocin", "", "2", "", "40"]];
  const r = buildImport(rows, { name: 0, batch: 1, qty: 2, expiry: 3, gst: 4 });
  expect(r.rows).toEqual([{ name: "Dolo 650", batch: "B1", expiry: "2027-05-31", qty: 15, mrp: null, rate: null, gst: 12 }]);
  expect(r.merged).toBe(1);
  expect(r.problems.map((p) => `${p.line}:${p.reason}`)).toEqual(["4:no_name", "5:bad_qty", "6:bad_expiry", "7:bad_number"]);
});

test("refill due days", () => {
  expect(refillDue("2026-10-01", 30, "2026-10-28")).toBe(3);
  expect(refillDue("2026-10-01", 30, "2026-10-31")).toBe(0);
  expect(refillDue("2026-09-01", 30, "2026-10-28")).toBe(-27);
});

test("Bharose Store accepts only PDF/photos up to 10 MB", () => {
  expect(vaultFileOk({ type: "application/pdf", size: 1000 })).toBe(true);
  expect(vaultFileOk({ type: "text/html", size: 1000 })).toBe(false);
  expect(vaultFileOk({ type: "image/jpeg", size: 11 * 1024 * 1024 })).toBe(false);
});

test("directory: pending listings are not verified; search filters", () => {
  expect(isVerified("Pending Verification")).toBe(false);
  expect(isVerified("Verified")).toBe(true);
  const r = (n: string, d: string): DirRow => ({ id: 1, hospital_name: n, city_or_mandal: "Town", district: d, contact_number: null, facility_type: "Hospital", approved_insurance: null, speciality: "Cardiology", verification_status: "Pending Verification" });
  expect(filterDirectory([r("Apollo", "Karimnagar"), r("Govt", "Khammam")], "cardio", "Khammam", "").map((x) => x.hospital_name)).toEqual(["Govt"]);
  expect(telHref("0878-2222")).toBe("tel:08782222");
  expect(telHref("NA")).toBeNull();
});

test("module labels all have Telugu", () => {
  for (const s of Object.values(mUi)) { expect(s.te.trim().length).toBeGreaterThan(0); }
});

test("stock freshness uses conservative 12h/24h cutoffs and distrusts bad or materially future dates", () => {
  const now = Date.parse("2026-11-01T12:00:00Z");
  const atAge = (ms: number) => new Date(now - ms).toISOString();
  expect(classifyStockFreshness(atAge(12 * 60 * 60 * 1000), now)).toBe("fresh");
  expect(classifyStockFreshness(atAge(12 * 60 * 60 * 1000 + 1), now)).toBe("needs_update");
  expect(classifyStockFreshness(atAge(24 * 60 * 60 * 1000), now)).toBe("needs_update");
  expect(classifyStockFreshness(atAge(24 * 60 * 60 * 1000 + 1), now)).toBe("stale");
  expect(classifyStockFreshness(undefined, now)).toBe("stale");
  expect(classifyStockFreshness("not-a-date", now)).toBe("stale");
  expect(classifyStockFreshness(new Date(now + 4 * 60 * 1000).toISOString(), now)).toBe("fresh");
  expect(classifyStockFreshness(new Date(now + 6 * 60 * 1000).toISOString(), now)).toBe("stale");
  expect(STOCK_FRESHNESS_WINDOWS.freshMs).toBe(12 * 60 * 60 * 1000);
  expect(classifyStockFreshness(atAge(2 * 60 * 60 * 1000), now, {
    freshMs: 60 * 60 * 1000, needsUpdateMs: 4 * 60 * 60 * 1000, futureToleranceMs: 0,
  })).toBe("needs_update");
});

test("availability-only and hidden modes never expose a reported quantity in the UI", () => {
  expect(visibleReportedQuantity("availability", 17)).toBeNull();
  expect(visibleReportedQuantity("hidden", 17)).toBeNull();
  expect(visibleReportedQuantity("exact", 17)).toBe(17);
  expect(visibleReportedQuantity("exact", null)).toBeNull();
});
