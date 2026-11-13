export type CaptureKind = 'product' | 'purchase' | 'sale';
export type CaptureStep = 'photos' | 'details' | 'history';
export type CapturePhoto = { path: string; name: string; type: string; side: string; size: number };
export type CaptureLine = { entry_id: string; product_name: string; quantity: string; rate: string; pack: string; batch: string; expiry_date: string; mrp: string };
export type CaptureDetails = { product_name: string; brand: string; strength: string; ocr_text: string; pack: string; batch: string; expiry_date: string; mrp: string; quantity: string; bin: string; back_not_applicable: boolean; supplier: string; invoice: string; date: string; lines: CaptureLine[] };
export const blankLine = (): CaptureLine => ({entry_id:'',product_name:'',quantity:'1',rate:'',pack:'',batch:'',expiry_date:'',mrp:''});
export const blankDetails = (): CaptureDetails => ({product_name:'',brand:'',strength:'',ocr_text:'',pack:'',batch:'',expiry_date:'',mrp:'',quantity:'1',bin:'',back_not_applicable:false,supplier:'',invoice:'',date:'',lines:[blankLine()]});
export function photoReady(kind: CaptureKind, photos: {side:string}[], noBack: boolean) {
 return kind === 'product' ? photos.some(p=>p.side==='front') && (noBack || photos.some(p=>p.side==='back')) : photos.length>0 && photos.length<=10;
}
export function detailsReady(kind:CaptureKind,d:CaptureDetails) {
 const qty=(v:string)=>v.trim()!=='' && Number.isFinite(Number(v)) && Number(v)>0 && Number(v)<=1000000;
 if(kind==='product') return d.product_name.trim().length>0 && d.quantity.trim()!=='' && Number.isFinite(Number(d.quantity)) && Number(d.quantity)>=0 && Number(d.quantity)<=1000000;
 return (kind!=='purchase'|| (!!d.supplier.trim()&&!!d.invoice.trim())) && d.lines.length>0 && d.lines.length<=60 && d.lines.every(l=>qty(l.quantity) && (!!l.entry_id || (kind==='purchase'&&!!l.product_name.trim())));
}
/** Photo save never records inventory and a failure never advances the review. */
export async function persistPhotoReview<T>(save:()=>Promise<T>, next:(draft:T)=>void) { const draft=await save(); next(draft); return draft; }

