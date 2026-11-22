import { captureVoiceState } from "@/lib/live-page-help";
import { SaleStockPicker } from './sale-stock-picker';
import { saleEntryIssues, saleTotalPaise, saleUi } from '@/lib/sale-entry';
import { fetchAllExact } from '@/lib/paginate';
import { DocumentPicker } from "@/components/document-picker";
import { SharedFilesBanner } from "@/components/shared-files-banner";
import { DOCUMENT_TYPES, isOfficeFile, normalizeUploads, normalizeUploadsAsync, uploadExtension } from "@/lib/document-upload";
import { documentUploadUi } from "@/lib/document-upload-content";
import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import { applyReading, readUi, blankDetails, blankLine, captureTitles, captureUi as u, draftUi, captureDraftState, unresolvedProductFields, photoReady, persistPhotoReview, sameCaptureScope, missingForStock, isAlreadyUploaded, PhotoPickGuard, captureSaveProblem, READ_TIME_LIMIT_MS, type CaptureKind, type CapturePhoto, type CaptureDetails, type CaptureStep, type ReadFields } from '@/lib/chemist-capture';
import { gemmaErrors, gemmaUi, postGemma } from '@/lib/gemma-content';
import { MetaAiReader } from './meta-ai-reader';
import { AiRunGuard, photoSnapshot, type AiScope } from '@/lib/ai-run-guard';
import { canStartCloudReading } from '@/lib/automatic-photo-reading';
import { LocalOcrError, mapLocalOcrToCapture, readProductPhotosLocally, recognizeCapturePhotosLocally, type LocalOcrProgress } from '@/lib/chemist-photo-ocr';
import { chemistReviewLabel, type ReviewState } from '@/lib/photo-review';
import { batchUi } from '@/lib/photo-batch';
import { checkUi } from '@/lib/photo-check';
import { checkPhotoQuality, photoQualityUi, type PhotoQualityIssue } from '@/lib/photo-quality';
import { pilotShopForEmail, reconnectPilotShop, rememberPilotShop, sessionState, SessionLostError, withReconnect } from '@/lib/pilot-session';
type Path='/shop-stock'|'/purchase-invoice'|'/sales-bill';
const pathFor=(k:CaptureKind):Path=>k==='product'?'/shop-stock':k==='purchase'?'/purchase-invoice':'/sales-bill';
/** Shown when the phone's sign-in is gone and could not be restored here. */
function SignedOut({here,text}:{here:Path;text:{en:string;te:string}}) {
 const {t}=useLang();
 return <div role="alert" className="space-y-3 rounded-lg border-2 border-destructive bg-destructive/5 p-3"><p className="font-semibold">{t(text)}</p><Button asChild className="min-h-12 w-full"><Link to="/auth" search={{next:here}}>{t(u.openShopAgain)}</Link></Button></div>;
}
type Draft={id:string;business_id:string;created_by:string;operation:string;photos:CapturePhoto[];details:CaptureDetails;status:string;created_at:string;review_state?:ReviewState|null;review_note?:string|null};
type LocalPhoto={id:string;side:string;file:File};
const input='min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3';
const PRODUCT_FIELD_WARNINGS:Partial<Record<keyof CaptureDetails,string>>={product_name:'product name',pack:'pack',batch:'batch',expiry_date:'expiry',mrp:'MRP'};
export function ChemistCaptureWorkspace({kind}:{kind:CaptureKind}) {
 const {t}=useLang();const shops=useMyShops();const {session,ready}=useSession();const [picked,setPicked]=useState<string|null>(null);
 const list=(shops.data??[]).filter(s=>s.businesses?.kind==='chemist');const biz=picked??list[0]?.business_id;const here=pathFor(kind);const refetchShops=shops.refetch;
 // While signed in to a shared pilot shop, remember it on this phone, so a dropped sign-in can be restored without staff doing anything.
 const email=session?.user.email;useEffect(()=>{const s=pilotShopForEmail(email);if(s)rememberPilotShop(s);},[email]);
 // Signed out mid-work: reconnect to the remembered pilot shop (at most twice per visit), else offer one clear button.
 const [reconnect,setReconnect]=useState<'idle'|'trying'|'failed'>('idle');const tries=useRef(0);
 useEffect(()=>{if(!ready||session||reconnect!=='idle')return;if(tries.current>=2){setReconnect('failed');return;}tries.current+=1;setReconnect('trying');
  void reconnectPilotShop().then(ok=>{setReconnect(ok?'idle':'failed');if(ok)void refetchShops();});},[ready,session,reconnect,refetchShops]);
 const retryShops=async()=>{if(await sessionState()==='gone')await reconnectPilotShop();void refetchShops();};
 return <SiteShell><main data-voice-state={!ready || shops.isLoading ? "loading" : !session ? "signed-out" : shops.error ? "error" : !biz ? "no-shop" : undefined} className="mx-auto max-w-3xl space-y-5 px-4 py-6"><BackHome/><h1 className="text-3xl font-bold text-primary">{t(captureTitles[kind])}</h1>
 <nav aria-label="Chemist tasks" className="grid grid-cols-3 gap-2">{(['product','purchase','sale'] as const).map(k=><Button key={k} asChild variant={k===kind?'default':'outline'} className="h-auto min-h-12 whitespace-normal px-2 text-center"><Link to={pathFor(k)}>{t(captureTitles[k])}</Link></Button>)}</nav>{kind==='product'&&<div className="grid grid-cols-2 gap-2"><Button asChild variant="secondary" className="h-auto min-h-12 whitespace-normal"><Link to="/photo-batch">📸 {t(batchUi.openBatch)}</Link></Button><Button asChild variant="secondary" className="h-auto min-h-12 whitespace-normal"><Link to="/photo-check">✓ {t(checkUi.title)}</Link></Button></div>}
 {!ready?<Loading/>:!session?(reconnect==='failed'?<SignedOut here={here} text={u.signedOutPage}/>:<p role="status" className="font-semibold">{t(u.reconnecting)}</p>):shops.isLoading?<Loading/>:shops.error?<LoadFailed onRetry={()=>void retryShops()}/>:!biz?<NotMember setupTo="/welcome" message={{en:'No chemist shop on this session.',te:'ఈ సెషన్‌లో కెమిస్ట్ షాప్ లేదు.'}}/>:<><ShopPicker list={list} value={biz} onChange={setPicked}/><Flow key={`${session.user.id}:${biz}:${kind}`} kind={kind} biz={biz} user={session.user.id} here={here}/></>}
 </main></SiteShell>;
}
function Preview({file,path,name,type}:{file?:File|undefined;path?:string|undefined;name:string;type:string}) {
 const [url,setUrl]=useState<string>();const [failed,setFailed]=useState(false);
 useEffect(()=>{let active=true;let local:string|undefined;setFailed(false);setUrl(undefined);
 if(file){local=URL.createObjectURL(file);setUrl(local);}else if(path){supabase.storage.from('chemist-captures').createSignedUrl(path,300).then(({data,error})=>{if(active){setFailed(!!error);setUrl(data?.signedUrl);}});}
 return ()=>{active=false;if(local)URL.revokeObjectURL(local);};},[file,path]);
 return <>{failed?<p role="alert">{name}: unavailable</p>:url?<a href={url} target="_blank" rel="noreferrer" className="block">{!type.startsWith('image/')?<span className="flex h-40 items-center justify-center gap-2 border bg-muted"><FileImage/>{name}</span>:<img src={url} alt={name} className="h-48 w-full rounded-lg border object-contain"/>}</a>:<Loading/>}</>;
}
function Flow({kind,biz,user,here}:{kind:CaptureKind;biz:string;user:string;here:Path}) {
 const {t}=useLang();const queryClient=useQueryClient();const [id,setId]=useState<string>(()=>crypto.randomUUID());const [step,setStep]=useState<CaptureStep>('photos');
 const [local,setLocal]=useState<LocalPhoto[]>([]);const [photos,setPhotos]=useState<CapturePhoto[]>([]);const [d,setD]=useState(blankDetails);const [consent,setConsent]=useState(false);const [verified,setVerified]=useState(false);const [recorded,setRecorded]=useState(false);const [qualityWarnings,setQualityWarnings]=useState<Record<string,PhotoQualityIssue[]>>({});
 // Latest typed details, so photo reading that finishes late fills only what is still empty now (staff may type meanwhile).
 const dRef=useRef(d);dRef.current=d;const [signedOut,setSignedOut]=useState(false);const [showMissing,setShowMissing]=useState(false);
 // Keep both capture steps on this phone. Never persist verification or cloud consent.
 const storeKey=captureKey(biz,kind,user);const picking=useRef<number|null>(null);const [restored,setRestored]=useState(false);const [interrupted,setInterrupted]=useState(false);const loaded=useRef(false);
 const [hydrated,setHydrated]=useState(false);const [restoreFailed,setRestoreFailed]=useState(false);const [restoreAttempt,setRestoreAttempt]=useState(0);
 const pickGuard=useRef(new PhotoPickGuard());const activePicks=useRef(0);const [preparing,setPreparing]=useState(false);
 useEffect(()=>{let alive=true;loaded.current=false;setRestoreFailed(false);setHydrated(false);
  void (async()=>{try{const v=await loadDraft<CaptureDetails>(storeKey);if(!alive)return;
   if(v){let savedPhotos=v.photos??[];let details={...blankDetails(),...v.details};let finished=false;
    // A confirmation may have committed even if the phone lost its response. Reconcile before editing/retrying.
    if(savedPhotos.length){const {data,error}=await supabase.from('chemist_capture_drafts').select('*').eq('id',v.id).eq('business_id',biz).eq('created_by',user).eq('operation',kind).maybeSingle();
     if(!alive)return;if(error||!data)throw new Error('restore_unavailable');
     if(data.status==='recorded'){finished=true;savedPhotos=data.photos as CapturePhoto[];details={...blankDetails(),...(data.details as CaptureDetails)};}
    }
    if(v.local.length||savedPhotos.length||JSON.stringify(details)!==JSON.stringify(blankDetails())){setId(v.id);setD(details);setLocal(finished?[]:v.local);setPhotos(savedPhotos);setRecorded(finished);setStep(finished?'details':savedPhotos.length?(v.step??'details'):'photos');setRestored(!finished);if(finished)setSavedNote(t(u.recordedNext));}
    if(finished)void clearDraftLocal(storeKey);
    if(wasInterrupted(v.pickingAt))setInterrupted(true);
   }
   loaded.current=true;setHydrated(true);
  }catch{if(alive)setRestoreFailed(true);}})();
  return()=>{alive=false;pickGuard.current.cancelAll();activePicks.current=0;};
 },[storeKey,biz,kind,user,restoreAttempt]);
 const [busy,setBusy]=useState(false);const busyRef=useRef(false);const [status,setStatus]=useState('');const [error,setError]=useState('');const [savedNote,setSavedNote]=useState('');
 const drafts=useQuery({queryKey:['capture-drafts',biz,kind,user],enabled:step==='history',queryFn:async()=>{const {data,error}=await supabase.from('chemist_capture_drafts').select('*').eq('business_id',biz).eq('operation',kind).eq('created_by',user).order('updated_at',{ascending:false}).limit(100);if(error)throw error;return data as unknown as Draft[];}});
 const entries=useQuery({queryKey:['capture-stock',biz],enabled:step==='details',queryFn:()=>fetchAllExact('sale-stock', (from,to)=>supabase.from('shop_stock_entries').select('id,product_name,batch,quantity',{count:'exact'}).eq('business_id',biz).order('id').range(from,to))});
 useEffect(()=>{if(!hydrated||!loaded.current||recorded)return;void saveDraftLocal(storeKey,{id,details:d,local,photos,step:step==='history'?(photos.length?'details':'photos'):step,pickingAt:picking.current});},[hydrated,storeKey,id,d,local,photos,step,recorded]);
 function markPicking(){picking.current=Date.now();void saveDraftLocal(storeKey,{id,details:d,local,photos,step:'photos',pickingAt:picking.current});}
 // Photo reading runs once on the details page and on explicit retry; values remain suggestions only.
 const [readState,setReadState]=useState<'idle'|'reading'|'done'|'error'>('idle');const [readMsg,setReadMsg]=useState<{en:string;te:string}|null>(null);const [readProgress,setReadProgress]=useState<LocalOcrProgress|null>(null);
 const [unclear,setUnclear]=useState<string[]>([]);const [unmatched,setUnmatched]=useState<string[]>([]);const readFor=useRef('');const readRun=useRef(0);const readAbort=useRef<AbortController|null>(null);
 useEffect(()=>()=>{readAbort.current?.abort();readRun.current+=1;},[]);
 async function readPhotos(){if(photos.some(p=>isOfficeFile(p.type))){setReadState('done');setReadMsg(documentUploadUi.manual);setReadProgress(null);return;}if(kind==='sale'){readRun.current+=1;setReadState('done');setReadMsg(readUi.manualOnly);setReadProgress(null);setUnclear([]);return;}
  cancelAi(null,false);readAbort.current?.abort();const controller=new AbortController();readAbort.current=controller;const run=++readRun.current;setReadState('reading');setReadMsg(null);setReadProgress(null);setUnclear([]);setUnmatched([]);
  // Slow phone: stop after a time limit; staff type the details instead. A late result is ignored (run number moved on).
  const timer=setTimeout(()=>{if(run!==readRun.current)return;controller.abort();readRun.current+=1;setReadState('error');setReadProgress(null);setReadMsg(readUi.tooSlow);},READ_TIME_LIMIT_MS);
  try{const load=async(photo:CapturePhoto)=>{const {data,error}=await supabase.storage.from('chemist-captures').download(photo.path);if(error||!data)throw error??new Error('photo_download_failed');return data;};const onProgress=(progress:LocalOcrProgress)=>{if(run===readRun.current)setReadProgress(progress);};
   // Product photos: glare-corrected reading on the phone first, original photo only to fill empty fields.
   const mapped=kind==='product'?await readProductPhotosLocally(photos,load,onProgress,controller.signal,undefined,(entries.data??[]).map(e=>e.product_name)):mapLocalOcrToCapture(kind,await recognizeCapturePhotosLocally(photos,load,onProgress,controller.signal));
   if(run!==readRun.current||controller.signal.aborted)return;const applied=applyReading(kind,dRef.current,mapped.fields,entries.data??[]);const remainingUnclear=kind==='product'?unresolvedProductFields(mapped.unclear,applied.details):mapped.unclear;setD(applied.details);setVerified(false);setUnclear(remainingUnclear.slice(0,20));setUnmatched(applied.unmatched);setReadState('done');setReadMsg(mapped.hasSuggestions?readUi.read:readUi.noText);
  }catch(error){if(run!==readRun.current||controller.signal.aborted)return;setReadState('error');setReadMsg(error instanceof LocalOcrError?(error.code==='unsupported_format'?readUi.unsupportedFormat:error.code==='too_large'?readUi.tooLarge:readUi.failed):readUi.failed);}
  finally{clearTimeout(timer);if(readAbort.current===controller)readAbort.current=null;}}
 /** Stop on-device reading at once (staff tapped Stop, or a save started); typed details stay as they are. */
 function stopReading(msg:{en:string;te:string}|null=readUi.stopped){cancelAi(null,false);if(readState!=='reading')return;readAbort.current?.abort();readRun.current+=1;setReadState('idle');setReadProgress(null);setReadMsg(msg);}
 // Cloud consent starts reading immediately; photo-storage consent is not cloud consent.
 const [aiOptIn,setAiOptIn]=useState(false);const [aiBusy,setAiBusy]=useState(false);const [aiMsg,setAiMsg]=useState<{en:string;te:string}|null>(null);const aiGuard=useRef(new AiRunGuard());
 const aiScope=():AiScope=>({draft:id,biz,user,photos:photoSnapshot(photos),step,recorded});const aiScopeRef=useRef(aiScope);aiScopeRef.current=aiScope;
 /** Synchronously drops any pending Gemma answer (aborts the request). Consent is asked again when reset. */
 function cancelAi(msg:{en:string;te:string}|null=null,resetConsent=true){const was=aiGuard.current.pending;aiGuard.current.cancel();setAiBusy(false);if(resetConsent)setAiOptIn(false);if(was||msg)setAiMsg(msg);}
 const photoSnap=photoSnapshot(photos);
 // New draft, shop, user or photo set: drop pending AI and ask for consent again.
 useEffect(()=>{cancelAi();setAiMsg(null);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[id,biz,user,photoSnap]);
 useEffect(()=>{if(step!=='details')cancelAi();
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[step]);
 useEffect(()=>()=>{aiGuard.current.cancel();},[]);
 async function readWithGemma(consented=aiOptIn){if(local.length>0){setError(t(u.photosPending));return;}if(photos.some(p=>isOfficeFile(p.type))){setAiMsg(documentUploadUi.manual);return;}if(!canStartCloudReading({kind,consent:consented,saving:busyRef.current,reading:aiGuard.current.pending,recorded,step,photoCount:photos.length}))return;stopReading(null);setReadMsg(null);setVerified(false);
  const run=aiGuard.current.start(aiScope());setAiBusy(true);setAiMsg(gemmaUi.reading);
  const res=await postGemma<{fields:ReadFields}>('/api/gemma-read',{draft:id,paths:photos.map(p=>p.path),consent:true},run.signal);
  // Applied only if this run is still current and draft/shop/user/photos are unchanged, still unrecorded, on details.
  if(!aiGuard.current.accept(run.token,aiScopeRef.current()))return;setAiBusy(false);setAiOptIn(false);
  if(!res.ok){setAiMsg(gemmaErrors[res.error]);return;}
  const applied=applyReading(kind,dRef.current,res.data.fields,entries.data??[]);setD(applied.details);setVerified(false);setUnclear(kind==='product'?unresolvedProductFields(['product name','pack','batch','expiry','MRP'],applied.details):[]);setUnmatched(applied.unmatched);setAiMsg(gemmaUi.done);}
 // Phone reading no longer starts by itself (owner, 8 Nov 2026): on low-memory phones it crashed the page (white screen)
 // and the restored draft started it again. It runs only when the chemist taps the button below.
 useEffect(()=>{if(step!=='details'||recorded||local.length>0||!photos.length||readFor.current===`${id}:${photoSnap}`)return;if(kind!=='product'&&!entries.data)return;readFor.current=`${id}:${photoSnap}`;
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[step,id,recorded,photoSnap,local.length,entries.data]);
 const all=[...photos.map(p=>({key:p.path,side:p.side,name:p.name,type:p.type,path:p.path,file:undefined as File|undefined})),...local.map(p=>({key:p.id,side:p.side,name:p.file.name,type:p.file.type,path:undefined,file:p.file}))];
 const patch=(k:keyof CaptureDetails,v:unknown)=>{setD(cur=>({...cur,[k]:v}));const warning=PRODUCT_FIELD_WARNINGS[k];if(warning)setUnclear(current=>current.filter(field=>field!==warning));setVerified(false);setSavedNote('');};
 // Phone photos are shrunk right away (labels and bills stay readable at 2200 px): far less memory on low-cost
 // Android phones, smaller uploads. A failed shrink keeps the original.
 const pick=async(files:FileList|File[]|null,side:string,replaceKey?:string)=>{if(!files?.length)return;const channel=kind==='product'?side:`page:${crypto.randomUUID()}`;const token=pickGuard.current.start(channel);activePicks.current+=1;setPreparing(true);try{cancelAi();stopReading(null);const f:File[]=[];for(const x of await normalizeUploadsAsync(files)){if(x.size>41943040){setError(t(documentUploadUi.captureFormats));return;}const prepared=x.type.startsWith('image/')?await compressImage(x,DOCUMENT).catch(()=>x):x;if(kind==='product'&&prepared.type.startsWith('image/')){const quality=await checkPhotoQuality(prepared);setQualityWarnings(current=>({...current,[side]:quality.issues}));}f.push(prepared);} // one at a time: only one photo is decoded in memory
 if(!pickGuard.current.accepts(token))return;picking.current=null;setInterrupted(false);const allowed=['image/jpeg','image/png','image/webp','image/heic','image/heif',...(kind==='product'?[]:DOCUMENT_TYPES)];if(f.some(x=>!allowed.includes(x.type)||x.size<=0||x.size>20971520)|| (kind!=='product'&&all.length-(replaceKey?1:0)+f.length>10)){setError(t(documentUploadUi.captureFormats));return;}
 cancelAi();setError('');setConsent(false);setVerified(false);setSavedNote('');if(replaceKey){setPhotos(p=>p.filter(x=>x.path!==replaceKey));setLocal(p=>p.filter(x=>x.id!==replaceKey));}
 if(kind==='product'){setPhotos(p=>p.filter(x=>x.side!==side));setLocal(p=>[...p.filter(x=>x.side!==side),{id:crypto.randomUUID(),side,file:f[0]??new File([],'')}]);}else setLocal(p=>[...p,...f.map(file=>({id:crypto.randomUUID(),side:'page',file}))]);}finally{activePicks.current=Math.max(0,activePicks.current-1);if(activePicks.current===0)setPreparing(false);}};
 const remove=(key:string)=>{cancelAi();stopReading(null);const removed=all.find(p=>p.key===key);if(removed?.side)setQualityWarnings(current=>{const next={...current};delete next[removed.side];return next;});setPhotos(p=>p.filter(x=>x.path!==key));setLocal(p=>p.filter(x=>x.id!==key));setConsent(false);};
 async function saveDraft(nextPhotos:CapturePhoto[],details=d){const {error}=await supabase.rpc('save_chemist_capture',{p_id:id,p_business:biz,p_operation:kind,p_photos:nextPhotos,p_details:JSON.parse(JSON.stringify(details))});if(error)throw error;}
 /** Upload one photo. If storage says it is already there (an earlier try, or the same photo sent twice), it is saved. */
 async function uploadOnce(path:string,file:File){const bucket=supabase.storage.from('chemist-captures');const up=await bucket.upload(path,file,{upsert:false,contentType:file.type});if(!up.error||isAlreadyUploaded(up.error as {message?:string;error?:string;statusCode?:string}))return;
  const cut=path.lastIndexOf('/');const name=path.slice(cut+1);const {data}=await bucket.list(path.slice(0,cut),{search:name,limit:5});if(data?.some(o=>o.name===name))return;throw up.error;}
 const failedWith=(e:unknown)=>{if(e instanceof SessionLostError){setSignedOut(true);setError('');return;}const problem=captureSaveProblem(e);setError(t(problem==='photo'?u.photoSaveFailed:problem==='photos'?u.photosRequired:problem==='details'?u.detailsRejected:problem==='access'?u.accessChanged:problem==='review'?u.reviewRequired:u.failed));};
 async function savePhotos(){if(busyRef.current)return;cancelAi();busyRef.current=true;setBusy(true);setError('');setSignedOut(false);try{await persistPhotoReview(()=>withReconnect(async()=>{
 await saveDraft(photos);const uploaded=[...photos];let n=0;for(const item of local){setStatus(`${t(u.saving)} ${++n}/${local.length}`);const ext=uploadExtension(item.file.type);const path=`${biz}/${id}/${item.id}.${ext}`;
 await uploadOnce(path,item.file);
 uploaded.push({path,name:item.file.name,type:item.file.type,side:item.side,size:item.file.size});}
 await saveDraft(uploaded);return uploaded;}),uploaded=>{setPhotos(uploaded);setLocal([]);setStep('details');setSavedNote(t(u.savedOnly));setRestored(false);setInterrupted(false);void saveDraftLocal(storeKey,{id,details:d,local:[],photos:uploaded,step:'details',pickingAt:null});});}catch(e){failedWith(e);}finally{setBusy(false);busyRef.current=false;setStatus('');}}
 const photosPending=local.length>0||!photoReady(kind,photos,d.back_not_applicable);
 function nextPage(){if(preparing||busyRef.current)return;stopReading(null);cancelAi();setVerified(false);setSavedNote('');setStep('details');}
 async function saveDetails(back=false){if(busyRef.current)return;if(photosPending){setError(t(u.photosPending));return;}cancelAi();stopReading(null);busyRef.current=true;setBusy(true);setError('');setSignedOut(false);try{await withReconnect(()=>saveDraft(photos));setSavedNote(t(u.detailSaved));if(back)setStep('photos');}catch(e){failedWith(e);}finally{setBusy(false);busyRef.current=false;}}
 const missing=[...missingForStock(kind,d,verified),...(kind==='sale'?saleEntryIssues(d.lines,entries.data??[]):[])];
 const saleTotal=kind==='sale'?saleTotalPaise(d.lines):null;
 /** The one finishing step: checks what is missing in plain words, then records once in shop stock. */
 async function saveToStock(){if(busyRef.current||recorded)return;if(photosPending){setError(t(u.photosPending));return;}if(missing.length){setShowMissing(true);setError('');return;}cancelAi();stopReading(null);busyRef.current=true;setBusy(true);setError('');setSignedOut(false);setShowMissing(false);
  try{await withReconnect(async()=>{const {error}=await supabase.rpc('confirm_chemist_capture',{p_id:id,p_details:JSON.parse(JSON.stringify(d)),p_verified:true});if(error)throw error;});setRecorded(true);setSavedNote(t(kind==='sale'?saleUi.saved:u.recordedNext));
  // #75: the server already recorded the stock; local cleanup or a refresh must never show a false save failure.
  try { await clearDraftLocal(storeKey); } catch { /* reconciled on reopen */ }
  void Promise.allSettled([entries.refetch(),queryClient.invalidateQueries({queryKey:['shop-stock',biz]}),...['date-report','stock-review','moves','moves-entries'].map(key=>queryClient.invalidateQueries({queryKey:[key,biz]})),queryClient.invalidateQueries({queryKey:['capture-drafts',biz,kind,user]})]);}catch(e){failedWith(e);}finally{busyRef.current=false;setBusy(false);}}
 function reset(){pickGuard.current.cancelAll();activePicks.current=0;setPreparing(false);cancelAi();readAbort.current?.abort();readRun.current+=1;void clearDraftLocal(storeKey);setRestored(false);setInterrupted(false);setReadState('idle');setReadMsg(null);setReadProgress(null);setUnclear([]);setUnmatched([]);setId(crypto.randomUUID());setLocal([]);setPhotos([]);setQualityWarnings({});setD(blankDetails());setConsent(false);setVerified(false);setRecorded(false);setError('');setSavedNote('');setSignedOut(false);setShowMissing(false);setStep('photos');}
 function open(x:Draft){if(!sameCaptureScope(x,biz,kind,user))return;pickGuard.current.cancelAll();activePicks.current=0;setPreparing(false);if(x.status==='recorded')void clearDraftLocal(storeKey);setRestored(false);setInterrupted(false);cancelAi();readAbort.current?.abort();readRun.current+=1;setReadProgress(null);setId(x.id);setPhotos(x.photos);setLocal([]);setD({...blankDetails(),...x.details});setRecorded(x.status==='recorded');setVerified(false);setConsent(false);setError('');setSavedNote(x.status==='recorded'?t(u.recordedNext):'');setSignedOut(false);setShowMissing(false);setStep(x.photos.length?'details':'photos');}
 const picker=(side:string)=> <div className="space-y-2" key={side}><h2 className="font-bold">{t(side==='front'?u.front:side==='back'?u.back:u.pages)}</h2><div className="grid grid-cols-2 gap-2">{[true,false].map(cam=><label key={String(cam)} className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-2 text-sm font-semibold text-primary">{cam?<Camera size={18}/>:<ImagePlus size={18}/>} {t(cam?u.camera:u.gallery)}<input aria-label={`${side} ${cam?'camera':'gallery'}`} type="file" className="sr-only" accept='image/*' capture={cam?'environment':undefined} multiple={!cam&&kind!=='product'} disabled={preparing||busy||recorded} onClick={markPicking} onChange={e=>{const fl=e.target.files;void pick(fl,side).finally(()=>{e.target.value='';});}}/></label>)}</div></div>;
 async function showHistory(){if(preparing||busyRef.current)return;stopReading(null);cancelAi();setError('');const dirty=photos.length>0||local.length>0||JSON.stringify(d)!==JSON.stringify(blankDetails());if(!recorded&&dirty){if(photosPending){setError(t(u.photosPending));return;}busyRef.current=true;setBusy(true);try{await withReconnect(()=>saveDraft(photos));}catch(e){failedWith(e);return;}finally{busyRef.current=false;setBusy(false);}}setStep('history');}
 const field=(k:keyof CaptureDetails,label:{en:string;te:string},type='text')=>{const warning=kind==='product'?PRODUCT_FIELD_WARNINGS[k]:undefined;const unreadable=!!warning&&unclear.includes(warning);return <label key={k} className="block min-w-0 space-y-1"><span className="block font-semibold">{t(label)}</span><input name={k} className={`${input}${unreadable?' border-destructive':''}`} type={type} value={String(d[k]??'')} disabled={recorded||busy} onChange={e=>patch(k,e.target.value)}/></label>;};
 if(restoreFailed)return <div data-voice-state="error"><LoadFailed onRetry={()=>setRestoreAttempt(x=>x+1)}/></div>;
 if(!hydrated)return <div data-voice-state="loading"><Loading/></div>;
 return <div data-voice-state={captureVoiceState({ signedOut, error: !!error, busy: busy || preparing || aiBusy || readState === "reading", recorded, step, hasFiles: all.length > 0, consent, pending: photosPending, verified, readyToUpload: photoReady(kind,all,d.back_not_applicable), missing: missingForStock(kind,d,true).length > 0 })} className="space-y-5">{(interrupted||restored)&&<div role="alert" className="space-y-2 rounded-lg border-2 border-accent bg-accent/15 p-3 text-sm font-semibold"><p>{t(interrupted?u.interrupted:u.restored)}</p><Button variant="outline" size="sm" onClick={()=>{setInterrupted(false);setRestored(false);}}>{t(u.dismiss)}</Button></div>}<div className="flex flex-wrap items-center gap-2"><span className="font-bold text-primary">{t(step==='photos'?(all.length?u.review:u.photos):step==='details'?u.details:u.history)}</span><Button variant="ghost" onClick={()=>void showHistory()} disabled={preparing||busy||local.length>0}>{t(u.history)}</Button></div>
 {step==='history'?<><Button variant="outline" onClick={()=>setStep(photos.length?'details':'photos')}><ArrowLeft/>{t(u.backPhotos)}</Button>{drafts.isLoading?<Loading/>:drafts.error?<LoadFailed onRetry={()=>drafts.refetch()}/>:<><p className="text-sm text-muted-foreground">{t(draftUi.historyNote)}</p><ul className="space-y-2">{drafts.data?.length===0&&<p>{t(u.empty)}</p>}{drafts.data?.map(x=>{const state=captureDraftState(x.photos.length,x.status);const label=state==='recorded'?u.recorded:state==='incomplete'?draftUi.incomplete:u.notInStockShort;return <li key={x.id} className="flex items-center justify-between gap-2 border-b py-3"><span className="min-w-0">{new Date(x.created_at).toLocaleDateString()}{state!=='incomplete'&&<> · {x.photos.length} {t(u.photos)}</>} · <b className={state==='recorded'?'text-primary':'text-destructive'}>{t(label)}</b>{x.review_state&&<span className={`block text-sm font-semibold ${x.review_state==='correction_requested'?'text-destructive':'text-muted-foreground'}`}>{t(chemistReviewLabel[x.review_state])}</span>}{x.review_state==='correction_requested'&&x.review_note&&<span className="block text-sm">“{x.review_note}” <Link to="/stock-records" className="underline">{t(u.openStockRecords)}</Link></span>}</span><Button onClick={()=>open(x)}>{t(u.open)}</Button></li>;})}</ul></>}</>:
 <>{kind==='sale'&&<p className="text-sm font-semibold">{t(saleUi.steps)}</p>}{step==='photos'?<>
 <Button variant="outline" className="h-auto min-h-12 w-full whitespace-normal" disabled={preparing||busy||recorded} onClick={nextPage}>{t(u.nextPage)}<ArrowRight/></Button>
 {kind!=='product'&&<SharedFilesBanner max={Math.max(0,10-all.length)} disabled={preparing||busy||recorded||all.length>=10} onUse={files=>void pick(files,'page')} />}
 {kind==='product'?<div className="grid gap-4 sm:grid-cols-2">{picker('front')}{picker('back')}</div>:picker('page')}
 {kind!=='product'&&<DocumentPicker multiple gallery={false} disabled={preparing||busy||recorded} onFiles={files=>void pick(files,'page')} />}
 {kind!=='product'&&<p className="text-sm text-muted-foreground">{t(documentUploadUi.whatsappBills)}</p>}
 <div className="grid gap-3 sm:grid-cols-2">{all.map((p,i)=><article key={p.key} className="min-w-0 space-y-2 rounded-lg border p-3"><Preview file={p.file} path={p.path} type={p.type} name={`${t(u.original)} ${i+1}`}/><p className="break-all text-sm">{p.name}</p><p className="text-sm text-muted-foreground">{t(p.file?u.pending:u.saved)}</p>{kind==='product'&&qualityWarnings[p.side]?.length?<div role="alert" className="space-y-1 rounded-lg border-2 border-accent bg-accent/15 p-3 text-sm"><p className="font-semibold">{t(photoQualityUi.review)}</p><ul className="list-disc pl-5">{qualityWarnings[p.side]?.map(issue=><li key={issue}>{t(photoQualityUi[issue])}</li>)}</ul><p>{t(photoQualityUi.continue)}</p></div>:null}<div className="flex gap-2"><Button variant="outline" size="icon" title={t(u.remove)} aria-label={`${t(u.remove)} ${i+1}`} disabled={preparing||busy||recorded} onClick={()=>remove(p.key)}><Trash2/></Button><label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm">{t(u.replace)}<input type="file" aria-label={`Replace photo ${i+1}`} className="sr-only" disabled={preparing||busy||recorded} onChange={e=>void pick(e.target.files,p.side,p.key)}/></label></div></article>)}</div>
 {kind==='product'&&<><label className="flex items-center gap-2"><input type="checkbox" checked={d.back_not_applicable} disabled={preparing||busy||recorded} onChange={e=>patch('back_not_applicable',e.target.checked)}/>{t(u.noBack)}</label><div className="grid grid-cols-2 gap-3">{field('bin',u.bin)}{field('quantity',u.quantity,'number')}</div></>}
 <p className="rounded-lg bg-secondary p-3 text-sm">{t(u.lowMemory)}</p><p className="text-sm text-muted-foreground">{t(u.clarity)}</p><label className="flex items-start gap-3 border-t pt-4"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={consent} disabled={preparing||busy||recorded} onChange={e=>setConsent(e.target.checked)}/><span className="text-sm">{t(u.consent)}</span></label>
 {status&&<p role="status">{status}</p>}<Button className="h-auto min-h-12 w-full whitespace-normal" disabled={preparing||busy||recorded||!consent||!photoReady(kind,all,d.back_not_applicable)} onClick={savePhotos}>{t(u.continue)}<ArrowRight/></Button>
 </>:<>
 <Button variant="outline" disabled={preparing||busy} onClick={()=>{stopReading(null);cancelAi();setVerified(false);setStep('photos');}}><ArrowLeft/>{t(u.backPhotos)}</Button>
 {!recorded&&<p className="rounded-lg border-2 border-accent bg-accent/15 p-3 font-bold">{t(kind==='sale'?saleUi.pending:u.notInStock)}</p>}
 {!recorded&&aiMsg&&Object.values(gemmaErrors).includes(aiMsg)&&<div role="alert" className="rounded-lg border-2 border-destructive bg-destructive/5 p-3 font-semibold text-destructive">{t(aiMsg)}</div>}
 {photosPending&&<p role="status" className="rounded-lg border-2 border-accent p-3 text-sm font-semibold">{t(u.photosPending)}</p>}
 <div className="grid gap-3 sm:grid-cols-2">{all.map((p,i)=><Preview key={p.key} file={p.file} path={p.path} type={p.type} name={`${t(u.original)} ${i+1}`}/>)}</div>
 <div role={readState==='error'?'alert':'status'} className="space-y-2 border-l-4 border-accent bg-muted p-3 text-sm">{readState==='reading'?<><p className="font-semibold">{t(readProgress?.stage==='downloading'?readUi.downloading:readProgress?.stage==='recognizing'?readUi.recognizing:readUi.reading)}{readProgress?` ${readProgress.page}/${readProgress.total} · ${readProgress.percent}%`:""}</p><progress className="h-2 w-full" max={100} value={readProgress?.percent??0} aria-label={t(readProgress?.stage==='downloading'?readUi.downloading:readProgress?.stage==='recognizing'?readUi.recognizing:readUi.reading)}/><p>{t(readUi.typeWhileReading)}</p><Button variant="outline" size="sm" onClick={()=>stopReading()}>{t(readUi.stop)}</Button></>:readMsg&&<p className="font-semibold">{t(readMsg)}</p>}{!aiMsg&&<p>{t(readUi.localNotice)}</p>}
 {unmatched.length>0&&<p>{t(readUi.unmatched)} {unmatched.join(', ')}</p>}
 {!recorded&&kind!=='sale'&&readState!=='reading'&&<Button variant="outline" size="sm" disabled={preparing||busy||aiBusy} onClick={()=>{setAiMsg(null);void readPhotos();}}>{t(readUi.again)}</Button>}</div>
 {!recorded&&kind==='sale'&&<p className="text-sm text-muted-foreground">{t(gemmaUi.saleManual)}</p>}
 {!recorded&&kind!=='sale'&&<MetaAiReader kind={kind} paths={photos.map(p=>p.path)} photosPending={photosPending} disabled={preparing||busy||aiBusy} onFill={(f)=>{cancelAi();stopReading(null);const applied=applyReading(kind,dRef.current,f,entries.data??[]);setD(applied.details);setVerified(false);setUnclear(kind==='product'?unresolvedProductFields(['product name','pack','batch','expiry','MRP'],applied.details):[]);setUnmatched(applied.unmatched);}}/>}
 {kind==='product'?<div className="grid gap-3 sm:grid-cols-2">{field('product_name',u.name)}{field('brand',u.brand)}{field('strength',u.strength)}{field('pack',u.pack)}{field('batch',u.batch)}{field('expiry_date',u.expiry,'date')}{field('mrp',u.mrp,'number')}{field('quantity',u.quantity,'number')}{field('bin',u.bin)}{d.ocr_text&&<details className="sm:col-span-2 rounded-lg border p-3 text-sm"><summary className="cursor-pointer font-semibold">{t(u.ocrText)}</summary><pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words font-sans">{d.ocr_text}</pre></details>}</div>:<>
 {kind==='purchase'&&<div className="grid gap-3 sm:grid-cols-2">{field('supplier',u.supplier)}{field('invoice',u.invoice)}</div>}{field('date',u.date,'date')}
 {entries.isLoading?<Loading/>:entries.error?<LoadFailed onRetry={()=>entries.refetch()}/>:d.lines.map((line,i)=><section key={i} className="space-y-3 border-t pt-4"><h2 className="font-bold">{i+1}{!line.entry_id&&line.product_name&&kind==='sale'?<span className="font-normal"> · {t(readUi.readLabel)} {line.product_name}</span>:null}</h2>{kind==='sale'?<SaleStockPicker rows={entries.data??[]} value={line.entry_id} disabled={preparing||busy||recorded} onChange={id=>patch('lines',d.lines.map((l,j)=>j===i?{...l,entry_id:id}:l))}/>:<label className="block">{t(u.existing)}<select className={input} value={line.entry_id} disabled={preparing||busy||recorded} onChange={e=>patch('lines',d.lines.map((l,j)=>j===i?{...l,entry_id:e.target.value}:l))}><option value="">{t(kind==='purchase'?u.newItem:u.existing)}</option>{entries.data?.map(e=><option key={e.id} value={e.id}>{e.product_name}{e.batch?` · ${e.batch}`:''} ({e.quantity})</option>)}</select></label>}
 <div className="grid grid-cols-2 gap-3">{(kind==='purchase'&&!line.entry_id?['product_name','pack','batch','expiry_date','mrp','quantity','rate']:['quantity','rate']).map(k=>{const key=k as keyof typeof line;const labels={product_name:u.name,pack:u.pack,batch:u.batch,expiry_date:u.expiry,mrp:u.mrp,quantity:u.quantity,rate:u.rate,entry_id:u.existing};return <label key={k} className="block min-w-0">{t(labels[key])}<input name={`line-${i}-${k}`} className={input} type={k==='expiry_date'?'date':['quantity','rate','mrp'].includes(k)?'number':'text'} value={line[key]} disabled={preparing||busy||recorded} onChange={e=>patch('lines',d.lines.map((l,j)=>j===i?{...l,[key]:e.target.value}:l))}/></label>;})}</div>
 <Button variant="ghost" disabled={preparing||busy||recorded||d.lines.length===1} onClick={()=>patch('lines',d.lines.filter((_,j)=>j!==i))}><Trash2/>{t(u.remove)}</Button></section>)}
 <Button variant="outline" disabled={preparing||busy||recorded||d.lines.length>=60} onClick={()=>patch('lines',[...d.lines,blankLine()])}>{t(u.newLine)}</Button></>}
 {kind==='sale'&&<section aria-live="polite" className="rounded-xl border-2 border-primary p-3"><h2 className="font-bold">{t(saleUi.total)}</h2><p className="text-xl font-bold">{saleTotal===null?t(saleUi.incomplete):new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(saleTotal/100)}</p></section>}
 {!recorded&&unclear.length>0&&<p role="status" className="rounded-lg border-2 border-destructive/40 bg-destructive/5 p-3 font-semibold text-destructive">{t(readUi.unclear)} {unclear.join(', ')}</p>}
 {!recorded&&<><label className="flex items-start gap-3 border-t pt-4"><input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={verified} disabled={preparing||busy||aiBusy||readState==='reading'} onChange={e=>{setVerified(e.target.checked);if(e.target.checked)setError('');}}/><span className="font-semibold">{t(u.verify)}</span></label><Button className="h-auto min-h-14 w-full whitespace-normal text-lg" disabled={preparing||busy||aiBusy||readState==='reading'} onClick={()=>void saveToStock()}>{t(kind==='sale'?saleUi.record:u.record)}</Button>{showMissing&&missing.length>0&&<div role="alert" className="rounded-lg border-2 border-destructive p-3 font-semibold text-destructive"><p>{t(u.fillToSave)}</p><ul className="list-disc pl-5">{missing.map(m=><li key={m.en}>{t(m)}</li>)}</ul></div>}<Button variant="ghost" disabled={preparing||busy} onClick={()=>void saveDetails()}>{t(u.saveDetails)}</Button></>}
 </>}
 {signedOut&&<SignedOut here={here} text={u.signedOut}/>}{error&&<p role="alert" className="font-semibold text-destructive">{error}</p>}{savedNote&&<p role="status" className="font-semibold text-primary">{savedNote}</p>}
 <Button variant="secondary" disabled={preparing||busy||!recorded} onClick={reset}><ImagePlus/>{t(u.next)}</Button>
 </>}
 <nav className="flex flex-wrap gap-4 border-t pt-4"><Link to="/stock-records" className="font-semibold text-primary underline">{t(u.stock)}</Link><Link to="/stock-moves" className="font-semibold text-primary underline">{t(u.moves)}</Link><Link to="/stock-report" className="font-semibold text-primary underline">{t({en:'Date-range report',te:'తేదీల నివేదిక'})}</Link></nav>
 </div>;
}
