import {test,expect} from 'bun:test';
import {deliverVitalReports} from './vital-delivery.server';
const keys=['VITAL_CRON_SECRET','VITAL_N8N_WEBHOOK_URL','VITAL_N8N_SECRET','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_URL'] as const;
async function scoped(run:()=>Promise<void>){const before=keys.map(k=>process.env[k]);try{await run();}finally{keys.forEach((k,i)=>{if(before[i]===undefined)delete process.env[k];else process.env[k]=before[i];});}}
function configured(){process.env['VITAL_CRON_SECRET']='test-cron-secret';process.env['VITAL_N8N_WEBHOOK_URL']='https://example.invalid/vitals';process.env['VITAL_N8N_SECRET']='test-receiver-secret';process.env['SUPABASE_SERVICE_ROLE_KEY']='test-not-a-real-key';process.env['SUPABASE_URL']='https://example.invalid';}
test('daily delivery fails closed without deployment configuration',()=>scoped(async()=>{keys.forEach(k=>delete process.env[k]);const r=await deliverVitalReports(new Request('https://local/api/vital-daily',{method:'POST'}));expect(r.status).toBe(503);}));
test('unauthenticated scheduler cannot read or deliver records',()=>scoped(async()=>{configured();const r=await deliverVitalReports(new Request('https://local/api/vital-daily',{method:'POST',headers:{authorization:'Bearer wrong'}}));expect(r.status).toBe(401);}));
test('scheduler refuses partial/current or arbitrary old report days',()=>scoped(async()=>{configured();const r=await deliverVitalReports(new Request('https://local/api/vital-daily',{method:'POST',headers:{authorization:'Bearer test-cron-secret'},body:JSON.stringify({day:'2020-01-01'})}));expect(r.status).toBe(400);}));
import {vitalReceiverBody} from './vital-delivery.server';
import {readdirSync,readFileSync} from 'node:fs';
const row={day:'2026-12-04',metric:'steps',method:'phone',source:'sensor',unit:'count',reading_count:3,minimum:10,maximum:900,latest:500};
test('n8n receiver body carries no links, storage paths or extra fields',()=>{
 const withExtra={...row,file_path:'b/x.pdf',signed_url:'https://x.supabase.co/storage/v1/object/sign/x'} as typeof row;
 const text=JSON.stringify(vitalReceiverBody({id:'vital-v1:u:2026-12-04',patientRef:'u',day:'2026-12-04',rows:[withExtra],phone:'919000000901'}));
 expect(text).not.toMatch(/https?:|storage|signed|file_path|supabase|token|key/i);
 expect(Object.keys(JSON.parse(text).sheets[0]).sort()).toEqual(['day','latest','maximum','method','metric','minimum','reading_count','source','unit']);
});
test('WhatsApp-only delivery sends no health values to n8n',()=>{
 const b=vitalReceiverBody({id:'i',patientRef:'u',day:'2026-12-04',rows:null,phone:'919000000901'});
 expect(b.sheets).toBeNull();expect(b.whatsapp?.contains_health_values).toBe(false);expect(b.whatsapp?.report_path).toBe('/my-health#vital-check');
});
test('no phone (no WhatsApp consent, STOP, unconfirmed) means no WhatsApp action',()=>{
 expect(vitalReceiverBody({id:'i',patientRef:'u',day:'2026-12-04',rows:[row],phone:null}).whatsapp).toBeNull();
});
test('n8n workflow exports hold no database or storage access',()=>{
 const dir='integrations/n8n';
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const t=readFileSync(`${dir}/${f}`,'utf8');
  expect(t).not.toMatch(/supabase|service_role|storage\/v1|postgres|sign(ed)?_?url|patient-vault|customer-vault|apikey|Bearer [A-Za-z0-9]/i);
  const j=JSON.parse(t) as {nodes:{type:string;parameters?:{url?:string};credentials?:unknown}[]};
  for(const n of j.nodes){
   expect(n.type).not.toMatch(/supabase|postgres|s3|googleDrive/i);
   expect(n.credentials).toBeUndefined();
   if(n.parameters?.url)expect(n.parameters.url).toBe('https://rx-fingertip.lovable.app/api/vital-daily');
  }
 }
});
