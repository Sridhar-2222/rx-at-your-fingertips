import { test, expect } from 'bun:test';
import { validReading, type VitalReading } from './vital-check';
const base: Omit<VitalReading, 'id'> = { metric: 'temperature', value: 37, method: 'measured', source: 'thermometer_display', unit: 'C', observed_at: new Date().toISOString(), origin: 'device', channel: 'photo_ocr', review_status: 'confirmed', original_value: 98.6, original_unit: 'F' };
test('photo provenance requires device, measured, confirmed and finite original', () => {
 expect(validReading(base)).toBe(true);
 for (const bad of [{ origin: 'manual' }, { method: 'manual' }, { review_status: 'not_required' }, { original_value: undefined }, { original_value: NaN }, { observed_at: 'invalid' }, { observed_at: new Date(Date.now() + 61_000).toISOString() }]) expect(validReading({ ...base, ...bad } as Omit<VitalReading, 'id'>)).toBe(false);
});
test('temperature photo Celsius range 30 to 45 only', () => {
 for (const value of [30, 45]) expect(validReading({ ...base, value })).toBe(true);
 for (const value of [29.9, 45.1]) expect(validReading({ ...base, value })).toBe(false);
 expect(validReading({ ...base, unit: 'F' })).toBe(false);
});
test('oxygen only from confirmed oximeter display, 50 to 100 percent', () => {
 const r = { ...base, metric: 'spo2' as const, source: 'oximeter_display' as const, unit: '%', original_unit: '%' };
 for (const value of [50, 100]) expect(validReading({ ...r, value })).toBe(true);
 for (const value of [49, 101]) expect(validReading({ ...r, value })).toBe(false);
 expect(validReading({ ...r, channel: undefined })).toBe(false);
 expect(validReading({ ...r, source: 'camera' })).toBe(false);
});
test('oximeter pulse range 30 to 250 bpm', () => {
 const r = { ...base, metric: 'pulse' as const, source: 'oximeter_display' as const, unit: 'bpm', original_unit: 'bpm' };
 for (const value of [30, 250]) expect(validReading({ ...r, value })).toBe(true);
 for (const value of [29, 251]) expect(validReading({ ...r, value })).toBe(false);
});
test('BP requires both ranges and systolic greater than diastolic', () => {
 const r = { ...base, metric: 'bp' as const, source: 'bp_monitor_display' as const, unit: 'mmHg', original_unit: 'mmHg', value: 120, value_secondary: 80 };
 expect(validReading(r)).toBe(true);
 expect(validReading({ ...r, value: 50, value_secondary: 30 })).toBe(true);
 expect(validReading({ ...r, value: 300, value_secondary: 200 })).toBe(true);
 for (const bad of [{ value: 49 }, { value: 301 }, { value_secondary: 29 }, { value_secondary: 201 }, { value_secondary: 120 }, { value_secondary: undefined }, { channel: undefined }]) expect(validReading({ ...r, ...bad })).toBe(false);
});
test('glucose units preserved with respective bounds; no typed glucose', () => {
 const r = { ...base, metric: 'glucose' as const, source: 'glucometer_display' as const, unit: 'mg/dL', original_unit: 'mg/dL' };
 for (const value of [10, 1000]) expect(validReading({ ...r, value })).toBe(true);
 for (const value of [9, 1001]) expect(validReading({ ...r, value })).toBe(false);
 for (const value of [0.5, 55]) expect(validReading({ ...r, unit: 'mmol/L', original_unit: 'mmol/L', value })).toBe(true);
 for (const value of [0.4, 55.1]) expect(validReading({ ...r, unit: 'mmol/L', original_unit: 'mmol/L', value })).toBe(false);
 expect(validReading({ ...r, channel: 'typed' })).toBe(false);
 expect(validReading({ ...r, original_unit: 'mmol/L' })).toBe(false);
});