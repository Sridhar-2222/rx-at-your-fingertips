import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLang } from '@/lib/i18n';
import { Loading, LoadFailed } from '@/components/net-status';
import { vitalUi as ui, vitalSourceUi } from '@/lib/vital-content';
import { estimatePulse, healthBridge, temperatureC, validReading, vitalDay, type VitalReading } from '@/lib/vital-check';
import { deleteVitalData, loadVitalPreferences, loadVitalReport, saveVitalPreferences, saveVitalReading, type VitalPreferences } from '@/lib/vital-api';

const button = 'min-h-12 rounded-xl border-2 border-primary px-4 py-2 font-semibold text-primary disabled:opacity-50';
const input = 'min-h-12 w-full rounded-lg border-2 border-input bg-background px-3';
export function VitalCheck({userId}: {userId:string}) {
 const {t}=useLang();
 const [open,setOpen]=useState(false);
 return <section id="vital-check" className="rounded-2xl border-2 bg-card p-4"><details onToggle={e=>setOpen(e.currentTarget.open)}><summary className="min-h-12 cursor-pointer py-3 text-xl font-bold text-primary">{t(ui.title)}</summary>{open && <VitalPanel key={userId} userId={userId}/>}</details></section>;
}
function VitalPanel({userId}: {userId:string}) {
 const {t}=useLang(),qc=useQueryClient();
 const active=useRef(true), generation=useRef(0), cleanup=useRef<()=>void>(()=>{}), video=useRef<HTMLVideoElement>(null);
 const [agreed,setAgreed]=useState(false),[cameraConsent,setCameraConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [available,setAvailable]=useState(false),[day,setDay]=useState(vitalDay),[temp,setTemp]=useState(''),[unit,setUnit]=useState<'C'|'F'>('C');
 const [workflow,setWorkflow]=useState(false),[whatsapp,setWhatsapp]=useState(false);
 const [mode,setMode]=useState<'camera'|'breathing'|null>(null),[seconds,setSeconds]=useState(0),[breaths,setBreaths]=useState(0);
 const taps=useRef(0),tapTime=useRef(0);
 const [candidate,setCandidate]=useState<{id:string; reading:Omit<VitalReading,'id'>}|null>(null);
 const prefs=useQuery({queryKey:['vital-prefs',userId],queryFn:()=>loadVitalPreferences(userId)});
 const report=useQuery({queryKey:['vital-report',userId,day],queryFn:()=>loadVitalReport(userId,day)});
 useEffect(()=>{if(prefs.data){setWorkflow(prefs.data.share_workflow);setWhatsapp(prefs.data.whatsapp_daily);}},[prefs.data]);
 useEffect(()=>{
  active.current=true;
  healthBridge()?.available().then(r=>{if(active.current)setAvailable(r.available);}).catch(()=>{});
  const hide=()=>{if(document.hidden){generation.current++;cleanup.current();setMode(null);setCandidate(null);setBusy(false);}};
  document.addEventListener('visibilitychange',hide);
  return ()=>{active.current=false;generation.current++;cleanup.current();document.removeEventListener('visibilitychange',hide);};
 },[]);
 const stop=()=>{generation.current++;cleanup.current();cleanup.current=()=>{};setMode(null);setBusy(false);};
 async function action(fn:()=>Promise<void>){setBusy(true);setMessage('');try{await fn();if(active.current){setMessage(t(ui.saved));await qc.invalidateQueries({queryKey:['vital-prefs',userId]});await qc.invalidateQueries({queryKey:['vital-report',userId]});}}catch{if(active.current)setMessage(t(ui.failed));}finally{if(active.current)setBusy(false);}}
 const setPrefs=(p:VitalPreferences)=>saveVitalPreferences(userId,p);
 async function persist(r:Omit<VitalReading,'id'>,id:string){if(!active.current||!validReading(r))throw Error('invalid');await saveVitalReading(userId,r,id);}
 async function startCamera(){
  if(!cameraConsent||!prefs.data?.enabled)return;
  stop();const ticket=++generation.current;setBusy(true);setMessage('');setMode('camera');setSeconds(30);setCandidate(null);
  let stream:MediaStream|undefined;
  try{
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:320},height:{ideal:240}},audio:false});
   if(!active.current||ticket!==generation.current){stream.getTracks().forEach(x=>x.stop());return;}
   const v=video.current;if(!v)throw Error('video');v.srcObject=stream;await v.play();
   if(!active.current||ticket!==generation.current){stream.getTracks().forEach(x=>x.stop());return;}
   const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('canvas');
   const samples:{t:number;red:number}[]=[],start=performance.now();let frame=0;
   const finish=()=>{cancelAnimationFrame(frame);stream?.getTracks().forEach(x=>x.stop());v.srcObject=null;samples.length=0;};
   cleanup.current=finish;
   const tick=()=>{
    if(ticket!==generation.current||!active.current)return;
    try {
    const now=performance.now(),elapsed=now-start;setSeconds(Math.max(0,Math.ceil((30000-elapsed)/1000)));
    ctx.drawImage(v,0,0,32,32);const data=ctx.getImageData(0,0,32,32).data;let red=0;for(let i=0;i<data.length;i+=4)red+=data[i]!;
    samples.push({t:now,red:red/1024});
    if(elapsed>=30000){const value=estimatePulse(samples);finish();cleanup.current=()=>{};setMode(null);setBusy(false);if(value===null)setMessage(t(ui.poor));else setCandidate({id:crypto.randomUUID(),reading:{metric:'pulse',value,method:'estimated',source:'camera',unit:'bpm',observed_at:new Date().toISOString()}});return;}
    frame=requestAnimationFrame(tick);
    } catch { finish(); cleanup.current=()=>{}; setMode(null); setBusy(false); setMessage(t(ui.poor)); }
   };frame=requestAnimationFrame(tick);
  }catch{stream?.getTracks().forEach(x=>x.stop());if(active.current&&ticket===generation.current){stop();setMessage(t(ui.poor));}}
 }
 function startBreathing(){
  stop();setCandidate(null);setMessage('');taps.current=0;tapTime.current=0;setBreaths(0);setSeconds(60);setMode('breathing');setBusy(true);
  const ticket=++generation.current,start=performance.now();
  const timer=window.setInterval(()=>{
   const elapsed=performance.now()-start;setSeconds(Math.max(0,Math.ceil((60000-elapsed)/1000)));
   if(elapsed>=60000){window.clearInterval(timer);if(!active.current||ticket!==generation.current)return;cleanup.current=()=>{};setMode(null);setBusy(false);
    // Backgrounded or severely throttled timers do not produce a result.
    if(elapsed>62000||taps.current<1||taps.current>80){setMessage(t(ui.failed));return;}
    setCandidate({id:crypto.randomUUID(),reading:{metric:'breathing',value:Math.round(taps.current*60000/elapsed),method:'estimated',source:'breath_taps',unit:'breaths/min',observed_at:new Date().toISOString()}});
   }
  },200);cleanup.current=()=>window.clearInterval(timer);
 }
 if(prefs.isPending)return <Loading/>;
 if(prefs.error)return <LoadFailed onRetry={()=>prefs.refetch()}/>;
 const enabled=prefs.data.enabled;
 return <div className="space-y-5 py-3">
  <p>{t(ui.intro)}</p><p className="rounded-xl bg-secondary p-3 text-sm">{t(ui.limits)}</p>
  {!enabled&&<div className="space-y-3"><label className="flex gap-3"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)} className="mt-1 h-6 w-6 shrink-0"/>{t(ui.consent)}</label><button className={button} disabled={!agreed||busy} onClick={()=>action(()=>setPrefs({enabled:true,share_workflow:false,whatsapp_daily:false}))}>{t(ui.enable)}</button></div>}
  {enabled&&<>
   <div className="space-y-2"><h3 className="font-bold">{t(ui.steps)}</h3>{!available?<p className="text-sm">{t(ui.native)}</p>:<><button className={button} disabled={busy} onClick={()=>action(async()=>{const bridge=healthBridge();if(!bridge)throw Error('unavailable');const ticket=generation.current;await bridge.requestSteps();if(!active.current||ticket!==generation.current)return;const r=await bridge.todaySteps();if(!active.current||ticket!==generation.current)return;await persist({metric:'steps',value:r.value,unit:'steps',method:'measured',source:r.source,observed_at:r.observedAt},crypto.randomUUID());})}>{t(ui.connect)}</button><button className={button} disabled={busy} onClick={()=>action(async()=>{await healthBridge()?.disconnect();setAvailable(false);})}>{t(ui.disconnect)}</button></>}</div>
   <form className="space-y-2 border-t pt-4" onSubmit={e=>{e.preventDefault();const reading:Omit<VitalReading,'id'>={metric:'temperature',value:Math.round(temperatureC(Number(temp),unit)*100)/100,unit:'C',method:'manual',source:'thermometer_entry',observed_at:new Date().toISOString()};if(!temp.trim()||!validReading(reading)){setMessage(t(ui.failed));return;}setCandidate({id:crypto.randomUUID(),reading});}}>
    <label className="block font-bold">{t(ui.temperature)}<input type="number" step="0.1" min={unit==='C'?30:86} max={unit==='C'?45:113} required value={temp} onChange={e=>setTemp(e.target.value)} className={input}/></label>
    <select aria-label="°C / °F" value={unit} onChange={e=>setUnit(e.target.value as 'C'|'F')} className={input}><option value="C">°C</option><option value="F">°F</option></select><button className={button} disabled={busy}>{t(ui.save)}</button>
   </form>
   <details className="border-t pt-3"><summary className="min-h-12 cursor-pointer font-bold">{t(ui.breathing)}</summary><p className="py-3">{t(ui.breathHelp)}</p><button className={button} disabled={busy} onClick={startBreathing}>{t(ui.startBreath)}</button>{mode==='breathing'&&<button className={`${button} mt-3 w-full`} onClick={()=>{const now=performance.now();if(now-tapTime.current<500)return;tapTime.current=now;taps.current++;setBreaths(taps.current);}}>{t(ui.tap)} · {breaths}</button>}</details>
   <details className="border-t pt-3"><summary className="min-h-12 cursor-pointer font-bold">{t(ui.pulse)}</summary><p className="py-3">{t(ui.cameraHelp)}</p><label className="flex gap-3 py-3"><input className="h-6 w-6 shrink-0" type="checkbox" checked={cameraConsent} onChange={e=>{setCameraConsent(e.target.checked);if(!e.target.checked)stop();}}/>{t(ui.cameraConsent)}</label><button className={button} disabled={busy||!cameraConsent} onClick={startCamera}>{t(ui.startCamera)}</button></details>
   <video ref={video} muted playsInline aria-hidden className={mode==='camera'?'h-24 w-32 rounded-lg':'hidden'}/>
   {mode&&<div role="status" className="flex items-center gap-4"><span>{seconds}s</span><button className={button} onClick={stop}>{t(ui.stop)}</button></div>}
   {candidate&&<div className="space-y-2 rounded-xl border-2 p-3"><p>{t(ui[candidate.reading.metric])}: <strong>{candidate.reading.value} {candidate.reading.unit}</strong> · {t(ui[candidate.reading.method])}</p><button className={button} disabled={busy} onClick={()=>action(async()=>{await persist(candidate.reading,candidate.id);if(active.current){setCandidate(null);setTemp('');}})}>{t(ui.save)}</button></div>}
  </>}
  <div className="space-y-3 border-t pt-4"><h3 className="text-lg font-bold">{t(ui.report)}</h3><label className="block">{t(ui.date)}<input className={input} type="date" max={vitalDay()} value={day} onChange={e=>{if(e.target.value)setDay(e.target.value);}}/></label>
   {report.isPending?<Loading/>:report.error?<LoadFailed onRetry={()=>report.refetch()}/>:<>{report.data?.length===0&&<p>{t(ui.empty)}</p>}<ul className="space-y-3">{report.data?.map(r=><li key={`${r.metric}-${r.source}-${r.method}`} className="rounded-xl bg-secondary p-3"><b>{t(ui[r.metric])}</b><p>{r.latest} {r.unit} · {t(ui[r.method])}</p><p className="text-sm">{t(vitalSourceUi[r.source])} · {r.minimum}–{r.maximum} {r.unit} · n={r.reading_count}</p></li>)}</ul>{!!report.data?.length&&<button className={button} onClick={()=>{const blob=new Blob([JSON.stringify({date:day,timeZone:'Asia/Kolkata',readings:report.data},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`fingertip-vital-${day}.json`;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}}>{t(ui.download)}</button>}</>}
  </div>
  <details className="border-t pt-3"><summary className="min-h-12 cursor-pointer font-bold">{t(ui.privacy)}</summary><div className="space-y-4 py-3"><p className="text-sm">{t(ui.consent)}</p><label className="flex gap-3"><input className="mt-1 h-6 w-6 shrink-0" type="checkbox" disabled={!enabled||busy} checked={workflow} onChange={e=>setWorkflow(e.target.checked)}/>{t(ui.sheets)}</label><label className="flex gap-3"><input className="mt-1 h-6 w-6 shrink-0" type="checkbox" disabled={!enabled||busy} checked={whatsapp} onChange={e=>setWhatsapp(e.target.checked)}/>{t(ui.whatsapp)}</label><p className="text-sm">{t(ui.workflow)}</p><button className={button} disabled={!enabled||busy} onClick={()=>action(()=>setPrefs({enabled:true,share_workflow:workflow,whatsapp_daily:whatsapp}))}>{t(ui.savePrefs)}</button><button className={button} disabled={!enabled||busy} onClick={()=>{stop();setCandidate(null);action(async()=>{await setPrefs({enabled:false,share_workflow:false,whatsapp_daily:false});await healthBridge()?.disconnect();});}}>{t(ui.withdraw)}</button><button className={`${button} text-destructive`} disabled={busy} onClick={()=>{if(window.confirm(t(ui.confirmDelete))){stop();setCandidate(null);action(async()=>{await deleteVitalData(userId);await healthBridge()?.disconnect();});}}}>{t(ui.delete)}</button></div></details>
  {message&&<p role="status" aria-live="polite">{message}</p>}
 </div>;
}
