import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { formatSleep, pendingSleepStart, sleepMinutes, sleepStartKey, SLEEP_MAX_AGE } from '@/lib/vital-sleep';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLang } from '@/lib/i18n';
import { Loading, LoadFailed } from '@/components/net-status';
import { vitalUi as ui, vitalSourceUi } from '@/lib/vital-content';
import { estimatePulse, healthBridge, temperatureC, validReading, vitalDay, type VitalReading } from '@/lib/vital-check';
import { deleteVitalData, loadVitalPreferences, loadVitalReport, saveVitalPreferences, saveVitalReading, type VitalPreferences } from '@/lib/vital-api';
import { toRows, type Candidate as DisplayCandidate, type DisplayUnit, type Instrument } from '@/lib/device-display';
import { canvasBlob, clampCrop, cropDisplay, decodeDisplay, readDeviceDisplay, WHOLE_CROP, type CropRect, type DisplayOcrResult } from '@/lib/device-ocr';

const button = 'min-h-12 rounded-xl border-2 border-primary px-4 py-2 font-semibold text-primary disabled:opacity-50';
const input = 'min-h-12 w-full rounded-lg border-2 border-input bg-background px-3';
export function VitalCheck({userId}: {userId:string}) {
 const {t}=useLang();
 const [open,setOpen]=useState(false);
 return <section id="vital-check" className="rounded-2xl border-2 bg-card p-4"><details onToggle={e=>setOpen(e.currentTarget.open)}><summary className="min-h-12 cursor-pointer py-3 text-xl font-bold text-primary">{t(ui.title)}</summary>{open && <VitalPanel key={userId} userId={userId}/>}</details></section>;
}
function VitalPanel({userId}: {userId:string}) {
 const {t,lang}=useLang(),qc=useQueryClient();
 const active=useRef(true), generation=useRef(0), cleanup=useRef<()=>void>(()=>{}), video=useRef<HTMLVideoElement>(null);
 const sleepClear=useRef<()=>void>(()=>{});
 const scanCleanup=useRef<()=>void>(()=>{}), enabledRef=useRef(false);
 const [agreed,setAgreed]=useState(false),[cameraConsent,setCameraConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [available,setAvailable]=useState(false),[day,setDay]=useState(vitalDay),[temp,setTemp]=useState(''),[unit,setUnit]=useState<'C'|'F'>('C');
 const [workflow,setWorkflow]=useState(false),[whatsapp,setWhatsapp]=useState(false);
 const [mode,setMode]=useState<'camera'|'breathing'|null>(null),[seconds,setSeconds]=useState(0),[breaths,setBreaths]=useState(0);
 const taps=useRef(0),tapTime=useRef(0);
 const [candidate,setCandidate]=useState<{id:string; reading:Omit<VitalReading,'id'>}|null>(null);
 const prefs=useQuery({queryKey:['vital-prefs',userId],queryFn:()=>loadVitalPreferences(userId)});
 enabledRef.current=!!prefs.data?.enabled;
 const report=useQuery({queryKey:['vital-report',userId,day],queryFn:()=>loadVitalReport(userId,day)});
 useEffect(()=>{if(prefs.data){setWorkflow(prefs.data.share_workflow);setWhatsapp(prefs.data.whatsapp_daily);}},[prefs.data]);
 useEffect(()=>{
  active.current=true;
  healthBridge()?.available().then(r=>{if(active.current)setAvailable(r.available);}).catch(()=>{});
  const hide=()=>{if(document.hidden){generation.current++;cleanup.current();scanCleanup.current();setMode(null);setCandidate(null);setBusy(false);}};
  document.addEventListener('visibilitychange',hide);
  return ()=>{active.current=false;generation.current++;cleanup.current();scanCleanup.current();document.removeEventListener('visibilitychange',hide);};
 },[]);
 const stop=()=>{generation.current++;cleanup.current();scanCleanup.current();cleanup.current=()=>{};setMode(null);setBusy(false);};
 async function action(fn:()=>Promise<void>){setBusy(true);setMessage('');try{await fn();if(active.current){setMessage(t(ui.saved));await qc.invalidateQueries({queryKey:['vital-prefs',userId]});await qc.invalidateQueries({queryKey:['vital-report',userId]});}}catch{if(active.current)setMessage(t(ui.failed));}finally{if(active.current)setBusy(false);}}
 const setPrefs=(p:VitalPreferences)=>saveVitalPreferences(userId,p);
 async function persist(r:Omit<VitalReading,'id'>,id:string,ticket?:number){if(!active.current||!validReading(r)||(ticket!==undefined&&(!enabledRef.current||document.hidden||ticket!==generation.current)))throw Error('invalid');await saveVitalReading(userId,r,id);}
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
   <SleepDiary userId={userId} active={active} generation={generation} clearRef={sleepClear} blocked={busy} stopOthers={stop} persist={persist} onSaved={async()=>{setMessage(t(ui.saved));await qc.invalidateQueries({queryKey:['vital-report',userId]});}}/>
  </>}
  <div className="space-y-3 border-t pt-4"><h3 className="text-lg font-bold">{t(ui.report)}</h3><label className="block">{t(ui.date)}<input className={input} type="date" max={vitalDay()} value={day} onChange={e=>{if(e.target.value)setDay(e.target.value);}}/></label>
   {report.isPending?<Loading/>:report.error?<LoadFailed onRetry={()=>report.refetch()}/>:<>{report.data?.length===0&&<p>{t(ui.empty)}</p>}<ul className="space-y-3">{report.data?.map(r=><li key={`${r.metric}-${r.source}-${r.method}-${r.channel ?? ''}-${r.review_status ?? ''}`} className="rounded-xl bg-secondary p-3"><b>{t(r.channel==='photo_ocr'&&r.metric==='pulse'?ui.devicePulse:r.channel==='photo_ocr'&&r.metric==='temperature'?ui.thermometer:ui[r.metric])}</b><p>{r.metric==='sleep'?formatSleep(r.latest,lang):`${r.latest}${r.metric==='bp'?`/${r.latest_secondary ?? '—'}`:''} ${r.unit}`} · {t(r.channel==='photo_ocr'?ui.photoConfirmed:ui[r.method])}</p><p className="text-sm">{t(vitalSourceUi[r.source])} · {r.metric!=='bp'&&r.metric!=='sleep'&&<>{r.minimum}–{r.maximum} {r.unit} · </>}{(r.metric!=='sleep'||r.reading_count>1)&&<>n={r.reading_count}</>}</p>{r.last_observed_at&&Number.isFinite(Date.parse(r.last_observed_at))&&<p className="text-sm">{new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(r.last_observed_at))} IST</p>}</li>)}</ul>{!!report.data?.length&&<button className={button} onClick={()=>{const blob=new Blob([JSON.stringify({date:day,timeZone:'Asia/Kolkata',readings:report.data},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`fingertip-vital-${day}.json`;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}}>{t(ui.download)}</button>}</>}
  </div>
  {enabled&&<>
   <details className="space-y-3 border-t pt-3"><summary className="min-h-12 cursor-pointer font-bold">{t(ui.otherWays)}</summary>
   <DeviceDisplayScan active={active} generation={generation} scanCleanup={scanCleanup} blocked={busy} stopOthers={stop} persist={persist} onSaved={async()=>{setMessage(t(ui.saved));await qc.invalidateQueries({queryKey:['vital-report',userId]});}}/>
   <form className="space-y-2 border-t pt-4" onSubmit={e=>{e.preventDefault();const reading:Omit<VitalReading,'id'>={metric:'temperature',value:Math.round(temperatureC(Number(temp),unit)*100)/100,unit:'C',method:'manual',source:'thermometer_entry',observed_at:new Date().toISOString()};if(!temp.trim()||!validReading(reading)){setMessage(t(ui.failed));return;}setCandidate({id:crypto.randomUUID(),reading});}}>
    <label className="block font-bold">{t(ui.temperature)}<input type="number" step="0.1" min={unit==='C'?30:86} max={unit==='C'?45:113} required value={temp} onChange={e=>setTemp(e.target.value)} className={input}/></label>
    <select aria-label="°C / °F" value={unit} onChange={e=>setUnit(e.target.value as 'C'|'F')} className={input}><option value="C">°C</option><option value="F">°F</option></select><button className={button} disabled={busy}>{t(ui.save)}</button>
   </form>
   <details className="border-t pt-3"><summary className="min-h-12 cursor-pointer font-bold">{t(ui.breathing)}</summary><p className="py-3">{t(ui.breathHelp)}</p><button className={button} disabled={busy} onClick={startBreathing}>{t(ui.startBreath)}</button>{mode==='breathing'&&<button className={`${button} mt-3 w-full`} onClick={()=>{const now=performance.now();if(now-tapTime.current<500)return;tapTime.current=now;taps.current++;setBreaths(taps.current);}}>{t(ui.tap)} · {breaths}</button>}</details>
   <details className="border-t pt-3"><summary className="min-h-12 cursor-pointer font-bold">{t(ui.pulse)}</summary><p className="py-3">{t(ui.cameraHelp)}</p><label className="flex gap-3 py-3"><input className="h-6 w-6 shrink-0" type="checkbox" checked={cameraConsent} onChange={e=>{setCameraConsent(e.target.checked);if(!e.target.checked)stop();}}/>{t(ui.cameraConsent)}</label><button className={button} disabled={busy||!cameraConsent} onClick={startCamera}>{t(ui.startCamera)}</button></details>
   <video ref={video} muted playsInline aria-hidden className={mode==='camera'?'h-24 w-32 rounded-lg':'hidden'}/>
   {mode&&<div role="status" className="flex items-center gap-4"><span>{seconds}s</span><button className={button} onClick={stop}>{t(ui.stop)}</button></div>}
   {candidate&&<div className="space-y-2 rounded-xl border-2 p-3"><p>{t(ui[candidate.reading.metric])}: <strong>{candidate.reading.value} {candidate.reading.unit}</strong> · {t(ui[candidate.reading.method])}</p><button className={button} disabled={busy} onClick={()=>action(async()=>{await persist(candidate.reading,candidate.id);if(active.current){setCandidate(null);setTemp('');}})}>{t(ui.save)}</button></div>}
   </details>
  </>}
  <details className="border-t pt-3"><summary className="min-h-12 cursor-pointer font-bold">{t(ui.privacy)}</summary><div className="space-y-4 py-3"><p className="text-sm">{t(ui.consent)}</p><label className="flex gap-3"><input className="mt-1 h-6 w-6 shrink-0" type="checkbox" disabled={!enabled||busy} checked={workflow} onChange={e=>setWorkflow(e.target.checked)}/>{t(ui.sheets)}</label><label className="flex gap-3"><input className="mt-1 h-6 w-6 shrink-0" type="checkbox" disabled={!enabled||busy} checked={whatsapp} onChange={e=>setWhatsapp(e.target.checked)}/>{t(ui.whatsapp)}</label><p className="text-sm">{t(ui.workflow)}</p><button className={button} disabled={!enabled||busy} onClick={()=>action(()=>setPrefs({enabled:true,share_workflow:workflow,whatsapp_daily:whatsapp}))}>{t(ui.savePrefs)}</button><button className={button} disabled={!enabled||busy} onClick={()=>{sleepClear.current();stop();setCandidate(null);action(async()=>{await setPrefs({enabled:false,share_workflow:false,whatsapp_daily:false});await healthBridge()?.disconnect();});}}>{t(ui.withdraw)}</button><button className={`${button} text-destructive`} disabled={busy} onClick={()=>{if(window.confirm(t(ui.confirmDelete))){sleepClear.current();stop();setCandidate(null);action(async()=>{await deleteVitalData(userId);await healthBridge()?.disconnect();});}}}>{t(ui.delete)}</button></div></details>
  {message&&<p role="status" aria-live="polite">{message}</p>}
 </div>;
}

const localTime = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}T${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
function SleepDiary({userId,active,generation,clearRef,blocked,stopOthers,persist,onSaved}: {
 userId:string; active:MutableRefObject<boolean>; generation:MutableRefObject<number>; clearRef:MutableRefObject<()=>void>; blocked:boolean; stopOthers:()=>void;
 persist:(r:Omit<VitalReading,'id'>,id:string,ticket?:number)=>Promise<void>; onSaved:()=>Promise<void>;
}) {
 const {t,lang}=useLang();
 const [start,setStart]=useState<string|null>(null),[review,setReview]=useState(false),[bed,setBed]=useState(''),[wake,setWake]=useState('');
 const [attempt,setAttempt]=useState<{signature:string;id:string}|null>(null),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const mounted=useRef(true),savingRef=useRef(false);
 const key=sleepStartKey(userId);
 const current=(ticket:number)=>mounted.current&&active.current&&!document.hidden&&ticket===generation.current;
 function clear(){generation.current++;setStart(null);setReview(false);setAttempt(null);setBed('');setWake('');savingRef.current=false;setSaving(false);setError('');try{window.localStorage.removeItem(key);}catch{setError(t(ui.sleepClearFailed));}}
 useEffect(()=>{
  mounted.current=true;clearRef.current=clear;
  try{const stored=window.localStorage.getItem(key),valid=pendingSleepStart(stored);setStart(valid);if(stored&&!valid)window.localStorage.removeItem(key);}catch{setError(t(ui.sleepStorage));}
  const hide=()=>{if(document.hidden){savingRef.current=false;setSaving(false);}else setStart(value=>pendingSleepStart(value));};
  document.addEventListener('visibilitychange',hide);
  return()=>{mounted.current=false;clearRef.current=()=>{};document.removeEventListener('visibilitychange',hide);};
 },[userId]);
 const problems={wake_before_bed:ui.sleepBefore,too_short:ui.sleepShort,too_long:ui.sleepLong,wake_in_future:ui.sleepFuture,too_old:ui.sleepOld};
 function duration(){try{return {minutes:sleepMinutes(new Date(bed),new Date(wake)),issue:''};}catch(e){const code=e instanceof Error?e.message:'';return {minutes:null,issue:t(problems[code as keyof typeof problems]??ui.sleepBefore)};}}
 const result=duration();
 function begin(){if(blocked||savingRef.current)return;stopOthers();const timestamp=new Date().toISOString();setStart(timestamp);setError('');try{window.localStorage.setItem(key,timestamp);}catch{setError(t(ui.sleepStorage));}}
 function edit(){if(blocked||savingRef.current)return;stopOthers();const end=new Date(),valid=pendingSleepStart(start);setBed(localTime(valid?new Date(valid):new Date(end.getTime()-8*60*60_000)));setWake(localTime(end));setReview(true);setAttempt(null);setError('');}
 function change(set:(value:string)=>void,value:string){generation.current++;set(value);setAttempt(null);setError('');}
 async function save(){
  if(savingRef.current||blocked)return;
  let minutes:number;const observed=new Date(wake);
  try{minutes=sleepMinutes(new Date(bed),observed);}catch{return;}
  const reading:Omit<VitalReading,'id'>={metric:'sleep',value:minutes,method:'manual',source:'sleep_log',unit:'min',origin:'manual',channel:'typed',observed_at:observed.toISOString()};
  if(!validReading(reading))return;
  const ticket=generation.current;if(!current(ticket))return;
  const signature=JSON.stringify(reading),next=attempt?.signature===signature?attempt:{signature,id:crypto.randomUUID()};setAttempt(next);savingRef.current=true;setSaving(true);setError('');
  try{await persist(reading,next.id,ticket);if(!current(ticket))return;clear();await onSaved();}
  catch{if(current(ticket))setError(t(ui.failed));}
  finally{if(current(ticket)){savingRef.current=false;setSaving(false);}}
 }
 return <section className="space-y-3 border-t pt-4" aria-label={t(ui.sleep)}>
  <h3 className="font-bold">{t(ui.sleep)}</h3><p className="text-sm">{t(ui.sleepNote)}</p>
  {!review&&(start?<><p>{t(ui.sleepSince)} {new Intl.DateTimeFormat(lang==='te'?'te-IN':'en-GB',{hour:'2-digit',minute:'2-digit'}).format(new Date(start))}</p><div className="flex flex-wrap gap-3"><Button variant="outline" className={button} disabled={blocked} onClick={edit}>{t(ui.sleepWake)}</Button><Button variant="outline" className={button} disabled={blocked} onClick={clear}>{t(ui.sleepCancel)}</Button></div></>:<div className="flex flex-wrap gap-3"><Button variant="outline" className={`${button} h-auto whitespace-normal`} disabled={blocked} onClick={begin}>{t(ui.sleepStart)}</Button><Button variant="link" className="min-h-12 h-auto whitespace-normal text-start" disabled={blocked} onClick={edit}>{t(ui.sleepAdd)}</Button></div>)}
  {review&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();void save();}}>
   <label className="block min-w-0 space-y-1">{t(ui.bedtime)}<input type="datetime-local" required className={`${input} min-w-0`} value={bed} disabled={saving} onChange={e=>change(setBed,e.target.value)}/></label>
   <label className="block min-w-0 space-y-1">{t(ui.wakeTime)}<input type="datetime-local" required className={`${input} min-w-0`} min={localTime(new Date(Date.now()-SLEEP_MAX_AGE))} max={localTime(new Date())} value={wake} disabled={saving} onChange={e=>change(setWake,e.target.value)}/></label>
   <p role="status">{result.minutes===null?result.issue:formatSleep(result.minutes,lang)}</p>
   <div className="flex flex-wrap gap-3"><Button variant="outline" className={button} disabled={result.minutes===null||saving||blocked} type="submit">{t(ui.save)}</Button><Button variant="outline" className={button} type="button" onClick={clear}>{t(ui.sleepCancel)}</Button></div>{saving&&<Loading/>}
  </form>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}
function DeviceDisplayScan({active,generation,scanCleanup,blocked,stopOthers,persist,onSaved}: {
 active: MutableRefObject<boolean>; generation: MutableRefObject<number>; scanCleanup: MutableRefObject<()=>void>;
 blocked: boolean; stopOthers: ()=>void;
 persist: (r:Omit<VitalReading,'id'>,id:string,ticket?:number)=>Promise<void>; onSaved:()=>Promise<void>;
}) {
 const {t}=useLang();
 const [instrument,setInstrument]=useState<Instrument|null>(null),[stage,setStage]=useState<'choose'|'photo'|'crop'|'reading'|'review'>('choose');
 const [preview,setPreview]=useState(''),[crop,setCrop]=useState<CropRect>(WHOLE_CROP),[result,setResult]=useState<DisplayOcrResult|null>(null);
 const [primary,setPrimary]=useState(''),[secondary,setSecondary]=useState(''),[pulse,setPulse]=useState(''),[chosenUnit,setChosenUnit]=useState<DisplayUnit|undefined>();
 const [observed,setObserved]=useState(()=>localTime(new Date())),[confirmed,setConfirmed]=useState(false),[error,setError]=useState(''),[saving,setSaving]=useState(false);
 const source=useRef<HTMLCanvasElement|null>(null),cropped=useRef<HTMLCanvasElement|null>(null),url=useRef(''),controller=useRef<AbortController|null>(null),mounted=useRef(true);
 const cameraInput=useRef<HTMLInputElement>(null),galleryInput=useRef<HTMLInputElement>(null),cropBox=useRef<HTMLDivElement>(null);
 const attempts=useRef<{signature:string; rows:Omit<VitalReading,'id'>[]; ids:string[]}|null>(null);
 const savingRef=useRef(false);
 const drag=useRef<{startX:number;startY:number;crop:CropRect;resize:boolean}|null>(null);
 function release(){controller.current?.abort();controller.current=null;if(source.current){source.current.width=source.current.height=0;source.current=null;}if(cropped.current){cropped.current.width=cropped.current.height=0;cropped.current=null;}if(url.current)URL.revokeObjectURL(url.current);url.current='';attempts.current=null;drag.current=null;savingRef.current=false;}
 function reset(update=true){release();if(update&&mounted.current){setPreview('');setResult(null);setConfirmed(false);setChosenUnit(undefined);setError('');setSaving(false);setStage('choose');setInstrument(null);setPrimary('');setSecondary('');setPulse('');}}
 useEffect(()=>{mounted.current=true;scanCleanup.current=()=>reset();return()=>{mounted.current=false;release();scanCleanup.current=()=>{};};},[]);
 useEffect(()=>{const inputs=[cameraInput.current,galleryInput.current];const cancel=()=>setError(t(ui.cancelledPhoto));for(const el of inputs)el?.addEventListener('cancel',cancel);return()=>{for(const el of inputs)el?.removeEventListener('cancel',cancel);};},[stage,t]);
 const current=(ticket:number)=>active.current&&mounted.current&&!document.hidden&&ticket===generation.current;
 function retake(){const i=instrument;generation.current++;reset();setInstrument(i);setStage(i?'photo':'choose');}
 function back(){generation.current++;reset();}
 async function showCanvas(canvas:HTMLCanvasElement,ticket:number){const blob=await canvasBlob(canvas);if(!current(ticket))return false;if(url.current)URL.revokeObjectURL(url.current);url.current=URL.createObjectURL(blob);setPreview(url.current);return true;}
 async function pick(file:File|undefined){
  if(!file){setError(t(ui.cancelledPhoto));return;}
  generation.current++;release();setPreview('');setResult(null);setConfirmed(false);setError('');setStage('photo');
  const ticket=generation.current,abort=new AbortController();controller.current=abort;
  try{const image=await decodeDisplay(file,abort.signal);if(!current(ticket)){image.width=image.height=0;return;}source.current=image;if(await showCanvas(image,ticket)){setCrop(WHOLE_CROP);setStage('crop');}}
  catch(e){if(current(ticket)){setError(t(e instanceof Error&&e.message==='file_invalid'?ui.fileError:ui.imageError));setStage('photo');}}
 }
 async function read(){
  const image=source.current,i=instrument;if(!image||!i)return;
  const ticket=++generation.current;controller.current?.abort();controller.current=new AbortController();setStage('reading');setError('');setConfirmed(false);
  try{
   const canvas=cropDisplay(image,crop);cropped.current=canvas;
   if(!await showCanvas(canvas,ticket))return;
   image.width=image.height=0;source.current=null;
   const r=await readDeviceDisplay(canvas,i,controller.current.signal);if(!current(ticket))return;
   setResult(r);setStage('review');const c=r.candidate;
   if(c){setPrimary(String(c.primary));setSecondary(c.secondary===undefined?'':String(c.secondary));setPulse(c.pulse===undefined?'':String(c.pulse));setChosenUnit(undefined);setObserved(localTime(new Date()));}
   else setError(reason(r.issues));
  }catch{if(current(ticket)){setStage('review');setError(t(ui.imageError));}}
 }
 function reason(issues:string[]){return t(issues.includes('image_unclear')?ui.imageError:issues.includes('decimal_point_not_seen')?ui.decimalError:issues.includes('ambiguous_multiple_values')?ui.multipleError:issues.includes('ambiguous_unit')||issues.includes('unit_not_visible')?ui.unitError:issues.includes('implausible')?ui.rangeError:ui.imageError);}
 function edited():DisplayCandidate|null{
  const c=result?.candidate;if(!c||!primary.trim()||!Number.isFinite(Number(primary)))return null;
  if(c.instrument==='bp'&&(!secondary.trim()||!Number.isFinite(Number(secondary))))return null;
  if(pulse.trim()&&(!Number.isFinite(Number(pulse))||Number(pulse)<30||Number(pulse)>250))return null;
  const {pulse:ignored,...rest}=c;
  return {...rest,primary:Number(primary),...(c.instrument==='bp'?{secondary:Number(secondary)}:{}),...(pulse.trim()?{pulse:Number(pulse)}:{})};
 }
 function readyRows():Omit<VitalReading,'id'>[]|null{
  const c=edited();if(!c||!confirmed)return null;
  const when=new Date(observed);if(!Number.isFinite(when.getTime())||when.getTime()>Date.now()||when.getTime()<Date.now()-2*86_400_000)return null;
  try{
   const rows=toRows(c,{...(chosenUnit?{unit:chosenUnit}:{}),confirmed:true,observedAt:when}).map((r):Omit<VitalReading,'id'>=>{
    const source=r.source;if(source!=='thermometer_display'&&source!=='oximeter_display'&&source!=='bp_monitor_display'&&source!=='glucometer_display')throw Error('invalid');
    return {...r,source};
   });return rows.every(validReading)?rows:null;
  }catch{return null;}
 }
 const rows=readyRows();
 async function save(){
  if(savingRef.current||blocked)return;const data=readyRows();if(!data)return;
  const ticket=generation.current;if(!current(ticket))return;
  const signature=JSON.stringify(data);
  if(attempts.current?.signature!==signature)attempts.current={signature,rows:data,ids:data.map(()=>crypto.randomUUID())};
  const attempt=attempts.current;savingRef.current=true;setSaving(true);setError('');
  try{for(let i=0;i<attempt.rows.length;i++){if(!current(ticket))return;const r=attempt.rows[i],id=attempt.ids[i];if(!r||!id)throw Error('invalid');await persist(r,id,ticket);if(!current(ticket))return;}
   reset();await onSaved();
  }catch{if(current(ticket))setError(t(ui.failed));}finally{if(current(ticket)){savingRef.current=false;setSaving(false);}}
 }
 function pointerStart(e:PointerEvent<HTMLElement>,resize:boolean){const bounds=cropBox.current?.getBoundingClientRect();if(!bounds)return;e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);drag.current={startX:e.clientX/bounds.width,startY:e.clientY/bounds.height,crop,resize};}
 function pointerMove(e:PointerEvent<HTMLElement>){const d=drag.current,bounds=cropBox.current?.getBoundingClientRect();if(!d||!bounds)return;const dx=e.clientX/bounds.width-d.startX,dy=e.clientY/bounds.height-d.startY;setCrop(clampCrop(d.resize?{...d.crop,width:d.crop.width+dx,height:d.crop.height+dy}:{...d.crop,x:d.crop.x+dx,y:d.crop.y+dy}));}
 function editField(set:(v:string)=>void,value:string){set(value);setConfirmed(false);attempts.current=null;}
 const numberField=(label:string,value:string,set:(v:string)=>void,suffix:string,optional=false)=><label className="block min-w-0 space-y-1">{label} {suffix}<input className={input} type="number" step="any" required={!optional} value={value} disabled={saving} onChange={e=>editField(set,e.target.value)}/></label>;
 const i=result?.candidate?.instrument;
 return <section className="space-y-3 border-t pt-4" aria-label={t(ui.scan)}>
  <h3 className="font-bold">{t(ui.scan)}</h3><p className="text-sm">{t(ui.photoNote)}</p>
  {stage==='choose'&&<div className="grid grid-cols-2 gap-3">{(['thermometer','oximeter','bp','glucose'] as const).map(kind=><button key={kind} className={button} disabled={blocked} onClick={()=>{stopOthers();setInstrument(kind);setStage('photo');}}>{t(kind==='bp'?ui.bpMonitor:kind==='glucose'?ui.glucoseMeter:ui[kind])}</button>)}</div>}
  {stage==='photo'&&<><div className="grid grid-cols-2 gap-3"><button className={button} disabled={blocked} onClick={()=>cameraInput.current?.click()}>{t(ui.takePhoto)}</button><button className={button} disabled={blocked} onClick={()=>galleryInput.current?.click()}>{t(ui.gallery)}</button></div>
   <input ref={cameraInput} className="hidden" type="file" accept="image/*" capture="environment" onChange={e=>{const file=e.target.files?.[0];e.target.value='';void pick(file);}}/>
   <input ref={galleryInput} className="hidden" type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];e.target.value='';void pick(file);}}/>
  </>}
  {stage==='crop'&&<><p>{t(ui.crop)}</p><div ref={cropBox} className="relative w-full touch-none select-none">
   <img src={preview} alt={t(ui.scan)} className="block h-auto w-full" draggable={false}/>
   <div className="absolute touch-none border-2 border-primary bg-primary/10" style={{left:`${crop.x*100}%`,top:`${crop.y*100}%`,width:`${crop.width*100}%`,height:`${crop.height*100}%`}} onPointerDown={e=>pointerStart(e,false)} onPointerMove={pointerMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
    <button aria-label={t(ui.resizeCrop)} className="absolute bottom-0 right-0 min-h-12 min-w-12 touch-none border-2 border-primary bg-background text-primary" onPointerDown={e=>pointerStart(e,true)} onPointerMove={pointerMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>↘</button>
   </div></div><div className="flex flex-wrap gap-3"><button className={button} onClick={()=>setCrop(WHOLE_CROP)}>{t(ui.whole)}</button><button className={button} onClick={()=>void read()}>{t(ui.readDisplay)}</button></div></>}
  {stage==='reading'&&<Loading/>}
  {stage==='review'&&<><h4 className="font-bold">{t(ui.review)}</h4>{preview&&<img src={preview} alt={t(ui.scan)} className="max-h-72 w-full object-contain"/>}{result&&<><p className="font-semibold">{t(ui.rawText)}</p><pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words text-sm">{result.rawText}</pre></>}
   {result?.candidate&&<div className="space-y-3">
    {numberField(t(i==='oximeter'?ui.spo2:i==='bp'?ui.systolic:i==='glucose'?ui.glucose:ui.thermometer),primary,setPrimary,result.candidate.unit??'')}
    {i==='bp'&&numberField(t(ui.diastolic),secondary,setSecondary,'mmHg')}
    {(i==='bp'||i==='oximeter')&&<>{numberField(t(ui.devicePulse),pulse,setPulse,'bpm',true)}{i==='bp'&&<p className="text-sm">{t(ui.optionalPulse)}</p>}</>}
    {result.candidate.needsUnit&&<fieldset><legend className="font-bold">{t(ui.chooseUnit)}</legend>{(i==='thermometer'?['C','F'] as const:['mg/dL','mmol/L'] as const).map(u=><label key={u} className="flex min-h-12 items-center gap-3"><input type="radio" name="display-unit" value={u} checked={chosenUnit===u} disabled={saving} onChange={()=>{setChosenUnit(u);setConfirmed(false);attempts.current=null;}} className="h-6 w-6"/>{u}</label>)}</fieldset>}
    <label className="block space-y-1">{t(ui.observed)}<input className={input} type="datetime-local" value={observed} min={localTime(new Date(Date.now()-2*86_400_000))} max={localTime(new Date())} disabled={saving} onChange={e=>editField(setObserved,e.target.value)}/></label>
    {(!Number.isFinite(Date.parse(observed))||new Date(observed).getTime()>Date.now()||new Date(observed).getTime()<Date.now()-2*86_400_000)&&<p role="alert">{t(ui.timeError)}</p>}
    <label className="flex min-h-12 items-start gap-3"><input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={confirmed} disabled={saving} onChange={e=>setConfirmed(e.target.checked)}/>{t(ui.confirmDisplay)}</label>
    {confirmed&&!rows&&<p role="alert">{t(!chosenUnit&&result.candidate.needsUnit?ui.unitError:ui.rangeError)}</p>}
    <button className={button} disabled={!rows||saving||blocked} onClick={()=>void save()}>{t(ui.save)}</button>{saving&&<Loading/>}
   </div>}
  </>}
  {error&&<p role="alert" className="text-sm">{error}</p>}
  {stage!=='choose'&&<div className="flex flex-wrap gap-3">{(stage==='review'||stage==='crop')&&<button className={button} onClick={retake}>{t(ui.retake)}</button>}<button className={button} onClick={back}>{t(ui.back)}</button></div>}
 </section>;
}
