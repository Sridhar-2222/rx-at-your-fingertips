import {describe,test,expect} from 'bun:test';
import {calculateBill,returnCredit,outstandingRows,sumRows,advanceLeft,parseKhataVoice,duplicateEntry,dueGroup,billStatus,reminderUrl,isSetupMissing} from './khata';
describe('Universal khata exact acceptance',()=>{
 const b=calculateBill([{description:'Rice',qty:10,ratePaise:12000,discountPercent:5,gstRate:12}]);
 test('10 x 120, 5% discount, 12% tax',()=>{expect(b.lines[0]).toMatchObject({gross:120000,discount:6000,taxable:114000,tax:13680,total:127680});expect(b.final).toBe(127680);});
 test('two receipts leave 476.80, one-unit return leaves 349.12',()=>{const l=b.lines[0];if(!l)throw Error();expect(sumRows(outstandingRows(b.final,[50000,30000],[]))).toBe(47680);expect(returnCredit(l,1)).toBe(12768);expect(sumRows(outstandingRows(b.final,[50000,30000],[12768]))).toBe(34912);});
 test('customer statement exactly sums to 1349.12',()=>expect(sumRows([{amount_paise:100000},{amount_paise:127680},{amount_paise:-50000},{amount_paise:-30000},{amount_paise:-12768}])).toBe(134912));
 test('supplier mirrored statement exactly sums to 1349.12',()=>expect(sumRows([{amount_paise:100000},{amount_paise:b.final},{amount_paise:-80000},{amount_paise:-12768}])).toBe(134912));
 test('final receipt clears bill, opening balance remains',()=>{expect(sumRows(outstandingRows(b.final,[50000,30000,34912],[12768]))).toBe(0);expect(billStatus(b.final,0)).toBe('paid');expect(sumRows([{amount_paise:134912},{amount_paise:-34912}])).toBe(100000);});
 test('cash and bank drilldowns reconcile',()=>{expect(sumRows([{amount_paise:200000},{amount_paise:50000}])).toBe(250000);expect(sumRows([{amount_paise:0},{amount_paise:30000}])).toBe(30000);});
 test('bill discount after tax and roundoff',()=>expect(calculateBill([{description:'x',qty:1,ratePaise:10000,gstRate:12}],500,25).final).toBe(10725));
 test('rupee discount and informal no tax',()=>expect(calculateBill([{description:'x',qty:2,ratePaise:5500,discountPaise:1000,gstRate:0}]).final).toBe(10000));
 test('allocation advance, prevents overspend',()=>{expect(advanceLeft(100000,[50000,30000])).toBe(20000);expect(()=>advanceLeft(1,[2])).toThrow();});
 test('partial return cumulative rounding never inflates',()=>{const l=calculateBill([{description:'x',qty:3,ratePaise:1}]).lines[0];if(!l)throw Error();expect(returnCredit(l,1)+returnCredit(l,1,1)+returnCredit(l,1,2)).toBe(3);expect(()=>returnCredit(l,4)).toThrow();});
 test('invalid quantity, discount and roundoff refused',()=>{expect(()=>calculateBill([{description:'x',qty:0,ratePaise:100}])).toThrow();expect(()=>calculateBill([{description:'x',qty:1,ratePaise:100,discountPercent:101}])).toThrow();expect(()=>calculateBill([{description:'x',qty:1,ratePaise:100}],0,101)).toThrow();});
});
describe('voice is proposed, never guessed',()=>{
 test('Ramesh credit sale 1200',()=>expect(parseKhataVoice('Ramesh credit sale 1200')).toMatchObject({party:'Ramesh',amount:120000,terms:'credit',kind:'bill',account:''}));
 test('Telugu receipt',()=>expect(parseKhataVoice('రమేష్ దగ్గర 500 వచ్చింది')).toMatchObject({party:'రమేష్',amount:50000,kind:'receipt',account:''}));
 test('supplier payment by bank',()=>expect(parseKhataVoice('paid Sri Traders 2000 by bank')).toMatchObject({party:'Sri Traders',amount:200000,account:'bank',kind:'payment'}));
 test('quantity discount phrase',()=>expect(parseKhataVoice('10 kg rice at 55 discount 5 percent').items[0]).toMatchObject({description:'rice',qty:10,ratePaise:5500,discountPercent:5}));
 test('Telugu quantity',()=>expect(parseKhataVoice('10 కేజీ బియ్యం రేటు 55 డిస్కౌంట్ 5 శాతం').items[0]).toMatchObject({qty:10,ratePaise:5500,discountPercent:5}));
 test('unrecognised is empty',()=>expect(parseKhataVoice('something yesterday maybe')).toMatchObject({kind:null,amount:null,party:'',items:[],unknown:'something yesterday maybe'}));
});
test('duplicate tuple requires explicit override',()=>{const r={id:'x',kind:'receipt',party_id:'p',account_id:'a',entry_date:'2026-11-10',amount_paise:50000};expect(duplicateEntry([r],r)?.id).toBe('x');expect(duplicateEntry([{...r,voided:true}],r)).toBeNull();});
test('due classes by exact date',()=>{expect(dueGroup('2026-11-09','2026-11-10')).toBe('overdue');expect(dueGroup('2026-11-10','2026-11-10')).toBe('today');expect(dueGroup('2026-11-11','2026-11-10')).toBe('coming');});
test('payment reminder opens SMS, never WhatsApp (Rule 00)',()=>{expect(reminderUrl('919999999999','₹349.12 & బాకీ')).toBe('sms:+919999999999?body='+encodeURIComponent('₹349.12 & బాకీ'));expect(reminderUrl('','x')).toBe('sms:?body=x');});
test('missing setup only, network errors are not swallowed',()=>{expect(isSetupMissing({code:'PGRST202'})).toBe(true);expect(isSetupMissing({message:'network failed'})).toBe(false);});
