import { createClient } from '@supabase/supabase-js';
import { vitalDay } from './vital-check';
// No browser imports. Credentials are deployment secrets, never VITE_* values.
export type VitalRow={day:string;metric:string;method:string;source:string;unit:string|null;reading_count:number;minimum:number|null;maximum:number|null;latest:number|null};
const SHEET_KEYS=['day','metric','method','source','unit','reading_count','minimum','maximum','latest'] as const;
/** What the n8n receiver gets: aggregate numbers (only with sharing on) and a fixed app path. Never Vault files,
 *  storage paths, signed links, names, or database credentials; consent and STOP are checked by the app first. */
export function vitalReceiverBody(x:{id:string;patientRef:string;day:string;rows:VitalRow[]|null;phone:string|null}){
 const sheets=x.rows?x.rows.map(r=>Object.fromEntries(SHEET_KEYS.map(k=>[k,r[k]??null]))):null;
 return {event:'vital.daily',id:x.id,patient_ref:x.patientRef,day:x.day,time_zone:'Asia/Kolkata',sheets,
  whatsapp:x.phone?{to:x.phone,template:'vital_daily_report_ready',report_path:'/my-health#vital-check',contains_health_values:false}:null};
}
export async function deliverVitalReports(request: Request): Promise<Response> {
 const env=process.env;
 const secret=env['VITAL_CRON_SECRET'],webhook=env['VITAL_N8N_WEBHOOK_URL'],n8nSecret=env['VITAL_N8N_SECRET'];
 if(!secret||!webhook||!n8nSecret||!env['SUPABASE_SERVICE_ROLE_KEY']||!env['SUPABASE_URL'])return Response.json({error:'not_configured'},{status:503,headers:{'cache-control':'no-store'}});
 const supplied=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
 const digest=async(s:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 const [a,b]=await Promise.all([digest(secret),digest(supplied)]);let mismatch=0;for(let i=0;i<a.length;i++)mismatch|=a[i]!^b[i]!;
 if(mismatch)return Response.json({error:'unauthorized'},{status:401});
 let endpoint:URL;try{endpoint=new URL(webhook);if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password)throw Error();}catch{return Response.json({error:'not_configured'},{status:503});}
 const text=await request.text();if(text.length>500)return Response.json({error:'bad_input'},{status:400});
 let body:{day?:string;after?:string};try{body=JSON.parse(text||'{}');}catch{return Response.json({error:'bad_input'},{status:400});}
 // Default to the previous completed India day, never a partial "today" report.
 const yesterday=vitalDay(new Date(Date.now()-86400000));
 const day=body.day??yesterday;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day!==yesterday||(body.after&&!/^[0-9a-f-]{36}$/i.test(body.after)))return Response.json({error:'bad_input'},{status:400});
 const db=createClient(env['SUPABASE_URL']!,env['SUPABASE_SERVICE_ROLE_KEY']!,{auth:{persistSession:false,autoRefreshToken:false}});
 let q=db.from('vital_preferences').select('user_id,share_workflow,whatsapp_daily').eq('enabled',true).or('share_workflow.eq.true,whatsapp_daily.eq.true').order('user_id').limit(1);
 if(body.after)q=q.gt('user_id',body.after);
 const {data:patients,error}=await q;if(error)return Response.json({error:'load_failed'},{status:503});
 let delivered=0,skipped=0,failed=0;
 for(const p of patients??[]){
  const {data:claimed,error:claimError}=await db.rpc('claim_vital_delivery',{p_user:p.user_id,p_day:day});
  if(claimError){failed++;continue;}if(!claimed){skipped++;continue;}
  try{
   // Refresh consent for every attempt, not just when the cron batch was loaded.
   const {data:current,error:prefError}=await db.from('vital_preferences').select('enabled,share_workflow,whatsapp_daily').eq('user_id',p.user_id).maybeSingle();
   if(prefError)throw Error('preferences');
   if(!current?.enabled||(!current.share_workflow&&!current.whatsapp_daily)){skipped++;await db.from('vital_deliveries').update({status:'pending'}).eq('user_id',p.user_id).eq('day',day);continue;}
   const {data:rows,error:reportError}=await db.from('vital_daily_reports').select('day,metric,method,source,unit,reading_count,minimum,maximum,latest').eq('user_id',p.user_id).eq('day',day).order('metric').order('source');if(reportError)throw Error('report');
   let phone:string|null=null;
   if(current.whatsapp_daily){
    const {data:user,error:userError}=await db.auth.admin.getUserById(p.user_id);if(userError)throw Error('user');
    if(user.user?.phone&&user.user.phone_confirmed_at){
     const number=user.user.phone.replace(/\D/g,'');
     const {data:contact,error:contactError}=await db.from('wa_contacts').select('opted_in,opted_out_at').eq('wa_number',number).maybeSingle();if(contactError)throw Error('contact');
     if(contact?.opted_in&&!contact.opted_out_at)phone=number;
    }
   }
   if(!current.share_workflow&&!phone){skipped++;await db.from('vital_deliveries').update({status:'pending'}).eq('user_id',p.user_id).eq('day',day);continue;}
   const id=`vital-v1:${p.user_id}:${day}`;
   const response=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'content-type':'application/json','authorization':`Bearer ${n8nSecret}`,'idempotency-key':id},body:JSON.stringify(vitalReceiverBody({id,patientRef:p.user_id,day,rows:current.share_workflow?rows??[]:null,phone})),signal:AbortSignal.timeout(10000)});
   // Receiver acknowledges only after its persistent idempotency check + processing.
   if(!response.ok)throw Error('delivery');const ack=await response.json();if(ack.accepted!==true||ack.id!==id)throw Error('ack');
   const {error:updateError}=await db.from('vital_deliveries').update({status:'delivered',delivered_at:new Date().toISOString()}).eq('user_id',p.user_id).eq('day',day);if(updateError)throw Error('receipt');delivered++;
  }catch{failed++;await db.from('vital_deliveries').update({status:'failed'}).eq('user_id',p.user_id).eq('day',day);}
 }
 return Response.json({delivered,skipped,failed,nextCursor:patients?.length===1?patients.at(-1)?.user_id:null},{headers:{'cache-control':'no-store'}});
}
