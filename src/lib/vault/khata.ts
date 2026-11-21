// 10 Nov 2026: extensions to the shared Vault rules; port back to the Vault repo before changing its copies.
import { itemTaxable, expectedTax, type ItemDraft, emptyInvoice } from './invoice';
import { toPaise, formatINR } from './accounting';
export { toPaise, formatINR };
export type KhataLine = ItemDraft & { discountPercent?: number };
export type CalculatedLine = KhataLine & { gross: number; discount: number; taxable: number; tax: number; total: number };
export function calculateBill(items: KhataLine[], billDiscount = 0, roundOff = 0) {
 if (!items.length || items.length > 40 || !Number.isSafeInteger(billDiscount) || billDiscount < 0 || !Number.isSafeInteger(roundOff) || Math.abs(roundOff)>100) throw new Error('bad_items');
 const lines: CalculatedLine[] = items.map(i => {
  if (!(i.qty>0) || Math.round(i.qty*1000)/1000!==i.qty || !Number.isSafeInteger(i.ratePaise) || i.ratePaise<0 || !i.description.trim()) throw new Error('bad_items');
  const gross = Math.round(i.qty*i.ratePaise);
  if (i.discountPercent != null && (!(i.discountPercent>=0 && i.discountPercent<=100) || (i.discountPaise??0)!==0)) throw new Error('bad_discount');
  const discount = i.discountPercent == null ? i.discountPaise??0 : Math.round(gross*i.discountPercent/100);
  if (!Number.isSafeInteger(discount) || discount<0 || discount>gross) throw new Error('bad_discount');
  const taxable = itemTaxable({...i,discountPaise:discount});
  const tax = expectedTax({...emptyInvoice('sale',''),items:[{...i,discountPaise:discount,gstRate:i.gstRate??0}]}) ?? 0;
  return {...i,gross,discount,taxable,tax,total:taxable+tax};
 });
 const subtotal = lines.reduce((s,l)=>s+l.total,0), final=subtotal-billDiscount+roundOff;
 if (billDiscount>subtotal || final<=0 || !Number.isSafeInteger(final)) throw new Error('bad_discount');
 return {lines,subtotal,final,tax:lines.reduce((s,l)=>s+l.tax,0),taxable:lines.reduce((s,l)=>s+l.taxable,0),billDiscount,roundOff};
}
export const sumRows = (rows: {amount_paise:number|string}[]) => rows.reduce((s,r)=>s+Number(r.amount_paise),0);
export function outstandingRows(final:number,payments:number[],returns:number[]) {
 const rows=[{id:'bill',amount_paise:final},...payments.map((p,i)=>({id:`payment-${i}`,amount_paise:-p})),...returns.map((r,i)=>({id:`return-${i}`,amount_paise:-r}))];
 if(sumRows(rows)<0) throw new Error('more_than_due'); return rows;
}
export function returnCredit(line:CalculatedLine,qty:number,previous=0) {
 if(!(qty>0) || previous<0 || qty+previous>line.qty) throw new Error('over_return');
 return Math.round(line.total*(qty+previous)/line.qty)-Math.round(line.total*previous/line.qty);
}
export const advanceLeft=(paid:number,allocations:number[])=>{const left=paid-allocations.reduce((s,a)=>s+a,0);if(left<0)throw new Error('more_than_due');return left;};
export const billStatus=(final:number,outstanding:number)=>outstanding===0?'paid':outstanding===final?'unpaid':'part-paid';
export const dueGroup=(due:string,today:string)=>due<today?'overdue':due===today?'today':'coming';
export function duplicateEntry(rows:{id:string;kind:string;party_id:string|null;account_id:string|null;entry_date:string;amount_paise:number;voided?:boolean}[],v:Omit<(typeof rows)[number],'id'>){return rows.find(r=>!r.voided&&r.kind===v.kind&&r.party_id===v.party_id&&r.account_id===v.account_id&&r.entry_date===v.entry_date&&r.amount_paise===v.amount_paise)??null;}
export function isSetupMissing(error:unknown){const e=error as {code?:string;message?:string};return e?.code==='PGRST202'||e?.code==='42883'||(e?.code==='42501'&&/khata_/i.test(e?.message??''))||/could not find.*khata_|function.*khata_.*does not exist/i.test(e?.message??'');}
export type VoiceDraft={kind:'bill'|'receipt'|'payment'|null;side:'sale'|'purchase'|null;party:string;amount:number|null;account:string;items:KhataLine[];terms:'cash'|'credit'|null;unknown:string};
/** Strict proposed fields only. No account or identity is inferred, and the person reviews everything. */
export function parseKhataVoice(raw:string):VoiceDraft {
 const s=raw.normalize('NFC').trim();const out:VoiceDraft={kind:null,side:null,party:'',amount:null,account:'',items:[],terms:null,unknown:s};
 const item=/^(\d+(?:\.\d{1,3})?)\s*(kg|కిలోలు?|కేజీ|g|ltr|లీటర్లు?)\s+(.+?)\s+(?:at|రేటు)\s+(\d+(?:\.\d{1,2})?)(?:\s+(?:discount|డిస్కౌంట్)\s+(\d+(?:\.\d{1,2})?)\s*(percent|%|శాతం|rupees|రూపాయలు))?$/i.exec(s);
 if(item){const rate=toPaise(item[4]??'');if(rate!=null){const line:KhataLine={description:item[3]??'',qty:Number(item[1]),ratePaise:rate,gstRate:0};
   if(item[2])line.unit=item[2];
   if(item[5]){if(/percent|%|శాతం/i.test(item[6]??''))line.discountPercent=Number(item[5]);else{const d=toPaise(item[5]);if(d!=null)line.discountPaise=d;}}
   out.items=[line];out.unknown='';}return out;}
 const sale=/^(.+?)\s+(credit sale|cash sale|క్రెడిట్ అమ్మకం|నగదు అమ్మకం)\s+(\d+(?:\.\d{1,2})?)$/i.exec(s);
 if(sale){out.kind='bill';out.side='sale';out.party=sale[1]??'';out.amount=toPaise(sale[3]??'');out.terms=/credit|క్రెడిట్/i.test(sale[2]??'')?'credit':'cash';out.unknown='';return out;}
 const receipt=/^(.+?)\s+దగ్గర\s+(\d+(?:\.\d{1,2})?)\s+వచ్చింది$/.exec(s)??/^received\s+(\d+(?:\.\d{1,2})?)\s+from\s+(.+?)$/i.exec(s);
 if(receipt){const tel=s.includes('వచ్చింది');out.kind='receipt';out.party=receipt[tel?1:2]??'';out.amount=toPaise(receipt[tel?2:1]??'');out.unknown='';return out;}
 const payment=/^(?:paid|చెల్లించాను)\s+(.+?)\s+(\d+(?:\.\d{1,2})?)(?:\s+(?:by|ద్వారా)\s+(cash|bank|నగదు|బ్యాంకు))?$/.exec(s);
 if(payment){out.kind='payment';out.party=payment[1]??'';out.amount=toPaise(payment[2]??'');out.account=payment[3]??'';out.unknown='';}return out;
}
export function reminderText(name:string,number:string,amount:number,date:string,lang:'en'|'te'){return lang==='te'?`${name}: బిల్లు ${number}, బాకీ ${formatINR(amount)}. చెల్లింపు తేదీ ${date}. ధన్యవాదాలు.`:`${name}: Bill ${number}, outstanding ${formatINR(amount)}. Payment date ${date}. Thank you.`;}
// Rule 00: payment reminders never go on WhatsApp. They open the phone's normal SMS app with the text filled in.
export const reminderUrl=(phone:string,text:string)=>`sms:${phone.replace(/\D/g,'')?'+'+phone.replace(/\D/g,''):''}?body=${encodeURIComponent(text)}`;
