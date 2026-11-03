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
test('identical candidates use higher confidence, including the threshold', () => {
 expect(combineDisplayOcr('thermometer', pass('37.0 C', 10), pass('37.0 C', 60)).candidate?.primary).toBe(37);
 expect(combineDisplayOcr('thermometer', pass('37.0 C', 60), pass('37.0 C', 60)).candidate?.primary).toBe(37);
});
test('good normal pass survives garbage inverted pass', () => {
 expect(combineDisplayOcr('thermometer', pass('37.2 C', 85), pass('garbage', 10)).candidate?.primary).toBe(37.2);
});
test('only accepted pass must reach confidence 60', () => {
 const result = combineDisplayOcr('thermometer', pass('37.2 C', 40), pass('garbage', 90));
 expect(result.candidate).toBeNull(); expect(result.issues).toEqual(['image_unclear']);
 expect(combineDisplayOcr('thermometer', pass('garbage', 10), pass('37.2 C', 85)).candidate?.primary).toBe(37.2);
});
test('conflict wins even when confidence is low', () => {
 expect(combineDisplayOcr('thermometer', pass('37.2 C', 85), pass('37.3 C', 10)).issues).toEqual(['ambiguous_multiple_values']);
});
test('no parse retains parse issues and adds unclear only below best confidence 60', () => {
 const low = combineDisplayOcr('thermometer', pass('garbage', 40), pass('', 10));
 expect(low.candidate).toBeNull(); expect(low.issues).toContain('image_unclear'); expect(low.issues.length).toBeGreaterThan(1);
 expect(combineDisplayOcr('thermometer', pass('garbage', 85), pass('', 10)).issues).not.toContain('image_unclear');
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