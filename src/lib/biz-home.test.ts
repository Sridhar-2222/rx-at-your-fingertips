import { describe, expect, test } from "bun:test";
import { activityFeed, filterFeed, shortTime, todaySummary, type MoneyEvent } from "./biz-home";
import type { Order } from "./biz-orders";
import type { BizCustomer } from "./biz-app";
import type { CatalogItem } from "./biz-catalog";

const now = new Date("2026-12-07T06:30:00Z"); // 12:00 IST
const order = (n: number, x: Partial<Order>): Order => ({
  id: `o${n}`, business_id: "b", customer_id: "c", number: n, started_by: "customer", status: "requested", lines: [],
  note: null, reply: null, total_paise: null, valid_until: null, cancelled_by: null,
  created_at: "2026-12-07T05:00:00Z", updated_at: "2026-12-07T05:00:00Z", ...x,
});
const cust = (id: string, joined_at: string | null, display_name: string | null = null): BizCustomer => ({ customer_id: id, display_name, phone: "9000000000", joined_at });
const item = (id: string, name: string, updated_at: string): CatalogItem => ({
  id, business_id: "b", name, price_paise: 5000, unit: null, description: null, photo_path: null, video_path: null, video_url: null, in_stock: true, updated_at,
});

describe("todaySummary", () => {
  test("counts today's orders (India date), waiting orders and customers who joined today", () => {
    const orders = [
      order(1, {}),
      order(2, { status: "accepted", created_at: "2026-12-06T10:00:00Z" }),
      order(3, { status: "done", created_at: "2026-12-06T19:00:00Z" }), // 00:30 IST on 7 Dec → today
    ];
    const customers = [cust("a", "2026-12-07T01:00:00Z"), cust("b", "2026-12-05T01:00:00Z"), cust("c", null)];
    expect(todaySummary(orders, customers, now)).toEqual({ ordersToday: 2, waiting: 2, newCustomers: 1 });
  });
});

describe("activityFeed", () => {
  const money: MoneyEvent[] = [
    { id: "m1", kind: "receipt", amount_paise: 25000, status: "posted", created_at: "2026-12-07T04:00:00Z" },
    { id: "m2", kind: "payment", amount_paise: 1000, status: "draft", created_at: "2026-12-07T04:30:00Z" },
    { id: "m3", kind: "bill", amount_paise: 1000, status: "posted", created_at: "2026-12-07T04:40:00Z" },
  ];
  const feed = activityFeed(
    [order(7, { status: "ready", updated_at: "2026-12-07T06:00:00Z" }), order(8, { started_by: "business", created_at: "2026-12-06T05:00:00Z", updated_at: "2026-12-06T05:00:00Z" })],
    [cust("a", "2026-12-07T03:00:00Z", "Ravi"), cust("b", "2026-12-07T02:00:00Z")],
    [item("i1", "Rice", "2026-12-07T01:00:00Z")],
    money,
  );
  test("newest first, one line each, only posted receipts/payments", () => {
    expect(feed.map((a) => a.text.en)).toEqual([
      "Ready · #7", "Order received · #7", "Money received · ₹250", "New customer · Ravi", "New customer", "Catalogue · Rice", "Quote sent · #8",
    ]);
  });
  test("filters keep only that kind", () => {
    expect(filterFeed(feed, "pay").map((a) => a.id)).toEqual(["m:m1"]);
    expect(filterFeed(feed, "cust")).toHaveLength(2);
    expect(filterFeed(feed, "all")).toHaveLength(feed.length);
  });
  test("an order that never moved gives one line", () => {
    expect(activityFeed([order(1, {})], [], [], []).length).toBe(1);
  });
});

describe("shortTime", () => {
  test("minutes, hours, yesterday, days, date", () => {
    expect(shortTime("2026-12-07T06:25:00Z", now).te).toBe("5 ని.");
    expect(shortTime("2026-12-07T04:00:00Z", now).en).toBe("2 hr");
    expect(shortTime("2026-12-06T10:00:00Z", now).en).toBe("Yesterday");
    expect(shortTime("2026-12-04T10:00:00Z", now).en).toBe("3 days");
    expect(shortTime("2026-11-20T10:00:00Z", now).en).toBe("20 Nov");
  });
});
