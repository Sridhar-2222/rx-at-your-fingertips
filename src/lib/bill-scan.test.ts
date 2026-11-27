import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { forKind, inRange, istDay, MAX_PHOTOS, parseCommand, toBill } from "./bill-scan";
import { totalBills } from "./bill-totals";

const T = "2026-11-26";
const ms = (d: string, h = 10) => Date.parse(`${d}T${String(h).padStart(2, "0")}:00:00+05:30`);

describe("bill-scan voice command", () => {
  test("days, in English and Telugu, numbers and words", () => {
    expect(parseCommand("30 days sales total", T)).toEqual({ from: "2026-10-28", to: T, kind: "sale", days: 30 });
    expect(parseCommand("last seven days purchase", T)).toEqual({ from: "2026-11-20", to: T, kind: "purchase", days: 7 });
    expect(parseCommand("ముప్పై రోజుల అమ్మకాలు మొత్తం", T)).toEqual({ from: "2026-10-28", to: T, kind: "sale", days: 30 });
    expect(parseCommand("10 రోజుల కొనుగోలు", T)?.kind).toBe("purchase");
    expect(parseCommand("15 days", T)?.kind).toBeNull();
  });
  test("named periods", () => {
    expect(parseCommand("today total", T)).toMatchObject({ from: T, to: T, days: 1 });
    expect(parseCommand("ఈ రోజు మొత్తం", T)).toMatchObject({ from: T, to: T });
    expect(parseCommand("yesterday sales", T)).toMatchObject({ from: "2026-11-25", to: "2026-11-25", kind: "sale" });
    expect(parseCommand("నిన్న", T)).toMatchObject({ from: "2026-11-25" });
    expect(parseCommand("this month", T)).toMatchObject({ from: "2026-11-01", to: T, days: 26 });
    expect(parseCommand("ఈ నెల కొనుగోలు", T)).toMatchObject({ from: "2026-11-01", kind: "purchase" });
    expect(parseCommand("last month", T)).toMatchObject({ from: "2026-10-01", to: "2026-10-31", days: 31 });
    expect(parseCommand("last month", "2026-03-05")).toMatchObject({ from: "2026-02-01", to: "2026-02-28" });
    expect(parseCommand("this week", T)).toMatchObject({ from: "2026-11-20", to: T });
  });
  test("no period, or too long, is not guessed", () => {
    expect(parseCommand("", T)).toBeNull();
    expect(parseCommand("sales total", T)).toBeNull();
    expect(parseCommand("400 days", T)).toBeNull();
  });
});

describe("bill-scan gallery search", () => {
  const f = (d: string, h = 10, type = "image/jpeg") => ({ lastModified: ms(d, h), type, name: d });
  test("India days, newest first, other dates and non-photos left out", () => {
    const r = inRange([f("2026-11-20"), f("2026-11-26", 23), f("2026-10-01"), f("2026-11-22", 9, "application/pdf"), f("2026-11-21", 1, "")], { from: "2026-11-20", to: T });
    expect(r.picked.map((x) => x.name)).toEqual(["2026-11-26", "2026-11-21", "2026-11-20"]);
    expect(r.skipped).toBe(2);
    expect(r.tooMany).toBe(0);
    expect(istDay(ms("2026-11-26", 23))).toBe(T);
  });
  test("one run takes at most MAX_PHOTOS", () => {
    const many = Array.from({ length: MAX_PHOTOS + 5 }, (_, i) => ({ lastModified: ms(T) - i * 1000, type: "image/jpeg" }));
    const r = inRange(many, { from: T, to: T });
    expect(r.picked.length).toBe(MAX_PHOTOS);
    expect(r.tooMany).toBe(5);
  });
});

describe("bill-scan read-bill answers", () => {
  test("answer → Bill; bad answers dropped; junk cleaned", () => {
    const b = toBill({ ok: true, bill: { kind: "sale", bill_no: " 12 ", bill_date: "2026-11-25", items: [{ name: "x", qty: 2, amount: 40 }], total: 40, unsure: false } }, ms("2026-11-25"));
    expect(b).toMatchObject({ kind: "sale", bill_no: "12", bill_date: "2026-11-25", total: 40, unsure: false });
    expect(toBill({ ok: false, reason: "busy" }, 0)).toBeNull();
    expect(toBill(null, 0)).toBeNull();
    const odd = toBill({ ok: true, bill: { kind: "weird", bill_date: "25/11", total: "40", items: "no" } }, ms("2026-11-25"));
    expect(odd).toMatchObject({ kind: "sale", bill_date: null, total: null, items: [] });
  });
  test("page kind: the other kind is left out and counted; non-bills still counted by bill-totals", () => {
    const bills = [
      toBill({ ok: true, bill: { kind: "sale", bill_no: "1", bill_date: "2026-11-25", items: [], total: 100 } }, ms("2026-11-25"))!,
      toBill({ ok: true, bill: { kind: "purchase", bill_no: "P1", bill_date: "2026-11-25", items: [], total: 330 } }, ms("2026-11-25"))!,
      toBill({ ok: true, bill: { kind: "not_a_bill", items: [] } }, ms("2026-11-25"))!,
    ];
    const s = forKind(bills, "sale");
    expect(s.otherKind).toBe(1);
    const r = totalBills(s.use, "2026-11-20", T);
    expect([r.total, r.count, r.notBills, r.byKind.purchase]).toEqual([100, 1, 1, 0]);
  });
});

describe("bill-scan rules", () => {
  test("never sends anything to WhatsApp; uses read-bill, not another reader", () => {
    const panel = readFileSync("src/components/bill-scan-panel.tsx", "utf8");
    expect(/wa\.me|api\.whatsapp|whatsapp:\/\//i.test(panel)).toBe(false);
    expect(panel.includes('fetch("/api/read-bill"')).toBe(true);   // PR #366: app route, not the Supabase function
    expect(/gemma-read|claude-read|openai-read/.test(panel)).toBe(false);
  });
});
