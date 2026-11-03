import { test, expect } from 'bun:test';
import { combineDisplayOcr, displaySize, validateDisplayFile, clampCrop } from './device-ocr';
const pass = (text: string, confidence = 90) => ({ text, confidence });
test('same value both polarities accepted', () => { expect(combineDisplayOcr('thermometer', pass('37.2 C'), pass('37.2 C')).candidate?.primary).toBe(37.2); });
test('conflicting values or units rejected', () => {
 expect(combineDisplayOcr('thermometer', pass('37.2 C'), pass('37.3 C')).candidate).toBeNull();
 expect(combineDisplayOcr('thermometer', pass('37.2 C'), pass('37.2')).candidate).toBeNull();
 expect(combineDisplayOcr('oximeter', pass('97% PR 70'), pass('97% PR 71')).candidate).toBeNull();
});
test('one parse only accepted', () => { expect(combineDisplayOcr('bp', pass('120/80'), pass('unreadable')).candidate?.secondary).toBe(80); });
test('neither parse rejected', () => { expect(combineDisplayOcr('glucose', pass(''), pass('')).candidate).toBeNull(); });
test('mean confidence under 60 rejected even with matching text', () => {
 expect(combineDisplayOcr('thermometer', pass('37.0 C', 59), pass('37.0 C', 60)).issues).toContain('image_unclear');
 expect(combineDisplayOcr('thermometer', pass('37.0 C', 60), pass('37.0 C', 60)).candidate?.primary).toBe(37);
});
test('image bounds and minimum readable width', () => {
 expect(displaySize(200, 100)).toEqual({ width: 900, height: 450 });
 expect(displaySize(4000, 3000)).toEqual({ width: 1600, height: 1200 });
 expect(displaySize(100, 1000)).toEqual({ width: 160, height: 1600 });
 expect(clampCrop({ x: -1, y: 3, width: 2, height: 0 })).toEqual({ x: 0, y: 0.98, width: 1, height: 0.02 });
});
test('images only, bounded at 20 MB', () => {
 expect(validateDisplayFile({ type: 'image/jpeg', size: 20 * 1024 * 1024 })).toBe(true);
 expect(validateDisplayFile({ type: 'image/jpeg', size: 20 * 1024 * 1024 + 1 })).toBe(false);
 expect(validateDisplayFile({ type: 'application/pdf', size: 100 })).toBe(false);
 expect(validateDisplayFile({ type: 'image/png', size: 0 })).toBe(false);
});