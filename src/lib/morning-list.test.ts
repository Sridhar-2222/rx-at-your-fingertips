import { describe, expect, it } from "vitest";
import { buildList, marksFor, productPicture, spokenList, visible, type Inputs } from "./morning-list";

const today = "2026-11-18";
const base: Inputs = {
  role: "chemist", today,
  stock: [
    { id: "a1", product_name: "Pan 40", quantity: 0, mrp: 150, expiry_date: "2027-06-01" },
    { id: "b1", product_name: "Telma 40", quantity: 4, mrp: 200, expiry_date: "2027-01-10" },
    { id: "c1", product_name: "Dolo 650", quantity: 50, mrp: 30, expiry_date: "2026-10-01" },
    { id: "d1", product_name: "Shelcal", quantity: 10, mrp: 100, expiry_date: "2027-01-31" },
  ],
  sales: [
    { entry_id: "a1", qty: -30, moved_on: "2026-11-10" },
    { entry_id: "b1", qty: -60, moved_on: "2026-11-12" },
    { entry_id: "c1", qty: -3, moved_on: "2026-11-01" },
  ],
  orders: [
    { id: "o1", status: "requested", patient_name: "Lakshmi", created_at: "2026-11-17T20:00:00Z", updated_at: "2026-11-17T20:00:00Z" },
    { id: "o2", status: "ready", patient_name: "Ravi", created_at: "2026-11-14T10:00:00Z", updated_at: "2026-11-15T10:00:00Z" },
    { id: "o3", status: "collected", patient_name: "Sita", created_at: "2026-10-20T10:00:00Z", updated_at: "2026-10-20T12:00:00Z" },
  ],
  totals: { yesterday: 38400, weekAvg: 32000 },
  balances: [{ name: "Sri Vasudeva", outstanding: 42000, i_am: "chemist" }],
};
const kinds = (x: Inputs) => buildList(x).items.map((i) => i.kind);

describe("morning list from the shop's own data", () => {
  it("finds out-of-stock items that were selling, and items running out", () => {
    const pic = productPicture(base.stock!, base.sales!);
    expect(pic.find((r) => r.name === "Telma 40")!.daysLeft).toBeCloseTo(2, 5);
    const { items } = buildList(base);
    expect(items.find((i) => i.kind === "out_of_stock")!.text.en).toContain("Pan 40");
    expect(items.find((i) => i.kind === "running_out")!.text.en).toContain("Telma 40 (4)");
  });
  it("orders waiting are a must; uncollected and refills are shoulds", () => {
    const { items } = buildList(base);
    const w = items.find((i) => i.kind === "orders_waiting")!;
    expect(w.level).toBe("must"); expect(w.text.en).toContain("Lakshmi");
    expect(items.find((i) => i.kind === "uncollected")!.text.en).toContain("Ravi");
    expect(items.find((i) => i.kind === "refills")!.text.en).toContain("Sita");
  });
  it("expired stock is a must with its value; 90-day expiry is a should", () => {
    const { items } = buildList(base);
    const e = items.find((i) => i.kind === "expired")!;
    expect(e.level).toBe("must"); expect(e.text.en).toContain("₹1,500");
    expect(items.find((i) => i.kind === "expiring")!.text.en).toContain("2 batches");
  });
  it("accounts: yesterday vs the week and what you owe", () => {
    const { items } = buildList(base);
    expect(items.find((i) => i.kind === "yesterday")!.text.en).toContain("₹38,400 (+20%");
    expect(items.find((i) => i.kind === "you_owe")!.text.en).toContain("Sri Vasudeva ₹42,000");
  });
  it("musts come first; seasonal hint is always there", () => {
    const { items } = buildList(base);
    const lv = items.map((i) => i.level);
    expect(lv.indexOf("should")).toBeGreaterThan(lv.lastIndexOf("must"));
    expect(items.find((i) => i.kind === "season")!.text.en).toContain("Diwali");
  });
  it("a source that can't be read is named, never invented", () => {
    const r = buildList({ ...base, stock: null, orders: null });
    expect(r.unread.map((x) => x.en)).toEqual(["patient orders", "stock"]);
    expect(r.items.some((i) => i.kind === "out_of_stock" || i.kind === "orders_waiting")).toBe(false);
  });
  it("distributors get dues to collect and no patient orders", () => {
    const k = kinds({ ...base, role: "distributor", orders: [], balances: [{ name: "Sai Medicals", outstanding: 12500, i_am: "distributor" }] });
    expect(k).toContain("to_collect");
    expect(k).not.toContain("orders_waiting");
  });
  it("GST reminders only near their dates", () => {
    expect(kinds({ ...base, today: "2026-11-09" })).toContain("gst");
    expect(kinds({ ...base, today: "2026-11-13" })).not.toContain("gst");
  });
});

describe("done / later / not for me", () => {
  it("hides a kind after three 'not for me', clears done each new day", () => {
    const { items } = buildList(base);
    let m = marksFor(null, today);
    m = { ...m, hidden: { season: 3 }, done: [items[0]!.id] };
    const v = visible(items, m);
    expect(v.open.some((i) => i.kind === "season")).toBe(false);
    expect(v.done).toHaveLength(1);
    const tomorrow = marksFor(m, "2026-11-19");
    expect(tomorrow.done).toEqual([]);
    expect(tomorrow.hidden.season).toBe(3);
  });
  it("speaks the open items in order", () => {
    const { items } = buildList(base);
    const s = spokenList(items.slice(0, 2), "en", "Sai Medicals");
    expect(s).toMatch(/^Good morning\. 2 things for Sai Medicals today\. 1\. /);
    expect(spokenList([], "te", "సాయి")).toContain("పూర్తయ్యాయి");
  });
});
