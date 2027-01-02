import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import * as tb from "./tech-book";
import { pageStays } from "./bot-only";

const now = new Date("2026-12-31T06:00:00Z"); // 11:30 India time
const today = "2026-12-31";
const seeded = () => tb.withDemo(tb.emptyBook(), now);

test("page exists and stays open; six entries in the owner's order, five in the bottom bar", () => {
  expect(readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8")).toContain("'/tech-book'");
  expect(pageStays("/tech-book")).toBe(true);
  expect(tb.ENTRIES.map((e) => e.id)).toEqual(["upload", "check", "shortage", "expiry", "idle", "sales"]);
  expect(tb.NAV).toHaveLength(5);
  expect(tb.DAY_STEPS.map((s) => s.id)).toEqual(["morning", "afternoon", "evening", "night"]);
});

test("words: Telugu and English everywhere, never 'app', eVitalRx never claimed as connected", () => {
  const pairs = [...Object.values(tb.UI), ...Object.values(tb.TYPE_NAME), ...Object.values(tb.STATUS_NAME), ...Object.values(tb.BATCH_ACTION_NAME),
    ...tb.ENTRIES.map((e) => e.name), ...tb.NAV.map((e) => e.name), ...tb.DAY_STEPS.flatMap((s) => [s.time, s.work])];
  for (const x of pairs) {
    expect(x.te.length > 0 && x.en.length > 0).toBe(true);
    expect(/\bapp\b|యాప్/i.test(x.te + " " + x.en)).toBe(false);
    expect(/\b(connected|imported|synced)\b/i.test(x.en) && !/\bnot connected\b|nothing was imported/i.test(x.en)).toBe(false);
  }
  expect(tb.UI.evOff.en).toBe("Not connected");
  expect(Object.values(tb.STATUS_NAME).map((s) => s.en)).toEqual(["New", "Needs confirmation", "Accepted", "Mismatch", "Return draft"]);
});

test("document statuses: start, confirm, reject, check later, return draft", () => {
  expect(tb.startStatus("purchase")).toBe("new");
  expect(tb.startStatus("review")).toBe("confirm");
  expect(tb.nextStatus({ type: "purchase", status: "new" }, "confirm")).toBe("accepted");
  expect(tb.nextStatus({ type: "review", status: "confirm" }, "confirm")).toBeNull(); // type must be chosen first
  expect(tb.nextStatus({ type: "expense", status: "new" }, "reject")).toBe("mismatch");
  expect(tb.nextStatus({ type: "sale", status: "new" }, "later")).toBe("confirm");
  expect(tb.nextStatus({ type: "purchase", status: "accepted" }, "return")).toBe("return");
  expect(tb.nextStatus({ type: "payment", status: "new" }, "return")).toBeNull();
});

test("typed values are never guessed", () => {
  expect(tb.qtyFrom("12")).toBe(12);
  for (const bad of ["", "0", "1.5", "ten", "-3", "1000000"]) expect(tb.qtyFrom(bad)).toBeNull();
  expect(tb.paiseFrom("45")).toBe(4500);
  expect(tb.paiseFrom("45.5")).toBe(4550);
  expect(tb.paiseFrom("45.05")).toBe(4505);
  for (const bad of ["", "abc", "4,500", "45.555"]) expect(tb.paiseFrom(bad)).toBeNull();
  expect(tb.rupees(4550)).toBe("₹45.50");
  expect(tb.validDay("2026-02-30")).toBe(false);
});

test("India time: day, day part, date-time field round trip", () => {
  expect(tb.istDay(new Date("2026-12-31T19:00:00Z"))).toBe("2027-01-01");
  expect(tb.dayPart(now)).toBe("morning");
  expect(tb.dayPart(new Date("2026-12-31T08:00:00Z"))).toBe("afternoon");
  expect(tb.dayPart(new Date("2026-12-31T13:00:00Z"))).toBe("evening");
  expect(tb.dayPart(new Date("2026-12-31T19:37:00Z"))).toBe("night");
  expect(tb.istLocalInput(now)).toBe("2026-12-31T11:30");
  expect(tb.fromIstLocalInput("2026-12-31T11:30")).toBe(now.toISOString());
  expect(tb.fromIstLocalInput("soon")).toBeNull();
});

test("demo records: all marked, seeded once, removable without touching real records", () => {
  const b = seeded();
  expect(b.docs.every((d) => d.demo) && b.shortages.every((s) => s.demo) && b.sales.every((s) => s.demo)).toBe(true);
  expect(tb.withDemo(b, now)).toBe(b);
  const mine: tb.TbDoc = { id: "m1", type: "purchase", status: "new", at: now.toISOString(), day: today, fileName: "a.jpg", fileKind: "image", note: "", lines: [] };
  const cleared = tb.withoutDemo({ ...b, docs: [mine, ...b.docs], marks: { "demo-line-1": "checked" } });
  expect(cleared.docs).toEqual([mine]);
  expect(cleared.marks).toEqual({});
  expect(tb.hasDemo(cleared)).toBe(false);
  expect(tb.withDemo(cleared, now).docs).toEqual([mine]);
});

test("expiry: only typed batches on accepted purchase bills, within 90 days, soonest first", () => {
  const b = seeded();
  expect(tb.nearExpiry(b, today).map((r) => [r.line.item, r.daysLeft])).toEqual([["Demo item A", 20], ["Demo item B", 75]]);
  const notAccepted = { ...b, docs: b.docs.map((d) => (d.id === "demo-doc-3" ? { ...d, status: "mismatch" as const } : d)) };
  expect(tb.nearExpiry(notAccepted, today)).toEqual([]);
  expect(tb.nearExpiry({ ...b, marks: { "demo-line-1": "return" } }, today)[0]!.mark).toBe("return");
  expect(tb.nearExpiry(b, tb.addDays(today, 30))[0]!.daysLeft).toBe(-10);
});

test("non-moving: bought − sold, days since last sale, value only when a rate was typed", () => {
  const rows = tb.idleRows(seeded(), today);
  // A: bought 10, sold 2 (95 days ago) -> 8 × ₹45.00 = ₹360.00, return. B: never sold, bill 100 days old, no rate. C: 70 days, review.
  expect(rows.map((r) => [r.line.item, r.left, r.days, r.valuePaise, r.suggest])).toEqual([
    ["Demo item B", 6, 100, null, "return"],
    ["Demo item A", 8, 95, 36000, "return"],
    ["Demo item C", 12, 70, 24000, "review"],
  ]);
  expect(tb.idleTotal(rows)).toEqual({ paise: 60000, noRate: 1 });
  const b = seeded();
  const recent = { ...b, sales: [...b.sales, { id: "s", item: "demo ITEM c", qty: 1, batch: "demo-3", day: tb.addDays(today, -5), customer: "", credit: false }] };
  expect(tb.idleRows(recent, today).some((r) => r.line.item === "Demo item C")).toBe(false);
});

test("storage text: broken or foreign text gives an empty book", () => {
  expect(tb.parseBook(null)).toEqual(tb.emptyBook());
  expect(tb.parseBook("{oops")).toEqual(tb.emptyBook());
  expect(tb.parseBook(JSON.stringify({ v: 2 }))).toEqual(tb.emptyBook());
  const b = seeded();
  expect(tb.parseBook(JSON.stringify(b))).toEqual(b);
});

test("today's money: typed amounts only, payments and expenses apart, other days and rejected papers left out", () => {
  const d = (id: string, type: tb.DocType, amountPaise?: number, more: Partial<tb.TbDoc> = {}): tb.TbDoc =>
    ({ id, type, status: "new", at: now.toISOString(), day: today, fileName: "", fileKind: "none", note: "", lines: [], ...(amountPaise ? { amountPaise } : {}), ...more });
  const docs = [d("1", "expense", 12050), d("2", "expense", 5000), d("3", "expense"), d("4", "payment", 90000), d("5", "purchase", 70000),
    d("6", "expense", 100, { day: tb.addDays(today, -1) }), d("7", "payment", 100, { status: "mismatch" })];
  expect(tb.dayMoney(docs, today)).toEqual({ expense: { paise: 17050, noAmount: 1 }, payment: { paise: 90000, noAmount: 0 } });
  expect(tb.dayMoney(seeded().docs, today)).toEqual({ expense: { paise: 0, noAmount: 0 }, payment: { paise: 0, noAmount: 0 } });
});
