import { expect, test } from "bun:test";
import {
  missedNote,
  missedShortageRows,
  ooUi,
  orderOutcome,
  outcomeMessage,
} from "./order-outcome";

const items = [
  { id: "a", product_name: "TEST Dolo 650", requested_qty: 10, confirmed_qty: 7 },
  { id: "b", product_name: "TEST Azee 500", requested_qty: 4, confirmed_qty: 4 },
  { id: "c", product_name: "TEST Pan 40", requested_qty: 5, confirmed_qty: 0 },
];

test("asked 10, confirmed 7, box had 6: 6 received and 4 missed", () => {
  const o = orderOutcome(
    "billed",
    items,
    [
      { order_item_id: "a", received_qty: 6 },
      { order_item_id: "b", received_qty: 4 },
    ],
    true,
  );
  expect(o.state).toBe("received");
  expect(o.received).toEqual([
    { name: "TEST Dolo 650", asked: 10, got: 6, missed: 4 },
    { name: "TEST Azee 500", asked: 4, got: 4, missed: 0 },
  ]);
  expect(o.missed.map((l) => [l.name, l.missed])).toEqual([
    ["TEST Dolo 650", 4],
    ["TEST Pan 40", 5],
  ]);
  expect(o.totals).toEqual({ asked: 19, got: 10, missed: 9 });
});

test("a rejected order: nothing received, everything missed", () => {
  const o = orderOutcome("rejected", items, null, false);
  expect(o.state).toBe("not_supplied");
  expect(o.received).toEqual([]);
  expect(o.totals).toEqual({ asked: 19, got: 0, missed: 19 });
});

test("no summary while the order is waiting or billed but not checked in", () => {
  for (const s of ["submitted", "accepted", "part_fulfilled", "billed", "cancelled"])
    expect(orderOutcome(s, items, null, false).state).toBeNull();
});

test("received is never more than asked and never negative", () => {
  const o = orderOutcome("billed", [items[0]!], [{ order_item_id: "a", received_qty: 99 }], true);
  expect(o.received[0]).toMatchObject({ got: 10, missed: 0 });
  expect(
    orderOutcome("billed", [items[0]!], [{ order_item_id: "a", received_qty: -3 }], true).missed[0]!
      .missed,
  ).toBe(10);
});

test("missed items become shortage rows marked with the order, so they are added once", () => {
  const o = orderOutcome(
    "billed",
    items,
    [
      { order_item_id: "a", received_qty: 6 },
      { order_item_id: "b", received_qty: 4 },
    ],
    true,
  );
  const id = "0f3c2a1b-0000-0000-0000-000000000000";
  expect(missedShortageRows(id, o)).toEqual([
    { product_name: "TEST Dolo 650", qty: 4, note: "Missed in order 0f3c2a1b" },
    { product_name: "TEST Pan 40", qty: 5, note: "Missed in order 0f3c2a1b" },
  ]);
  expect(missedNote(id)).toBe("Missed in order 0f3c2a1b");
});

test("WhatsApp text lists received and missed in Telugu and English, with no prices", () => {
  const o = orderOutcome(
    "billed",
    items,
    [
      { order_item_id: "a", received_qty: 6 },
      { order_item_id: "b", received_qty: 4 },
    ],
    true,
  );
  const m = outcomeMessage("ZZ Test Chemist", "ZZ Test Distributor", "2026-11-11T03:00:00Z", o);
  expect(m).toContain("ZZ Test Chemist ⇄ ZZ Test Distributor");
  expect(m).toContain("11 Nov 2026");
  expect(m).toContain("✅ అందినవి / Received (2)");
  expect(m).toContain("• TEST Dolo 650 — 6 / 10");
  expect(m).toContain("• TEST Azee 500 — 4");
  expect(m).toContain("❌ రానివి / Not received (2)");
  expect(m).toContain("• TEST Pan 40 — 5");
  expect(m).toContain("Total: 10 / 19");
  expect(m).not.toMatch(/₹|Rs|rate|MRP/i);
});

test("everything received gives a short all-good message; long lists are cut", () => {
  const all = orderOutcome("billed", [items[1]!], [{ order_item_id: "b", received_qty: 4 }], true);
  expect(outcomeMessage("A", "B", "2026-11-11T03:00:00Z", all)).toContain(
    "Everything was received.",
  );
  const many = Array.from({ length: 45 }, (_, i) => ({
    id: "x" + i,
    product_name: "TEST " + i,
    requested_qty: 1,
    confirmed_qty: 0,
  }));
  expect(
    outcomeMessage("A", "B", "2026-11-11T03:00:00Z", orderOutcome("rejected", many, null, false)),
  ).toContain("… +5");
});

test("strings are bilingual", () => {
  for (const v of Object.values(ooUi)) {
    expect(v.en.length).toBeGreaterThan(0);
    expect(v.te.length).toBeGreaterThan(0);
  }
});
