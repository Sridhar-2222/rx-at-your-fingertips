import { expect, test } from 'bun:test';
import { confirmedMedicineQuery, medicineGoogleUrl, medicineQuery, stockMedicineSearch } from './medicine-search';

test('only confirmed medicine fields enter an external query', () => {
  const prescription = { medicine_name: 'SyntheticBrand', strength: '20 mg', verify_status: 'confirmed', patient_name: 'Private patient', raw_text: 'Private prescription with phone number', dosage: 'once a day' };
  expect(confirmedMedicineQuery(prescription)).toBe('SyntheticBrand 20 mg');
  expect(confirmedMedicineQuery({ ...prescription, verify_status: 'unverified' })).toBeNull();
  expect(confirmedMedicineQuery({ ...prescription, medicine_name: null })).toBeNull();
  expect(confirmedMedicineQuery({ ...prescription, verify_status: 'unreadable' })).toBeNull();
});

test('medicine search uses encoded Google query without requiring an API key', () => {
  expect(medicineGoogleUrl(' A&B 20mg ')).toBe('https://www.google.com/search?q=A%26B%2020mg%20medicine');
  expect(medicineGoogleUrl('  ')).toBeNull();
  expect(medicineQuery('a'.repeat(500))).toHaveLength(160);
});

test('stock search accepts only bounded text and a shop UUID', () => {
  expect(stockMedicineSearch({ q: ['bad'], shop: '../other-shop' })).toEqual({});
  expect(stockMedicineSearch({ q: ' Test  medicine ', shop: '22222222-2222-4222-8222-222222222222' })).toEqual({ q: 'Test medicine', shop: '22222222-2222-4222-8222-222222222222' });
});