/** A picker result is valid only for the current draft and, for product photos, the latest run on that side. */
export type PhotoPickToken = { epoch:number; channel:string; run:number };
export class PhotoPickGuard {
 private epoch=0;
 private runs=new Map<string,number>();
 start(channel:string):PhotoPickToken {
  const run=(this.runs.get(channel)??0)+1;
  this.runs.set(channel,run);
  return {epoch:this.epoch,channel,run};
 }
 accepts(token:PhotoPickToken):boolean {
  return token.epoch===this.epoch && this.runs.get(token.channel)===token.run;
 }
 cancelAll():void {
  this.epoch+=1;
  this.runs.clear();
 }
}
export function sameCaptureScope(a:{business_id:string;operation:string;created_by:string}, business:string,kind:CaptureKind,user:string) {return a.business_id===business && a.operation===kind && a.created_by===user;}
export type CaptureDraftState = 'incomplete' | 'not-recorded' | 'recorded';
export function captureDraftState(photoCount:number,status:string):CaptureDraftState {
 if(status==='recorded')return 'recorded';
 return photoCount>0?'not-recorded':'incomplete';
}
const productUnclearField:Record<string,'product_name'|'pack'|'batch'|'expiry_date'|'mrp'>={
 'product name':'product_name',pack:'pack',batch:'batch',expiry:'expiry_date',MRP:'mrp',
};
export function unresolvedProductFields(fields:readonly string[],details:Pick<CaptureDetails,'product_name'|'pack'|'batch'|'expiry_date'|'mrp'>):string[] {
 return fields.filter(label=>{const key=productUnclearField[label];return key? !details[key].trim():true;});
}
const p=(en:string,te:string)=>({en,te});
export const captureTitles={product:p('Product photos','ఉత్పత్తి ఫోటోలు'),purchase:p('Purchase invoice','కొనుగోలు ఇన్వాయిస్'),sale:p('Handwritten sales bill','చేతిరాత అమ్మకాల బిల్లు')};
export const draftUi={
 historyNote:p('Drafts are not stock. Only “Saved to stock” records appear in Stock records.','డ్రాఫ్ట్‌లు స్టాక్ కావు. “స్టాక్‌లో సేవ్ అయింది” అని పూర్తయిన రికార్డులే స్టాక్ రికార్డుల్లో కనిపిస్తాయి.'),
 incomplete:p('Incomplete draft — no photos uploaded; not in stock.','అసంపూర్ణ డ్రాఫ్ట్ — ఫోటోలు అప్‌లోడ్ కాలేదు; స్టాక్‌లో లేదు.'),
};
export const captureUi={
 nextPage:p('Next page (without saving)','సేవ్ చేయకుండా తదుపరి పేజీ'),
 photosPending:p('Photos are incomplete or not uploaded. Enter details here, then go back and save the photos before recording stock.','ఫోటోలు అసంపూర్ణంగా ఉన్నాయి లేదా అప్‌లోడ్ కాలేదు. ఇక్కడ వివరాలు నమోదు చేసి, స్టాక్ నమోదు చేసే ముందు వెనక్కి వెళ్లి ఫోటోలు సేవ్ చేయండి.'),
 photos:p('Photos','ఫోటోలు'), review:p('Photo review','ఫోటో సమీక్ష'), details:p('Details','వివరాలు'), history:p('Saved drafts & details','సేవ్ చేసిన డ్రాఫ్ట్‌లు & వివరాలు'),
 camera:p('Camera / retake','కెమెరా / మళ్ళీ తీయండి'),gallery:p('Gallery / files','గ్యాలరీ / ఫైళ్ళు'),front:p('Front label','ముందు లేబుల్'),back:p('Back label','వెనుక లేబుల్'),pages:p('Bill pages','బిల్లు పేజీలు'),
 remove:p('Remove','తొలగించండి'),replace:p('Replace','మార్చండి'),pending:p('Not uploaded','అప్‌లోడ్ కాలేదు'),saved:p('Original saved privately','అసలు ఫోటో ప్రైవేట్‌గా సేవ్ అయింది'),saving:p('Saving originals','అసలు ఫోటోలు సేవ్ అవుతున్నాయి'),
 continue:p('Save photos & continue','ఫోటోలు సేవ్ చేసి కొనసాగండి'),backPhotos:p('Back to photos','ఫోటోలకు తిరిగి'),next:p('Upload next','తదుపరి అప్‌లోడ్'),open:p('Open','తెరవండి'),
 clarity:p('Check that all text is clear, in focus and not cut off. No automatic clarity check has been run.','వచనం స్పష్టంగా, ఫోకస్‌లో, కత్తిరించకుండా ఉందో చూడండి. ఆటోమేటిక్ స్పష్టత తనిఖీ జరగలేదు.'),
 consent:p('I checked these photos and agree to store the originals privately for this shop. This does not verify any medicine or transaction details.','ఫోటోలు చూసి ఈ షాప్ కోసం అసలైనవి ప్రైవేట్‌గా నిల్వ చేయడానికి అంగీకరిస్తున్నాను. ఇది మందుల లేదా లావాదేవీ వివరాల నిర్ధారణ కాదు.'),
 interrupted:p('The phone closed the browser while the camera was open (low memory). Your details and earlier photos are kept. Take the missing photo again — or take it with the camera app first and choose it from Gallery / files.','కెమెరా తెరిచి ఉన్నప్పుడు ఫోన్ బ్రౌజర్‌ను మూసివేసింది (తక్కువ మెమరీ). మీ వివరాలు, ముందు ఫోటోలు సురక్షితంగా ఉన్నాయి. మిగిలిన ఫోటో మళ్ళీ తీయండి — లేదా ముందు కెమెరా యాప్‌తో తీసి గ్యాలరీ / ఫైళ్ళు నుండి ఎంచుకోండి.'),
 restored:p('Unsaved photos and details were kept on this phone and restored.','సేవ్ చేయని ఫోటోలు, వివరాలు ఈ ఫోన్‌లో ఉంచి తిరిగి తెచ్చాం.'),
 dismiss:p('OK','సరే'),
 lowMemory:p('If the phone says "low memory" after taking a photo: close other apps, or take the photo with the camera app first and then use Gallery / files.','ఫోటో తీసిన తర్వాత "తక్కువ మెమరీ" అని వస్తే: ఇతర యాప్‌లు మూసివేయండి, లేదా ముందు కెమెరా యాప్‌తో ఫోటో తీసి, తర్వాత గ్యాలరీ / ఫైళ్ళు వాడండి.'),
 noBack:p('Back label not applicable','వెనుక లేబుల్ వర్తించదు'), failed:p('Not saved. Your photos are still here. Check your connection and retry.','సేవ్ కాలేదు. మీ ఫోటోలు ఇక్కడే ఉన్నాయి. కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి.'),
 photoSaveFailed:p('A photo did not reach private storage. Both photos are still on this phone; retry Save photos & continue.','ఒక ఫోటో ప్రైవేట్ స్టోరేజ్‌కు చేరలేదు. రెండు ఫోటోలు ఈ ఫోన్‌లోనే ఉన్నాయి; ఫోటోలు సేవ్ చేసి కొనసాగండి మళ్ళీ నొక్కండి.'),
 photosRequired:p('Front and back photos were not both saved. Go back, check both previews, then retry.','ముందు, వెనుక ఫోటోలు రెండూ సేవ్ కాలేదు. వెనక్కి వెళ్లి రెండు ప్రివ్యూలు చూసి మళ్ళీ ప్రయత్నించండి.'),
 detailsRejected:p('Stock was not saved because one or more details were rejected. Check the highlighted fields and quantities.','ఒకటి లేదా ఎక్కువ వివరాలు సరిపోక స్టాక్ సేవ్ కాలేదు. చూపించిన ఫీల్డులు, పరిమాణాలు తనిఖీ చేయండి.'),
 accessChanged:p('Stock was not saved because this session no longer has access to the selected shop. Reopen the shop and retry.','ఎంచుకున్న షాప్‌కు ఈ సెషన్‌కు ఇక అనుమతి లేక స్టాక్ సేవ్ కాలేదు. షాప్‌ను మళ్ళీ తెరిచి ప్రయత్నించండి.'),
 reviewRequired:p('Stock was not saved because the review was incomplete. Check both photos, every detail and the confirmation box.','సమీక్ష పూర్తికాక స్టాక్ సేవ్ కాలేదు. రెండు ఫోటోలు, ప్రతి వివరం, నిర్ధారణ బాక్స్ తనిఖీ చేయండి.'),
 badFile:p('Use JPG, PNG, WebP, HEIC/HEIF or PDF. Photos up to 40 MB are shrunk automatically; PDFs up to 20 MB; 10 pages. Product labels must be photos.','JPG, PNG, WebP, HEIC/HEIF లేదా PDF వాడండి. 40 MB వరకు ఫోటోలు ఆటోమేటిక్‌గా చిన్నవి అవుతాయి; PDF 20 MB వరకు; 10 పేజీలు. ఉత్పత్తి లేబుల్స్ ఫోటోలు కావాలి.'),
 off:p('Photo reading is unavailable. Enter and check the details manually; nothing has been extracted or verified.','ఫోటో చదవడం అందుబాటులో లేదు. వివరాలు చేతితో నమోదు చేసి తనిఖీ చేయండి; ఏ వివరాలు చదవబడలేదు లేదా నిర్ధారించబడలేదు.'),
 verify:p('I checked every detail and quantity against the photo.','ప్రతి వివరం, పరిమాణం ఫోటోతో సరిచూశాను.'),
 record:p('Save to stock','స్టాక్‌లో సేవ్ చేయండి'),recorded:p('Saved to stock ✓','స్టాక్‌లో సేవ్ అయింది ✓'),
 recordedNext:p('Saved to stock ✓ Tap "Upload next" for the next one.','స్టాక్‌లో సేవ్ అయింది ✓ తదుపరి దానికి "తదుపరి అప్‌లోడ్" నొక్కండి.'),
 notInStock:p('Not in stock yet. Fill the details, tick the box and tap "Save to stock".','ఇంకా స్టాక్‌లో లేదు. వివరాలు నింపి, బాక్స్ టిక్ చేసి "స్టాక్‌లో సేవ్ చేయండి" నొక్కండి.'),
 notInStockShort:p('Not in stock yet','ఇంకా స్టాక్‌లో లేదు'),openStockRecords:p('Fix in Stock records','స్టాక్ రికార్డుల్లో సరిచేయండి'),
 fillToSave:p('To save to stock, fill:','స్టాక్‌లో సేవ్ చేయడానికి నింపండి:'),
 tickToSave:p('Tick the box "I checked every detail…" above the button.','బటన్ పైన ఉన్న "ప్రతి వివరం… సరిచూశాను" బాక్స్ టిక్ చేయండి.'),
 eachLinePurchase:p('every line: stock item or product name, and quantity','ప్రతి వరుస: స్టాక్ వస్తువు లేదా ఉత్పత్తి పేరు, పరిమాణం'),
 eachLineSale:p('every line: stock item and quantity','ప్రతి వరుస: స్టాక్ వస్తువు, పరిమాణం'),
 signedOut:p('This phone was signed out, so this was not saved. Tap "Open my shop again", then save once more.','ఈ ఫోన్ సైన్ అవుట్ అయింది, కాబట్టి ఇది సేవ్ కాలేదు. "మీ షాప్ మళ్ళీ తెరవండి" నొక్కి, మళ్ళీ సేవ్ చేయండి.'),
 signedOutPage:p('This phone was signed out. Tap "Open my shop again" to continue.','ఈ ఫోన్ సైన్ అవుట్ అయింది. కొనసాగించడానికి "మీ షాప్ మళ్ళీ తెరవండి" నొక్కండి.'),
 openShopAgain:p('Open my shop again','మీ షాప్ మళ్ళీ తెరవండి'),
 reconnecting:p('Reconnecting this phone to your shop…','ఈ ఫోన్‌ను మీ షాప్‌కు మళ్ళీ కలుపుతోంది…'),
 stock:p('Stock records & expiry','స్టాక్ రికార్డులు & గడువు'),moves:p('Movement history','కదలికల చరిత్ర'),empty:p('No saved drafts for this operation.','ఈ పనికి సేవ్ చేసిన డ్రాఫ్ట్‌లు లేవు.'),
 saveDetails:p('Save and finish later','సేవ్ చేసి తర్వాత పూర్తి చేయండి'),detailSaved:p('Saved for later. Not in stock yet: open it from "Saved drafts" and tap "Save to stock".','తర్వాత కోసం సేవ్ అయింది. ఇంకా స్టాక్‌లో లేదు: "సేవ్ చేసిన డ్రాఫ్ట్‌లు"లో తెరిచి "స్టాక్‌లో సేవ్ చేయండి" నొక్కండి.'),
 newLine:p('Add line','వరుస చేర్చండి'),existing:p('Stock item','స్టాక్ వస్తువు'),newItem:p('New product (purchase only)','కొత్త ఉత్పత్తి (కొనుగోలు మాత్రమే)'),name:p('Product name','ఉత్పత్తి పేరు'),brand:p('Brand / company','బ్రాండ్ / కంపెనీ'),strength:p('Strength','శక్తి (స్ట్రెంత్)'),ocrText:p('Text read from the photo','ఫోటో నుండి చదివిన వచనం'),pack:p('Pack','ప్యాక్'),batch:p('Batch','బ్యాచ్'),expiry:p('Expiry','గడువు'),mrp:p('MRP','ఎంఆర్‌పి'),quantity:p('Quantity','పరిమాణం'),bin:p('Bin','బిన్'),supplier:p('Supplier','సరఫరాదారు'),invoice:p('Invoice number','ఇన్వాయిస్ సంఖ్య'),date:p('Date','తేదీ'),rate:p('Rate','ధర'),original:p('Original photo','అసలు ఫోటో'),savedOnly:p('Photos saved. Now fill the details and tap "Save to stock".','ఫోటోలు సేవ్ అయ్యాయి. ఇప్పుడు వివరాలు నింపి "స్టాక్‌లో సేవ్ చేయండి" నొక్కండి.'),
};
type T={en:string;te:string};
/** What still stops "Save to stock", in plain words. Empty exactly when detailsReady(kind,d) and the check box is ticked. */
export function missingForStock(kind:CaptureKind,d:CaptureDetails,verified:boolean):T[] {
 const out:T[]=[];const u=captureUi;
 if(kind==='product'){
  if(!d.product_name.trim())out.push(u.name);
  const q=d.quantity.trim();if(q===''||!Number.isFinite(Number(q))||Number(q)<0||Number(q)>1000000)out.push(u.quantity);
 }else{
  if(kind==='purchase'){if(!d.supplier.trim())out.push(u.supplier);if(!d.invoice.trim())out.push(u.invoice);}
  const qty=(v:string)=>v.trim()!==''&&Number.isFinite(Number(v))&&Number(v)>0&&Number(v)<=1000000;
  const lineOk=d.lines.length>0&&d.lines.length<=60&&d.lines.every(l=>qty(l.quantity)&&(!!l.entry_id||(kind==='purchase'&&!!l.product_name.trim())));
  if(!lineOk)out.push(kind==='purchase'?u.eachLinePurchase:u.eachLineSale);
 }
 if(!verified)out.push(u.tickToSave);
 return out;
}
/** Storage refused the upload because this exact file is already there (an earlier try, or the same photo sent twice). */
export function isAlreadyUploaded(error:{message?:string;error?:string;statusCode?:string|number}|null|undefined):boolean {
 if(!error)return false;
 const text=`${error.message??''} ${error.error??''}`.toLowerCase();
 return String(error.statusCode??'')==='409'||text.includes('already exists')||text.includes('duplicate');
}
export type CaptureSaveProblem='photo'|'photos'|'details'|'access'|'review'|'unknown';
/** Convert RPC/storage failures to safe, actionable UI categories without exposing database details. */
export function captureSaveProblem(error:unknown):CaptureSaveProblem {
 const e=error as {message?:unknown;error?:unknown;code?:unknown;statusCode?:unknown}|null;
 const text=`${e?.message??''} ${e?.error??''} ${e?.code??''} ${e?.statusCode??''}`.toLowerCase();
 if(text.includes('bad_photo')||text.includes('photo_missing')||text.includes('storage'))return 'photo';
 if(text.includes('photos_required'))return 'photos';
 if(['details_required','bad_qty','lines_required','invoice_required','name_required'].some(x=>text.includes(x)))return 'details';
 if(text.includes('not_allowed')||text.includes('permission denied')||text.includes('row-level security')||text.includes('jwt'))return 'access';
 if(text.includes('review_required'))return 'review';
 return 'unknown';
}
/** On-device reading stops after this long, so a slow phone never keeps staff waiting. */
export const READ_TIME_LIMIT_MS=90_000;

