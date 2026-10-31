import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Camera, ImagePlus, Trash2, ArrowLeft, ArrowRight, FileImage } from 'lucide-react';
import { SiteShell } from '@/components/site-shell';
import { Button } from '@/components/ui/button';
import { Loading, LoadFailed } from '@/components/net-status';
import { BackHome, NotMember } from '@/components/task-nav';
import { useMyShops, ShopPicker } from '@/hooks/use-my-shops';
import { useSession } from '@/hooks/use-session';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { compressImage, DOCUMENT } from '@/lib/image-compress';
import { captureKey, clearDraftLocal, loadDraft, saveDraftLocal, wasInterrupted } from '@/lib/capture-store';
import { applyReading, readUi, blankDetails, blankLine, captureTitles, captureUi as u, photoReady, detailsReady, persistPhotoReview, sameCaptureScope, type CaptureKind, type CapturePhoto, type CaptureDetails, type CaptureStep } from '@/lib/chemist-capture';
import { LocalOcrError, mapLocalOcrToCapture, recognizeCapturePhotosLocally, type LocalOcrProgress } from '@/lib/chemist-photo-ocr';
type Draft={id:string;business_id:string;created_by:string;operation:string;photos:CapturePhoto[];details:CaptureDetails;status:string;created_at:string};
type LocalPhoto={id:string;side:string;file:File};
const input='min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3';
export function ChemistCaptureWorkspace({kind}:{kind:CaptureKind}) {
 const {t}=useLang();const shops=useMyShops();const {session}=useSession();const [picked,setPicked]=useState<string|null>(null);
 const list=(shops.data??[]).filter(s=>s.businesses?.kind==='chemist');const biz=picked??list[0]?.business_id;
 return <SiteShell><main className="mx-auto max-w-3xl space-y-5 px-4 py-6"><BackHome/><h1 className="text-3xl font-bold text-primary">{t(captureTitles[kind])}</h1>
 <nav aria-label="Chemist tasks" className="grid grid-cols-3 gap-2">{(['product','purchase','sale'] as const).map(k=><Button key={k} asChild variant={k===kind?'default':'outline'} className="h-auto min-h-12 whitespace-normal px-2 text-center"><Link to={k==='product'?'/shop-stock':k==='purchase'?'/purchase-invoice':'/sales-bill'}>{t(captureTitles[k])}</Link></Button>)}</nav>
 {shops.isLoading?<Loading/>:shops.error?<LoadFailed onRetry={()=>shops.refetch()}/>:!biz||!session?<NotMember message={{en:'No chemist shop on this session.',te:'ఈ సెషన్‌లో కెమిస్ట్ షాప్ లేదు.'}}/>:<><ShopPicker list={list} value={biz} onChange={setPicked}/><Flow key={`${session.user.id}:${biz}:${kind}`} kind={kind} biz={biz} user={session.user.id}/></>}
 </main></SiteShell>;
}
function Preview({file,path,name,type}:{file?:File|undefined;path?:string|undefined;name:string;type:string}) {
 const [url,setUrl]=useState<string>();const [failed,setFailed]=useState(false);
 useEffect(()=>{let active=true;let local:string|undefined;setFailed(false);setUrl(undefined);
 if(file){local=URL.createObjectURL(file);setUrl(local);}else if(path){supabase.storage.from('chemist-captures').createSignedUrl(path,300).then(({data,error})=>{if(active){setFailed(!!error);setUrl(data?.signedUrl);}});}
 return ()=>{active=false;if(local)URL.revokeObjectURL(local);};},[file,path]);
 return <>{failed?<p role="alert">{name}: unavailable</p>:url?<a href={url} target="_blank" rel="noreferrer" className="block">{type==='application/pdf'?<span className="flex h-40 items-center justify-center gap-2 border bg-muted"><FileImage/>{name}</span>:<img src={url} alt={name} className="h-48 w-full rounded-lg border object-contain"/>}</a>:<Loading/>}</>;
}
function Flow({kind,biz,user}:{kind:CaptureKind;biz:string;user:string}) {
 const {t}=useLang();const [id,setId]=useState<string>(()=>crypto.randomUUID());const [step,setStep]=useState<CaptureStep>('photos');
 const [local,setLocal]=useState<LocalPhoto[]>([]);const [photos,setPhotos]=useState<CapturePhoto[]>([]);const [d,setD]=useState(blankDetails);const [consent,setConsent]=useState(false);const [verified,setVerified]=useState(false);const [recorded,setRecorded]=useState(false);
 // Unsaved draft (typed details + photos not yet uploaded) is kept on the phone, so an Android browser restart
 // during camera use does not lose it. Cleared after "Save photos" and on "Upload next".
 const storeKey=captureKey(biz,kind,user);const picking=useRef<number|null>(null);const [restored,setRestored]=useState(false);const [interrupted,setInterrupted]=useState(false);const loaded=useRef(false);
 useEffect(()=>{let alive=true;void loadDraft<CaptureDetails>(storeKey).then(v=>{if(!alive)return;loaded.current=true;if(!v)return;
  if(v.local.length||Object.values(v.details).some(x=>typeof x==='string'&&x.trim())){setId(v.id);setD({...blankDetails(),...v.details});setLocal(v.local);setRestored(true);}
  if(wasInterrupted(v.pickingAt))setInterrupted(true);});return()=>{alive=false;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[storeKey]);
 const [busy,setBusy]=useState(false);const busyRef=useRef(false);const [status,setStatus]=useState('');const [error,setError]=useState('');const [savedNote,setSavedNote]=useState('');
 const drafts=useQuery({queryKey:['capture-drafts',biz,kind,user],enabled:step==='history',queryFn:async()=>{const {data,error}=await supabase.from('chemist_capture_drafts').select('*').eq('business_id',biz).eq('operation',kind).eq('created_by',user).order('updated_at',{ascending:false}).limit(100);if(error)throw error;return data as unknown as Draft[];}});
 const entries=useQuery({queryKey:['capture-stock',biz],enabled:step==='details'&&kind!=='product',queryFn:async()=>{const {data,error}=await supabase.from('shop_stock_entries').select('id,product_name,batch,quantity').eq('business_id',biz).order('product_name').limit(1000);if(error)throw error;return data??[];}});
 useEffect(()=>{if(!loaded.current||step!=='photos'||recorded)return;const h=setTimeout(()=>{void saveDraftLocal(storeKey,{id,details:d,local,pickingAt:picking.current});},300);return()=>clearTimeout(h);},[storeKey,id,d,local,step,recorded]);
 function markPicking(){picking.current=Date.now();void saveDraftLocal(storeKey,{id,details:d,local,pickingAt:picking.current});}
 // Photo reading runs once on the details page and on explicit retry; values remain suggestions only.
 const [readState,setReadState]=useState<'idle'|'reading'|'done'|'error'>('idle');const [readMsg,setReadMsg]=useState<{en:string;te:string}|null>(null);const [readProgress,setReadProgress]=useState<LocalOcrProgress|null>(null);
 const [unclear,setUnclear]=useState<string[]>([]);const [unmatched,setUnmatched]=useState<string[]>([]);const readFor=useRef('');const readRun=useRef(0);const readAbort=useRef<AbortController|null>(null);
 useEffect(()=>()=>{readAbort.current?.abort();readRun.current+=1;},[]);
 async function readPhotos(){if(kind==='sale'){readRun.current+=1;setReadState('done');setReadMsg(readUi.manualOnly);setReadProgress(null);setUnclear([]);return;}
  readAbort.current?.abort();const controller=new AbortController();readAbort.current=controller;const run=++readRun.current;setReadState('reading');setReadMsg(null);setReadProgress(null);setUnclear([]);setUnmatched([]);
  try{const recognized=await recognizeCapturePhotosLocally(photos,async photo=>{const {data,error}=await supabase.storage.from('chemist-captures').download(photo.path);if(error||!data)throw error??new Error('photo_download_failed');return data;},progress=>{if(run===readRun.current)setReadProgress(progress);},controller.signal);
   if(run!==readRun.current||controller.signal.aborted)return;const mapped=mapLocalOcrToCapture(kind,recognized);const applied=applyReading(kind,d,mapped.fields,entries.data??[]);setD(applied.details);setVerified(false);setUnclear(mapped.unclear.slice(0,20));setUnmatched(applied.unmatched);setReadState('done');setReadMsg(mapped.hasSuggestions?readUi.read:readUi.noText);
  }catch(error){if(run!==readRun.current||controller.signal.aborted)return;setReadState('error');setReadMsg(error instanceof LocalOcrError?(error.code==='unsupported_format'?readUi.unsupportedFormat:error.code==='too_large'?readUi.tooLarge:readUi.failed):readUi.failed);}
  finally{if(readAbort.current===controller)readAbort.current=null;}}
 useEffect(()=>{if(step!=='details'||recorded||!photos.length||readFor.current===id)return;if(kind!=='product'&&!entries.data)return;readFor.current=id;void readPhotos();
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[step,id,recorded,photos.length,entries.data]);
 const all=[...photos.map(p=>({key:p.path,side:p.side,name:p.name,type:p.type,path:p.path,file:undefined as File|undefined})),...local.map(p=>({key:p.id,side:p.side,name:p.file.name,type:p.file.type,path:undefined,file:p.file}))];
 const patch=(k:keyof CaptureDetails,v:unknown)=>{setD(cur=>({...cur,[k]:v}));setVerified(false);setSavedNote('');};
 // Phone photos are shrunk right away (labels and bills stay readable at 2200 px): far less memory on low-cost
 // Android phones, smaller uploads. A failed shrink keeps the original.
 const pick=async(files:FileList|null,side:string,replaceKey?:string)=>{if(!files)return;const f:File[]=[];for(const x of Array.from(files)){if(x.size>41943040){setError(t(u.badFile));return;}f.push(x.type.startsWith('image/')?await compressImage(x,DOCUMENT).catch(()=>x):x);} // one at a time: only one photo is decoded in memory
 picking.current=null;setInterrupted(false);const allowed=['image/jpeg','image/png','image/webp','image/heic','image/heif',...(kind==='product'?[]:['application/pdf'])];if(f.some(x=>!allowed.includes(x.type)||x.size<=0||x.size>20971520)|| (kind!=='product'&&all.length-(replaceKey?1:0)+f.length>10)){setError(t(u.badFile));return;}
 setError('');setConsent(false);setVerified(false);setSavedNote('');if(replaceKey){setPhotos(p=>p.filter(x=>x.path!==replaceKey));setLocal(p=>p.filter(x=>x.id!==replaceKey));}
 if(kind==='product'){setPhotos(p=>p.filter(x=>x.side!==side));setLocal(p=>[...p.filter(x=>x.side!==side),{id:crypto.randomUUID(),side,file:f[0]??new File([],'')}]);}else setLocal(p=>[...p,...f.map(file=>({id:crypto.randomUUID(),side:'page',file}))]);};
 const remove=(key:string)=>{setPhotos(p=>p.filter(x=>x.path!==key));setLocal(p=>p.filter(x=>x.id!==key));setConsent(false);};
 async function saveDraft(nextPhotos:CapturePhoto[],details=d){const {error}=await supabase.rpc('save_chemist_capture',{p_id:id,p_business:biz,p_operation:kind,p_photos:nextPhotos,p_details:JSON.parse(JSON.stringify(details))});if(error)throw error;}
 async function savePhotos(){if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');try{await persistPhotoReview(async()=>{
 await saveDraft(photos);const uploaded=[...photos];let n=0;for(const item of local){setStatus(`${t(u.saving)} ${++n}/${local.length}`);const ext=item.file.type==='application/pdf'?'pdf':item.file.type.split('/')[1]?.replace('jpeg','jpg')??'jpg';const path=`${biz}/${id}/${item.id}.${ext}`;
 const up=await supabase.storage.from('chemist-captures').upload(path,item.file,{upsert:false,contentType:item.file.type});if(up.error&&up.error.message!=='The resource already exists')throw up.error;
 uploaded.push({path,name:item.file.name,type:item.file.type,side:item.side,size:item.file.size});}
 await saveDraft(uploaded);return uploaded;},uploaded=>{setPhotos(uploaded);setLocal([]);setStep('details');setSavedNote(t(u.savedOnly));setRestored(false);setInterrupted(false);void clearDraftLocal(storeKey);});}catch{setError(t(u.failed));}finally{setBusy(false);busyRef.current=false;setStatus('');}}
 async function saveDetails(back=false){if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');try{await saveDraft(photos);setSavedNote(t(u.detailSaved));if(back)setStep('photos');}catch{setError(t(u.failed));}finally{setBusy(false);busyRef.current=false;}}
 async function record(){if(busyRef.current||recorded)return;if(!verified||!detailsReady(kind,d)){setError(t(u.required));return;}busyRef.current=true;setBusy(true);setError('');try{const {error}=await supabase.rpc('confirm_chemist_capture',{p_id:id,p_details:JSON.parse(JSON.stringify(d)),p_verified:true});if(error)throw error;setRecorded(true);setSavedNote(t(u.recorded));await entries.refetch();}catch{setError(t(u.failed));}finally{busyRef.current=false;setBusy(false);}}
 function reset(){readAbort.current?.abort();readRun.current+=1;void clearDraftLocal(storeKey);setRestored(false);setInterrupted(false);setReadState('idle');setReadMsg(null);setReadProgress(null);setUnclear([]);setUnmatched([]);setId(crypto.randomUUID());setLocal([]);setPhotos([]);setD(blankDetails());setConsent(false);setVerified(false);setRecorded(false);setError('');setSavedNote('');setStep('photos');}
 function open(x:Draft){if(!sameCaptureScope(x,biz,kind,user))return;readAbort.current?.abort();readRun.current+=1;setReadProgress(null);setId(x.id);setPhotos(x.photos);setLocal([]);setD({...blankDetails(),...x.details});setRecorded(x.status==='recorded');setVerified(false);setConsent(false);setError('');setSavedNote('');setStep(x.photos.length?'details':'photos');}
 const picker=(side:string)=> <div className="space-y-2" key={side}><h2 className="font-bold">{t(side==='front'?u.front:side==='back'?u.back:u.pages)}</h2><div className="grid grid-cols-2 gap-2">{[true,false].map(cam=><label key={String(cam)} className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-2 text-sm font-semibold text-primary">{cam?<Camera size={18}/>:<ImagePlus size={18}/>} {t(cam?u.camera:u.gallery)}<input aria-label={`${side} ${cam?'camera':'gallery'}`} type="file" className="sr-only" accept={cam?'image/*':kind==='product'?'image/*':'image/*,application/pdf'} capture={cam?'environment':undefined} multiple={!cam&&kind!=='product'} disabled={busy||recorded} onClick={markPicking} onChange={e=>{const fl=e.target.files;void pick(fl,side).finally(()=>{e.target.value='';});}}/></label>)}</div></div>;
 const field=(k:keyof CaptureDetails,label:{en:string;te:string},type='text')=><label key={k} className="block min-w-0 space-y-1"><span className="font-semibold">{t(label)}</span><input name={k} className={input} type={type} value={String(d[k])} disabled={recorded||busy||readState==='reading'} onChange={e=>patch(k,e.target.value)}/></label>;
 return <div className="space-y-5"><div className="flex flex-wrap items-center gap-2"><span className="font-bold text-primary">{t(step==='photos'?(all.length?u.review:u.photos):step==='details'?u.details:u.history)}</span><Button variant="ghost" onClick={()=>{setStep('history');setError('');}} disabled={busy||readState==='reading'||local.length>0}>{t(u.history)}</Button></div>
 {step==='history'?<><Button variant="outline" onClick={()=>setStep(photos.length?'details':'photos')}><ArrowLeft/>{t(u.backPhotos)}</Button>{drafts.isLoading?<Loading/>:drafts.error?<LoadFailed onRetry={()=>drafts.refetch()}/>:<ul className="space-y-2">{drafts.data?.length===0&&<p>{t(u.empty)}</p>}{drafts.data?.map(x=><li key={x.id} className="flex items-center justify-between gap-2 border-b py-3"><span>{new Date(x.created_at).toLocaleDateString()} · {x.photos.length} {t(u.photos)} · {x.status==='recorded'?t(u.recorded):t(u.review)}</span><Button onClick={()=>open(x)}>{t(u.open)}</Button></li>)}</ul>}</>:
 <>{step==='photos'?<>
 {(interrupted||restored)&&<div role="alert" className="space-y-2 rounded-lg border-2 border-accent bg-accent/15 p-3 text-sm font-semibold"><p>{t(interrupted?u.interrupted:u.restored)}</p><Button variant="outline" size="sm" onClick={()=>{setInterrupted(false);setRestored(false);}}>{t(u.dismiss)}</Button></div>}
 {kind==='product'?<div className="grid gap-4 sm:grid-cols-2">{picker('front')}{picker('back')}</div>:picker('page')}
 <div className="grid gap-3 sm:grid-cols-2">{all.map((p,i)=><article key={p.key} className="min-w-0 space-y-2 rounded-lg border p-3"><Preview file={p.file} path={p.path} type={p.type} name={`${t(u.original)} ${i+1}`}/><p className="break-all text-sm">{p.name}</p><p className="text-sm text-muted-foreground">{t(p.file?u.pending:u.saved)}</p><div className="flex gap-2"><Button variant="outline" size="icon" title={t(u.remove)} aria-label={`${t(u.remove)} ${i+1}`} disabled={busy||recorded} onClick={()=>remove(p.key)}><Trash2/></Button><label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm">{t(u.replace)}<input type="file" aria-label={`Replace photo ${i+1}`} accept={kind==='product'?'image/*':'image/*,application/pdf'} className="sr-only" disabled={busy||recorded} onChange={e=>void pick(e.target.files,p.side,p.key)}/></label></div></article>)}</div>
 {kind==='product'&&<><label className="flex items-center gap-2"><input type="checkbox" checked={d.back_not_applicable} disabled={busy||recorded} onChange={e=>patch('back_not_applicable',e.target.checked)}/>{t(u.noBack)}</label><div className="grid grid-cols-2 gap-3">{field('bin',u.bin)}{field('quantity',u.quantity,'number')}</div></>}
 <p className="rounded-lg bg-secondary p-3 text-sm">{t(u.lowMemory)}</p><p className="text-sm text-muted-foreground">{t(u.clarity)}</p><label className="flex items-start gap-3 border-t pt-4"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={consent} disabled={busy||recorded} onChange={e=>setConsent(e.target.checked)}/><span className="text-sm">{t(u.consent)}</span></label>
 {status&&<p role="status">{status}</p>}<Button className="h-auto min-h-12 w-full whitespace-normal" disabled={busy||recorded||!consent||!photoReady(kind,all,d.back_not_applicable)} onClick={savePhotos}>{t(u.continue)}<ArrowRight/></Button>
 </>:<>
 <Button variant="outline" disabled={busy||readState==='reading'} onClick={()=>recorded?setStep('photos'):saveDetails(true)}><ArrowLeft/>{t(u.backPhotos)}</Button>
 <div className="grid gap-3 sm:grid-cols-2">{photos.map((p,i)=><Preview key={p.path} path={p.path} type={p.type} name={`${t(u.original)} ${i+1}`}/>)}</div>
 <div role="status" className="space-y-2 border-l-4 border-accent bg-muted p-3 text-sm">{readState==='reading'?<><p className="font-semibold">{t(readProgress?.stage==='downloading'?readUi.downloading:readProgress?.stage==='recognizing'?readUi.recognizing:readUi.reading)}{readProgress?` ${readProgress.page}/${readProgress.total} · ${readProgress.percent}%`:""}</p><progress className="h-2 w-full" max={100} value={readProgress?.percent??0} aria-label={t(readProgress?.stage==='downloading'?readUi.downloading:readProgress?.stage==='recognizing'?readUi.recognizing:readUi.reading)}/></>:readMsg&&<p className="font-semibold">{t(readMsg)}</p>}<p>{t(readUi.localNotice)}</p>
 {unclear.length>0&&<p>{t(readUi.unclear)} {unclear.join(', ')}</p>}{unmatched.length>0&&<p>{t(readUi.unmatched)} {unmatched.join(', ')}</p>}
 {!recorded&&kind!=='sale'&&readState!=='reading'&&<Button variant="outline" size="sm" disabled={busy} onClick={()=>void readPhotos()}>{t(readUi.again)}</Button>}</div>
 {kind==='product'?<div className="grid gap-3 sm:grid-cols-2">{field('product_name',u.name)}{field('pack',u.pack)}{field('batch',u.batch)}{field('expiry_date',u.expiry,'date')}{field('mrp',u.mrp,'number')}{field('quantity',u.quantity,'number')}{field('bin',u.bin)}</div>:<>
 {kind==='purchase'&&<div className="grid gap-3 sm:grid-cols-2">{field('supplier',u.supplier)}{field('invoice',u.invoice)}</div>}{field('date',u.date,'date')}
 {entries.isLoading?<Loading/>:entries.error?<LoadFailed onRetry={()=>entries.refetch()}/>:d.lines.map((line,i)=><section key={i} className="space-y-3 border-t pt-4"><h2 className="font-bold">{i+1}{!line.entry_id&&line.product_name&&kind==='sale'?<span className="font-normal"> · {t(readUi.readLabel)} {line.product_name}</span>:null}</h2><label className="block">{t(u.existing)}<select className={input} value={line.entry_id} disabled={busy||recorded||readState==='reading'} onChange={e=>patch('lines',d.lines.map((l,j)=>j===i?{...l,entry_id:e.target.value}:l))}><option value="">{t(kind==='purchase'?u.newItem:u.existing)}</option>{entries.data?.map(e=><option key={e.id} value={e.id}>{e.product_name}{e.batch?` · ${e.batch}`:''} ({e.quantity})</option>)}</select></label>
 <div className="grid grid-cols-2 gap-3">{(kind==='purchase'&&!line.entry_id?['product_name','pack','batch','expiry_date','mrp','quantity','rate']:['quantity','rate']).map(k=>{const key=k as keyof typeof line;const labels={product_name:u.name,pack:u.pack,batch:u.batch,expiry_date:u.expiry,mrp:u.mrp,quantity:u.quantity,rate:u.rate,entry_id:u.existing};return <label key={k} className="block min-w-0">{t(labels[key])}<input name={`line-${i}-${k}`} className={input} type={k==='expiry_date'?'date':['quantity','rate','mrp'].includes(k)?'number':'text'} value={line[key]} disabled={busy||recorded||readState==='reading'} onChange={e=>patch('lines',d.lines.map((l,j)=>j===i?{...l,[key]:e.target.value}:l))}/></label>;})}</div>
 <Button variant="ghost" disabled={busy||recorded||readState==='reading'||d.lines.length===1} onClick={()=>patch('lines',d.lines.filter((_,j)=>j!==i))}><Trash2/>{t(u.remove)}</Button></section>)}
 <Button variant="outline" disabled={busy||recorded||readState==='reading'||d.lines.length>=60} onClick={()=>patch('lines',[...d.lines,blankLine()])}>{t(u.newLine)}</Button></>}
 {!recorded&&<><Button variant="outline" disabled={busy||readState==='reading'} onClick={()=>saveDetails()}>{t(u.saveDetails)}</Button><label className="flex items-start gap-3 border-t pt-4"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={verified} disabled={busy||readState==='reading'} onChange={e=>setVerified(e.target.checked)}/><span>{t(u.verify)}</span></label><Button className="min-h-12 w-full" disabled={busy||readState==='reading'||!verified||!detailsReady(kind,d)} onClick={record}>{t(u.record)}</Button></>}
 </>}
 {error&&<p role="alert" className="font-semibold text-destructive">{error}</p>}{savedNote&&<p role="status" className="font-semibold text-primary">{savedNote}</p>}
 <Button variant="secondary" disabled={busy||readState==='reading'||(!recorded&&(local.length>0||photos.length===0))} onClick={reset}><ImagePlus/>{t(u.next)}</Button>
 </>}
 <nav className="flex flex-wrap gap-4 border-t pt-4"><Link to="/stock-records" className="font-semibold text-primary underline">{t(u.stock)}</Link><Link to="/stock-moves" className="font-semibold text-primary underline">{t(u.moves)}</Link></nav>
 </div>;
}
