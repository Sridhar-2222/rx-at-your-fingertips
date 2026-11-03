import { describe, expect, test } from 'bun:test';
import { parseDisplay, toRows } from './device-display';
const now = new Date('2026-11-03T10:00:00Z');
const candidate = (instrument: Parameters<typeof parseDisplay>[0], text: string) => {
  const c = parseDisplay(instrument, text).candidate;
  if (!c) throw Error('Expected candidate');
  return c;
};
describe('thermometer', () => {
  test('keeps 98.6 F and preserves original', () => {
    const r = parseDisplay('thermometer', '98.6 °F'); expect(r.candidate?.unit).toBe('F');
    const rows = toRows(candidate('thermometer', '98.6 °F'), { confirmed: true, observedAt: now, now });
    expect(rows[0]).toMatchObject({ value: 37, unit: 'C', original_value: 98.6, original_unit: 'F' });
  });
  test('986 is never turned into 98.6', () => { const r = parseDisplay('thermometer', '986 F'); expect(r.candidate).toBeNull(); expect(r.issues).toContain('decimal_point_not_seen'); });
  test('no unit: patient must choose', () => { const c = candidate('thermometer', '37.2'); expect(c.needsUnit).toBe(true); expect(() => toRows(c, { confirmed: true, observedAt: now, now })).toThrow('unit_required'); expect(toRows(c, { unit: 'C', confirmed: true, observedAt: now, now })[0]?.value).toBe(37.2); });
  test('implausible and ambiguous rejected', () => { expect(parseDisplay('thermometer', '12.3 C').candidate).toBeNull(); expect(parseDisplay('thermometer', '36.5 37.9').candidate).toBeNull(); expect(parseDisplay('thermometer', '37.0 C F').candidate).toBeNull(); });
  test('unconfirmed never becomes rows', () => { expect(() => toRows(candidate('thermometer', '37.0 C'), { confirmed: false, observedAt: now, now })).toThrow('confirmation_required'); });
});
describe('oximeter', () => {
  test('SpO2 and pulse stay separate', () => { const c = candidate('oximeter', 'SpO2 97% PR 72 bpm'); expect(c.primary).toBe(97); expect(c.pulse).toBe(72); expect(toRows(c, { confirmed: true, observedAt: now, now }).map(r => r.metric)).toEqual(['spo2', 'pulse']); });
  test('unlabelled bare numbers rejected', () => { expect(parseDisplay('oximeter', '97 72').candidate).toBeNull(); });
  test('implausible', () => { expect(parseDisplay('oximeter', '30%').candidate).toBeNull(); });
});
describe('bp', () => {
  test('labelled', () => { const c = candidate('bp', 'SYS 120 DIA 80 PUL 70'); expect([c.primary, c.secondary, c.pulse]).toEqual([120, 80, 70]); });
  test('120/80 pair', () => { expect(parseDisplay('bp', '120/80').candidate?.secondary).toBe(80); });
  test('inverted or too many numbers rejected', () => { expect(parseDisplay('bp', '80/120').candidate).toBeNull(); expect(parseDisplay('bp', '120 80 70 60').candidate).toBeNull(); });
});
describe('glucose', () => {
  test('unit preserved, no conversion', () => { const rows = toRows(candidate('glucose', '5.6 mmol/L'), { confirmed: true, observedAt: now, now }); expect(rows[0]).toMatchObject({ value: 5.6, unit: 'mmol/L', original_unit: 'mmol/L' }); });
  test('missing unit must be chosen; wrong-unit magnitude rejected', () => { const c = candidate('glucose', '105'); expect(c.needsUnit).toBe(true); expect(() => toRows(c, { unit: 'mmol/L', confirmed: true, observedAt: now, now })).toThrow('implausible'); expect(toRows(c, { unit: 'mg/dL', confirmed: true, observedAt: now, now })[0]?.unit).toBe('mg/dL'); });
});
test('measurement time must be recent, not future', () => { const c = candidate('thermometer', '37.0 C'); expect(() => toRows(c, { confirmed: true, observedAt: new Date('2026-11-01T00:00:00Z'), now })).toThrow('time_out_of_range'); expect(() => toRows(c, { confirmed: true, observedAt: new Date('2026-11-03T11:00:00Z'), now })).toThrow('time_out_of_range'); });