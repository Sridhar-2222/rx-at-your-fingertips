import { expect, test } from 'bun:test';
import { indiaToday, periodBounds, periodUi, readReportPages, summarizePeriod, validPeriod, type PeriodEntry, type PeriodMove } from './inventory-period';

const period = { from: '2026-10-01', to: '2026-10-31' };
const entry: PeriodEntry = { id: 'e1', product_name: 'Test 10mg', pack: '10 tablets', batch: 'B1', bin: '1', quantity: 7, mrp: 20, expiry_date: '2027-01-31' };
const movement = (id: string, kind: string, qty: number, rate: number | null, moved_on = '2026-10-01'): PeriodMove => ({ id, entry_id: 'e1', kind, qty, rate, moved_on });

test('validates real calendar dates and inclusive India invoice-day boundaries', () => {
  expect(validPeriod(period)).toBe(true);
  expect(validPeriod({ from: '2026-02-30', to: '2026-03-01' })).toBe(false);
  expect(validPeriod({ from: '2026-11-01', to: '2026-10-01' })).toBe(false);
  expect(periodBounds({ from: '2026-10-31', to: '2026-10-31' })).toEqual({ start: '2026-10-30T18:30:00.000Z', end: '2026-10-31T18:30:00.000Z' });
  expect(indiaToday(new Date('2026-10-30T19:00:00Z'))).toBe('2026-10-31');
});

test('includes both end dates, excludes adjustments, flags unknown rates and retains current shelf balance', () => {
  const result = summarizePeriod([entry], [movement('1', 'purchase', 10, 0.1), movement('2', 'sale', 3, 1.25, '2026-10-31'), movement('3', 'sale', 2, null), movement('4', 'adjust', 500, 20), movement('5', 'purchase', 10, 20, '2026-11-01')], [], period);
  expect(result.purchasePaise).toBe(100);
  expect(result.salePaise).toBe(375);
  expect(result.missingRates).toBe(1);
  expect(result.items[0]?.purchased).toBe(10);
  expect(result.items[0]?.sold).toBe(5);
  expect(result.items[0]?.entry.quantity).toBe(7);
});

test('counts invoice IDs once, preserves separate invoices with the same number, and respects IST timestamps', () => {
  const bill = { id: 'b1', bill_number: '1', grand_total: 118, issued_at: '2026-09-30T18:30:00+00:00' };
  const result = summarizePeriod([], [], [bill, bill, { ...bill, id: 'b2' }, { ...bill, id: 'before', issued_at: '2026-09-30T18:29:59Z' }, { ...bill, id: 'after', issued_at: '2026-10-31T18:30:00Z' }], period);
  expect(result.bills.length).toBe(2);
  expect(result.billPaise).toBe(23600);
  expect(result.purchasePaise).toBe(0);
});

test('free goods have a valid zero rate and different packs stay separate', () => {
  const result = summarizePeriod([entry, { ...entry, id: 'e2', pack: '15 tablets' }], [movement('1', 'purchase', 2, 0)], [], period);
  expect(result.missingRates).toBe(0);
  expect(result.items.length).toBe(2);
  expect(result.noRecordedSale).toBe(2);
});

test('retains totals for orphaned movements and explicitly flags missing item links', () => {
  const result = summarizePeriod([], [movement('1', 'sale', 3, 10)], [], period);
  expect(result.salePaise).toBe(3000);
  expect(result.unlinkedMoves).toBe(1);
});

test('pagination follows actual returned length even when server pages are smaller than requested', async () => {
  const calls: number[] = [];
  const rows = await readReportPages(async from => { calls.push(from); return { data: [{ id: String(from) }], error: null, count: 3 }; });
  expect(rows.length).toBe(3);
  expect(calls).toEqual([0, 1, 2]);
});

test('a failing page never returns a partial report', async () => {
  let failed = false;
  try { await readReportPages(async from => ({ data: from === 0 ? [{ id: '1' }] : [], error: from ? new Error('offline') : null, count: 2 })); } catch { failed = true; }
  expect(failed).toBe(true);
});

test('changing totals or duplicate rows during pagination require a retry', async () => {
  for (const changingCount of [false, true]) {
    let failed = false;
    try { await readReportPages(async from => ({ data: [{ id: 'same' }], error: null, count: changingCount && from ? 3 : 2 })); } catch { failed = true; }
    expect(failed).toBe(true);
  }
});

test('every report label has Telugu and English', () => {
  for (const label of Object.values(periodUi)) { expect(label.en.trim().length > 0).toBe(true); expect(label.te.trim().length > 0).toBe(true); }
});
