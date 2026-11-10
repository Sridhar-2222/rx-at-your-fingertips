import {vaultDb} from './vault-data';
import {fetchAllExact} from '@/lib/paginate';
export type Party={id:string;book_id:string;kind:'customer'|'supplier';name:string;phone:string|null};
export type MoneyAccount={id:string;code:string;name:string};
export type EventRow={id:string;business_id:string;book_id:string;kind:string;payload:Record<string,unknown>;party_id:string|null;account_id:string|null;invoice_id:string|null;amount_paise:number;entry_date:string;status:string;created_by:string;created_at:string;posted_by:string|null;posted_at:string|null;entry_id:string|null};
export type BillRow={id:string;number:string;party_id:string;kind:'sale'|'purchase';invoice_date:string;due_date:string|null;total_paise:number;status:string};
export type StatementRow={id:string;entry_date:string;kind:string;amount_paise:number;event_id:string|null};
export type HistoryRow={id:string;event_id:string;action:string;actor_id:string;reason:string|null;replacement_id:string|null;created_at:string};
export type Allocation={id:string;payment_id:string;invoice_id:string;amount_paise:number;released_by:string|null};
export type Due={id:string;party_id:string;due_date:string;outstanding_paise:number};
export async function krpc<T>(fn:string,args:Record<string,unknown>):Promise<T>{const {data,error}=await vaultDb().rpc(fn,args);if(error)throw error;return data as T;}
async function all<T extends {id:string}>(table:string,filter:string,value:string,cols='*'):Promise<T[]>{return fetchAllExact<T>('khata:'+table,async(from,to)=>{const r=await vaultDb().from(table).select(cols,{count:'exact'}).eq(filter,value).order('id').range(from,to);return {data:r.data as unknown as T[]|null,error:r.error,count:r.count};});}
export async function khataLoad(business:string){
 await krpc<boolean>('khata_setup',{p_business:business});
 const book=await krpc<string>('business_book',{p_business:business});
 const [parties,accounts,events,bills,history,allocations]=await Promise.all([all<Party>('parties','book_id',book),all<MoneyAccount>('ledger_accounts','book_id',book),all<EventRow>('khata_events','business_id',business),all<BillRow>('invoices','book_id',book),all<HistoryRow>('khata_history','business_id',business),all<Allocation>('khata_allocations','business_id',business)]);
 const {data,error}=await vaultDb().from('businesses').select('gstin').eq('id',business).single();if(error)throw error;
 return {book,parties,accounts:accounts.filter(a=>['CASH','BANK'].includes(a.code)||a.code.startsWith('B_')),events,bills,history,allocations,gstin:(data as {gstin:string|null}).gstin};
}
export const saveKhata=(business:string,id:string,kind:string,date:string,payload:Record<string,unknown>,anyway=false)=>krpc<string>('khata_save',{p_business:business,p_id:id,p_kind:kind,p_date:date,p_payload:payload,p_anyway:anyway});
export const postKhata=(id:string)=>krpc<string>('khata_post',{p_event:id,p_confirm:true});
export const partyStatement=(business:string,party:string,side:string,from:string,to:string)=>krpc<StatementRow[]>('khata_statement',{p_business:business,p_party:party,p_side:side,p_from:from,p_to:to});
export const billRows=(business:string,invoice:string)=>krpc<{id:string;kind:string;amount_paise:number}[]>('khata_bill_rows',{p_business:business,p_invoice:invoice});
export const khataDue=(business:string,today:string)=>krpc<Due[]>('khata_due',{p_business:business,p_today:today});
export const customerView=(business:string)=>krpc<{party:string|null;bills:{id:string;number:string;date:string;due_date:string|null;outstanding:number;total:number}[];statement:StatementRow[]}>('khata_customer_view',{p_business:business});
export const cashLedger=(book:string,code:string,from:string,to:string)=>krpc<{entry_id:string|null;entry_date:string;memo:string|null;debit_paise:number;credit_paise:number;balance_paise:number}[]>('account_ledger',{p_book:book,p_code:code,p_from:from,p_to:to});
