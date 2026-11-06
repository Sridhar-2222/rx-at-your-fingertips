import { describe, expect, test } from "bun:test";
import { ACCOUNT_COLUMNS, advanceBalances, attendanceFor, columnExample, columnTotals, dailySummary, discountMessage, normalizePhone, parseAmount, parseCustomerList, profit, validOffer, waLink } from "./shop-accounts";
import { dismissedRecently, INSTALL_SNOOZE_MS, isStandalone, shouldShowInstall } from "./install-dismiss";

const e = (column_key: string, amount: number, extra: Record<string, unknown> = {}) => ({ column_key, amount, entry_date: "2026-11-06", ...extra });

describe("accounts", () => {
  test("column order is fixed", () => {
    expect([...ACCOUNT_COLUMNS]).toEqual(["sales", "purchases", "salaries", "advances", "fixed", "maintenance", "variable", "misc"]);
    expect(columnExample.purchases.en).toBe("e.g. Distributor bill 123");
  });
  test("totals skip voided entries and avoid float drift", () => {
    const t = columnTotals([e("sales", 0.1), e("sales", 0.2), e("sales", 500, { voided_at: "x" }), e("fixed", 1000)]);
    expect(t.sales).toBe(0.3); expect(t.fixed).toBe(1000);
  });
  test("profit = sales − costs, advances excluded", () => {
    const t = columnTotals([e("sales", 10000), e("purchases", 6000), e("salaries", 2000), e("advances", 1500), e("variable", 300), e("misc", 200)]);
    expect(profit(t)).toBe(1500);
  });
  test("advance balance = given − recovered", () => {
    const b = advanceBalances([e("advances", 2000, { staff_user_id: "ravi" }), e("advances", 500, { staff_user_id: "ravi", voided_at: "x" })],
      [{ staff_user_id: "ravi", amount: 500, method: "salary" }, { staff_user_id: "ravi", amount: 300, method: "cash" }]);
    expect(b).toEqual([{ staff: "ravi", given: 2000, recovered: 800, balance: 1200 }]);
  });
  test("amount parsing", () => { expect(parseAmount("1,250.50")).toBe(1250.5); expect(parseAmount("0")).toBeNull(); expect(parseAmount("1.234")).toBeNull(); });
});

describe("attendance", () => {
  const acts = [{ user_id: "a", day: "2026-11-06", bills: 3, first_at: "t1", last_at: "t2" }];
  test("present from bills", () => expect(attendanceFor("a", "2026-11-06", acts, [])).toMatchObject({ status: "present", source: "bills", bills: 3 }));
  test("no bills = none", () => expect(attendanceFor("b", "2026-11-06", acts, []).status).toBe("none"));
  test("latest manual mark overrides bills", () => {
    const marks = [
      { staff_user_id: "a", day: "2026-11-06", mark: "present" as const, reason: "x", created_at: "2026-11-06T10:00:00Z" },
      { staff_user_id: "a", day: "2026-11-06", mark: "leave" as const, reason: "half day", created_at: "2026-11-06T12:00:00Z" },
    ];
    expect(attendanceFor("a", "2026-11-06", acts, marks)).toMatchObject({ status: "leave", source: "manual", bills: 3, reason: "half day" });
  });
});

describe("daily summary", () => {
  test("numbers", () => {
    const s = dailySummary({ day: "2026-11-06", billCount: 4, present: 2, absent: 1, lowStock: 3, expiringSoon: 5,
      entries: [e("sales", 5000), e("purchases", 2000, { bill_path: "b/x.pdf" }), e("purchases", 1000), e("variable", 200), e("advances", 500, { staff_user_id: "r" }), e("sales", 99, { entry_date: "2026-11-05" })],
      recoveries: [{ staff_user_id: "r", amount: 100, method: "cash", recovered_on: "2026-11-06" }, { staff_user_id: "r", amount: 50, method: "salary", recovered_on: "2026-11-06" }] });
    expect(s).toMatchObject({ sales: 5000, purchases: 3000, purchaseWithBill: 1, purchaseMissing: 1, advancesGiven: 500, advancesRecovered: 150, cashInHand: 1400 });
    expect(s.expenses.variable).toBe(200);
  });
});

describe("phones and WhatsApp", () => {
  test("normalise", () => {
    expect(normalizePhone("+91 98765-43210")).toBe("919876543210");
    expect(normalizePhone("09876543210")).toBe("919876543210");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("5876543210")).toBeNull();
  });
  test("wa.me encoding", () => expect(waLink("919876543210", "50% off & more\nok")).toBe("https://wa.me/919876543210?text=50%25%20off%20%26%20more%0Aok"));
  test("paste list keeps bad lines", () => {
    const r = parseCustomerList("Ravi, 9876543210\nSita 98765 43211\nbad line\nRavi again 9876543210");
    expect(r.ok).toEqual([{ name: "Ravi", phone: "919876543210" }, { name: "Sita", phone: "919876543211" }]); expect(r.bad).toEqual(["bad line"]);
  });
  test("offer", () => {
    expect(validOffer({ text: "Diwali", kind: "percent", value: 10, validUntil: "2026-11-10" }, "2026-11-06")).toBe(true);
    expect(validOffer({ text: "Diwali", kind: "percent", value: 120, validUntil: "2026-11-10" }, "2026-11-06")).toBe(false);
    expect(validOffer({ text: "Diwali", kind: "rupees", value: 50, validUntil: "2026-11-01" }, "2026-11-06")).toBe(false);
    expect(discountMessage({ text: "Diwali", kind: "rupees", value: 50, validUntil: "2026-11-10" }, "Mega", "Ravi", "en")).toBe("Hello Ravi, from Mega: Diwali — ₹50 off, valid until 2026-11-10.");
  });
});

describe("install bar", () => {
  const now = 1_800_000_000_000;
  test("Not now holds for 30 days", () => {
    expect(dismissedRecently(String(now - INSTALL_SNOOZE_MS + 1000), now)).toBe(true);
    expect(dismissedRecently(String(now - INSTALL_SNOOZE_MS - 1), now)).toBe(false);
    expect(dismissedRecently(null, now)).toBe(false);
  });
  test("hidden when installed", () => {
    expect(isStandalone(false, true)).toBe(true);
    expect(shouldShowInstall({ canInstall: true, standalone: true, stored: null, now })).toBe(false);
    expect(shouldShowInstall({ canInstall: true, standalone: false, stored: null, now })).toBe(true);
    expect(shouldShowInstall({ canInstall: true, standalone: false, stored: String(now - 1000), now })).toBe(false);
  });
});
