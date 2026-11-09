import { describe, expect, test } from 'bun:test';
import { matchingSaleStock, saleEntryIssues, saleTotalPaise, saleUi } from './sale-entry';
const rows = [ {id:'a',product_name:'Dolo 650',batch:'B12',quantity:10}, {id:'b',product_name:'Dolo 650',batch:'B13',quantity:5} ];
describe('sales slip review', () => {
  test('search distinguishes batches and ignores case/extra spaces', () => {
    expect(matchingSaleStock(rows,'  DOLO b13 ').map(r=>r.id)).toEqual(['b']);
    expect(matchingSaleStock(rows,'missing')).toEqual([]);
  });
  test('money is added in paise; incomplete rates do not become zero', () => {
    expect(saleTotalPaise([{entry_id:'a',quantity:'3',rate:'0.10'},{entry_id:'b',quantity:'2',rate:'12.25'}])).toBe(2480);
    for(const rate of ['', '-2', 'NaN', '1.234', 'Infinity']) expect(saleTotalPaise([{entry_id:'a',quantity:'1',rate}])).toBeNull();
    expect(saleTotalPaise([{entry_id:'a',quantity:'1',rate:'0'}])).toBe(0);
  });
  test('repeated lines cannot exceed one batch balance', () => {
    const lines = [{entry_id:'a',quantity:'6',rate:'1'},{entry_id:'a',quantity:'5',rate:'1'}];
    expect(saleEntryIssues(lines,rows)).toContain(saleUi.stock);
    expect(saleEntryIssues([{...lines[0],quantity:'10'}],rows)).toEqual([]);
  });
  test('missing stock and missing rates block confirmation', () => {
    expect(saleEntryIssues([{entry_id:'deleted',quantity:'1',rate:''}],rows)).toEqual([saleUi.missing,saleUi.rate]);
  });
});