// ---------- Photo reading (suggestions only) ----------
/** Stored label text is capped so a submission stays well under the 60 kB draft limit. */
export const OCR_TEXT_LIMIT = 4000;
type Num = number | string | null | undefined;
type ReadLine = { product_name?: string | null; pack?: string | null; batch?: string | null; expiry_date?: string | null; mrp?: Num; quantity?: Num; rate?: Num };
export type ReadFields = {
  product_name?: string | null; strength?: string | null; pack?: string | null; batch?: string | null; expiry_date?: string | null; mrp?: Num;
  /** Raw text read on the phone, kept with the submission so a reviewer can compare it with the photo. */
  extracted_text?: string | null;
  supplier?: string | null; invoice?: string | null; date?: string | null; lines?: ReadLine[]; unclear?: string[];
};
const str = (v: unknown) => (v == null ? '' : String(v).trim());
const num = (v: Num) => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return v == null || String(v).trim() === '' || !Number.isFinite(n) || n < 0 ? '' : String(n); };
const isoDate = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : '');
// Lower case, letters and digits only, so "Dolo 650 MG" and "dolo-650mg" compare equal.
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
/** Best stock match: same normalised name, or one name contains the other (at least 4 letters). */
export function matchEntry(name: string, entries: { id: string; product_name: string }[]): string {
  const n = norm(name);
  if (n.length < 3) return '';
  const exact = entries.find((e) => norm(e.product_name) === n);
  if (exact) return exact.id;
  const part = entries.find((e) => { const m = norm(e.product_name); return m.length >= 4 && n.length >= 4 && (m.includes(n) || n.includes(m)); });
  return part?.id ?? '';
}
/** Fill only EMPTY fields with what was read; never overwrite what staff typed. Returns names not matched to stock. */
export function applyReading(kind: CaptureKind, d: CaptureDetails, f: ReadFields, entries: { id: string; product_name: string }[]): { details: CaptureDetails; unmatched: string[] } {
  const keep = (cur: string, v: string) => (cur.trim() ? cur : v);
  if (kind === 'product') {
    // Add the strength to the name only when the name does not already carry it ("Pan 40" + "40 mg" stays "Pan 40").
    const base = str(f.product_name), strength = str(f.strength), digits = strength.match(/\d+(?:\.\d+)?/)?.[0] ?? '';
    const already = !!digits && new RegExp(`(^|[^0-9.])${digits.replace('.', '\\.')}([^0-9]|$)`).test(base);
    const name = (already ? [base] : [base, strength]).filter(Boolean).join(' ').replace(/\s+/g, ' ');
    return { details: { ...d, product_name: keep(d.product_name, name), strength: keep(d.strength ?? '', str(f.strength)), ocr_text: keep(d.ocr_text ?? '', str(f.extracted_text).slice(0, OCR_TEXT_LIMIT)), pack: keep(d.pack, str(f.pack)), batch: keep(d.batch, str(f.batch)), expiry_date: keep(d.expiry_date, isoDate(f.expiry_date)), mrp: keep(d.mrp, num(f.mrp)) }, unmatched: [] };
  }
  // Quantity starts at 1 (owner, 8 Nov 2026), so only a chosen item or a typed name counts as typed by hand.
  const typed = d.lines.filter((l) => l.entry_id || l.product_name.trim());
  const unmatched: string[] = [];
  const read = (f.lines ?? []).slice(0, 60).map((l) => {
    const name = str(l.product_name);
    const entry_id = matchEntry(name, entries);
    if (!entry_id && name) unmatched.push(name);
    return { ...blankLine(), entry_id, product_name: name, quantity: num(l.quantity) || '1', rate: num(l.rate), pack: str(l.pack), batch: str(l.batch), expiry_date: isoDate(l.expiry_date), mrp: num(l.mrp) };
  });
  return {
    details: { ...d, supplier: keep(d.supplier, str(f.supplier)), invoice: keep(d.invoice, str(f.invoice)), date: keep(d.date, isoDate(f.date)), lines: typed.length ? d.lines : read.length ? read : d.lines },
    unmatched: kind === 'sale' ? unmatched : [],
  };
}
export const readUi = {
  reading: p('Preparing the on-device reader…', 'ఈ పరికరంలో చదివే సదుపాయాన్ని సిద్ధం చేస్తోంది…'),
  downloading: p('Downloading a saved photo…', 'సేవ్ చేసిన ఫోటోను డౌన్‌లోడ్ చేస్తోంది…'),
  recognizing: p('Reading text on this device…', 'ఈ పరికరంలో వచనాన్ని చదువుతోంది…'),
  read: p('Read on this device. These are suggestions: check every value against the photo.', 'ఈ పరికరంలో చదివింది. ఇవి సూచనలు మాత్రమే: ప్రతి విలువను ఫోటోతో సరిచూడండి.'),
  again: p('Read the photo on this phone (slow)', 'ఈ ఫోన్‌లో ఫోటో చదవండి (నెమ్మదిగా)'),
  unclear: p('Not clear, please check:', 'స్పష్టంగా లేదు, తనిఖీ చేయండి:'),
  unmatched: p('Not found in stock, pick the item:', 'స్టాక్‌లో దొరకలేదు, వస్తువును ఎంచుకోండి:'),
  fieldUnclear: p('Not read clearly — check the photo or enter this manually.', 'స్పష్టంగా చదవలేదు — ఫోటోను తనిఖీ చేయండి లేదా చేతితో నమోదు చేయండి.'),
  localNotice: p('OCR runs in this browser after its engine and language data load. Photos are processed here, not sent to an AI reading service. Check every suggestion; handwriting may not read reliably.', 'ఇంజిన్, భాష డేటా లోడ్ అయిన తర్వాత OCR ఈ బ్రౌజర్‌లోనే నడుస్తుంది. ఫోటోలు ఇక్కడే ప్రాసెస్ అవుతాయి; AI చదివే సేవకు పంపబడవు. ప్రతి సూచనను తనిఖీ చేయండి; చేతిరాతను సరిగ్గా చదవకపోవచ్చు.'),
  noText: p('No clear text was detected. Enter the details manually.', 'స్పష్టమైన వచనం గుర్తించబడలేదు. వివరాలను చేతితో నమోదు చేయండి.'),
  manualOnly: p('Handwritten sales bills are not read automatically. Enter and check each line manually.', 'చేతిరాత అమ్మకాల బిల్లులు ఆటోమేటిక్‌గా చదవబడవు. ప్రతి వరుసను చేతితో నమోదు చేసి తనిఖీ చేయండి.'),
  unsupportedFormat: p('On-device reading supports JPEG, PNG, and WebP photos only. PDF and HEIC/HEIF need manual entry or a converted photo.', 'ఈ పరికరంలో చదవడానికి JPEG, PNG, WebP ఫోటోలు మాత్రమే మద్దతు. PDF, HEIC/HEIF కోసం చేతితో నమోదు చేయండి లేదా ఫోటోగా మార్చండి.'),
  tooLarge: p('This photo is too large for on-device reading. Use a smaller JPEG, PNG, or WebP photo, or type the details.', 'ఈ పరికరంలో చదవడానికి ఫోటో చాలా పెద్దది. చిన్న JPEG, PNG, WebP ఫోటో వాడండి లేదా వివరాలు టైప్ చేయండి.'),
  failed: p('On-device reading did not complete. The saved photos are unchanged; retry or enter the details manually.', 'ఈ పరికరంలో చదవడం పూర్తి కాలేదు. సేవ్ చేసిన ఫోటోలు మారలేదు; మళ్ళీ ప్రయత్నించండి లేదా వివరాలను చేతితో నమోదు చేయండి.'),
  readLabel: p('Read:', 'చదివింది:'),
  typeWhileReading: p('You can keep typing while it reads. It only fills empty boxes.', 'చదువుతున్నప్పుడు కూడా టైప్ చేయవచ్చు. ఇది ఖాళీ బాక్సులను మాత్రమే నింపుతుంది.'),
  stop: p('Stop reading and type', 'చదవడం ఆపి టైప్ చేయండి'),
  stopped: p('Reading stopped. Type the details.', 'చదవడం ఆపాం. వివరాలు టైప్ చేయండి.'),
  tooSlow: p('Reading took too long on this phone, so it was stopped. Type the details.', 'ఈ ఫోన్‌లో చదవడానికి చాలా సమయం పట్టింది, అందుకే ఆపాం. వివరాలు టైప్ చేయండి.'),
};

/** A reading belongs to the photos it read. After a retake the draft holds new photos, so an older reading that
 *  finishes late must not fill the new draft (#203). True when every read path is still on the draft. */
export function readStillCurrent(readPaths: string[] | undefined, photos: { path: string }[] | null | undefined): boolean {
  if (!readPaths || !readPaths.length) return true;
  const now = new Set((photos ?? []).map((ph) => ph.path));
  return readPaths.every((p) => now.has(p));
}
