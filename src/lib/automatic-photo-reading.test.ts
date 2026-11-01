import { expect, test } from 'bun:test';
import { canStartCloudReading, resolveReaderAuthConfig } from './automatic-photo-reading';
import { AiRunGuard } from './ai-run-guard';
import { applyReading, blankDetails } from './chemist-capture';

const input = { kind: 'product' as const, consent: true, saving: false, reading: false, recorded: false, step: 'details', photoCount: 2 };
test('saved product photos start automatically only with explicit cloud consent', () => {
  expect(canStartCloudReading(input)).toBe(true);
  expect(canStartCloudReading({ ...input, consent: false })).toBe(false);
  expect(canStartCloudReading({ ...input, photoCount: 0 })).toBe(false);
  expect(canStartCloudReading({ ...input, step: 'photos' })).toBe(false);
});
test('sales, recorded stock, saving and concurrent AI cannot start cloud reading', () => {
  expect(canStartCloudReading({ ...input, kind: 'sale' })).toBe(false);
  expect(canStartCloudReading({ ...input, recorded: true })).toBe(false);
  expect(canStartCloudReading({ ...input, saving: true })).toBe(false);
  expect(canStartCloudReading({ ...input, reading: true })).toBe(false);
});
test('external Supabase public config works without server aliases', () => {
  expect(resolveReaderAuthConfig({}, { url: 'https://example.supabase.co', key: 'public-test-key' }))
    .toEqual({ url: 'https://example.supabase.co', key: 'public-test-key' });
  expect(resolveReaderAuthConfig({ url: 'server', key: 'server-public' }, { url: 'build', key: 'build-public' }))
    .toEqual({ url: 'server', key: 'server-public' });
});
test('automatic answer fills blanks, preserves staff quantity/batch and leaves unreadable pack blank', () => {
  const result = applyReading('product', { ...blankDetails(), quantity: '12', batch: 'STAFF' },
    { product_name: 'Synthetic label', batch: 'MODEL', pack: null, mrp: '45.00' }, []);
  expect(result.details.product_name).toBe('Synthetic label');
  expect(result.details.quantity).toBe('12');
  expect(result.details.batch).toBe('STAFF');
  expect(result.details.pack).toBe('');
});
test('automatic answer arriving after save or photo replacement is dropped', async () => {
  for (const change of ['save', 'photos']) {
    const guard = new AiRunGuard();
    const scope = { draft: 'd', biz: 'b', user: 'u', photos: 'front', step: 'details', recorded: false };
    const run = guard.start(scope);
    const answer = Promise.resolve({ product_name: 'Late AI' });
    guard.cancel();
    const now = { ...scope, ...(change === 'save' ? { recorded: true } : { photos: 'replacement' }) };
    let details = { ...blankDetails(), product_name: 'Staff' };
    const fields = await answer;
    if (guard.accept(run.token, now)) details = applyReading('product', details, fields, []).details;
    expect(details.product_name).toBe('Staff');
    expect(run.signal.aborted).toBe(true);
  }
});