export type CaptureKind = 'product' | 'purchase' | 'sale';
export type CaptureStep = 'photos' | 'details' | 'history';
export type CapturePhoto = { path: string; name: string; type: string; side: string; size: number };
export type CaptureLine = { entry_id: string; product_name: string; quantity: string; rate: string; pack: string; batch: string; expiry_date: string; mrp: string };
export type CaptureDetails = { product_name: string; pack: string; batch: string; expiry_date: string; mrp: string; quantity: string; bin: string; back_not_applicable: boolean; supplier: string; invoice: string; date: string; lines: CaptureLine[] };
export const blankLine = (): CaptureLine => ({entry_id:'',product_name:'',quantity:'',rate:'',pack:'',batch:'',expiry_date:'',mrp:''});
export const blankDetails = (): CaptureDetails => ({product_name:'',pack:'',batch:'',expiry_date:'',mrp:'',quantity:'',bin:'',back_not_applicable:false,supplier:'',invoice:'',date:'',lines:[blankLine()]});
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
export function sameCaptureScope(a:{business_id:string;operation:string;created_by:string}, business:string,kind:CaptureKind,user:string) {return a.business_id===business && a.operation===kind && a.created_by===user;}
const p=(en:string,te:string)=>({en,te});
export const captureTitles={product:p('Product photos','ఉత్పత్తి ఫోటోలు'),purchase:p('Purchase invoice','కొనుగోలు ఇన్వాయిస్'),sale:p('Handwritten sales bill','చేతిరాత అమ్మకాల బిల్లు')};
export const captureUi={
 photos:p('Photos','ఫోటోలు'), review:p('Photo review','ఫోటో సమీక్ష'), details:p('Details','వివరాలు'), history:p('Saved drafts & details','సేవ్ చేసిన డ్రాఫ్ట్‌లు & వివరాలు'),
 camera:p('Camera / retake','కెమెరా / మళ్ళీ తీయండి'),gallery:p('Gallery / files','గ్యాలరీ / ఫైళ్ళు'),front:p('Front label','ముందు లేబుల్'),back:p('Back label','వెనుక లేబుల్'),pages:p('Bill pages','బిల్లు పేజీలు'),
 remove:p('Remove','తొలగించండి'),replace:p('Replace','మార్చండి'),pending:p('Not uploaded','అప్‌లోడ్ కాలేదు'),saved:p('Original saved privately','అసలు ఫోటో ప్రైవేట్‌గా సేవ్ అయింది'),saving:p('Saving originals','అసలు ఫోటోలు సేవ్ అవుతున్నాయి'),
 continue:p('Save photos & continue','ఫోటోలు సేవ్ చేసి కొనసాగండి'),backPhotos:p('Back to photos','ఫోటోలకు తిరిగి'),next:p('Upload next','తదుపరి అప్‌లోడ్'),open:p('Open','తెరవండి'),
 clarity:p('Check that all text is clear, in focus and not cut off. No automatic clarity check has been run.','వచనం స్పష్టంగా, ఫోకస్‌లో, కత్తిరించకుండా ఉందో చూడండి. ఆటోమేటిక్ స్పష్టత తనిఖీ జరగలేదు.'),
 consent:p('I checked these photos and agree to store the originals privately for this shop. This does not verify any medicine or transaction details.','ఫోటోలు చూసి ఈ షాప్ కోసం అసలైనవి ప్రైవేట్‌గా నిల్వ చేయడానికి అంగీకరిస్తున్నాను. ఇది మందుల లేదా లావాదేవీ వివరాల నిర్ధారణ కాదు.'),
 lowMemory:p('If the phone says "low memory" after taking a photo: close other apps, or take the photo with the camera app first and then use Gallery / files.','ఫోటో తీసిన తర్వాత "తక్కువ మెమరీ" అని వస్తే: ఇతర యాప్‌లు మూసివేయండి, లేదా ముందు కెమెరా యాప్‌తో ఫోటో తీసి, తర్వాత గ్యాలరీ / ఫైళ్ళు వాడండి.'),
 noBack:p('Back label not applicable','వెనుక లేబుల్ వర్తించదు'), failed:p('Not saved. Your photos are still here. Check your connection and retry.','సేవ్ కాలేదు. మీ ఫోటోలు ఇక్కడే ఉన్నాయి. కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి.'),
 badFile:p('Use JPG, PNG, WebP, HEIC/HEIF or PDF, up to 10 MB each and 10 pages. Product labels must be images.','JPG, PNG, WebP, HEIC/HEIF లేదా PDF వాడండి. ఒక్కో ఫైల్ 10 MB వరకు, 10 పేజీలు. ఉత్పత్తి లేబుల్స్ ఫోటోలు కావాలి.'),
 off:p('Photo reading is unavailable. Enter and check the details manually; nothing has been extracted or verified.','ఫోటో చదవడం అందుబాటులో లేదు. వివరాలు చేతితో నమోదు చేసి తనిఖీ చేయండి; ఏ వివరాలు చదవబడలేదు లేదా నిర్ధారించబడలేదు.'),
 verify:p('I corrected and verified every detail and quantity. Record this once in shop stock.','ప్రతి వివరాన్ని, పరిమాణాన్ని సరిచేసి నిర్ధారించాను. షాప్ స్టాక్‌లో ఒకసారి నమోదు చేయండి.'),
 record:p('Confirm & record','నిర్ధారించి నమోదు చేయండి'),recorded:p('Recorded. This draft cannot be recorded again.','నమోదైంది. ఈ డ్రాఫ్ట్‌ను మళ్ళీ నమోదు చేయలేరు.'),
 required:p('Complete the required details and check each quantity before recording.','నమోదుకు ముందు అవసరమైన వివరాలు నింపి ప్రతి పరిమాణం తనిఖీ చేయండి.'),
 stock:p('Stock records & expiry','స్టాక్ రికార్డులు & గడువు'),moves:p('Movement history','కదలికల చరిత్ర'),empty:p('No saved drafts for this operation.','ఈ పనికి సేవ్ చేసిన డ్రాఫ్ట్‌లు లేవు.'),
 saveDetails:p('Save details draft','వివరాల డ్రాఫ్ట్ సేవ్ చేయండి'),detailSaved:p('Details draft saved; stock unchanged.','వివరాల డ్రాఫ్ట్ సేవ్ అయింది; స్టాక్ మారలేదు.'),
 newLine:p('Add line','వరుస చేర్చండి'),existing:p('Stock item','స్టాక్ వస్తువు'),newItem:p('New product (purchase only)','కొత్త ఉత్పత్తి (కొనుగోలు మాత్రమే)'),name:p('Product name','ఉత్పత్తి పేరు'),pack:p('Pack','ప్యాక్'),batch:p('Batch','బ్యాచ్'),expiry:p('Expiry','గడువు'),mrp:p('MRP','ఎంఆర్‌పి'),quantity:p('Quantity','పరిమాణం'),bin:p('Bin','బిన్'),supplier:p('Supplier','సరఫరాదారు'),invoice:p('Invoice number','ఇన్వాయిస్ సంఖ్య'),date:p('Date','తేదీ'),rate:p('Rate','ధర'),original:p('Original photo','అసలు ఫోటో'),savedOnly:p('Photos saved. Stock unchanged. Details need review.','ఫోటోలు సేవ్ అయ్యాయి. స్టాక్ మారలేదు. వివరాలు తనిఖీ చేయాలి.'),
};
