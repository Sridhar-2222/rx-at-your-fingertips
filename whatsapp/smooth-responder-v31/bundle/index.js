// Built by scripts/bundle-bot.mjs from whatsapp/smooth-responder-v31 — do not edit; change the source and rebuild.
import{createClient as co}from"npm:@supabase/supabase-js@2";var xr={patient:"patient",chemist:"chemist",distributor:"distributor",doctor:"doctor",hospital:"hospital",business:"business",search:"visitor"};function Tt(e,t){if(!t||e.get("hub.mode")!=="subscribe"||!At(e.get("hub.verify_token")??"",t))return null;let r=e.get("hub.challenge");return r&&/^[A-Za-z0-9_-]{1,200}$/.test(r)?r:null}function At(e,t){if(e.length!==t.length)return!1;let r=0;for(let n=0;n<
e.length;n++)r|=e.charCodeAt(n)^t.charCodeAt(n);return r===0}async function Or(e,t){let r=await crypto.subtle.importKey("raw",new TextEncoder().encode(e),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=typeof t=="string"?new TextEncoder().encode(t):t,i=await crypto.subtle.sign("HMAC",r,n);return[...new Uint8Array(i)].map(a=>a.toString(16).padStart(2,"0")).join("")}async function Et(e,t,r){if(!r||!t)return!1;
let n=/^sha256=([0-9a-fA-F]{64})$/.exec(t.trim())?.[1];if(!n)return!1;let i=await Or(r,e);return At(n.toLowerCase(),i)}function Ce(e){let t=[],r=[],n=e?.entry;if(!Array.isArray(n))return{messages:t,statuses:r};for(let i of n)for(let a of Array.isArray(i?.changes)?i.changes:[]){let u=a?.value??{},m=typeof u.metadata?.phone_number_id=="string"?u.metadata.phone_number_id:null,p=Array.isArray(u.contacts)?
u.contacts:[];for(let d of Array.isArray(u.messages)?u.messages:[]){if(typeof d?.id!="string"||typeof d.from!="string"||!/^\d{6,15}$/.test(d.from))continue;let f=String(d.type??"unknown"),y=f==="text"?String(d.text?.body??""):f==="interactive"?String(d.interactive?.button_reply?.id??d.interactive?.list_reply?.id??""):f==="button"?String(d.button?.payload??""):"",h=f==="image"?d.image:f==="document"?
d.document:f==="audio"?d.audio:null,l=h&&typeof h.id=="string"&&/^[0-9A-Za-z_-]{1,100}$/.test(h.id)?{id:h.id,mime:String(h.mime_type??"").toLowerCase().split(";")[0].trim(),filename:typeof h.filename=="string"?h.filename.slice(0,120):null,...typeof h.caption=="string"&&h.caption.trim()?{caption:h.caption.slice(0,1e3)}:{}}:void 0,w=d.context?.forwarded===!0||d.context?.frequently_forwarded===!0,_=Number(
d.location?.latitude),b=Number(d.location?.longitude),$=f==="location"&&Number.isFinite(_)&&Number.isFinite(b)&&Math.abs(_)<=90&&Math.abs(b)<=180?{lat:_,lng:b}:void 0,O=p.find(D=>D?.wa_id===d.from)?.profile?.name,I=typeof O=="string"&&O.trim()?O.trim().slice(0,40):void 0;t.push({id:d.id,from:d.from,text:y.slice(0,4e3),kind:f,phoneNumberId:m,...l?{media:l}:{},...w?{forwarded:!0}:{},...$?{loc:$}:{},
...I?{name:I}:{}})}for(let d of Array.isArray(u.statuses)?u.statuses:[]){if(typeof d?.id!="string")continue;let f=Array.isArray(d.errors)?d.errors[0]:null,y=Number(d.timestamp);r.push({id:d.id,status:String(d.status??""),at:Number.isFinite(y)&&y>0?new Date(y*1e3).toISOString():null,error:f?`${f.code??""} ${f.title??""}`.trim():null})}}return{messages:t,statuses:r}}function vr(e){let t=e.trim().toLowerCase();
if(/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(t))return"stop";if(/^(start|subscribe)$/.test(t))return"start";if(/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(t))return"menu";if(t==="lang_te"||t==="తెలుగు"||t==="telugu")return"lang_te";if(t==="lang_en"||t==="english")return"lang_en";if(t==="1"||/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.
test(t))return"patient";if(t==="2"||/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(t))return"chemist";if(t==="3"||/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(t))return"distributor";if(t==="4"||/^(doctor|clinic|డాక్టర్|క్లినిక్)$/.test(t))return"doctor";if(t==="5"||/^(hospital|ఆసుపత్రి|హాస్పిటల్)$/.
test(t))return"hospital";if(t==="6"||/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(t))return"business";if(t==="7"||/^(search|find|ambulance|108|వెతకండి)$/.test(t))return"search";if(t==="hotel"||t==="హోటల్")return"hotel";if(/^(demo|డెమో|shop demo)$/.test(t))return"demo";let r=/^d\s*([1-4])$/.exec(t);if(r)return`demo_${r[1]}`;if(/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.
test(t))return"hdemo";let n=/^h\s*([1-5])$/.exec(t);return n?`hdemo_${n[1]}`:"unknown"}var It="https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site",vt={search:"/directory",chemist:"/roles/chemist",distributor:"/roles/distributor",patient:"/roles/patient",doctor:"/roles/doctor",hospital:"/roles/hospital",business:"/business-app"},J={patient:["రోగి / కుటుంబం","Patient \
/ family"],chemist:["మెడికల్ షాప్","Medical shop"],distributor:["డిస్ట్రిబ్యూటర్","Distributor"],doctor:["డాక్టర్ / క్లినిక్","Doctor / clinic"],hospital:["ఆసుపత్రి","Hospital"],business:["ఇతర షాప్ / వ్యాపారం","Other shop / business"],search:["ఆసుపత్రి, అంబులెన్స్ వెతకడం",
"Find hospital / ambulance"]},Tr={te:{demo:`🛍\uFE0F లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం
ఒకటి పంపండి:
D1 – పట్టు చీరలు
D2 – కాటన్ చీరలు
D3 – సమయం, అడ్రస్
D4 – యజమానితో మాట్లాడండి
(ఇది డెమో మాత్రమే. ధరలు ఉదాహరణలు.)`,demo_1:`పట్టు చీరలు:
• పోచంపల్లి పట్టు – ₹4,800 (చేనేత, 6 మీ)
• కంచి పట్టు – ₹9,500 (జరీ అంచు)
• ధర్మవరం పట్టు – ₹6,200
కావాలంటే D4 పంపండి. మెనూ: DEMO`,demo_2:`కాటన్ చీరలు:
• గద్వాల్ కాటన్ – ₹1,450
• మంగళగిరి కాటన్ – ₹980
• నారాయణపేట – ₹1,200
కావాలంటే D4 పంపండి. మెనూ: DEMO`,demo_3:`సమయం: ఉదయం 10 – రాత్రి 9 (ప్రతిరోజు)
అడ్రస్: మెయిన్ రోడ్, కరీంనగర్ (డెమో)
మెనూ: DEMO`,demo_4:`✅ మీ అభ్యర్థన యజమానికి పంపాము. వారు మీకు కాల్ చేస్తారు.
(డెమో: నిజమైన షాప్\u200Cలో ఇది యజమాని ఫోన్\u200Cకు వెళ్తుంది.)
మెనూ: DEMO`},en:{demo:`🛍\uFE0F Welcome to Lakshmi Silks (demo shop)
Reply one:
D1 – Silk sarees
D2 – Cotton sarees
D3 – Timings and address
D4 – Talk to the owner
(Demo only. Prices are examples.)`,demo_1:`Silk sarees:
• Pochampally silk – ₹4,800 (handloom, 6 m)
• Kanchi silk – ₹9,500 (zari border)
• Dharmavaram silk – ₹6,200
Want one? Send D4. Menu: DEMO`,demo_2:`Cotton sarees:
• Gadwal cotton – ₹1,450
• Mangalagiri cotton – ₹980
• Narayanpet – ₹1,200
Want one? Send D4. Menu: DEMO`,demo_3:`Open 10 am – 9 pm, every day
Address: Main Road, Karimnagar (demo)
Menu: DEMO`,demo_4:`✅ Your request has gone to the owner. They will call you.
(Demo: in a real shop this goes to the owner's phone.)
Menu: DEMO`}},Ar={te:{hdemo:`🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం
ఒకటి పంపండి:
H1 – డాక్టర్లు, సమయాలు
H2 – సేవలు, ధరలు
H3 – హెల్త్ ప్యాకేజీలు
H4 – అపాయింట్\u200Cమెంట్ బుక్ చేయండి
H5 – అడ్రస్, ఎమర్జెన్సీ
(డెమో మాత్రమే. ధరలు ఉదాహరణలు.)`,hdemo_1:`డాక్టర్లు:
• డా. రవి – ఎముకలు – సోమ, బుధ, శని 10–1
• డా. లత – గైనకాలజీ – ప్రతిరోజు 11–2
• డా. కిరణ్ – జనరల్ మెడిసిన్ – ప్రతిరోజు 9–1, 5–8
• డా. సుమ – పిల్లలు – సోమ–శని 10–1
OP ఫీజు: ₹300 (7 రోజుల్లో మళ్ళీ ఉచితం)
బుక్ చేయడానికి H4. మెనూ: HDEMO`,hdemo_2:`సేవలు, ధరలు (అంచనా):
• OP కన్సల్టేషన్ – ₹300
• రక్త పరీక్ష (CBP) – ₹250
• షుగర్ పరీక్ష – ₹80
• ఎక్స్\u200Cరే – ₹400
• అల్ట్రాసౌండ్ – ₹1,200
• ECG – ₹300
తుది బిల్లు డాక్టర్ సలహాపై ఆధారపడి ఉంటుంది. మెనూ: HDEMO`,hdemo_3:`హెల్త్ ప్యాకేజీలు:
• బేసిక్ చెకప్ – ₹999 (రక్తం, షుగర్, యూరిన్, డాక్టర్ చూడటం)
• ఫుల్ బాడీ – ₹2,499 (బేసిక్ + లివర్, కిడ్నీ, థైరాయిడ్, ECG)
• సీనియర్ సిటిజన్ – ₹3,499 (ఫుల్ బాడీ + ఎక్స్\u200Cరే, అల్ట్రాసౌండ్)
బుక్ చేయడానికి H4. మెనూ: HDEMO`,hdemo_4:`✅ మీ అపాయింట్\u200Cమెంట్ అభ్యర్థన రిసెప్షన్\u200Cకు పంపాము. వారు 15 నిమిషాల్లో కాల్ చేసి సమయం నిర్ధారిస్తారు.
(డెమో: నిజమైన హాస్పిటల్\u200Cలో ఇది రిసెప్షన్ ఫోన్\u200Cకు వెళ్తుంది.)
మెనూ: HDEMO`,hdemo_5:`అడ్రస్: మెయిన్ రోడ్, కరీంనగర్ (డెమో)
OP: ఉదయం 9 – రాత్రి 8
🚨 ఎమర్జెన్సీ అయితే వెంటనే 108 కి కాల్ చేయండి.
మెనూ: HDEMO`},en:{hdemo:`🏥 Welcome to Sri Sai Hospital (demo)
Reply one:
H1 – Doctors and timings
H2 – Services and costs
H3 – Health packages
H4 – Book an appointment
H5 – Address and emergency
(Demo only. Prices are examples.)`,hdemo_1:`Doctors:
• Dr. Ravi – Orthopaedics – Mon, Wed, Sat 10–1
• Dr. Latha – Gynaecology – daily 11–2
• Dr. Kiran – General medicine – daily 9–1, 5–8
• Dr. Suma – Children – Mon–Sat 10–1
OP fee: ₹300 (free review within 7 days)
To book, send H4. Menu: HDEMO`,hdemo_2:`Services and costs (estimates):
• OP consultation – ₹300
• Blood test (CBP) – ₹250
• Sugar test – ₹80
• X-ray – ₹400
• Ultrasound – ₹1,200
• ECG – ₹300
The final bill depends on the doctor's advice. Menu: HDEMO`,hdemo_3:`Health packages:
• Basic check-up – ₹999 (blood, sugar, urine, doctor visit)
• Full body – ₹2,499 (basic + liver, kidney, thyroid, ECG)
• Senior citizen – ₹3,499 (full body + X-ray, ultrasound)
To book, send H4. Menu: HDEMO`,hdemo_4:`✅ Your appointment request has gone to reception. They will call you within 15 minutes to confirm a time.
(Demo: in a real hospital this goes to the reception phone.)
Menu: HDEMO`,hdemo_5:`Address: Main Road, Karimnagar (demo)
OP: 9 am – 8 pm
🚨 In an emergency, call 108 right away.
Menu: HDEMO`}},Er=e=>e==="demo"||e.startsWith("demo_")||e==="hdemo"||e.startsWith("hdemo_");function Te(e,t,r){let n=t==="te",i=a=>`${r.replace(/\/$/,"")}${a}`;switch(e){case"stop":return n?"మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి.":"You will not get more messages. Send START to opt back in.";case"start":case"menu":case"\
unknown":return n?`Rx Fingertip కు స్వాగతం 🙏
మీరు ఎవరు? ఒక సంఖ్య పంపండి:
1 – ${J.patient[0]}
2 – ${J.chemist[0]}
3 – ${J.distributor[0]}
4 – ${J.doctor[0]}
5 – ${J.hospital[0]}
6 – ${J.business[0]}
7 – ${J.search[0]}
8 – 🤝 ఫింగర్\u200Cటిప్ సేవ (పని, సేవలు, అద్దె, రవాణా)
9 – 💼 ఉద్యోగాలు (ఉద్యోగం కావాలి · రెజ్యూమ్ · ఉద్యోగం ఇవ్వాలి)
🛺 ఆటో కావాలంటే AUTO అని పంపండి లేదా ఎక్కడికి వెళ్ళాలో వాయిస్ మెసేజ్ పంపండి. ముందుగా (రేపు) బుక్ చేయడానికి LATER.
📁 ఫోటో లేదా PDF పంపితే మీ ఉచిత Fingertip Vault లో దాచుకోవచ్చు (చూడడానికి MY PAPERS).
English కోసం ENGLISH. ఆపడానికి STOP.`:`Welcome to Rx Fingertip 🙏
Who are you? Reply one number:
1 – ${J.patient[1]}
2 – ${J.chemist[1]}
3 – ${J.distributor[1]}
4 – ${J.doctor[1]}
5 – ${J.hospital[1]}
6 – ${J.business[1]}
7 – ${J.search[1]}
8 – 🤝 Fingertip Seva (work, services, rent, transport)
9 – 💼 Jobs (find a job · send resume · hire)
🛺 Need an auto? Send AUTO, or a voice note saying where to go. To book for later (e.g. tomorrow), send LATER.
📁 Send a photo or PDF to keep it in your free Fingertip Vault (MY PAPERS to see them).
Send TELUGU for Telugu. Send STOP to opt out.`;case"demo":case"demo_1":case"demo_2":case"demo_3":case"demo_4":return Tr[t][e];case"hdemo":case"hdemo_1":case"hdemo_2":case"hdemo_3":case"hdemo_4":case"hdemo_5":return Ar[t][e];case"hotel":return(n?"Fingertip Easy Hotel యాప్ తెరవండి: ":"Open Fingertip Easy Hotel: ")+It;case"lang_te":return Te("menu","te",r);case"lang_en":return Te(
"menu","en",r);case"search":case"patient":case"chemist":case"distributor":case"doctor":case"hospital":case"business":{let a=J[e][n?0:1];return n?`✅ ${a}
మీ యాప్ ఇక్కడ తెరవండి (ఉచితం):
${i(vt[e])}${e==="business"?`
🛍\uFE0F వాట్సాప్\u200Cలో ఉచిత షాప్ కోసం SHOP పంపండి.`:""}
మెనూ కోసం 0 పంపండి.`:`✅ ${a}
Open your app here (free):
${i(vt[e])}${e==="business"?`
🛍\uFE0F For a free shop on WhatsApp, send SHOP.`:""}
Send 0 for the menu.`}}}var Ir={app_notice:{category:"UTILITY",params:["ref"]}};function jt(e,t,r,n){let i=Ir[t];if(!/^\d{6,15}$/.test(e))throw new Error("bad_number");if(r.length!==i.params.length||r.some(a=>!/^[A-Za-z0-9 \-#/]{1,40}$/.test(a)))throw new Error("bad_params");return{messaging_product:"whatsapp",to:e,type:"template",template:{name:t,language:{code:n==="te"?"te":"en"},components:[{type:"\
body",parameters:r.map(a=>({type:"text",text:a}))}]}}}var it={dry_run:0,accepted:1,sent:2,delivered:3,read:4,failed:5};function Lt(e,t){return t in it&&(it[t]??0)>(it[e]??0)?t:e}function jr(e,t){let r=t.replace(/\s+/g," ").trim().slice(0,300);return r?e==="te"?`🎤 మీరు చెప్పింది: "${r}"`:`🎤 I heard: "${r}"`:e==="te"?"🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా ట\
ైప్ చేయండి. మెనూ కోసం 0.":"🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu."}function ot(e,t){let r=e.to??t;if(!/^\d{6,15}$/.test(r))return null;let n={messaging_product:"whatsapp",to:r};if(e.image){let i=e.image.id&&/^[0-9A-Za-z_-]{1,100}$/.test(e.image.id)?{id:e.image.id}:e.image.link&&/^https:\/\/[^\s]+$/.test(e.image.link)?
{link:e.image.link}:null;return i?{...n,type:"image",image:{...i,...e.image.caption?{caption:e.image.caption.slice(0,1e3)}:{}}}:null}if(e.document)return/^https:\/\/[^\s]+$/.test(e.document.link)?{...n,type:"document",document:{link:e.document.link,...e.document.filename?{filename:e.document.filename.slice(0,120)}:{},...e.document.caption?{caption:e.document.caption.slice(0,1e3)}:{}}}:null;if(!e.text)
return null;if(e.askLocation)return{...n,type:"interactive",interactive:{type:"location_request_message",body:{text:e.text.slice(0,1024)},action:{name:"send_location"}}};if(e.buttons?.length){let i=e.buttons.slice(0,3).filter(a=>/^[\x21-\x7e]{1,256}$/.test(a.id)&&a.title.trim());if(i.length)return{...n,type:"interactive",interactive:{type:"button",body:{text:e.text.slice(0,1024)},action:{buttons:i.
map(a=>({type:"reply",reply:{id:a.id,title:a.title.trim().slice(0,20)}}))}}}}return{...n,type:"text",text:{body:e.text.slice(0,4096),preview_url:!1}}}async function Nt(e,t,r,n,i,a){let{messages:u,statuses:m}=Ce(e);for(let p of m)await t.applyStatus(p);for(let p of u){if(!await t.claimEvent(p.id,p.from,p.kind))continue;let d=p;if(a&&d.kind==="audio"&&d.media){let y=await t.getContact(d.from),h=!y||
y.opted_in?await a(d).catch(()=>null):null;if(h){let l=y?.lang??"te",w=await r({messaging_product:"whatsapp",to:d.from,type:"text",text:{body:jr(l,h.say?h.heard||h.say:""),preview_url:!1}},d.phoneNumberId);if(await t.recordOutbound({to:d.from,kind:"reply",reply_to:`${d.id}#heard`,wa_message_id:w.id,status:w.status,error:w.error}),!h.say){await t.upsertContact(d.from,y?{}:{opted_in:!0,lang:l}),await t.
finishEvent(d.id,"voice_unheard",null);continue}let{media:_,...b}=d;d=h.say==="LATER"?{...b,kind:"text",text:"LATER",later:h.later??{}}:{...b,kind:"text",text:h.say.slice(0,4e3)}}}let f=vr(d.text);try{let y=await t.getContact(d.from),h=y?.lang??"te";if(f==="lang_te"&&(h="te"),f==="lang_en"&&(h="en"),f==="stop"?await t.upsertContact(d.from,{opted_in:!1,lang:h}):f==="start"||!y?await t.upsertContact(
d.from,{opted_in:!0,lang:h}):await t.upsertContact(d.from,{lang:h}),y&&!y.opted_in&&f!=="start"&&f!=="stop"){await t.finishEvent(d.id,f,null);continue}let w=!(f==="stop"||f==="start"||f==="lang_te"||f==="lang_en"||f==="hotel"||Er(f))&&i?await i(d,h):void 0,_=xr[f];if(_&&w===void 0&&await t.upsertContact(d.from,{segment:_,segment_at:new Date().toISOString()}),Array.isArray(w)){let $=0;for(let O of w){
let I=ot(O,d.from);if(!I)continue;let D=await r(I,d.phoneNumberId),B=String(I.to);await t.recordOutbound({to:B,kind:B===d.from?"reply":"alert",reply_to:$===0?d.id:`${d.id}#${$}`,wa_message_id:D.id,status:D.status,error:D.error}),$++}await t.finishEvent(d.id,f,null);continue}let b=w!==void 0?w:Te(f,h,n);if(b){let $={messaging_product:"whatsapp",to:d.from},O={...$,type:"text",text:{body:b,preview_url:!1}},
I=f==="hotel"?await r({...$,type:"interactive",interactive:{type:"cta_url",body:{text:h==="te"?"Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి.":"Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted."},action:{name:"cta_url",parameters:{display_text:"Open Hotel App",url:It}}}},d.phoneNumberId):
await r(O,d.phoneNumberId);f==="hotel"&&I.status==="failed"&&/^4\d\d /.test(I.error??"")&&(I=await r(O,d.phoneNumberId)),await t.recordOutbound({to:d.from,kind:"reply",reply_to:d.id,wa_message_id:I.id,status:I.status,error:I.error})}await t.finishEvent(d.id,f,null)}catch(y){throw await t.finishEvent(d.id,f,String(y.message).slice(0,300)),y}}return{messages:u.length,statuses:m.length}}var He=["Medicine information","Bills & receipts","Warranty","Offers","Recipes","Learning","Family","Travel","Work","Home","Other"],Lr=10,Mt=/https?:\/\/[^\s<>"'`]+/gi;function ct(e){let t=[];for(let r of e.match(Mt)??[]){let n=r.replace(/[).,!?;:*_~]+$/,"");if(n.length<=2e3&&!t.includes(n)&&t.push(n),t.length===Lr)break}return t}function Dt(e){if(!e)return null;let t="";try{t=new URL(e).hostname.
replace(/^www\.|^m\./,"").toLowerCase()}catch{return null}let r=[[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)(youtube\.com|youtu\.be)$/,"YouTube"],[/(^|\.)(facebook\.com|fb\.watch)$/,"Facebook"],[/(^|\.)(wa\.me|whatsapp\.com)$/,"WhatsApp"],[/(^|\.)(x\.com|twitter\.com)$/,"X"],[/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/,"Google Maps"],[/(^|\.)sharechat\.com$/,"ShareChat"],[/(^|\.)linkedin\.com$/,
"LinkedIn"],[/(^|\.)amazon\.(in|com)$/,"Amazon"],[/(^|\.)flipkart\.com$/,"Flipkart"]];for(let[n,i]of r)if(n.test(t))return i;return t.slice(0,40)||null}function Rt(e,t){let r=ct(e),n=e.replace(Mt," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim();if(r.length){let i=n.split(`
`)[0].trim().slice(0,200),a=n.length>i.length?n.slice(0,2e3):null;return r.map(u=>({kind:"link",url:u,title:i||Dt(u),note:a?`WhatsApp: ${a}`.slice(0,2e3):"WhatsApp",source:Dt(u)}))}return t&&n?[{kind:"note",url:null,title:null,note:n.slice(0,2e3),source:"WhatsApp"}]:[]}var Nr=e=>He.map((t,r)=>`${r+1} – ${t}`).join(`
`)+R(e,`
(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)`,`
(No reply keeps it in Other.)`),dt=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"];function Dr(e){let t=e.trim(),r=t.toLowerCase(),n=/^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(t);if(n)return{t:"link",code:n[1]};let i=/^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(t);if(i&&/\d/.test(i[1]+i[2])&&
/[a-z]/i.test(i[1]+i[2]))return{t:"join",code:(i[1]+i[2]).toUpperCase()};if(/^(unlink|అన్\u200Cలింక్)$/i.test(r))return{t:"unlink"};if(/^(yes|y|ok|confirm|అవును|సరే)$/i.test(r))return{t:"yes"};if(/^(no|n|cancel|వద్దు|రద్దు)$/i.test(r))return{t:"no"};if(/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(r))return{t:"shop"};if(/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.
test(r))return{t:"help"};if(/^\d{1,2}$/.test(t))return{t:"pick",n:Number(t)};let a=/^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(t);if(a)return{t:"note",text:a[1].trim()};let u=/^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(t);return u?{t:"order",items:Rr(u[1])}:{t:"other"}}function Rr(e){let t=[];for(let r of e.
split(/[,;\n]+/)){let n=r.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,"").trim();if(!n)continue;let i=1,a=/^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(n),u=/^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(n);if(a&&(a[2]??a[3]??a[4])?(n=a[1].trim(),i=Number(a[2]??a[3]??a[4])):u&&(i=Number(u[1]),
n=u[2].trim()),!(!n||n.length>120||i<1||i>1e3)&&(t.push({name:n,qty:i}),t.length===20))break}return t}var R=(e,t,r)=>e==="te"?t:r;function at(e,t){return R(e,`ఇది యాప్\u200Cలో మాత్రమే చేయవచ్చు: ${t}`,`This is done in the app only: ${t}`)}function st(e,t){return R(e,`ఫోటోలు, పత్రాలు యాప్\u200Cలో చేర్చండి: ${t}\
/my-records?task=records`,`Please add photos and documents in the app: ${t}/my-records?task=records`)}function Mr(e,t){return R(e,`ముందు మీ వాట్సాప్\u200Cను యాప్\u200Cతో లింక్ చేయండి: ${t}/whatsapp-link తెరిచి, చూపిన కోడ్\u200Cను LINK 123456 లా ఇక్కడ పంపండి.`,`First link this What\
sApp to your account: open ${t}/whatsapp-link and send the code shown there here, like LINK 123456.`)}function ut(e,t){let r=t?R(e,`నమస్తే ${t} 🙏`,`Hi ${t} 🙏`):R(e,"నమస్తే 🙏","Hi 🙏"),n=(Te("menu",e,"")??"").split(`
`).slice(1).join(`
`);return`${r}
${n}
`+R(e,`• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Fingertip Vault → Saved లో సేవ్
• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి`,`• Forward any link or message here – saved to Fingertip Vault → Saved
• UNLINK – remove this number's link`)}async function Ct(e,t,r,n){let i=r.replace(/\/$/,""),a=e.media?{t:"other"}:Dr(e.text);if(a.t==="link"){let p=await n.claimLink(e.from,a.code);if(p==="linked"){let d=await n.whoami(e.from);return R(t,`లింక్ అయింది ✅
`,`Linked ✅
`)+ut(t,d.first_name)}return p==="too_many"?R(t,"చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.","Too many wrong tries. Get a new code in the app after an hour."):R(t,"కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.",
"That code is wrong or expired. Get a new code in the app.")}if(a.t==="join"){let p=await n.shopByCode(a.code);return p?R(t,`${p} లో చేరడానికి ఈ లింక్ నొక్కి సైన్ ఇన్ చేయండి:
${i}/join/${a.code}`,`To join ${p}, tap this link and sign in:
${i}/join/${a.code}`):R(t,"ఈ షాప్ కోడ్ కనబడలేదు. షాప్\u200Cను సరైన కోడ్ అడగండి.","That shop code was not found. Ask the shop for the right code.")}let u=await n.whoami(e.from);if(!u.linked)return a.t==="order"?at(t,i):e.media?st(t,i):a.t==="shop"||a.t==="unlink"||a.t==="yes"||a.t==="note"||a.t==="other"&&(e.forwarded||ct(e.text).
length)?Mr(t,i):void 0;if(a.t==="unlink")return await n.unlink(e.from),R(t,"ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే యాప్\u200Cలో లింక్ చేయండి.","This number is no longer linked. You can link it again from the app.");if(!e.media&&(a.t==="note"||a.t==="other"&&(ct(e.text).length>0||e.forwarded))){let p=a.
t==="note"?Rt(a.text,!0):Rt(e.text,!!e.forwarded);if(!p.length)return ut(t,u.first_name);let d;try{d=await n.saveItems(e.from,p)}catch(w){if(String(w.message).includes("saved_limit"))return R(t,`మీ వాల్ట్\u200Cలో 10 000 అంశాలు ఉన్నాయి. పాతవి తీసివేయండి: ${i}/vault/saved`,`Your Vault has 10 000 saved items. Remove old ones: ${i}\
/vault/saved`);throw w}let f=`${i}/vault/saved`;if(!d.ids.length)return R(t,`ఇది ఇప్పటికే మీ Fingertip Vault లో ఉంది: ${f}`,`Already in your Fingertip Vault: ${f}`);await n.setPending(e.from,{action:"item_category",ids:d.ids});let y=p.find(w=>w.kind==="note")?R(t,"నోట్","Note"):(p[0].title??p[0].url??"").slice(0,80),h=d.ids.length===1?R(t,`Fingertip Va\
ult లో సేవ్ అయింది ✅ ${y}`,`Saved to Fingertip Vault ✅ ${y}`):R(t,`${d.ids.length} లింకులు Fingertip Vault లో సేవ్ అయ్యాయి ✅`,`${d.ids.length} links saved to Fingertip Vault ✅`),l=d.duplicates?R(t,` (${d.duplicates} ఇప్పటికే ఉన్నాయి)`,` (${d.duplicates} already there)`):"";return`${h}${l}
${R(t,"విభాగం? సంఖ్య పంపండి:","Category? Reply a number:")}
${Nr(t)}
${f}`}if(e.media)return st(t,i);let m=await n.getPending(e.from);if(a.t==="no")return m?(await n.clearPending(e.from),R(t,"రద్దు చేశాం.","Cancelled.")):R(t,"రద్దు చేయడానికి ఏమీ లేదు.","Nothing to cancel.");if(a.t==="pick"&&m?.action==="save_media")return await n.clearPending(e.from),st(t,i);if(a.t==="pick"&&m?.action==="item_category"){
let p=He[a.n-1];return p?(await n.setItemCategory(e.from,m.ids,p),await n.clearPending(e.from),R(t,`విభాగం: ${p} ✅ ${i}/vault/saved`,`Category: ${p} ✅ ${i}/vault/saved`)):R(t,`1 నుండి ${He.length} వరకు సంఖ్య పంపండి.`,`Reply a number from 1 to ${He.length}.`)}if(a.t==="pick"&&m?.action==="pick_shop"||a.t==="yes"&&m?.action==="order")return await n.
clearPending(e.from),at(t,i);if(a.t==="yes")return R(t,"నిర్ధారించడానికి ఏమీ లేదు.","Nothing waiting for YES.");if(a.t==="order")return at(t,i);if(a.t==="shop")return R(t,`మీ షాపులు యాప్\u200Cలో: ${i}/my-shops`,`Your shops are in the app: ${i}/my-shops`);if(a.t!=="pick"&&(a.t==="help"||a.t==="other"))return ut(t,u.first_name)}var j=(e,t,r)=>e==="te"?t:r,he=(e,t)=>t==="te"?e.te:e.en,ke=(e,t,r)=>t==="a"?r==="te"?e.a_te:e.a_en:r==="te"?e.b_te:e.b_en,Cr=e=>e==="a"?"b":"a";function Hr(e){return/^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(e.trim())}var Ht=e=>/^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(e),Br=e=>/^(busy|not free|బిజీ)$/i.test(e),Jr=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.
test(e);function Ur(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>40||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}function Fr(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}var Ft=e=>`+${e}`;function Bt(e,t,r){let n=j(e,"🤝 ఫింగర్\u200Cటిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు",
"🤝 Fingertip Seva – work, services, rent, transport, supplies"),i=t?`
${j(e,"మీ కోడ్","Your code")}: ${t.code}${t.free_today?j(e," · 🟢 ఈరోజు ఫ్రీ"," · 🟢 free today"):""}`:"",a=[j(e,"1 – 🔎 ఎవరినైనా వెతకండి","1 – 🔎 Find someone"),j(e,"2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)","2 – ➕ List me (I offer / I need)")];
t&&a.push(j(e,`3 – 🟢 ఈరోజు ఫ్రీ ${t.free_today?"ఆపు":"చేయి"}`,`3 – 🟢 Free today ${t.free_today?"off":"on"}`),j(e,"4 – 👤 నా జాబితాలు","4 – 👤 My listings")),a.push(j(e,"0 – ప్రధాన మెనూ","0 – Main menu"));let u=r?"":`
${j(e,"(వాట్సాప్\u200Cలో చేరడం త్వరలో.)","(Joining on WhatsApp opens soon.)")}`;return`${n}${i}
${a.join(`
`)}${u}`}function Be(e,t,r){return`${r==="find"?j(e,"ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:","What are you looking for? Reply a number:"):j(e,"దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:","Where do you want to be listed? Reply a number:")}
${t.map((i,a)=>`${a+1} – ${i.icon} ${he(i,e)}`).join(`
`)}
${j(e,"0 – ప్రధాన మెనూ","0 – Main menu")}`}function Jt(e,t){return`${t.icon} ${he(t,e)} – ${j(e,"మీరు ఎవరు?","Which are you?")}
1 – ${ke(t,"a",e)}
2 – ${ke(t,"b",e)}`}function lt(e,t,r){let n=r==="list"?`
${j(e,"లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).","Or type a name if it is not in the list (e.g. Wedding cook).")}`:"";return`${t.icon} ${he(t,e)} – ${j(e,"సంఖ్య పంపండి:","reply a number:")}
${t.items.map((i,a)=>`${a+1} – ${i.icon} ${he(i,e)}`).join(`
`)}${n}`}var Ut=e=>j(e,"1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ","1 – Find again · 2 – List me · 0 – Menu");function Wr(e,t,r,n,i,a){let u=`${r.icon} ${he(r,e)} – ${ke(t,n,e)}`;if(!i.length)return`${u}
${j(e,"ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్\u200Cకు SEVA పంపమని చెప్పండి.","Nobody yet. Tell people you know to send SEVA to this number.")}
${Ut(e)}`;let m=i.map((d,f)=>`${f+1}. ${d.free_today?"🟢 ":""}${d.name}${d.area?` · ${d.area}`:""} · ${d.code}${d.phone?`
   📞 ${d.phone}`:""}`),p=i.some(d=>d.free_today)?`
${j(e,"🟢 = ఈరోజు ఫ్రీ","🟢 = free today")}`:"";return`${u}
${m.join(`
`)}${p}
${j(e,"అందరినీ చూడండి","See everyone")}: ${a}/seva
${Ut(e)}`}async function Wt(e,t,r,n){if(e.media)return;let i=e.text.trim(),a=r.replace(/\/$/,""),{seva:u,other:m}=await n.state(e.from),p=async()=>(await n.setState(e.from,{step:"home"}),Bt(t,n.ready?await n.me(e.from):null,n.ready)),d=()=>j(t,`వాట్సాప్\u200Cలో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${a}/seva`,`Joining on W\
hatsApp opens soon. For now join here: ${a}/seva`);if(Hr(i)||i==="8"&&!u&&!m)return p();if(n.ready&&(Ht(i)||Br(i)))return y(Ht(i));if(!u)return;if(Jr(i)||e.forwarded||/https?:\/\//i.test(i)){await n.clearState(e.from);return}let f=/^\d{1,2}$/.test(i)?Number(i):null;async function y(l){if(!await n.me(e.from))return j(t,"ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.",
"Join first: send SEVA and choose 2.");try{await n.freeToday(e.from,l)}catch(_){if(String(_.message).includes("no_listing"))return j(t,"ముందు ఒక జాబితాలో చేరండి (2).","List yourself for something first (2).");throw _}return await n.setState(e.from,{step:"home"}),l?j(t,"🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.",
"🟢 You show as free today until midnight. People searching see you first."):j(t,"సరే, ఈరోజు ఫ్రీ ఆపాం.","OK, free today is off.")}async function h(){return n.ready?await n.me(e.from)?(await n.setState(e.from,{step:"kind",mode:"list"}),Be(t,await n.catalog(),"list")):(await n.setState(e.from,{step:"name"}),j(t,`చేరడం ఉచితం ✅
మీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).
మీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.`,`Joining is free ✅
Send your name (everyone will see it).
People who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.`)):d()}switch(u.step){case"home":{if(f===null){await n.clearState(e.from);return}if(f===1)return await n.setState(e.from,{step:"kind",mode:"find"}),Be(t,await n.catalog(),"find");if(f===2)return h();if(f===3&&n.ready){let l=await n.me(e.from);if(l)return y(!l.free_today)}if(f===4&&n.ready){let l=await n.
me(e.from);if(l){let w=await n.myListings(e.from),_=await n.catalog();if(!w.length)return j(t,`మీ కోడ్ ${l.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`,`Your code ${l.code}. You are not listed anywhere yet. Send 2.`);let b=$=>{let O=_.find(D=>D.id===$.kind),I=O?.items.find(D=>D.id===$.item);return O?`${I?.icon??O.icon} ${I?he(I,t):$.item} \
– ${ke(O,$.side,t)}`:$.item};return await n.setState(e.from,{step:"mine",tags:w.map($=>`${$.kind}:${$.item}:${$.side}`)}),`👤 ${l.name}${l.area?` · ${l.area}`:""} · ${l.code}
${w.map(($,O)=>`${O+1}. ${b($)}`).join(`
`)}
${j(t,"తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to remove that listing. 0 – Menu")}`}}return p()}case"kind":{let l=await n.catalog(),w=f?l[f-1]:void 0;return w?(await n.setState(e.from,{step:"side",mode:u.mode,kind:w.id}),Jt(t,w)):Be(t,l,u.mode)}case"side":{let l=(await n.catalog()).find(_=>_.id===u.kind);if(!l)return p();
if(f!==1&&f!==2)return Jt(t,l);let w=f===1?"a":"b";return await n.setState(e.from,{step:"item",mode:u.mode,kind:l.id,side:w}),lt(t,l,u.mode)}case"item":{let l=(await n.catalog()).find($=>$.id===u.kind);if(!l)return p();let w=f?l.items[f-1]:void 0;if(u.mode==="find"){if(!w)return lt(t,l,"find");let $=Cr(u.side);return await n.setState(e.from,{step:"home"}),Wr(t,l,w,$,await n.people(l.id,w.id,$),a)}
let _=w?`${w.icon} ${he(w,t)}`:"";try{if(w)await n.list(e.from,l.id,w.id,u.side,!0);else{if(f!==null||i.length<2)return lt(t,l,"list");await n.addItem(e.from,l.id,i,u.side),_=`✍\uFE0F ${i.replace(/\s+/g," ").slice(0,40)}`}}catch($){let O=String($.message);if(O.includes("not_allowed"))return j(t,"ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.",
"That can't be listed on Seva (no medicines here). Send another name.");if(O.includes("bad_label"))return j(t,"పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.","The name must be 2 to 40 letters.");if(O.includes("too_many"))return await n.setState(e.from,{step:"home"}),j(t,"మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.",
"You have the most listings allowed. Send 4 and remove old ones.");throw $}await n.setState(e.from,{step:"home"});let b=await n.me(e.from);return j(t,`✅ చేర్చాం: ${_} – ${ke(l,u.side,t)}
మీ కోడ్ ${b?.code??""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.
1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,`✅ Listed: ${_} – ${ke(l,u.side,t)}
Your code ${b?.code??""}. People who search see your WhatsApp number.
1 – Find · 2 – List more · 3 – Free today · 0 – Menu`)}case"name":{let l=Ur(i);return l?(await n.setState(e.from,{step:"area",name:l}),j(t,`ధన్యవాదాలు ${l} 🙏
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`,`Thanks ${l} 🙏
Send your area / village (e.g. Kothirampur).`)):j(t,"పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a name of 2 to 40 letters. 0 to stop.")}case"area":{let l=Fr(i);if(!l)return j(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).","Send your area name (2 to 60 letters).");let w;try{w=
await n.join(e.from,u.name,l)}catch(_){if(String(_.message).includes("busy"))return j(t,"ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.","Many people are joining right now. Send it again in a minute.");throw _}return await n.setState(e.from,{step:"kind",mode:"list"}),j(t,`🎉 మీ సే\
వ కోడ్: ${w}
ఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.
`,`🎉 Your Seva code: ${w}
Now list what you offer or need.
`)+Be(t,await n.catalog(),"list")}case"mine":{let l=f?u.tags[f-1]:void 0;if(!l)return j(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a number to remove, or 0.");let[w,_,b]=l.split(":");return await n.list(e.from,w,_,b,!1),await n.setState(e.from,{step:"home"}),j(t,`తీసివేశాం ✅
`,`Removed ✅
`)+Bt(t,await n.me(e.from),n.ready)}}}var v=(e,t,r)=>e==="te"?t:r,A=(e,t)=>({en:e,te:t}),Ie=[{kind:"sarees",icon:"🥻",name:A("Sarees","చీరలు"),sections:[A("Silk","పట్టు"),A("Cotton","కాటన్"),A("Bridal","పెళ్లి"),A("Party wear","పార్టీ వేర్"),A("Kids","పిల్లలు")],welcome:A("Pick a section to see our sarees.","చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.")},
{kind:"kirana",icon:"🛒",name:A("Kirana","కిరాణా"),sections:[A("Rice & atta","బియ్యం, పిండి"),A("Oil","నూనె"),A("Pulses","పప్పులు"),A("Snacks","స్నాక్స్"),A("Household","ఇంటి సామాన్లు")],welcome:A("Daily needs at fair prices.","రోజువారీ సామాన్లు, సరైన ధరలు.")},
{kind:"furniture",icon:"🪑",name:A("Furniture","ఫర్నిచర్"),sections:[A("Beds","మంచాలు"),A("Sofas","సోఫాలు"),A("Tables","టేబుళ్లు"),A("Chairs","కుర్చీలు"),A("Cupboards","బీరువాలు")],welcome:A("Furniture for every home.","ప్రతి ఇంటికి ఫర్నిచర్.")},{kind:"hotel",icon:"🏨",
name:A("Hotel","హోటల్"),sections:[A("Rooms","గదులు"),A("Menu","మెనూ")],welcome:A("Rooms and food, book in one tap.","గదులు, భోజనం — ఒక్క తాకుతో.")},{kind:"tailor",icon:"✂\uFE0F",name:A("Tailor","టైలర్"),sections:[A("Blouses","బ్లౌజులు"),A("Dresses","డ్రెస్\u200Cలు"),A("Alterations","ఆల్టరేషన\
్లు")],welcome:A("Stitching with care.","జాగ్రత్తగా కుట్టు.")},{kind:"matching",icon:"🧵",name:A("Matching centre","మ్యాచింగ్ సెంటర్"),sections:[A("Blouse pieces","బ్లౌజ్ పీసులు"),A("Falls","ఫాల్స్"),A("Linings","లైనింగ్స్"),A("Sarees","చీరలు"),A("Laces & borders","\
లేసులు, బార్డర్లు")],welcome:A("Find the perfect match for your saree.","మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.")},{kind:"other",icon:"🏪",name:A("Other shop","ఇతర షాప్"),sections:[A("Products","వస్తువులు"),A("Services","సేవలు")],welcome:A("Welcome to our shop.","మా షాప్\u200C\
కు స్వాగతం.")}],gt=e=>Ie.find(t=>t.kind===e)??Ie[Ie.length-1],Yr=/(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i,pt=e=>Yr.test(e),Kr=new Set(["MENU","HELLO","HEY","STOP","START","SEVA","JOIN","DEMO","HDEM\
O","HOTEL","SHOP","MYSHOP","SAVE","LINK","ORDER","UNLINK","YES","ENGLISH","TELUGU","HELP","MORE","SUBSCRIBE","UNSUBSCRIBE","NAMASTE","SEARCH","FIND","AMBULANCE","PATIENT","FAMILY","CHEMIST","PHARMACY","DOCTOR","CLINIC","HOSPITAL","BUSINESS","KIRANA","STORE","DISTRIBUTOR","WHOLESALE","FREE","BUSY","CANCEL","BACK","DONE","JOBS","JOB","VAULT","TEST","PAGES"]),Ee=e=>e.toUpperCase().replace(/[^A-Z0-9]/g,
"").slice(0,12),We=e=>/^[A-Z0-9]{3,12}$/.test(e)&&!/^\d+$/.test(e)&&!Kr.has(e),mt=e=>We(e.trim().toUpperCase())&&/^[A-Za-z0-9]+$/.test(e.trim());function qr(e){let t=Ee(e.split(/\s+/).find(n=>Ee(n).length>=3&&!/^(SRI|SHRI|THE|NEW)$/i.test(Ee(n)))??"");if(We(t))return t;let r=Ee(e);return We(r)?r:""}var Vr=e=>/^(shop|my ?shop|నా షాప్|షాప్|🛍\uFE0F?)$/i.test(e.trim()),Gr=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.
test(e),zr=e=>/^(m|more|ఇంకా|మరిన్ని)$/i.test(e);function Je(e,t){let r=e.replace(/\s+/g," ").trim();return r.length<2||r.length>t||/^\d+$/.test(r)||/https?:\/\//i.test(r)?null:r}function Yt(e){let t=e.replace(/₹\s*/g," ₹").replace(/\s+/g," ").trim(),r=/₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(
t),n=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)],i=r?r[1]??r[2]??"":n.length?n[n.length-1][0]:"",a=t;if(r)a=a.replace(r[0]," ");else if(i){let p=a.lastIndexOf(i);a=a.slice(0,p)+" "+a.slice(p+i.length)}a=a.replace(/\b(rs\.?|rupees?|price)\b/gi," ").replace(/(రూపాయలు|రూపాయి|ధర)/g," ").replace(/₹/g," ").replace(/\s+/g," ").trim().slice(0,80);let u=i.replace(/,/g,""),m=/^\d{1,9}(\.\d{1,2})?$/.
test(u)?Math.round(Number(u)*100):null;return{name:a,price:m}}function Kt(e,t){let r=gt(e),n=t.toLowerCase();return(r.sections.find(a=>new RegExp(`\\b${a.en.toLowerCase().replace(/[^a-z ]/g,"").split(" ")[0]}`).test(n)||t.includes(a.te))??r.sections[0]).en}var Zr=[["colour",A("Colour","రంగు")],["fabric",A("Fabric","బట్ట")],["size",A("Size","సైజు")],["brand",A("Brand","బ్రాం\
డ్")]],qt=A("Made with Fingertip · BharoSearch","Fingertip · భరోసెర్చ్ తో తయారైంది");function Zt(e,t){let r=e.name_te?.trim();return!r||r===e.name.trim()?r||e.name:t==="te"?`${r} (${e.name})`:`${e.name} (${r})`}function Qr(e,t,r){let n=t.price_paise!=null?` · ${Fe(t.price_paise)}${t.unit?.trim()?` / ${t.unit.trim()}`:""}`:"",i=Zr.map(([a,u])=>{let m=String(
t[a]??"").trim();return m?`${r==="te"?u.te:u.en}: ${m}`:""}).filter(Boolean);return t.note?.trim()&&i.push(t.note.trim()),(`${e}. ${Zt(t,r)}${n}`+(i.length?`
${i.join(" · ")}`:"")).slice(0,1e3)}var Fe=e=>e==null?"":"₹"+(e/100).toLocaleString("en-IN",{maximumFractionDigits:2}),Xr=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function Ue(e){let t=new Date(new Date(e).getTime()+198e5);return`${t.getUTCDate()} ${Xr[t.getUTCMonth()]}`}var ei=864e5;function ti(e,t=Date.now()){return e.filter(r=>r.active&&r.wa_media_expires&&new Date(
r.wa_media_expires).getTime()-t<5*ei)}function ni(e,t,r){let n=r?`
${v(e,`⚠\uFE0F ${r} ఫోటోల సమయం అయిపోతోంది — 2 పంపి చూడండి, మళ్ళీ పంపండి.`,`⚠\uFE0F ${r} photo(s) end soon — send 2 to see them, then send them again.`)}`:"",i=t.active?"":`
${v(e,"⛔ మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది.","⛔ Your shop is switched off right now.")}`;return`🛍\uFE0F ${t.name} · ${t.word}${i}${n}
${v(e,`1 – 📥 కస్టమర్ అభ్యర్థనలు
2 – 🧾 నా వస్తువులు
3 – 🔗 నా షాప్ లింక్
➕ కొత్త వస్తువు: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800)
0 – మెనూ`,`1 – 📥 Customer requests
2 – 🧾 My products
3 – 🔗 My shop link
➕ New product: send a photo with name and price (e.g. Pochampally silk 4800)
0 – Menu`)}`}var Vt=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`;function Gt(e,t,r,n){return v(e,`🔗 కస్టమర్లు ఈ నంబర్\u200Cకు ${t} పంపితే మీ షాప్ చూస్తారు.
ఈ లింక్ పంచండి: ${Vt(r,t)}
షాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${n}/shop/${t}`,`🔗 Customers send ${t} to this number to see your shop.
Share this link: ${Vt(r,t)}
Shop page (QR poster there): ${n}/shop/${t}`)+`
— ${e==="te"?qt.te:qt.en}`}function zt(e){return`${v(e,"మీ షాప్ రకం? సంఖ్య పంపండి:","What kind of shop? Reply a number:")}
${Ie.map((t,r)=>`${r+1} – ${t.icon} ${e==="te"?t.name.te:t.name.en}`).join(`
`)}`}function ft(e,t){let r=t?v(e,`1 – ${t} వాడండి
`,`1 – Use ${t}
`):"";return v(e,`కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.
${r}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,`Customers send one word to see your shop.
${r}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`)}var Ae=e=>v(e,"ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్\u200Cలో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.","This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");async function Qt(e,t,r,n){
let i=r.replace(/\/$/,"");if(e.media){if(!/^image\/(jpeg|png)$/.test(e.media.mime))return;let l=await n.me(e.from);if(!l)return;if(!l.active)return v(t,"మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది. వస్తువులు చేర్చలేము.","Your shop is switched off, so products can't be added.");let w=(e.media.caption??"").trim();if(pt(w))return Ae(t);
let _=await n.keepPhoto(e.media.id,e.media.mime,e.phoneNumberId);if(_==="too_big")return v(t,"ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The photo is over 5 MB. Send a smaller photo.");if(_==="bad_type")return v(t,"JPG లేదా PNG ఫోటో మాత్రమే.","Only JPG or PNG photos.");if(_==="not_configured")return v(t,"ఫో\
టోలు చేర్చడం త్వరలో. ఇప్పటికి యాప్\u200Cలో చేర్చండి: ","Adding photos on WhatsApp opens soon. For now add them in the app: ")+`${i}/shop/${l.word}`;if(_.check==="medicine")return Ae(t);let{name:b,price:$}=Yt(w);return Je(b,80)?f(l,_.media_id,_.expires,_.check,b,$,Kt(l.kind,w)):(await n.setState(e.from,{step:"caption",media_id:_.
media_id,expires:_.expires,check:_.check}),v(t,"ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).","Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800)."))}let a=e.text.trim();if(Vr(a)){let l=await n.me(e.from);return l?d(l):(await n.setState(e.from,{step:"name"}),
v(t,`🛍\uFE0F మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅
మీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.`,`🛍\uFE0F Let's make your free WhatsApp shop ✅
Send your shop name (e.g. Lakshmi Silks). Send 0 to stop.`))}let{shop:u,other:m}=await n.state(e.from);if(!u){if(m||!mt(a))return;let l=await n.shopByWord(a);return l?y(l):void 0}if(Gr(a)||e.forwarded||/https?:\/\//i.test(a)){await n.clearState(e.from);return}let p=/^\d{1,3}$/.test(a)?Number(a):null;async function d(l){return await n.setState(e.from,{step:"owner"}),ni(t,l,ti(await n.myProducts(e.from)).
length)}async function f(l,w,_,b,$,O,I){if(pt($))return await n.clearState(e.from),Ae(t);if(b==="unsure")return await n.setState(e.from,{step:"confirm",media_id:w,expires:_,name:$,price:O,section:I}),v(t,`"${$}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?
1 – కాదు, చేర్చండి
2 – అవును, చేర్చవద్దు`,`"${$}" — is this a medicine or health product?
1 – No, add it
2 – Yes, don't add it`);try{await n.addProduct(e.from,I,$,O,w,_)}catch(B){let U=String(B.message);if(await n.clearState(e.from),U.includes("medicine_not_allowed"))return Ae(t);if(U.includes("too_many_products"))return v(t,"300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.","Your shop has 300 products. Rem\
ove old ones: MYSHOP → 2.");if(U.includes("no_shop"))return v(t,"మీ షాప్ ఆఫ్\u200Cలో ఉంది.","Your shop is switched off.");throw B}await n.setState(e.from,{step:"owner"});let D=gt(l.kind).sections.find(B=>B.en===I);return v(t,`✅ చేర్చాం: ${$}${O!=null?` ${Fe(O)}`:""} (${D?.te??I})
${Ue(_)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.
ఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,`✅ Added: ${$}${O!=null?` ${Fe(O)}`:""} (${I})
Shown until ${Ue(_)} — send it again before then.
Send another photo, or MYSHOP.`)}async function y(l){let w=(await n.sections(l.id)).map(O=>O.section),_=gt(l.kind),b=`${_.icon} ${Zt(l,t)}${l.area?` · ${l.area}`:""}${l.about?.trim()?`
${l.about.trim()}`:""}`;if(!w.length)return await n.clearState(e.from),`${b}
${v(t,"ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.","No products yet. Please check again soon.")}`;if(w.length===1)return h(l.id,l.word,w,w[0],0,[],b);await n.setState(e.from,{step:"browse",shop:l.id,word:l.word,sections:w});let $=O=>{let I=_.sections.find(D=>D.en===O);return t==="te"&&I?I.te:O};return`${b}
${t==="te"?_.welcome.te:_.welcome.en}
${v(t,"సంఖ్య పంపండి:","Reply a number:")}
${w.map((O,I)=>`${I+1} – ${$(O)}`).join(`
`)}
${v(t,"0 – మెనూ","0 – Menu")}`}async function h(l,w,_,b,$,O,I){let D=await n.products(l,b,$);if(!D.length)return $?v(t,`ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${w} – విభాగాలు.`,`That's all. Reply the number you want, or ${w} for sections.`):v(t,"ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.","N\
othing in this section right now.");let B=[...O,...D.map(V=>V.id)];await n.setState(e.from,{step:"items",shop:l,word:w,sections:_,section:b,offset:$+D.length,ids:B});let U=I?[{text:I}]:[];return D.forEach((V,$e)=>{let te=Qr(O.length+$e+1,V,t);V.wa_media_id?U.push({image:{id:V.wa_media_id,caption:te}}):V.photo_path?U.push({image:{link:n.photoUrl(V.photo_path),caption:te}}):U.push({text:te})}),U.push(
{text:v(t,`కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${O.length+1}).${D.length===5?`
M – ఇంకా చూడండి`:""}${_.length>1?`
${w} – విభాగాలు`:""}
0 – మెనూ`,`Want one? Reply its number (e.g. ${O.length+1}).${D.length===5?`
M – see more`:""}${_.length>1?`
${w} – sections`:""}
0 – Menu`)}),U}switch(u.step){case"name":{let l=Je(a,60);return l?(await n.setState(e.from,{step:"area",name:l}),v(t,`${l} ✅
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`,`${l} ✅
Send your area / town (e.g. Karimnagar).`)):v(t,"షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a shop name of 2 to 60 letters. 0 to stop.")}case"area":{let l=Je(a,60);return l?(await n.setState(e.from,{step:"kind",name:u.name,area:l}),zt(t)):v(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).",
"Send your area name (2 to 60 letters).")}case"kind":{let l=p?Ie[p-1]:void 0;if(!l)return zt(t);let w=qr(u.name);return await n.setState(e.from,{step:"word",name:u.name,area:u.area,kind:l.kind,suggest:w}),ft(t,w)}case"word":{let l=p===1&&u.suggest?u.suggest:Ee(a);if(!We(l)||p!==null&&p!==1)return ft(t,u.suggest);let w;try{w=await n.create(e.from,u.name,u.area,u.kind,l)}catch(_){let b=String(_.message);
if(b.includes("word_taken"))return v(t,`${l} ఇప్పటికే వేరే షాప్\u200Cది. వేరే పదం టైప్ చేయండి.`,`${l} is already another shop's word. Type another word.`);if(b.includes("word_reserved")||b.includes("bad_word"))return ft(t,"");if(b.includes("already_owner")){let $=await n.me(e.from);if($)return d($)}throw _}return await n.setState(e.
from,{step:"owner"}),v(t,`🎉 మీ షాప్ ${w} సిద్ధం!
`,`🎉 Your shop ${w} is ready!
`)+Gt(t,w,n.botNumber,i)+`
`+v(t,`➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).
MYSHOP – మీ మెనూ`,`➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).
MYSHOP – your menu`)}case"owner":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(p===1){let w=await n.myRequests(e.from);return w.length?`📥 ${v(t,"కస్టమర్ అభ్యర్థనలు","Customer requests")}
${w.map((_,b)=>{let $=_.customer_wa?`+${_.customer_wa}`:_.phone??v(t,"యాప్ కస్టమర్","app customer");return`${b+1}. ${_.product??"—"} · ${$} · ${Ue(_.created_at)}${_.customer_wa?`
   💬 https://wa.me/${_.customer_wa}`:""}`}).join(`
`)}
${v(t,"అన్నీ యాప్\u200Cలో","All in the app")}: ${i}/shop/${l.word}?tab=edit
0 – ${v(t,"మెనూ","Menu")}`:v(t,"ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).","No requests yet. Share your shop link (3).")}if(p===2){let w=(await n.myProducts(e.from)).filter(b=>b.active).slice(0,20);if(!w.length)return v(t,"ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.",
"No products yet. Send a photo with name and price.");await n.setState(e.from,{step:"remove",ids:w.map(b=>b.id)});let _=Date.now();return`🧾 ${v(t,"నా వస్తువులు","My products")}
${w.map((b,$)=>{let O=b.wa_media_expires?new Date(b.wa_media_expires).getTime():null,I=O==null?"":O<=_?v(t," · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి"," · ⛔ photo ended – send again"):` · ${v(t,"వరకు","until")} ${Ue(b.wa_media_expires)}`;return`${$+1}. ${b.name}${b.price_paise!=null?` ${Fe(b.price_paise)}`:""}${I}`}).join(`
`)}
${v(t,"షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to take it off the shop. 0 – Menu")}`}return p===3?Gt(t,l.word,n.botNumber,i):d(l)}case"remove":{let l=p?u.ids[p-1]:void 0;if(!l)return v(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a numbe\
r to remove, or 0.");await n.hide(e.from,l);let w=await n.me(e.from);return v(t,`తీసివేశాం ✅
`,`Taken off ✅
`)+(w?await d(w):"")}case"caption":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(pt(a))return await n.clearState(e.from),Ae(t);let{name:w,price:_}=Yt(a);return Je(w,80)?f(l,u.media_id,u.expires,u.check,w,_,Kt(l.kind,a)):v(t,"పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.","Send the name and \
price (e.g. Pochampally silk 4800). 0 to stop.")}case"confirm":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}return p===2?(await n.setState(e.from,{step:"owner"}),v(t,"సరే, చేర్చలేదు.","OK, not added.")):p!==1?v(t,"1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు","1 – No, add it · 2 – Yes, don't add \
it"):f(l,u.media_id,u.expires,"ok",u.name,u.price,u.section)}case"browse":{let l=p?u.sections[p-1]:void 0;if(l)return h(u.shop,u.word,u.sections,l,0,[]);if(mt(a)){let w=await n.shopByWord(a);if(w)return y(w)}return v(t,"విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.","Reply a section number, or 0 for the menu.")}case"items":{if(zr(a))return h(u.shop,u.word,
u.sections,u.section,u.offset,u.ids);let l=/^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(a),w=l?u.ids[Number(l[1])-1]:void 0;if(w){let _;try{_=await n.request(e.from,w)}catch($){let O=String($.message);if(O.includes("too_many_requests"))return v(t,"మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.",
"You have many open requests. Please wait for the shop to call.");if(O.includes("not_found"))return v(t,"ఈ వస్తువు ఇప్పుడు లేదు.","This product is no longer available.");throw $}let b=[{text:v(t,`✅ ${_.shop_name} కు పంపాం: ${_.product}
వారు ఈ నంబర్\u200Cకు కాల్ / మెసేజ్ చేస్తారు.
ఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,`✅ Sent to ${_.shop_name}: ${_.product}
They will call or message this number.
Want another? Reply its number. 0 – Menu`)}];return _.owner_wa&&_.owner_wa!==e.from&&b.push({to:_.owner_wa,text:`🛍\uFE0F ${v(t,"కొత్త అభ్యర్థన","New request")} – ${_.product}
${v(t,"కస్టమర్","Customer")}: +${e.from}
💬 https://wa.me/${e.from}
MYSHOP → 1`}),b}if(mt(a)){let _=await n.shopByWord(a);if(_)return y(_)}return v(t,"కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.","Reply the number you want, M for more, or 0 for the menu.")}}}var Q={KOTHIRAMPUR:{te:"కోతిరాంపూర్",en:"Kothirampur",say:["కోతిరాంపూర్","కొత్తిరాంపూర్","కొత్తరాంపూర్","kothirampur","kotirampur"]},ALGUNUR:{te:"అలుగునూరు",en:"Algunur",say:["అలుగునూరు","అలుగునూర్","అల్గునూర్","algunur","alugunur"]},
BUS_STAND:{te:"కరీంనగర్ బస్ స్టాండ్",en:"Karimnagar Bus Stand",say:["బస్ స్టాండ్","బస్టాండ్","బస్సు స్టాండ్","బస్ స్టేషన్","bus stand","busstand","bus station"]},CIVIL_HOSPITAL:{te:"సివిల్ హాస్పిటల్",en:"Civil Hospital",say:["సివిల్ హాస్పిటల్",
"సివిల్ ఆసుపత్రి","ప్రభుత్వ ఆసుపత్రి","పెద్దాసుపత్రి","civil hospital","government hospital","govt hospital"]},KAMAN:{te:"కమాన్",en:"Kaman",say:["కమాన్","కమాను","kaman","kamaan"]},HUSNABAD:{te:"హుస్నాబాద్",en:"Husnabad",say:["హుస్నాబాద్","హుస్న\
ాబాదు","husnabad"]}},Ve=Object.keys(Q),Ye=Ve,Ke=e=>(e||"").normalize("NFC").toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[^\p{L}\p{M}\p{N}]+/gu,"");function se(e){let t=Ke(e);if(!t)return null;let r=null;for(let[n,i]of Object.entries(Q))for(let a of i.say){let u=t.lastIndexOf(Ke(a));u>=0&&(!r||u>r.pos)&&(r={key:n,pos:u})}return r?.key??null}var ri=e=>/^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.
test(e.trim()),ii=e=>e.length<=80&&/(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(e),qe=e=>{let t=Ke(e);return t.length<=30&&["రద్దు","క్యాన్సిల్","cancel","raddu"].some(r=>t.startsWith(Ke(r)))},Le=(e,t,r)=>e==="te"?t:r,Xt=(e,t)=>{let r=t?Q[t]:null;return r?Le(e,r.te,r.en):Le(e,"మీరు చెప్పిన చోటు","your place")};function je(e,t=!1){let r=Ye.
map((n,i)=>`${i+1} – ${Q[n].te} · ${Q[n].en}`).join(`
`);return Le(e,`${t?"క్షమించండి, వినిపించలేదు. ":""}🛺 ఎక్కడికి వెళ్ళాలి? ఒక సంఖ్య పంపండి, లేదా చోటు పేరు టైప్ చేయండి / వాయిస్ మెసేజ్ పంపండి:
${r}
రద్దు చేయడానికి "రద్దు".`,`${t?"Sorry, we could not hear that. ":""}🛺 Where do you want to go? Reply a number, or type the place / send a voice note:
${r}
Send CANCEL to stop.`)}var rn=(e,t)=>{let r=Ye.map((n,i)=>`${i+1} – ${Q[n].te} · ${Q[n].en}`).join(`
`);return{askLocation:!0,text:Le(e,`🛺 ${Xt("te",t)} కి ఆటో వెతుకుతాం.
📍 మీరు ఇప్పుడు ఎక్కడ ఉన్నారు? సంఖ్య పంపండి:
${r}
లేదా క్రింద "Send location" నొక్కండి (సరిగ్గా అదే చోటుకు ఆటో వస్తుంది).
ℹ\uFE0F ఆటో దొరికితే మీ నంబర్ ఆ డ్రైవర్\u200Cకి మాత్రమే ఇస్తాం.`,`🛺 We'll find an auto to ${Xt("en",t)}.
📍 Where are you now? Reply a number:
${r}
Or tap "Send location" below (the auto comes to that exact spot).
ℹ\uFE0F Your number goes only to the driver who accepts.`)}},z=(e,t,r)=>[{text:Le(e,t,r)}],on=[["నేను కింద / బయట ఉన్నాను","I'm downstairs / outside"],["5 నిమిషాల్లో వస్తాను","Coming in 5 minutes"],["మీరు ఎక్కడ ఉన్నారు?","Where are you?"],["గేట్ దగ్గర ఉన్నాను","I'm at\
 the gate"],["దయచేసి కాల్ చేయండి","Please call me"]],oi=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking)$/i,ai=e=>/^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(e.trim()),
en="https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";async function an(e,t,r){let n=e.from,i=e.text.trim();if(e.kind==="location"&&e.loc){let m=await r.awaiting(n);if(!m){let p=await r.open(n);return p?.status==="SEARCHING"?z(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.",
"Still looking for your auto, please wait a few seconds."):p?.status==="CONFIRMED"?z(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):[{text:je(t)}]}return m.destination_name?tn(t,r,await r.search(m.id,e.loc.lat,e.loc.lng)):[{text:je(
t)}]}if(e.kind==="audio"&&e.media){let m=await r.hear(e.media.id,e.phoneNumberId);return m===null?z(t,"🛺 ఆటో కోసం AUTO అని టైప్ చేయండి, తర్వాత చోటు సంఖ్య పంపండి.","🛺 For an auto, type AUTO, then reply with the place number."):qe(m)?nn(n,t,r):ht(n,t,r,m,se(m),!0)}if(!i)return;let a=ai(i);if(a){let m=await r.register(
n,a[2]?.trim()||e.name||null);if(!m.ok)return z(t,"ఈ నంబర్\u200Cతో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).","This number can't be registered (an Indian mobile number is needed).");let p=n.replace(/^91/,"");return z(t,`✅ ${m.new?"నమోదు అయింది":"మీ కోడ్"}! Fingertip ఆటో యాప్\u200Cలో ప్రయాణికు\
డిగా చేరండి:
1. యాప్: ${en}
2. "🧍 ప్రయాణికుడు" ఎంచుకోండి
3. ఫోన్: *${p}* · కోడ్: *${m.code}*
(వాట్సాప్\u200Cలో బుక్ చేయడానికి యాప్ అవసరం లేదు: AUTO పంపండి.)`,`✅ ${m.new?"Registered":"Your code"}! Join the Fingertip Auto app as a passenger:
1. App: ${en}
2. Choose "🧍 Passenger"
3. Phone: *${p}* · Code: *${m.code}*
(No app needed to book on WhatsApp: send AUTO.)`)}if(ri(i)){let m=await r.open(n);return m?.status==="CONFIRMED"?z(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):m?.status==="SEARCHING"?z(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన\
్లు ఆగండి.","Still looking for your auto, please wait a few seconds."):(await r.book(n,null,null),[{text:je(t)}])}let u=await r.awaiting(n);if(qe(i))return u||await r.open(n)?nn(n,t,r):void 0;if(!u&&!oi.test(i)&&i.length<=200&&!(/^\d+$/.test(i)&&!/^[1-5]$/.test(i))&&(await r.open(n))?.status==="CONFIRMED"){let p=/^[1-5]$/.test(i)?on[Number(i)-1]:null,d=p?`${p[0]} · ${p[1]}`:i,f=await r.
say(n,d);if(f.ok)return z(t,`✅ డ్రైవర్\u200Cకి పంపాం: "${p?p[0]:i}"`,`✅ Sent to your driver: "${p?p[1]:i}"`);if(f.reason==="too_many")return z(t,"చాలా మెసేజ్\u200Cలు పంపారు. డ్రైవర్\u200Cకి కాల్ చేయండి.","Too many messages. Please call the driver.")}if(u&&!u.destination_name){let p=(/^[1-9]$/.test(i)?Ye[Number(
i)-1]??null:null)??se(i);return p?ht(n,t,r,i,p,!1,u):[{text:je(t)}]}if(u&&u.destination_name){let p=(/^[1-9]$/.test(i)?Ye[Number(i)-1]??null:null)??se(i);if(p){let d=await r.fromPlace(u.id,p);if(d!==null)return tn(t,r,d)}if(/^\d{1,2}$/.test(i))return[rn(t,u.destination_name)]}if(ii(i)){let m=se(i);if(m&&!await r.open(n))return ht(n,t,r,i,m,!1)}}async function ht(e,t,r,n,i,a,u){if(!i)return n&&await r.
book(e,n,null),[{text:je(t,a&&!n)}];let m=u===void 0?await r.awaiting(e):u,p=m&&!m.destination_name?await r.setPlace(m.id,i):await r.book(e,n||null,i);return[rn(t,p?.destination_name??i)]}async function tn(e,t,r){if(!r){let n=await t.radiusKm();return z(e,`😔 క్షమించండి, ఇప్పుడు ${n} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి.`,
`😔 Sorry, no free autos within ${n} km right now. Send AUTO again in a few minutes.`)}return z(e,`🔔 దగ్గరలో ఉన్న ${r} ఆటోలకు చెప్పాము. 30 సెకన్లలో తెలియజేస్తాం.`,`🔔 We alerted ${r} nearby auto${r===1?"":"s"}. We'll tell you within 30 seconds.`)}async function nn(e,t,r){let n=await r.cancel(e);return z(
t,n?"❌ మీ రైడ్ రద్దు చేశాము.":"రద్దు చేయడానికి రైడ్ ఏదీ లేదు.",n?"❌ Your ride is cancelled.":"You have no ride to cancel.")}function sn(e,t){return`🛺 ${e||"డ్రైవర్ / Driver"}: ${t}`.slice(0,1e3)}function un(e){let t=e.ride_code.split("").join(" ");switch(e.event){case"CONFIRMED":return["✅ ఆటో వ\
స్తోంది! / Auto is coming!",`డ్రైవర్ / Driver: ${e.driver_name_te||e.driver_name||""}`,`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,`📞 +${e.driver_phone??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఆటో ఎక్కినప్పుడు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver when you get in.",
"","💬 డ్రైవర్\u200Cకి చెప్పడానికి సంఖ్య పంపండి / Reply a number to tell the driver:",...on.map(([r,n],i)=>`${i+1} – ${r} · ${n}`),"",'రద్దు చేయడానికి "రద్దు" పంపండి. / Send CANCEL to cancel.'].join(`
`);case"ARRIVED":return["📍 డ్రైవర్ వచ్చారు! / Your driver has arrived!",`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఎక్కేముందు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver before you get in."].join(`
`);case"STARTED":return"▶\uFE0F ట్రిప్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Trip started. Have a safe ride!";case"COMPLETED":return"🙏 ప్రయాణం పూర్తయింది. ధన్యవాదాలు! మళ్ళీ కావాలంటే AUTO పంపండి. / Trip done. Thank you! Send AUTO for another.";case"\
NO_AUTO":return"😔 ఏ ఆటో అంగీకరించలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి. / No auto accepted. Please send AUTO again in a few minutes.";case"CANCELLED":return"❌ మీ రైడ్ రద్దయింది. మళ్ళీ కావాలంటే AUTO పంపండి. / Your ride was cancelled. Send AUTO to book again."}
return null}var Y=(e,t,r)=>e==="te"?t:r,ue=[{emoji:"🏥",en:"Hospital & health",te:"ఆసుపత్రి ఉద్యోగాలు",subs:[{en:"Staff nurse",te:"స్టాఫ్ నర్స్",re:/nurs|నర్స్|\banm\b|\bgnm\b/i},{en:"Pharmacist",te:"ఫార్మసిస్ట్",re:/pharma|ఫార్మ/i},{en:"Lab technician",te:"ల్యాబ్ టెక్నీషియన్",
re:/\blab\b|ల్యాబ్|dmlt|bmlt/i},{en:"Doctor",te:"డాక్టర్",re:/doctor|mbbs|డాక్టర్|వైద్యుడు/i},{en:"Front office / Reception",te:"రిసెప్షన్ / ఫ్రంట్ ఆఫీస్",re:/recep|front\s*office|billing|రిసెప్షన్/i},{en:"Ward / OT assistant",te:"వార్డ్ / OT అసిస్టెంట్",
re:/ward|\bot\b|theat|వార్డ్/i},{en:"Housekeeping / Security",te:"హౌస్\u200Cకీపింగ్ / సెక్యూరిటీ",re:/housekeep|aaya|ayah|హౌస్\u200Cకీపింగ్|ఆయా/i},{en:"Ambulance driver",te:"అంబులెన్స్ డ్రైవర్",re:/ambulance|అంబులెన్స్/i}]},{emoji:"🎓",en:"Qualified / office jobs",te:"\
చదువుతో ఉద్యోగాలు",subs:[{en:"Teacher / Tutor",te:"టీచర్ / ట్యూటర్",re:/teach|tutor|టీచర్|ఉపాధ్యాయ/i},{en:"Accountant",te:"అకౌంటెంట్",re:/account|tally|అకౌంట/i},{en:"Computer operator / DTP",te:"కంప్యూటర్ ఆపరేటర్ / DTP",re:/computer|dtp|data\s*entry|కంప్యూటర్/i},
{en:"Sales / Marketing",te:"సేల్స్ / మార్కెటింగ్",re:/sales|market|సేల్స్/i},{en:"Shop / Office staff",te:"షాప్ / ఆఫీస్ స్టాఫ్",re:/shop\s*(staff|boy|girl)|office\s*(staff|boy|assistant)|ఆఫీస్ బాయ్/i},{en:"Bank / Finance",te:"బ్యాంక్ / ఫైనాన్స్",re:/bank|financ|బ్యాంక్/i},
{en:"Engineer",te:"ఇంజినీర్",re:/engineer|ఇంజినీర్/i},{en:"Manager / Supervisor",te:"మేనేజర్ / సూపర్\u200Cవైజర్",re:/manag|supervis|మేనేజర్/i}]},{emoji:"🔧",en:"Skilled trades",te:"నైపుణ్య పనులు",subs:[{en:"Electrician",te:"ఎలక్ట్రీషియన్",re:/electric|ఎలక్ట్రీ/i},
{en:"Plumber",te:"ప్లంబర్",re:/plumb|ప్లంబర్/i},{en:"Painter (house)",te:"పెయింటర్ (ఇళ్ళు)",re:/house\s*paint|wall\s*paint|పెయింటర్/i},{en:"Mason",te:"మేస్త్రీ",re:/mason|మేస్త్రీ|తాపీ/i},{en:"Carpenter",te:"కార్పెంటర్ / వడ్రంగి",re:/carpent|వడ్రంగి|కార్పెంటర్/i},
{en:"Welder",te:"వెల్డర్",re:/weld|వెల్డ/i},{en:"Mechanic (bike / car)",te:"మెకానిక్ (బైక్ / కారు)",re:/mechanic|మెకానిక్/i},{en:"AC / Fridge / Mobile repair",te:"AC / ఫ్రిజ్ / మొబైల్ రిపేర్",re:/\bac\b|fridge|mobile\s*repair|repair|రిపేర్/i}]},{emoji:"🚗",en:"Driving & deliver\
y",te:"డ్రైవింగ్ & డెలివరీ",subs:[{en:"Auto driver",te:"ఆటో డ్రైవర్",re:/auto\s*driver|ఆటో డ్రైవర్/i},{en:"Car / Taxi driver",te:"కారు / టాక్సీ డ్రైవర్",re:/car\s*driver|taxi|cab|కారు డ్రైవర్/i},{en:"Lorry driver",te:"లారీ డ్రైవర్",re:/lorry|truck|లారీ/i},
{en:"Tractor driver",te:"ట్రాక్టర్ డ్రైవర్",re:/tractor|ట్రాక్టర్/i},{en:"JCB / Crane operator",te:"JCB / క్రేన్ ఆపరేటర్",re:/jcb|crane|excavat|క్రేన్/i},{en:"Delivery boy",te:"డెలివరీ బాయ్",re:/deliver|డెలివరీ/i},{en:"Bus driver",te:"బస్ డ్రైవర్",re:/bus\s*driver|బస్ డ్రైవర్/i},
{en:"School van driver",te:"స్కూల్ వ్యాన్ డ్రైవర్",re:/school\s*van|van\s*driver|వ్యాన్/i}]},{emoji:"💪",en:"Daily work & home help",te:"కూలి / ఇంటి పని",subs:[{en:"Construction helper",te:"నిర్మాణ పని హెల్పర్",re:/construct|building\s*work|నిర్మాణ/i},{en:"Loading / Unloading",
te:"లోడింగ్ / అన్\u200Cలోడింగ్",re:/loading|hamali|హమాలీ|లోడింగ్/i},{en:"Farm work",te:"వ్యవసాయ పని",re:/farm|agri|field\s*work|వ్యవసాయ|పొలం/i},{en:"Cleaning",te:"క్లీనింగ్",re:/clean|sweep|క్లీనింగ్/i},{en:"Security guard",te:"సెక్యూరిటీ గార్డ్",
re:/security|watchman|guard|సెక్యూరిటీ|వాచ్\u200Cమెన్/i},{en:"Cook / Kitchen helper",te:"వంట మనిషి / కిచెన్ హెల్పర్",re:/cook|kitchen|chef|వంట/i},{en:"House help",te:"ఇంటి పని మనిషి",re:/maid|house\s*(help|work)|ఇంటి పని/i},{en:"Babysitter / Elder care",te:"పిల్లలు / పెద్దల సంరక్ష\
ణ",re:/baby|nanny|elder|caretaker|సంరక్షణ/i}]},{emoji:"🪔",en:"Traditional crafts (వృత్తి పని)",te:"వృత్తి పని",subs:[{en:"Handloom weaver",te:"చేనేత",re:/weav|handloom|చేనేత|నేత/i},{en:"Pottery",te:"కుమ్మరి పని",re:/potter|కుమ్మరి/i},{en:"Gold / Silver work",te:"స్వర్ణకార పని",
re:/gold|silver|jewel|స్వర్ణ|బంగారు/i},{en:"Blacksmith",te:"కమ్మరి పని",re:/blacksmith|iron\s*work|కమ్మరి/i},{en:"Barber",te:"క్షౌర పని / బార్బర్",re:/barber|salon|hair\s*cut|బార్బర్|క్షౌర/i},{en:"Laundry / Ironing",te:"లాండ్రీ / ఇస్త్రీ",re:/laundr|iron(ing)?\b|dhobi|ఇస్త్రీ|లాండ్రీ/i},
{en:"Cobbler",te:"చెప్పుల పని",re:/cobbler|shoe\s*repair|చెప్పుల/i},{en:"Bamboo / Basket work",te:"వెదురు / బుట్టల పని",re:/bamboo|basket|వెదురు|బుట్ట/i}]},{emoji:"🎨",en:"Arts & creative",te:"కళలు",subs:[{en:"Painting & drawing",te:"పెయింటింగ్ & డ్రాయింగ్",re:/drawing|art(ist)?\b|canvas|చిత్రకళ|డ్రాయింగ్/i},
{en:"Music / Singing",te:"సంగీతం / పాటలు",re:/music|sing|guitar|keyboard|tabla|సంగీత|పాట/i},{en:"Dance",te:"నృత్యం",re:/danc|నృత్య|డాన్స్/i},{en:"Photography / Video",te:"ఫోటోగ్రఫీ / వీడియో",re:/photo|video|camera|edit|ఫోటో|వీడియో/i},{en:"Mehendi",te:"మెహందీ / గోరింటాకు",
re:/mehend|henna|మెహందీ|గోరింట/i},{en:"Beautician",te:"బ్యూటీషియన్",re:/beaut|parlour|parlor|makeup|బ్యూటీ/i},{en:"Tailoring / Embroidery",te:"టైలరింగ్ / ఎంబ్రాయిడరీ",re:/tailor|stitch|embroid|టైలర్|కుట్టు/i},{en:"Decoration / Flower work",te:"డెకరేషన్ / పూల పని",
re:/decorat|flower|florist|డెకరేషన్|పూల/i}]},{emoji:"⚽",en:"Sports & fitness",te:"క్రీడలు & ఫిట్\u200Cనెస్",subs:[{en:"Sports coach",te:"క్రీడా కోచ్",re:/coach|cricket|kabaddi|volley|కోచ్/i},{en:"Gym trainer",te:"జిమ్ ట్రైనర్",re:/gym|fitness|trainer|జిమ్/i},{en:"Yoga teacher",te:"యోగా టీచర\
్",re:/yoga|యోగా/i},{en:"Swimming",te:"ఈత శిక్షణ",re:/swim|ఈత/i},{en:"Karate / Martial arts",te:"కరాటే / మార్షల్ ఆర్ట్స్",re:/karate|martial|kung\s*fu|taekwondo|కరాటే/i},{en:"PE teacher",te:"PE టీచర్",re:/\bpe\b|physical\s*ed|pet\b/i},{en:"Sports ground staff",te:"గ్రౌండ్ స్టాఫ్",re:/ground\s*staff|groundsman|గ్రౌండ్/i},
{en:"Referee / Umpire",te:"రిఫరీ / అంపైర్",re:/referee|umpire|అంపైర్/i}]}],ne=String(ue.length+1),ce=(e,t)=>Y(e,t.te,t.en);function we(e,t){return[t==="seeker"?Y(e,`💼 *BharoSearch Jobs*
మీకు ఏ రకం పని కావాలి? సంఖ్య పంపండి:`,`💼 *BharoSearch Jobs*
What kind of work do you want? Reply a number:`):Y(e,"🏢 ఏ రకం పనికి మనిషి కావాలి? సంఖ్య పంపండి:","🏢 What kind of worker do you need? Reply a number:"),...ue.map((r,n)=>`${n+1} – ${r.emoji} ${ce(e,r)}`),Y(e,`${ne} – ✍\uFE0F ఇతర (పని పేరు టైప్ చేయండి)`,`${ne} – ✍\uFE0F Other (type the job name)`),
t==="seeker"?Y(e,"రెజ్యూమ్ రెడీగా ఉంటే నేరుగా పంపవచ్చు. ఆపడానికి 0.","Have a resume ready? You can send it straight away. Stop: 0"):Y(e,"పని పేరు నేరుగా టైప్ చేయవచ్చు. ఆపడానికి 0.","Or just type the job name. Stop: 0")].join(`
`)}function _e(e,t){let r=ue[e];return[`${r.emoji} *${ce(t,r)}* — ${Y(t,"సంఖ్య పంపండి:","reply a number:")}`,...r.subs.map((n,i)=>`${i+1} – ${ce(t,n)}`),Y(t,`${ne} – ✍\uFE0F ఇతర (పని పేరు టైప్ చేయండి)`,`${ne} – ✍\uFE0F Other (type the job name)`),Y(t,"వెనక్కి (రకాలు): 0","Back to the list: 0")].join(`
`)}function Ge(e){let t=e.trim();if(!/^\d$/.test(t))return null;let r=Number(t)-1;return r>=0&&r<ue.length?r:null}function ze(e,t,r){let n=t.trim();if(!/^\d$/.test(n))return null;let i=ue[e]?.subs[Number(n)-1];return i?ce(r,i):null}function Ne(e,t){let r=e.trim();if(r.length<3||/^\d+$/.test(r))return null;for(let n of ue)for(let i of n.subs)if(i.re.test(r))return ce(t,i);return null}function cn(e){
let t=e.trim().toLowerCase();for(let r=0;r<ue.length;r++)if(ue[r].subs.some(n=>n.en.toLowerCase()===t||n.te===e.trim()||n.re.test(e)))return r;return-1}var dn=[{en:"No schooling",te:"చదువు లేదు"},{en:"10th",te:"10వ తరగతి"},{en:"Inter / 12th",te:"ఇంటర్ / 12వ తరగతి"},{en:"Degree / ITI / Diploma",te:"డిగ్రీ / ITI / డిప్లొమా"},
{en:"Professional (B.Tech, MBBS, B.Pharm, Nursing…)",te:"ప్రొఫెషనల్ (B.Tech, MBBS, B.Pharm, నర్సింగ్…)"}],ln=[{en:"New (no experience)",te:"కొత్త (అనుభవం లేదు)",years:0},{en:"1–3 years",te:"1–3 సంవత్సరాలు",years:1},{en:"More than 3 years",te:"3 సంవత్సరాలకు పైగా",years:3}];function Ze(e,t){
return[`💼 *${e}* ✅`,Y(t,"🎓 మీ చదువు? సంఖ్య పంపండి:","🎓 Your education? Reply a number:"),...dn.map((r,n)=>`${n+1} – ${ce(t,r)}`),Y(t,"ఆపడానికి 0","Stop: 0")].join(`
`)}function wt(e){return[Y(e,"⏳ ఈ పనిలో అనుభవం? సంఖ్య పంపండి:","⏳ Experience in this work? Reply a number:"),...ln.map((t,r)=>`${r+1} – ${ce(e,t)}`),Y(e,"ఆపడానికి 0","Stop: 0")].join(`
`)}var pn=(e,t)=>{let r=e.trim(),n=/^\d$/.test(r)?Number(r)-1:-1;n<0&&(/b\.?\s?tech|mbbs|b\.?\s?pharm|nursing|\bmba\b|\bmca\b|m\.?\s?tech|bds|professional|ప్రొఫెషనల్|నర్సింగ్/i.test(r)?n=4:/degree|\biti\b|diploma|b\.?\s?sc|b\.?\s?com|\bb\.?a\b|graduat|డిగ్రీ|డిప్లొమా/i.test(r)?n=3:/inter|\b12(th)?\b|plus\s*two|ఇంటర్/i.test(r)?
n=2:/\b10(th)?\b|ssc|tenth|పది|10వ/i.test(r)?n=1:/no\s*(school|study|education)|illiterate|not\s*studied|చదువు\s*లేదు|చదువుకోలేదు/i.test(r)&&(n=0));let i=dn[n];return i?ce(t,i):null},mn=e=>{let t=e.trim();if(/^\d$/.test(t)){let n=ln[Number(t)-1];return n?n.years:null}if(/fresher|\bnew\b|no\s*experience|కొత్త|అనుభవం\s*లేదు/i.
test(t))return 0;let r=/(\d{1,2})\s*(years?|yrs?|సంవత్సరా|ఏళ్ళు|ఏళ్లు)/i.exec(t);if(r){let n=Number(r[1]);return n>3?3:n>=1?1:0}return null};var C=(e,t,r)=>e==="te"?t:r,_t=/^(health\s*jobs?|hospital\s*jobs?|resume|హెల్త్ జాబ్స్|ఆసుపత్రి ఉద్యోగం|ఆసుపత్రి ఉద్యోగాలు|రెజ్యూమ్)$/i,si=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,yt=/^(hi+|hii+|hello|helo|hey|hai|namaste|namaskar|start|నమస్తే|నమస్కారం|హాయ్|హలో)[\s!.🙏]*$/i,
bt=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],ui=/(ward|aaya|ayah|housekeep|security|attendant|cleaner|helper|sweeper|catering|cook|వార్డ్|ఆయా|సెక్యూరిటీ)/i,ci=/(driver|డ్రైవర్)/i;function di(e){if(ci.test(e))return"licence";if(ui.test(e))return"id";let t=cn(e);return t===3?"licence":t===0||t===1||t===-1?"\
certificate":"id"}var li=e=>we(e,"seeker"),fn=e=>C(e,"✍\uFE0F ఏ పని? పేరు టైప్ చేయండి (ఉదా: ఫిజియోథెరపిస్ట్, హోటల్ వెయిటర్).","✍\uFE0F Which job? Type its name (e.g. Physiotherapist, Hotel waiter).");function gn(e,t){return(t?`💼 *${t}* ✅`:"💼 *BharoSearch Jobs*")+`
`+C(e,`మీ వివరాలు ఎలా పంపుతారు? సంఖ్య పంపండి, లేదా నేరుగా పంపండి:
1\uFE0F⃣ 📄 రెజ్యూమ్ (PDF / ఫోటో)
2\uFE0F⃣ 🎤 వాయిస్ నోట్
3\uFE0F⃣ ⌨\uFE0F టైప్ చేసి
4\uFE0F⃣ 📝 చేతితో రాసిన కాగితం ఫోటో
(పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం)
వివరాలను Google AI చదువుతుంది. ఆపడానికి 0.`,`How will you send your details? Reply a number, or just send them:
1\uFE0F⃣ 📄 Resume (PDF / photo)
2\uFE0F⃣ 🎤 Voice note
3\uFE0F⃣ ⌨\uFE0F Typed message
4\uFE0F⃣ 📝 Photo of handwritten details
(name, job, qualification, experience, town, salary)
Google AI reads them. Send 0 to stop.`)}function pi(e,t){return[C(t,"📄 మీ రెజ్యూమ్ PDF లేదా ఫోటో ఇప్పుడు పంపండి (📎 నొక్కి).","📄 Send your resume PDF or photo now (tap 📎)."),C(t,"🎤 మైక్ బటన్ నొక్కి పట్టుకుని మీ పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం చెప్పండి.",
"🎤 Hold the mic button and say your name, job, qualification, experience, town and salary."),C(t,"⌨\uFE0F ఒకే మెసేజ్\u200Cలో టైప్ చేయండి. ఉదా: రవి, GNM నర్స్, 3 సంవత్సరాలు, కరీంనగర్, 15000","⌨\uFE0F Type it in one message. e.g. Ravi, GNM nurse, 3 years, Karimnagar, 15000"),C(t,"📝 కాగితంపై మీ వివరాలు \
రాసి, దాని ఫోటో పంపండి (📷 నొక్కి).","📝 Write your details on paper and send a photo of it (tap 📷).")][e-1]}var re=e=>e&&e.trim()?e.trim():"—";function hn(e,t){let r=e.experience_years===null?"—":`${e.experience_years}`;return[C(t,"📋 *మీ వివరాలు*","📋 *Your details*"),`👤 ${re(e.name)}`,`💼 ${re(e.title)}`,`🎓 ${re(
e.qualification)}`,C(t,`⏳ అనుభవం: ${r} సం.`,`⏳ Experience: ${r} yrs`),`🏢 ${re(e.past_work)}`,`🛠 ${re(e.skills)}`,`📍 ${re(e.town)}`,`💰 ${re(e.expected_salary)}`,`🕐 ${re(e.shift)}`,`🗣 ${re(e.languages)}`,"",C(t,`సరైనవేనా?
1 – అవును ✅
2 – మళ్ళీ పంపుతాను ✏\uFE0F`,`Is this correct?
1 – Yes ✅
2 – Send again ✏\uFE0F`)].join(`
`)}function wn(e,t){let r=di(e.title),n=r==="licence"?C(t,"డ్రైవింగ్ లైసెన్స్","driving licence"):r==="id"?C(t,"ఆధార్ లేదా ఏదైనా ID","Aadhaar or any ID"):C(t,"చదువు సర్టిఫికెట్ (కౌన్సిల్ రిజిస్ట్రేషన్ ఉంటే అది కూడా)","qualification certificat\
e (and council registration, if you have one)");return C(t,`🪪 ప్రూఫ్ తప్పనిసరి. మీ ${n} ఫోటో లేదా PDF పంపండి.
ఇది మా వద్ద ప్రైవేట్\u200Cగా ఉంటుంది; ఉద్యోగ ఇచ్చేవారికి మీరు ఒప్పుకున్నాకే.`,`🪪 Proof is a must. Send a photo or PDF of your ${n}.
It stays private with us; employers see it only after you agree.`)}var mi=e=>(e.kind==="image"||e.kind==="document")&&e.media&&bt.includes(String(e.media.mime).toLowerCase().split(";")[0].trim())?{id:e.media.id,mime:String(e.media.mime).toLowerCase().split(";")[0].trim()}:null;async function de(e,t,r){let n=(e.kind==="text"&&e.text||"").trim();if(e.kind==="text"&&/^jobs\s+login\s+[A-Z0-9]{10}$/i.test(n))return C(t,"✅ లాగిన్ అయింది. ఇప్పుడు యాప్\u200Cకి తిరిగి వెళ్ళండి\
.","✅ Logged in. Go back to the app now.");if(e.kind==="text"&&_t.test(n)){let p=await r.state(e.from);return p.other&&!p.hj&&await r.clear(e.from).catch(()=>{}),await r.set(e.from,{step:"category"}),li(t)}let{hj:i}=await r.state(e.from);if(!i)return;if(i.step==="sub"&&n==="0")return await r.set(e.from,{step:"category"}),we(t,"seeker");if(e.kind==="text"&&si.test(n))return await r.clear(e.from),
C(t,"సరే, ఆపాం. ఉద్యోగాలకు 9 · మెనూకి Hi","OK, stopped. Jobs: 9 · Menu: Hi");if(e.kind==="text"&&yt.test(n)){await r.clear(e.from);return}let a=mi(e),u=!!a||n.length>30||/\d.*\D|\D.*\d/.test(n)&&n.length>8;if(i.step==="category"){if(u)return await r.set(e.from,{step:"details"}),de(e,t,r);if(!n)return we(t,"seeker");if(n===ne)return await r.set(e.from,
{step:"category",other:!0}),fn(t);let p=Ge(n);if(p!==null)return await r.set(e.from,{step:"sub",g:p}),_e(p,t);let d=Ne(n,t)??(i.other||!/^\d+$/.test(n)&&n.length>=3?n.slice(0,60):null);return d?(await r.set(e.from,{step:"edu",cat:d}),Ze(d,t)):we(t,"seeker")}if(i.step==="sub"){if(u)return await r.set(e.from,{step:"details"}),de(e,t,r);if(!n)return _e(i.g,t);if(n===ne)return await r.set(e.from,{step:"\
sub",g:i.g,other:!0}),fn(t);let p=ze(i.g,n,t)??(!/^\d+$/.test(n)&&n.length>=3?Ne(n,t)??n.slice(0,60):null);return p?(await r.set(e.from,{step:"edu",cat:p}),Ze(p,t)):_e(i.g,t)}if(i.step==="edu"){let p=a?null:pn(n,t);return!p&&u?(await r.set(e.from,{step:"details",cat:i.cat}),de(e,t,r)):p?(await r.set(e.from,{step:"exp",cat:i.cat,edu:p}),wt(t)):Ze(i.cat,t)}if(i.step==="exp"){let p=a?null:mn(n);return p===
null&&u?(await r.set(e.from,{step:"details",cat:i.cat,edu:i.edu}),de(e,t,r)):p===null?wt(t):(await r.set(e.from,{step:"details",cat:i.cat,edu:i.edu,exp:p}),gn(t,i.cat))}if(i.step==="details"){if(!a&&!n)return C(t,"వివరాలు టైప్ చేయండి, వాయిస్ నోట్ లేదా రెజ్యూమ్ ఫోటో / PDF పంపండి.","Type your details, o\
r send a voice note or resume photo / PDF.");if(!a&&/^[1-4]$/.test(n))return pi(Number(n),t);if(!a&&n.length<12&&!/\d/.test(n))return C(t,`మీ వివరాలన్నీ ఒకే మెసేజ్\u200Cలో పంపండి — పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం. లేదా రెజ్యూమ్ PDF / ఫోటో పంపండి.
ఆపడానికి 0 · మెనూకి Hi`,`Send all your details in one message — name, job, qualification, experience, town, salary. Or send your resume PDF / photo.
Stop: 0 · Menu: Hi`);let p=await r.read(a?{media:a}:{text:n}),d=p?{...p}:null;return d?(!d.title.trim()&&i.cat&&(d.title=i.cat),!d.qualification.trim()&&i.edu&&(d.qualification=i.edu),d.experience_years===null&&i.exp!==void 0&&(d.experience_years=i.exp),d.title.trim()?(await r.set(e.from,{step:"confirm",p:d}),hn(d,t)):C(t,"ఏ పని కావాలి? (ఉదా: స్టాఫ్ నర్స్, ప్లంబర్, డ్రైవర్) — పని పేరుతో మళ్ళీ వివ\
రాలు పంపండి.","Which job do you want? (e.g. staff nurse, plumber, driver) — send your details again with the job.")):C(t,`😔 చదవలేకపోయాం. స్పష్టమైన ఫోటో పంపండి లేదా టైప్ చేయండి.
ఆపడానికి 0 · మెనూకి Hi`,`😔 Could not read that. Send a clearer photo, or type it.
Stop: 0 · Menu: Hi`)}if(i.step==="confirm")return n==="1"?(await r.set(e.from,{step:"proof",p:i.p}),wn(i.p,t)):n==="2"?(await r.set(e.from,{step:"details",cat:i.p.title}),gn(t)):a||n&&n.length>15?(await r.set(e.from,{step:"details",cat:i.p.title}),de(e,t,r)):hn(i.p,t);if(!a)return wn(i.p,t);let m=await r.finish(e.from,i.p,a);return m==="too_big"?C(t,"ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.",
"The file is over 10 MB. Send a smaller photo."):m==="bad_type"?C(t,"ఫోటో (JPG/PNG) లేదా PDF మాత్రమే.","Only a photo (JPG/PNG) or PDF."):(await r.clear(e.from),C(t,`✅ మీ దరఖాస్తు సమర్పించబడింది!
🔖 మీ రిఫరెన్స్ నంబర్: *${m.code}* (దాచుకోండి)
• *9* పంపి, తర్వాత *2* – ఉద్యోగాలు చూసి ఇక్కడే అప్లై చేయండి (లేదా JOBS)
• ఉద్యోగ యజమాని షార్ట్\u200Cలిస్ట్ చేస్తే ఇక్కడే చెబుతాం; మీరు ఒప్పుకుంటేనే మీ నంబర్ వారికి వెళ్తుంది.
🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది.`,`✅ Your application is submitted!
🔖 Your reference number: *${m.code}* (keep it)
• Send *9*, then *2* – see jobs and apply right here (or JOBS)
• If an employer shortlists you, we'll tell you here; your number goes to them only if you agree.
🪪 Proof received — ✅ Verified after our check.`))}var _n=["You read a job seeker's details for a local job board in Karimnagar, Telangana, India (hospital, office, skilled trades, driving, daily work, crafts, arts, sports).","The input is a resume, a photo of handwritten notes, or words typed or spoken in Telugu, English or a mix.",'Reply with JSON only: {"name":"","title":"","qualification\
":"","experience_years":null,"past_work":"","skills":"","town":"","expected_salary":"","shift":"","languages":""}.',"title = the job wanted, in English (e.g. Staff nurse, Pharmacist, Electrician, Plumber, Auto driver, Cook, Handloom weaver, Gym trainer).","experience_years = a number or null. past_work = workplaces and years, short. expected_salary = as said, e.g. ₹18,000/month.",'Write values i\
n English letters except names and towns, which keep the spelling given. Use only what is in the input; never invent. Unknown = "".',`If the input is not a person's job details at all, reply {"name":"","title":"","not_details":true}.`].join(`
`);function yn(e){if(!e||typeof e!="object")return null;let t=e;if(t.not_details===!0)return null;let r=(a,u=120)=>typeof t[a]=="string"?String(t[a]).replace(/\s+/g," ").trim().slice(0,u):"",n=Number(t.experience_years),i={name:r("name",60),title:r("title",60),qualification:r("qualification"),past_work:r("past_work",300),experience_years:t.experience_years===null||t.experience_years===void 0||t.experience_years===
""||!Number.isFinite(n)||n<0||n>60?null:Math.round(n*10)/10,skills:r("skills",200),town:r("town",60),expected_salary:r("expected_salary",60),shift:r("shift",40),languages:r("languages",80)};return i.name||i.title||i.qualification?i:null}var T=(e,t,r)=>e==="te"?t:r,L=e=>[{text:e}],Tn=/^(jobs?|see jobs|job list|ఉద్యోగాలు|ఉద్యోగం|ఉద్యోగాలు కావాలి|జాబ్స్|naukri|नौकरी)$/i,An=/^(post\s*(a\s*)?jobs?|hiring|i\s*am\s*hiring|hire|ఉద్యోగం ఇస్తాను|జాబ్ పోస్ట్|పోస్ట్ జాబ్)$/i,En=/^(my\s*jobs|నా ఉద్యోగాలు)$/i,
Xe=/^(apply|అప్లై)(?:\s+(jb-?\d{1,7}))?$/i,In=/^shortlist\s+(hj-?\d{1,7})(?:\s+(jb-?\d{1,7}))?$/i,jn=/^close\s+(jb-?\d{1,7})$/i,Ln=/^(?:share|yes)\s+(jb-?\d{1,7})$/i,Nn=/^(?:no|dont share|don't share)\s+(jb-?\d{1,7})$/i,fi=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,gi=/^(skip|-|no|none|వద్దు|లేదు)$/i,bn=/(https?:\/\/|www\.|\.com\b|\b\d{10}\b|\+\s?91|\bfees?\b|deposit|advance\s*(amount|payment|money)|registration\s*(fee|charge|amount)|pay\s*first|ఫీజు|డిపాజిట్|అడ్వాన్స్)/i,
Se=e=>e.toUpperCase().replace(/^(JB|HJ)-?/,"$1-"),Dn=e=>{let t=e.trim();return Tn.test(t)||An.test(t)||En.test(t)||Xe.test(t)||In.test(t)||jn.test(t)||Ln.test(t)||Nn.test(t)},hi="9";function $n(e){return T(e,`💼 *ఉద్యోగాలు* — ఒక సంఖ్య పంపండి:
1 – 🙋 నాకు ఉద్యోగం కావాలి (రెజ్యూమ్ పంపండి)
2 – 🔎 ఉద్యోగాలు చూసి అప్లై చేయండి
3 – 🏢 ఉద్యోగం ఇవ్వాలి (ఉద్యోగ ప్రకటన)
4 – 📋 నేను పోస్ట్ చేసిన ఉద్యోగాలు
వెనక్కి: 0`,`💼 *Jobs* — reply a number:
1 – 🙋 I want a job (send my resume)
2 – 🔎 See open jobs and apply
3 – 🏢 I want to hire (post a job)
4 – 📋 My posted jobs
Back: 0`)}var kn={title:"",place:"",pay:"",note:""},K=e=>e&&e.trim()?e.trim():"—";function Rn(e){return`${e.title} · ${e.place}${e.pay?` · 💰 ${e.pay}`:""}`}function wi(e,t){return[`💼 *${e.code} · ${e.title}*`,`📍 ${e.place}`,e.pay?`💰 ${e.pay}`:"",e.note?`📝 ${e.note}`:"","",T(t,"అప్లై చేయడానికి *APPLY* పంపండి. జాబితాకు: JOBS",
"Reply *APPLY* to apply. Back to the list: JOBS")].filter((r,n)=>r!==""||n===4).join(`
`)}function Sn(e,t){return[T(t,"📋 *మీ ఉద్యోగ ప్రకటన*","📋 *Your job post*"),`💼 ${K(e.title)}`,`📍 ${K(e.place)}`,`💰 ${K(e.pay)}`,`📝 ${K(e.note)}`,"",T(t,`1 – పోస్ట్ చేయండి ✅
2 – రద్దు`,`1 – Post it ✅
2 – Cancel`)].join(`
`)}function _i(e,t,r){let n=t.p,i=n.experience_years===null?"—":`${n.experience_years}`;return[T(r,`📩 *కొత్త దరఖాస్తు* · *${e.code} · ${e.title}*`,`📩 *New applicant* for *${e.code} · ${e.title}*`),`👤 ${t.code} · ${K(n.name)}`,`💼 ${K(n.title)} · 🎓 ${K(n.qualification)}`,T(r,`⏳ అనుభవం: ${i} సం.`,`⏳ Experience: ${i} yrs`),`🏥 ${K(n.
past_work)}`,`📍 ${K(n.town)} · 💰 ${K(n.expected_salary)} · 🕐 ${K(n.shift)}`,`🗣 ${K(n.languages)}`,"",T(r,`షార్ట్\u200Cలిస్ట్ చేయడానికి *1* పంపండి (లేదా SHORTLIST ${t.code}). వారు ఒప్పుకుంటేనే వారి ఫోన్ నంబర్, ప్రూఫ్ మీకు వస్తాయి.`,`Rep\
ly *1* to shortlist (or SHORTLIST ${t.code}). Their phone number and proof come to you only if they agree.`)].join(`
`)}async function Pn(e,t,r){let n=await r.open(9);return n.length?(await r.set(e,{a:"browse",codes:n.map(i=>i.code)},1),L([T(t,"💼 *ఉద్యోగాలు*","💼 *Open jobs*"),...n.map((i,a)=>`${a+1} – ${Rn(i)}`),"",T(t,`ఉద్యోగం చూడటానికి దాని సంఖ్య పంపండి.
HEALTH JOBS – మీ రెజ్యూమ్ · POST JOB – ఉద్యోగం ఇవ్వడానికి`,`Reply a number to see the job.
HEALTH JOBS – send your resume · POST JOB – to hire`)].join(`
`))):(await r.clear(e),L(T(t,`💼 ఇంకా ఉద్యోగాలు పోస్ట్ కాలేదు.
• *HEALTH JOBS* – ఇప్పుడే మీ రెజ్యూమ్ పంపండి; ఉద్యోగం రాగానే అప్లై చేయవచ్చు.
• *POST JOB* – మీరు ఉద్యోగం ఇస్తుంటే.`,`💼 No jobs posted yet.
• *HEALTH JOBS* – send your resume now, so you are ready to apply.
• *POST JOB* – if you are hiring.`)))}async function xn(e,t,r,n){let i=await n.get(t);if(!i||i.status!=="open")return L(T(r,"ఆ ఉద్యోగం మూసివేశారు లేదా దొరకలేదు. JOBS పంపండి.","That job is closed or not found. Send JOBS."));if(i.employer===e)return L(T(r,"ఇది మీరు పోస్ట్ చేసిన ఉద్యోగమే.",
"This is your own job post."));let a=await n.seeker(e);if(!a)return L(T(r,`అప్లై చేయడానికి ముందు మీ రెజ్యూమ్ పంపండి: *HEALTH JOBS* పంపండి. HJ కోడ్ వచ్చాక *APPLY ${i.code}* పంపండి.`,`To apply, first send your resume: send *HEALTH JOBS*. When you get your HJ code, send *APPLY ${i.code}*.`));
if(await n.apply(e,i)==="again")return L(T(r,`మీరు ఇప్పటికే ${i.code} కి అప్లై చేశారు. షార్ట్\u200Cలిస్ట్ అయితే ఇక్కడ చెబుతాం.`,`You already applied to ${i.code}. We'll tell you here if they shortlist you.`));await n.offer(i.employer,{a:"review",job:i.code,seeker:a.code},24);let m=_i(i,a,r);return[
{text:T(r,`✅ *${i.code} · ${i.title}* (${i.place}) కి అప్లై చేశారు.
ఉద్యోగ యజమానికి మీ వివరాలు కనిపిస్తాయి — మీ ఫోన్ నంబర్ కాదు. వారు షార్ట్\u200Cలిస్ట్ చేస్తే, నంబర్, ప్రూఫ్ పంపే ముందు మిమ్మల్ని అడుగుతాం.`,`✅ Applied to *${i.code} · ${i.title}* (${i.
place}).
The employer sees your details — not your phone number. If they shortlist you, we'll ask you before sharing your number and proof.`)},{to:i.employer,text:m}]}async function On(e,t,r,n,i){let a=await i.shortlist(e,t,r);if(!a)return L(T(n,`మీ ఉద్యోగాలకు ${t} దరఖాస్తు లేదు. MY JOBS లో మీ దరఖాస్తులు చూడండి.`,`${t}\
 has not applied to your open jobs. MY JOBS shows your applicants.`));await i.clear(e);let u=await i.offer(a.seeker.number,{a:"share",job:a.job.code},48),m=T(n,`🎉 *${a.job.code} · ${a.job.title}* (${a.job.place}) మిమ్మల్ని షార్ట్\u200Cలిస్ట్ చేశారు!
మీ ఫోన్ నంబర్, ప్రూఫ్ ఈ ఉద్యోగ యజమానికి పంపమంటారా?
`+(u?`1 – అవును ✅
2 – వద్దు`:`అవును అంటే *SHARE ${a.job.code}*, వద్దు అంటే *NO ${a.job.code}* పంపండి.`),`🎉 *${a.job.code} · ${a.job.title}* (${a.job.place}) shortlisted you!
Share your phone number and proof with this employer?
`+(u?`1 – Yes ✅
2 – No`:`Send *SHARE ${a.job.code}* for yes, or *NO ${a.job.code}*.`));return[{text:T(n,`✅ ${a.seeker.code} ని ${a.job.code} కి షార్ట్\u200Cలిస్ట్ చేశారు. వారిని అడిగాం; ఒప్పుకుంటే వారి నంబర్ ఇక్కడ వస్తుంది.`,`✅ Shortlisted ${a.seeker.code} for ${a.job.code}. We as\
ked them; their number comes here if they agree.`)},{to:a.seeker.number,text:m}]}async function Qe(e,t,r,n,i){let a=await i.share(e,t,r);if(!a)return L(T(n,`${t} కోసం ఏదీ వేచి లేదు.`,`Nothing is waiting for ${t}.`));await i.clear(e);let u=await i.seeker(e),m=u?`${u.code} · ${K(u.p.name)}`:`+${e}`;if(!r)return[{text:T(n,"సరే, మీ నంబర్ పంపలేదు.",
"OK, your number was not shared.")},{to:a.job.employer,text:T(n,`${m} ${a.job.code} కోసం నంబర్ పంపడానికి ఒప్పుకోలేదు.`,`${m} chose not to share their number for ${a.job.code}.`)}];let d=(u?await i.proofLinks(u.proofs).catch(()=>[]):[]).map((f,y)=>({to:a.job.employer,document:{link:f,filename:`${u.code}-proof-${y+1}.${(u.proofs[y]??"").split(
".").pop()||"pdf"}`,caption:`${u.code} · ${a.job.code}`}}));return[{text:T(n,`✅ ${a.job.code} ఉద్యోగ యజమానికి పంపాం. వారు మీకు కాల్ చేయవచ్చు. ఆల్ ది బెస్ట్!`,`✅ Shared with the employer of ${a.job.code}. They may call you. All the best!`)},{to:a.job.employer,text:T(n,`📞 *${m}* ${a.job.code} \
కోసం ఒప్పుకున్నారు: +${e}`,`📞 *${m}* agreed for ${a.job.code}: +${e}`)},...d]}async function vn(e,t,r){let n=await r.mine(e);if(!n.length)return L(T(t,"మీకు తెరిచిన ఉద్యోగాలు లేవు. పోస్ట్ చేయడానికి POST JOB పంపండి.","You have no open jobs. Send POST JOB to post one."));let i=u=>({
applied:T(t,"అప్లై","applied"),shortlisted:T(t,"షార్ట్\u200Cలిస్ట్","shortlisted"),shared:T(t,"నంబర్ ఇచ్చారు","number shared"),declined:T(t,"వద్దన్నారు","declined")})[u]??u,a=n.map(u=>[`*${u.code}* · ${Rn(u)}`,u.applicants.length?u.applicants.map(m=>`   ${m.code} (${i(m.status)})`).join(`
`):T(t,"   ఇంకా దరఖాస్తులు లేవు","   No applicants yet")].join(`
`));return L([T(t,"📋 *మీ ఉద్యోగాలు*","📋 *Your jobs*"),...a,"",T(t,"SHORTLIST HJ-… · CLOSE JB-… (ఉద్యోగం భర్తీ అయితే)","SHORTLIST HJ-… · CLOSE JB-… (when filled)")].join(`
`))}var $t={title:60,place:40,pay:30,note:300};function Pe(e,t){return{title:we(t,"employer"),place:T(t,"📍 ఎక్కడ? (ఊరు / ప్రాంతం)","📍 Where? (town / area)"),pay:T(t,"💰 నెల జీతం? (ఉదా: 15000, లేదా 'మాట్లాడుదాం')","💰 Pay per month? (e.g. 15000, or 'talk')"),note:T(t,"🏢 మీ షాప్ / సంస్థ పేరు, ఇతర వివరాలు (సమయం\
, అనుభవం, చదువు). లేకపోతే SKIP.","🏢 Your shop / firm name and other details (timings, experience, education). Or SKIP.")}[e]}async function Mn(e,t,r){if(e.kind!=="text"&&e.kind!=="interactive"&&e.kind!=="button")return;let n=(e.text||"").trim().replace(/\s+/g," ");if(!n)return;let i=e.from,a;if(Tn.test(n))return Pn(i,t,r);if(An.test(n))return await r.set(i,{a:"\
post",step:"title",d:{...kn}},1),L(Pe("title",t));if(En.test(n))return vn(i,t,r);if(a=jn.exec(n)){let h=Se(a[1]);return L(await r.close(i,h)?T(t,`${h} మూసివేశాం.`,`Closed ${h}.`):T(t,`${h} మీ ఉద్యోగం కాదు లేదా దొరకలేదు.`,`${h} is not your open job.`))}if(a=In.exec(n))return On(i,Se(a[1]),a[2]?Se(a[2]):null,t,r);if(a=Ln.exec(n))return Qe(
i,Se(a[1]),!0,t,r);if(a=Nn.exec(n))return Qe(i,Se(a[1]),!1,t,r);if((a=Xe.exec(n))&&a[2])return xn(i,Se(a[2]),t,r);let{st:u,other:m}=await r.state(i);if(!u&&n===hi&&!m)return await r.set(i,{a:"menu"},1),L($n(t));if(u?.a==="menu"){if(n==="1")return await r.clear(i),r.startResume(i,t);if(n==="2")return Pn(i,t,r);if(n==="3")return await r.set(i,{a:"post",step:"title",d:{...kn}},1),L(Pe("title",t));if(n===
"4")return await r.clear(i),vn(i,t,r);if(/^\d$/.test(n)&&n!=="0")return L($n(t));await r.clear(i);return}if(!u)return Xe.test(n)?L(T(t,"JOBS పంపి, ఉద్యోగం ఎంచుకుని, తర్వాత APPLY పంపండి.","Send JOBS, pick a job, then send APPLY.")):void 0;if(yt.test(n)){await r.clear(i);return}if(u.a==="post"&&u.step==="title"&&u.g!==void 0&&u.g>=0&&n===
"0")return await r.set(i,{a:"post",step:"title",d:u.d},1),L(Pe("title",t));if(fi.test(n))return await r.clear(i),u.a==="post"?L(T(t,"సరే, ఆపాం. మళ్ళీ POST JOB పంపవచ్చు.","OK, stopped. Send POST JOB to start again.")):void 0;if(u.a==="browse"){if(/^\d{1,2}$/.test(n)){let h=u.codes[Number(n)-1];if(!h)return L(T(t,`1 నుండి ${u.codes.length} వరకు ఒక సం\
ఖ్య పంపండి.`,`Reply a number from 1 to ${u.codes.length}.`));let l=await r.get(h);return!l||l.status!=="open"?L(T(t,"ఆ ఉద్యోగం మూసివేశారు. JOBS పంపండి.","That job is closed. Send JOBS.")):(await r.set(i,{...u,sel:h},1),L(wi(l,t)))}return Xe.test(n)&&u.sel?xn(i,u.sel,t,r):void 0}if(u.a==="review")return n==="1"?On(i,u.seeker,u.job,t,
r):void 0;if(u.a==="share")return n==="1"?Qe(i,u.job,!0,t,r):n==="2"?Qe(i,u.job,!1,t,r):void 0;let p={...u.d};if(u.step==="confirm"){if(n==="1"){if(bn.test(`${p.title} ${p.place} ${p.pay} ${p.note}`))return await r.clear(i),L(T(t,"ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లింకులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ POST JOB పంపండి.",
"A job post can't ask for money or contain links or phone numbers. Send POST JOB to start again."));let h=await r.post(i,p);return await r.clear(i),L(h==="too_many"?T(t,"మీకు ఇప్పటికే 10 తెరిచిన ఉద్యోగాలు ఉన్నాయి. ముందు ఒకటి CLOSE చేయండి (MY JOBS).","You already have 10 open jobs. CLOSE one first (s\
ee MY JOBS)."):T(t,`✅ పోస్ట్ అయింది: *${h.code} · ${p.title}*
JOBS పంపిన వారికి ఇది కనిపిస్తుంది. ఎవరైనా అప్లై చేస్తే వారి వివరాలు ఇక్కడే వస్తాయి.
MY JOBS – మీ ఉద్యోగాలు · CLOSE ${h.code} – భర్తీ అయితే`,`✅ Posted: *${h.code} · ${p.title}*
People who send JOBS will see it. When someone applies, their details come here.
MY JOBS – your jobs · CLOSE ${h.code} – when filled`))}return n==="2"?(await r.clear(i),L(T(t,"రద్దు చేశాం.","Cancelled."))):L(Sn(p,t))}let d=u.step,f=d==="note"&&gi.test(n)?"":n;if(d==="title"){let h=u.g===-1;if(!h&&n===ne)return await r.set(i,{a:"post",step:"title",d:p,g:-1},1),L(T(t,"✍\uFE0F ఏ పని? పేరు టైప్ చేయండి.","✍\uFE0F Which job? Typ\
e its name."));if(u.g===void 0){let l=Ge(n);if(l!==null)return await r.set(i,{a:"post",step:"title",d:p,g:l},1),L(_e(l,t));if(/^\d+$/.test(n))return L(Pe("title",t))}else if(!h){let l=ze(u.g,n,t);if(l)f=l;else if(/^\d+$/.test(n))return L(_e(u.g,t))}!h&&f===n&&(f=Ne(n,t)??n)}if(f.length>$t[d])return L(T(t,`దయచేసి చిన్నగా పంపండి (${$t[d]} అక్షరాల లోపు).`,
`Please keep it shorter (under ${$t[d]} letters).`));if((d==="title"||d==="place")&&f.length<2)return L(Pe(d,t));if(bn.test(f))return L(T(t,"ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లింకులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ పంపండి.","A job post can't ask for money or contain links or phone num\
bers. Please send it again."));p[d]=f;let y={title:"place",place:"pay",pay:"note",note:"confirm"}[d];return await r.set(i,{a:"post",step:y,d:p},1),L(y==="confirm"?Sn(p,t):Pe(y,t))}var M=(e,t,r)=>e==="te"?t:r;var q={online:"DRV_ONLINE",offline:"DRV_OFFLINE",ride:"DRV_RIDE",arrived:"DRV_ARRIVED",start:"DRV_START",done:"DRV_DONE",menu:"DRV_MENU"},yi=/^DRV_(ACCEPT|SKIP)(?::([0-9a-f-]{36}))?$/i,Cn=e=>/^(driver|డ్రైవర్|డ్రైవరు|ఆటో డ్రైవర్|auto driver|duty)$/i.test(e.trim()),Hn=e=>/^(online|ఆన్\u200Cలైన్|ఆన్లైన్|go online|duty on)$/i.test(
e.trim()),Bn=e=>/^(offline|ఆఫ్\u200Cలైన్|ఆఫ్లైన్|go offline|duty off)$/i.test(e.trim()),kt=e=>/^(accept|ok|yes|అంగీకరించు|సరే)$/i.test(e.trim()),Jn=e=>/^(skip|no|వద్దు|స్కిప్)$/i.test(e.trim()),Un=e=>/^(arrived|reached|వచ్చాను|చేరుకున్నాను)$/i.test(e.trim()),Fn=e=>/^(done|complete|completed|finish|trip done|పూర్తి|పూర్తయింది)$/i.
test(e.trim()),bi=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|auto|my bookings|cancel booking|jobs|vault|my papers)$/i,$i=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी|jobs? login\b.*|help|undo|తీసేయి|తీసేయండి)$/i,
Wn=e=>bi.test(e)||_t.test(e.trim())||$i.test(e.trim())||Dn(e);var Kn=[["నేను వస్తున్నాను","I'm on my way"],["నేను పికప్ దగ్గర ఉన్నాను","I'm at the pickup point"],["దయచేసి కాల్ చేయండి","Please call me"]],qn=(e,t)=>typeof e=="number"&&typeof t=="number"?`https://maps.google.com/?q=${e.toFixed(5)},${t.toFixed(5)}`:null;var De=(e,t)=>({text:e,buttons:t});function ki(e,t){if(t.ride){let r=t.ride,n=r.destination_name??"",i=qn(r.pickup_lat,r.pickup_lng),a=M(e,`🛺 మీ రైడ్ – ${n}
📞 ప్రయాణికుడు: +${r.passenger_phone}${r.pickup_place?`
📍 పికప్: ${r.pickup_place}`:""}${i?`
🗺\uFE0F ${i}`:""}`,`🛺 Your ride – ${n}
📞 Passenger: +${r.passenger_phone}${r.pickup_place?`
📍 Pickup: ${r.pickup_place}`:""}${i?`
🗺\uFE0F ${i}`:""}`);return r.started?De(`${a}

${M(e,"▶\uFE0F ట్రిప్ జరుగుతోంది. గమ్యం చేరాక నొక్కండి.","▶\uFE0F Trip is on. Tap when you reach the destination.")}`,[{id:q.done,title:M(e,"✅ రైడ్ పూర్తి","✅ Complete ride")}]):r.arrived?De(`${a}

${M(e,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.")}`,[{id:q.start,title:M(e,"🔐 PIN ఇవ్వండి","🔐 Enter PIN")}]):De(`${a}

${M(e,'పికప్ చోటుకు చేరాక "చేరుకున్నాను" నొక్కండి. ప్రయాణికుడికి చెప్పడానికి 1–3 పంపండి:',"Tap Arrived when you reach the pickup. Reply 1–3 to tell the passenger:")}
${Kn.map(([u,m],p)=>`${p+1} – ${M(e,u,m)}`).join(`
`)}`,[{id:q.arrived,title:M(e,"📍 చేరుకున్నాను","📍 I've arrived")}])}return t.online?De(M(e,`🛺 ${t.name}, మీరు ఆన్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్ వస్తే ఇక్కడ చెబుతాం – Accept నొక్కండి.
📍 మీరు కదిలితే "Go online" మళ్ళీ నొక్కి లొకేషన్ పంపండి.`,`🛺 ${t.name}, you are online. When a ride comes you'll see it here – tap Accept.
📍 If you move far, tap Go online again and share your location.`),[{id:q.online,title:M(e,"📍 లొకేషన్ అప్\u200Cడేట్","📍 Update location")},{id:q.offline,title:M(e,"⏹ ఆఫ్\u200Cలైన్","⏹ Go offline")}]):De(M(e,`🛺 ${t.name}, మీరు ఆఫ్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్లు రావడానికి ఆన్\u200Cలైన్ అవ్వండి.`,
`🛺 ${t.name}, you are offline. Go online to get rides.`),[{id:q.online,title:M(e,"🟢 ఆన్\u200Cలైన్ అవ్వండి","🟢 Go online")}])}var Si=e=>({askLocation:!0,text:M(e,'📍 ఆన్\u200Cలైన్ అవ్వడానికి మీ ప్రస్తుత లొకేషన్ పంపండి (క్రింద "Send location" నొక్కండి). దగ్గరలో ఉన్న రైడ్లు మీకు వస్తాయి.',
`📍 To go online, share your current location (tap "Send location" below). You'll get rides near you.`)}),W=(e,t,r)=>[{text:M(e,t,r)}],Yn=(e,t)=>{switch(t){case"taken":case"no_offer":return W(e,"ఈ రైడ్ ఇప్పటికే వేరే ఆటోకు వెళ్ళింది లేదా ముగిసింది.","This ride was already taken or has ended.");case"expired":return W(
e,"ఈ రైడ్ సమయం ముగిసింది.","This ride has timed out.");case"cancelled":return W(e,"ప్రయాణికుడు రైడ్ రద్దు చేశారు.","The passenger cancelled this ride.");case"driver_not_available":return W(e,"మీరు ఇప్పుడు ఖాళీగా లేరు (ఆన్\u200Cలైన్ అవ్వండి లేదా ప్రస్తుత రైడ్ పూర్తి చేయండి).",
"You are not free right now (go online, or finish your current ride).");default:return W(e,"ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.","That didn't work. Please try again.")}};async function St(e,t,r){let n=e.from,i=e.text.trim(),a=e.kind==="location"&&!!e.loc,u=/^DRV_[A-Z]+(:|$)/.test(i);if(!a&&e.kind!=="text"&&e.kind!=="interactive"&&
e.kind!=="button"||!a&&!i||!(a||u||Cn(i)||Hn(i)||Bn(i)||kt(i)||Jn(i)||Un(i)||Fn(i)||/^\d{1,4}$/.test(i.replace(/[\s-]/g,""))||i.length<=200&&!Wn(i)))return;let p=await r.me(n);if(!p)return;let d=async()=>{let y=await r.me(n);return ki(t,y??p)};if(a){let y=await r.loc(n,e.loc.lat,e.loc.lng);return y.reason==="passenger"?void 0:y.ok?[{text:M(t,`🟢 మీరు ఆన్\u200Cలైన్ అయ్యారు (${y.
hours??4} గంటలు). దగ్గరలో రైడ్ వస్తే ఇక్కడ చెబుతాం.`,`🟢 You're online for ${y.hours??4} hours. We'll tell you here when a ride comes near you.`)},await d()]:W(t,"లొకేషన్ అందలేదు. మళ్ళీ పంపండి.","We couldn't use that location. Please send it again.")}let f=yi.exec(i);if(f||p.offer&&
!p.ride&&(kt(i)||Jn(i))){let y=f?f[1].toUpperCase()==="ACCEPT":kt(i),h=f?.[2]?.toLowerCase()??null;if(!y)return await r.skip(n,h),W(t,"సరే, ఈ రైడ్ వదిలేశాం.","OK, skipped this ride.");let l=await r.accept(n,h);if(!l.ok)return Yn(t,l.reason);let w=qn(l.pickup_lat,l.pickup_lng);return[{text:M(t,`✅ రైడ్ మీది! ${l.destination_name??""}
📞 ప్రయాణికుడు: +${l.passenger_phone}${l.pickup_place?`
📍 పికప్: ${l.pickup_place}`:""}${w?`
🗺\uFE0F ${w}`:""}
ప్రయాణికుడికి మీ వివరాలు పంపాం.`,`✅ Ride is yours! ${l.destination_name??""}
📞 Passenger: +${l.passenger_phone}${l.pickup_place?`
📍 Pickup: ${l.pickup_place}`:""}${w?`
🗺\uFE0F ${w}`:""}
We've sent your details to the passenger.`)},await d()]}if(Cn(i)||i===q.menu||i===q.ride)return[await d()];if(i===q.online||Hn(i))return[Si(t)];if(i===q.offline||Bn(i))return(await r.off(n)).reason==="busy"?[{text:M(t,"రైడ్ నడుస్తోంది – ముందు పూర్తి చేయండి.","A ride is on – finish it first.")},await d()]:W(t,'⏹ మీరు ఆఫ్\u200Cలైన్ అయ్యారు\
. మళ్ళీ "DRIVER" పంపండి.',"⏹ You're offline. Send DRIVER to come back.");if(p.ride){if(i===q.arrived||Un(i))return(await r.arrived(n)).ok?[{text:M(t,"📍 ప్రయాణికుడికి చెప్పాం. వారు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","📍 Passenger told. Send the 4-digit PIN they say to you here.")},
await d()]:[{text:M(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip has already started.")},await d()];if(i===q.start)return W(t,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.");let y=i.replace(/[\s-]/g,"");if(/^\d{4}$/.test(y)&&!p.ride.started){let h=await r.
start(n,y);return h.ok?[{text:h.already?M(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip had already started."):M(t,"▶\uFE0F ట్రిప్ మొదలైంది. సురక్షిత ప్రయాణం!","▶\uFE0F Trip started. Drive safe!")},await d()]:h.reason==="locked"?W(t,"🔒 చాలా తప్పు PINలు. 15 నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి లేదా ప్రయాణిక\
ుడికి కాల్ చేయండి.","🔒 Too many wrong PINs. Try again in 15 minutes, or call the passenger."):h.reason==="wrong"?W(t,`❌ PIN తప్పు. ${h.left??""} ప్రయత్నాలు మిగిలాయి. ప్రయాణికుడిని మళ్ళీ అడగండి.`,`❌ Wrong PIN. ${h.left??""} tries left. Ask the passenger again.`):Yn(t,h.
reason)}if(i===q.done||Fn(i)){let h=await r.done(n);return h.reason==="not_started"?W(t,"ముందు ప్రయాణికుడి PIN తో ట్రిప్ మొదలుపెట్టండి.","Start the trip with the passenger's PIN first."):h.ok?[{text:M(t,`🙏 రైడ్ పూర్తయింది. ధన్యవాదాలు! ${h.online?"మీరు ఇంకా ఆన్\u200Cలైన్\u200Cలోనే ఉన్న\
ారు.":'మళ్ళీ రైడ్లకు "DRIVER" పంపి ఆన్\u200Cలైన్ అవ్వండి.'}`,`🙏 Ride completed. Thank you! ${h.online?"You're still online.":"Send DRIVER to go online for more rides."}`)},await d()]:[await d()]}if(!Wn(i)&&i.length<=200&&!(/^\d+$/.test(i)&&!/^[1-3]$/.test(i))){let h=/^[1-3]$/.test(i)?Kn[Number(i)-1]:null,l=await r.say(n,h?`${h[0]} ·\
 ${h[1]}`:i);if(l.ok)return W(t,`✅ ప్రయాణికుడికి పంపాం: "${h?h[0]:i}"`,`✅ Sent to the passenger: "${h?h[1]:i}"`);if(l.reason==="too_many")return W(t,"చాలా మెసేజ్\u200Cలు పంపారు. ప్రయాణికుడికి కాల్ చేయండి.","Too many messages. Please call the passenger.")}}}function Vn(e){if(!/^\d{6,15}$/.
test(e.phone))return null;let t=e.phone;switch(e.kind){case"OFFER":{let r=e.ride_id??"",n=e.distance_km===null?"":`${e.distance_km} కి.మీ. / km`,i=e.expires_at?Math.max(0,Math.round((new Date(e.expires_at).getTime()-Date.now())/1e3)):0;return{to:t,text:`🔔 కొత్త రైడ్! / New ride!
📍 ${n?`${n} · `:""}${e.pickup_place??""}
➡\uFE0F ${e.destination_name??""}
⏱\uFE0F ${i?`${i} సెకన్లు / sec`:""}`.trim(),buttons:[{id:`DRV_ACCEPT:${r}`,title:"✅ Accept / అంగీకరించు".slice(0,20)},{id:`DRV_SKIP:${r}`,title:"⏭ Skip / వద్దు".slice(0,20)}]}}case"CLOSED":return{to:t,text:e.body==="TAKEN"?"ℹ\uFE0F ఆ రైడ్ వేరే ఆటోకు వెళ్ళింది. / That ride went to another auto.":"ℹ\uFE0F ఆ రైడ్ \
ముగిసింది. / That ride has ended."};case"CANCELLED":return{to:t,text:"❌ ప్రయాణికుడు రైడ్ రద్దు చేశారు. మీరు మళ్ళీ ఖాళీ. / The passenger cancelled the ride. You're free again."};case"MSG":return{to:t,text:`💬 ప్రయాణికుడు / Passenger: ${(e.body??"").slice(0,300)}`}}return null}var ee=(e,t,r)=>e==="te"?t:r,le=(e,t,r)=>[{text:ee(e,t,r)}],xe=330*6e4,Pi=e=>/^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(e.trim()),xi=e=>/^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(e.trim()),Oi=e=>/^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.
test(e.trim()),vi=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(e.trim());function ye(e,t,r,n){let i=new Date(e+xe),a=Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()+t,r,n)-xe;return new Date(a).toISOString()}function Ti(e,t){let r=e.toLowerCase(),n=/(\d{1,2})(?:[:.](\d{2}))?/.exec(r.replace(/\d{1,2}\/\d{1,2}/,""));if(!n)return null;let i=Number(n[1]),a=Number(n[2]??
0);if(i>23||a>59)return null;let u=/pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(r),m=/am|ఉదయం|పొద్దున|morning/.test(r);u&&i<12&&(i+=12),m&&i===12&&(i=0);let p=/(\d{1,2})\/(\d{1,2})/.exec(r);if(p){let f=new Date(t+xe),y=Date.UTC(f.getUTCFullYear(),Number(p[2])-1,Number(p[1])),h=Date.UTC(f.getUTCFullYear(),f.getUTCMonth(),
f.getUTCDate()),l=Math.round((y-h)/864e5);return l>=0&&l<=7?ye(t,l,i,a):null}if(/రేపు|tomorrow/.test(r))return ye(t,1,i,a);let d=ye(t,0,i,a);return Date.parse(d)>t+5*6e4?d:ye(t,1,i,a)}function Ai(e){let t=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e??"");return t?new Date(Date.UTC(+t[1],+t[2]-1,+t[3],+t[4],+t[5])-xe).toISOString():null}function be(e,t,r){let n=new Date(Date.parse(t)+xe),
i=new Date(r+xe),a=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()))/864e5),u=n.getUTCHours(),m=String(n.getUTCMinutes()).padStart(2,"0"),p=(u+11)%12+1,d=a===0?"ఈ రోజు":a===1?"రేపు":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,f=a===0?"Today":a===1?"Tomorrow":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,y=u<
12?"ఉదయం":u<16?"మధ్యాహ్నం":u<19?"సాయంత్రం":"రాత్రి";return ee(e,`${d} ${y} ${p}:${m}`,`${f} ${p}:${m} ${u<12?"am":"pm"}`)}var Pt=[[6,0],[7,0],[8,0],[9,0],[18,0]],Re=(e,t)=>{let r=t?Q[t]:null;return r?ee(e,r.te,r.en):"—"},et=()=>Ve.map((e,t)=>`${t+1} – ${Q[e].te} · ${Q[e].en}`).join(`
`),Ei=e=>(/^[1-9]$/.test(e)?Ve[Number(e)-1]??null:null)??se(e),Gn=e=>e.at?e.destination_name?!e.pickup_place&&e.pickup_lat==null?"from":"confirm":"to":"when";function pe(e,t,r,n=""){let i=n?`${n}
`:"",a=t.for_whom?ee(e,` (${t.for_whom} కోసం)`,` (for ${t.for_whom})`):"";switch(Gn(t)){case"when":return[{text:i+ee(e,`🕒 ఆటో ఎప్పుడు కావాలి${a}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):
${Pt.map(([u],m)=>`${m+1} – ${be("te",ye(r,1,u,0),r)}`).join(`
`)}
ఆపడానికి "రద్దు".`,`🕒 When do you need the auto${a}? Reply a number or type a time (e.g. tomorrow 7:30):
${Pt.map(([u],m)=>`${m+1} – ${be("en",ye(r,1,u,0),r)}`).join(`
`)}
Send CANCEL to stop.`)}];case"to":return[{text:i+ee(e,`🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:
${et()}`,`🛺 Where to? Reply a number:
${et()}`)}];case"from":return[{askLocation:!0,text:i+ee(e,`📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:
${et()}
లేదా "Send location" నొక్కండి.`,`📍 Where should the auto pick up? Reply a number:
${et()}
Or tap "Send location".`)}];case"confirm":{let u=t.pickup_place?Re(e,t.pickup_place):ee(e,"మీరు పంపిన లొకేషన్","your shared location");return[{text:i+ee(e,`✅ సరిచూడండి${a}:
🕒 ${be("te",t.at,r)}
📍 ${u} → ${Re("te",t.destination_name)}
1 – బుక్ చేయండి · 2 – రద్దు`,`✅ Please check${a}:
🕒 ${be("en",t.at,r)}
📍 ${u} → ${Re("en",t.destination_name)}
1 – Book it · 2 – Cancel`)}]}}}async function zn(e,t,r){let n=e.from,i=e.text.trim(),a=r.now();if(xi(i)){let d=await r.list(n);if(!d.length)return le(t,"మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.","You have no booked autos. Send LATER to book one.");let f=d.map((y,h)=>`${h+1}.\
 🕒 ${be(t,y.at,a)} · ${y.pickup_place?Re(t,y.pickup_place):"📍"} → ${Re(t,y.destination_name)}${y.for_whom?` · ${y.for_whom}`:""}`);return le(t,`📅 మీ బుకింగ్స్:
${f.join(`
`)}
అన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`,`📅 Your bookings:
${f.join(`
`)}
To cancel them all, send CANCEL BOOKING.`)}if(Oi(i)){let d=await r.cancel(n);return le(t,d?"❌ మీ ముందు బుకింగ్ రద్దు చేశాం.":"రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.",d?"❌ Your booking is cancelled.":"You have no booking to cancel.")}let u=Pi(i)||!!e.later,m=await r.draft(n);if(!m&&!u)return;if(u){
let d=e.later??{},f={},y=Ai(d.when);y&&(f.at=y);let h=d.to?se(d.to):null;h&&(f.destination=h);let l=d.from?se(d.from):null;l&&(f.pickup_place=l),d.for&&(f.for_whom=d.for);try{m=await r.set(n,f)}catch{delete f.at,m=await r.set(n,f)}return pe(t,m,a)}if(m=m,qe(i))return await r.drop(n),le(t,"❌ ముందు బుకింగ్ ఆపాం.","❌ Booking stopped.");if(vi(i)){await r.drop(n);return}
let p=Gn(m);if(e.kind==="location"&&e.loc&&p==="from")return pe(t,await r.set(n,{pickup_lat:e.loc.lat,pickup_lng:e.loc.lng}),a);if(p==="when"){let d=/^[1-5]$/.test(i)?Pt[Number(i)-1]:null,f=d?ye(a,1,d[0],d[1]):Ti(i,a);if(!f)return pe(t,m,a);try{return pe(t,await r.set(n,{at:f}),a)}catch{return pe(t,m,a,ee(t,"⚠\uFE0F సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.",
"⚠\uFE0F The time must be at least 5 minutes ahead and within 7 days."))}}if(p==="to"||p==="from"){let d=Ei(i);return d?pe(t,await r.set(n,p==="to"?{destination:d}:{pickup_place:d}),a):pe(t,m,a)}if(i==="2")return await r.drop(n),le(t,"❌ సరే, బుక్ చేయలేదు.","❌ OK, not booked.");if(i==="1"||/^(yes|ok|అవును|సరే)$/i.test(i)){try{m=await r.confirm(n)}catch(d){
let f=String(d.message);if(f.includes("too_many"))return le(t,'మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. "నా బుకింగ్స్" పంపి చూడండి.',"You already have 3 bookings. Send MY BOOKINGS to see them.");if(f.includes("bad_time"))return await r.drop(n),le(t,"⚠\uFE0F ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోం\
డి.","⚠\uFE0F That time has passed. Send LATER again and pick a new time.");throw d}return le(t,`✅ బుక్ అయింది: ${be("te",m.at,a)}${m.for_whom?` (${m.for_whom} కోసం)`:""}.
ఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.
చూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,`✅ Booked for ${be("en",m.at,a)}${m.for_whom?` (for ${m.for_whom})`:""}.
At that time we alert nearby autos. The driver's name, phone and PIN come here.
Send MY BOOKINGS to see it · CANCEL BOOKING to cancel.`)}return pe(t,m,a)}var Ii="https://karimnagar-auto.lovable.app",ji=[[/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i,"driver"],[/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i,"traveler"],[/^(patient|pa|రోగి)$/i,"patient"]],Zn=(e,t,r)=>e==="te"?t:r;function Li(e){let t=e.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);if(!t)return null;
let r=ji.find(([n])=>n.test(t[2]));return r?{role:r[1],name:t[3].trim()}:null}async function Qn(e,t,r){if(e.kind!=="text")return;let n=Li(e.text||"");if(!n)return;let i=(n.name||e.name||"").replace(/\s+/g," ").slice(0,40),a=i.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),u=n.role==="driver"?"DRIVER":n.role==="patient"?"PATIENT":"AUTO";if(i.length<2||a.length<2)return[{text:Zn(t,`మీ పేరు ఇంగ్లీ\
ష్ అక్షరాలలో పంపండి, ఇలా:
JOIN ${u} Raju`,`Please send your name in English letters, like:
JOIN ${u} Raju`)}];let m=await r.join(e.from,n.role,i,a),p=`${Ii}/${n.role==="driver"?"d":""}#k=${m.key}`,d=n.role==="driver"?"డ్రైవర్":n.role==="patient"?"రోగి":"ప్రయాణికుడు",f=n.role==="driver"?"Driver":n.role==="patient"?"Patient":"Traveler",y="━━━━━━━━━━━━━━";return[...r.admins.filter(l=>l!==e.from).map(l=>({to:l,text:`📖 \
*Karimnagar Auto – new member*
${y}
📤 Sender: Rx Fingertip bot
📥 Receiver: ${i} · +${e.from}
👤 Role: ${f}
🔑 Code: *${m.code}*
🔓 Sign-in: WhatsApp link (sent to member only)
🧾 Needs: internet, location on
${y}`})),{text:Zn(t,`📖 *కరీంనగర్ ఆటో*
${y}
📤 పంపినవారు: Rx Fingertip బాట్
📥 అందుకునేవారు: ${i}
👤 పాత్ర: ${d}
🔑 కోడ్: *${m.code}*
📱 వాట్సాప్: +${e.from}
🔓 సైన్ ఇన్: అవసరం లేదు – లింక్ నొక్కండి
🔗 లింక్: ${p}
🧾 కావాల్సినవి: ఫోన్ ఇంటర్నెట్, లొకేషన్ ఆన్
${y}
⚠\uFE0F ఈ లింక్ మీ ఫోన్ కోసం మాత్రమే, ఎవరికీ పంపకండి.`,`📖 *Karimnagar Auto*
${y}
📤 From: Rx Fingertip bot
📥 To: ${i}
👤 Role: ${f}
🔑 Code: *${m.code}*
📱 WhatsApp: +${e.from}
🔓 Sign-in: not needed – just tap the link
🔗 Link: ${p}
🧾 Needs: internet, location on
${y}
⚠\uFE0F This link is for your phone only – don't forward it.`)}]}var me=(e,t,r)=>e==="te"?t:r,Ni=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i,Di=/^(vault|వాల్ట్|my vault)$/i,Ri=e=>/^[A-Za-z0-9]{3,12}$/.test(e.trim())&&!/^\d+$/.test(e.trim()),Xn=(e,t)=>t==="te"&&e.name_te||e.name;function er(e,t,r){let n=`${r.replace(/\/$/,"")}/p/${e.word}`;return[`💼 *${Xn(e,t)}\
*${e.area?` · ${e.area}`:""}`,me(t,`తెరిచిన ఉద్యోగాలు: ${e.open_posts}`,`Open jobs: ${e.open_posts}`),"",me(t,`🙋 ఉద్యోగం కావాలి: ${n}?tab=me&side=b`,`🙋 I want a job: ${n}?tab=me&side=b`),me(t,`🏢 ఉద్యోగం ఇస్తాను: ${n}?tab=me&side=a`,`🏢 I am hiring: ${n}?tab=me&side=a`),"",me(t,"🔐 చేరగానే మీకు ఉచిత *F\
ingertip Vault* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.","🔐 Joining also gives you a free *Fingertip Vault* — your resume, certificates and papers in one place."),me(t,"ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.",
"Forward this message to friends.")].join(`
`)}function Mi(e,t,r){if(e.length===0)return me(t,"ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.","No jobs pages yet. Coming soon.");if(e.length===1)return er(e[0],t,r);let n=e.map(i=>`• *${i.word}* — ${Xn(i,t)}${i.area?` · ${i.area}`:""} (${i.open_posts})`);return[me(t,"💼 ఉద్యోగ పేజీలు — పదం పంపండి:",
"💼 Jobs pages — send the word:"),...n].join(`
`)}function Ci(e,t){let r=`${t.replace(/\/$/,"")}/vault`;return me(e,`🔐 *Fingertip Vault* — మీ పత్రాలు, బిల్లులు, లింకులు, రెజ్యూమ్ ఒకే చోట, మీకు మాత్రమే.
ఉచితం. ఈమెయిల్\u200Cతో లాగిన్ అవ్వండి:
${r}
ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,`🔐 *Fingertip Vault* — your papers, bills, links and resume in one place, private to you.
Free. Sign in with your email:
${r}
Forward this message to friends.`)}async function tr(e,t,r,n){if(e.kind!=="text")return;let i=(e.text||"").trim();if(Ni.test(i))return Mi(await n.pages(),t,r);if(Di.test(i))return Ci(t,r);if(!Ri(i))return;let a=await n.page(i.toUpperCase());return a?er(a,t,r):void 0}var Ot=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],H=(e,t,r)=>e==="te"?t:r,Hi=/(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i,
Bi=/(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i,Ji=/(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i,
nr=e=>!!e&&Hi.test(e)&&!(Bi.test(e)&&!Ji.test(e)),Ui=/^(my papers|my files|papers|files|vault papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i,Fi=/^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i,rr=/^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i,
ir=/^(2|no|n|cancel|వద్దు|రద్దు)$/i,ar=/^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;function Wi(e){return!e.media||e.kind!=="image"&&e.kind!=="document"?null:{id:e.media.id,mime:e.media.mime,name:e.media.filename,caption:e.media.caption?.trim()||null}}function xt(e,t){let r=new Date(t+198e5),n=`${r.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][r.getUTCMonth()]} ${r.getUTCFullYear()}`;return(e.caption??e.name??"").replace(/\s+/g," ").trim().
slice(0,100)||`${e.mime==="application/pdf"?"PDF":"Photo"} · ${n}`}function Yi(e){let t=e.replace(/\s+/g," ").trim();if(!t||t.length>40||ar.test(t)||/^\d+$/.test(t)||/https?:\/\/|www\./i.test(t))return null;let r=t.split(" ");return r.length>3||r.some(n=>n.length<2||n.length>30||!/^[\p{L}\p{M}\p{N}.\-]+$/u.test(n))?null:r}function Ki(e,t){if(e.mime==="image/jpeg"||e.mime==="image/png")return{image:{
link:t,caption:e.title}};let r=e.mime==="application/pdf"?"pdf":e.mime.split("/")[1]??"file",n=e.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().slice(0,60)||"paper";return{document:{link:t,filename:n.toLowerCase().endsWith(`.${r}`)?n:`${n}.${r}`,caption:e.title}}}var qi=e=>H(e,"🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్\u200Cలో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ \
పదం లేకుండా మళ్ళీ పంపండి.","🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");function sr(e,t,r){let n=t.map((i,a)=>`${a+1}. ${i.mime==="application/pdf"?"📄":"🖼\uFE0F"} ${i.title}`);return[r,...n,H(e,"కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.",
"Reply a number and the file comes right here.")].join(`
`)}async function ur(e,t,r,n){let i=await n.link(e,t.id);return i?[Ki(t,i)]:H(r,"ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.","That paper was not found. Send MY PAPERS.")}async function or(e,t,r,n){let i=e.from,a=await r.account(i,e.name??null),u=Date.now(),m=(await r.papers(i)).filter(b=>u-new Date(b.created_at).getTime()<45e3).length,p=0,d=0,f=0,y=!1;for(let b of n){
let $=await r.save(i,b,xt(b,Date.now()));if($==="saved")p++;else if($==="too_big")d++;else if($==="bad_type")f++;else{y=!0;break}}let h=[];if(d&&h.push(H(t,"⚠\uFE0F ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.","⚠\uFE0F That file is over 10 MB — send a smaller one.")),f&&h.push(H(t,"⚠\uFE0F ఇది ఫోటో/PDF కాదు.","⚠\uFE0F That was\
 not a photo or PDF.")),y&&h.push(H(t,"⚠\uFE0F Vault నిండింది (500 పత్రాలు).","⚠\uFE0F Your Vault is full (500 papers).")),!p)return h.join(`
`)||null;let l=Date.now();if(m>0&&!a.created&&!h.length){let b=m+p;return b%5===0?H(t,`✅ ${b} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${b} papers saved.`):null}let w=n[0],_=!!(w.caption||w.name);return a.created&&h.unshift(H(t,"🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్\u200Cవర్డ్ అవసరం లేదు.",
"🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account, no password needed.")),h.push(n.length===1?H(t,`✅ సేవ్ అయింది: ${xt(w,l)}`,`✅ Saved: ${xt(w,l)}`):H(t,`✅ ${p} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${p} papers saved.`)),h.push(_||n.length>1?H(t,"తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. త\
ప్పు ఫైల్ అయితే UNDO.","To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO."):H(t,"చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
"Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO.")),h.join(`
`)}async function cr(e,t,r){let n=e.from,i=Wi(e);if(i){if(!Ot.includes(i.mime))return H(t,"ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.","Only photos (JPG, PNG) and PDFs can be saved.");if(nr(i.caption)||nr(i.name))return qi(t);let{vault:m,other:p}=await r.state(n);if(p)return;let d=m?.step==="hold"?[...m.files.filter(f=>f.id!==i.id),i]:[i];return m&&
await r.clear(n),or(e,t,r,d)}if(e.kind!=="text")return;let a=e.text.trim();if(Ui.test(a)){let{other:m}=await r.state(n);m&&await r.clear(n);let p=await r.papers(n);return p.length?(await r.setPick(n,p),sr(t,p,H(t,"📁 మీ పత్రాలు (తాజా 10):","📁 Your papers (latest 10):"))):(await r.clear(n),H(t,"📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ\
్ చేయండి.","📁 No papers in your Vault yet. Send or forward a photo or PDF here."))}if(Fi.test(a)){let m=(await r.papers(n))[0];return m&&await r.remove(n,m.id)?(await r.clear(n),H(t,`🗑\uFE0F తీసేశాం: ${m.title}`,`🗑\uFE0F Removed: ${m.title}`)):H(t,"గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి యాప్\u200Cలోని Vault లో తీసేయవచ్చు.",
"Nothing saved here in the last hour to remove. Older papers can be removed in the Vault in the app.")}let{vault:u}=await r.state(n);if(u){if(ar.test(a)&&!rr.test(a)&&!ir.test(a)||e.forwarded||/https?:\/\//i.test(a)){await r.clear(n);return}if(u.step==="pick"){let m=/^\d{1,2}$/.test(a)?Number(a):0,p=m?u.ids[m-1]:void 0;if(!p){await r.clear(n);return}let d=u.items?.find(f=>f.id===p)??(await r.papers(
n)).find(f=>f.id===p);return d?ur(n,d,t,r):H(t,"ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.","That paper was not found. Send MY PAPERS again.")}if(ir.test(a))return await r.clear(n),H(t,"సరే, సేవ్ చేయలేదు.","OK, nothing saved.");if(!rr.test(a)){await r.clear(n);return}return await r.clear(n),or(e,t,r,u.files)}}async function dr(e,t,r){
if(e.kind!=="text"||e.media||e.forwarded)return;let n=Yi(e.text);if(!n)return;let{other:i}=await r.state(e.from);if(i)return;let a=await r.find(e.from,n);if(a.length)return a.length===1?ur(e.from,a[0],t,r):(await r.setPick(e.from,a),sr(t,a,H(t,`📁 "${n.join(" ")}" ఉన్న పత్రాలు:`,`📁 Papers with "${n.join(" ")}":`)))}function lr(e){let t=Math.floor(Number(e.open_count));if(!/^\d{6,15}$/.test(e.phone)||!Number.isFinite(t)||t<1||t>9999)return null;let r=e.lang==="en"?"en":"te";return jt(e.phone,"app_notice",[`SD ${t}`],r)}var Vi=/https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i,Gi=/\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i,zi=/\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i,
Zi=/bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;function pr(e){let t=String(e??"").slice(0,5e3),r=[];return Vi.test(t)&&r.push("link"),Gi.test(t)&&r.push("otp"),zi.test(t)&&r.push("money"),Zi.test(
t)&&r.push("bank"),r}var mr=e=>e==="flagged"||e==="blocked";var gr=[{n:1,te:"కొనుగోలు బిల్లులు అప్\u200Cలోడ్",en:"Upload purchase bills",mode:"app",path:"/purchase-invoice"},{n:2,te:"అమ్మకం బిల్లులు అప్\u200Cలోడ్",en:"Upload sales bills",mode:"app",path:"/sales-bill"},{n:3,te:"లాభం & నష్టం",en:"Profit & loss",mode:"bot",ownerOnly:!0},{n:4,te:"క్లర్క్ ఎంట్రీల\
ు చూడండి (విభాగాల వారీగా)",en:"Review clerk entries (by section)",mode:"bot",ownerOnly:!0},{n:5,te:"అడ్మిన్ నియంత్రణ",en:"Control admin",mode:"bot",ownerOnly:!0},{n:6,te:"సిబ్బంది పనులు",en:"Staff activity",mode:"bot",ownerOnly:!0},{n:7,te:"GST అప్\u200Cడేట్స్",en:"GST updates",mode:"bot"},
{n:8,te:"కస్టమర్ వాల్ట్ & లైవ్ డేటా",en:"Customer vault and live data",mode:"app",path:"/business-app"}],Qi=["0","back","menu","తిరిగి","మెనూ"],Z=(e,t,r)=>e==="te"?t:r,fe=e=>[{text:e}],Xi=(e,t)=>e.kind==="owner"?Z(t,"యజమాని","Owner"):Z(t,`సిబ్బంది ${e.n}`,`Worker ${e.n}`);function fr(e,t,r){let n=gr.map(i=>`${i.
n} – ${Z(r,i.te,i.en)}${i.mode==="app"?Z(r," (యాప్ తెరుచుకుంటుంది)"," (opens the app)"):""}`);return[`✅ ${e} · ${Xi(t,r)}`,...n,Z(r,"సంఖ్య పంపండి. 0 = ఈ మెనూ.","Send a number. 0 = this menu.")].join(`
`)}function eo(e){let t=e.trim().match(/^(.*?)[\s,]+(\d{2,}(?:-\d+)?)$/),r=t?.[1]?.trim()??"",n=t?.[2]??"";return r&&n?{name:r,code:n}:null}var to=e=>Z(e,"ఈ WhatsApp నంబర్ ఇంకా మీ యాప్ ఖాతాకు లింక్ కాలేదు. యాప్\u200Cలో ఒకసారి: ఖాతా → WhatsApp లింక్ → కోడ్ తీసుకుని, ఇక్కడ LINK <కోడ్> పంపండి. 0 = మెనూ.",
"This WhatsApp number is not linked to your app account yet. Once, in the app: Account → Link WhatsApp → get the code, then send LINK <code> here. 0 = menu.");async function hr(e,t,r){let n=e.from,i=(e.text??"").trim(),a=i.toLowerCase(),u=await r.session(n);if(u){if(Qi.includes(a))return fe(fr(u.business_name,u.member,t));let y=/^\d+$/.test(a)?Number(a):NaN,h=Number.isInteger(y)?gr.find(b=>b.n===
y):void 0;if(!h)return;let l=Z(t,h.te,h.en);if(h.ownerOnly&&u.member.kind!=="owner")return fe(Z(t,"ఇది యజమాని మాత్రమే వాడగలరు. 0 = మెనూ.","Only the owner can use this. Send 0 for the menu."));if(h.mode==="bot")return fe(Z(t,`${l}: త్వరలో వస్తుంది. 0 = మెనూ.`,`${l}: coming soon. Send 0 for the menu.`));if(u.member.
kind!=="owner")return fe(Z(t,`${l}: సిబ్బందికి యాప్ లింక్ త్వరలో వస్తుంది. ఇప్పటికి యజమానిని అడగండి. 0 = మెనూ.`,`${l}: app links for workers are coming soon. For now, please ask the owner. Send 0 for the menu.`));let w=await r.appRole(n,u.business_id);if(w!=="owner"&&w!=="admin")return fe(
to(t));let _=h.path?await r.goCode(n,h.path):null;return fe(_?Z(t,`${l}: ఇక్కడ నొక్కండి — యాప్ నేరుగా తెరుచుకుంటుంది, సైన్ ఇన్ అవసరం లేదు:
${r.appBase}/go/${_}
⏱ 10 నిమిషాలు, ఒక్కసారి మాత్రమే పనిచేస్తుంది. అయ్యాక 0 పంపండి.`,`${l}: tap here — the app opens straight away, no sign-in needed:
${r.appBase}/go/${_}
⏱ Works once, for 10 minutes. Send 0 when you are done.`):Z(t,"ఇప్పుడు లింక్ చేయలేకపోయాం. కాసేపాగి మళ్ళీ సంఖ్య పంపండి.","Could not make the link now. Please send the number again in a little while."))}let m=eo(i);if(!m)return;let p=await r.login(m.name,m.code);if(!p)return;let d=p.kind==="owner"?{kind:"\
owner"}:{kind:"worker",n:p.worker_n??1},f={business_id:p.business_id,business_name:p.legal_name,member:d};return await r.setSession(n,f),fe(fr(p.legal_name,d,t))}var wr=1e6,no=8,ro="https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";function io(e){let t=new Date(e+198e5),r=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][t.getUTCDay()];return["You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",`Now in India: ${`${t.toISOString().slice(0,16).
replace("T"," ")} (${r})`}.`,'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',"Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
"Rules for say:",'- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. "2".','- Wants an auto / ride now: "ఆటో" plus the destination if named, e.g. "బస్ స్టాండ్ ఆటో".','- Only names one of the places (e.g. telling where they are now): just that place name, e.g. "కమాన్".','- Wants an auto for a later time (tomor\
row, evening, at 7 ...): "LATER", and fill when = "YYYY-MM-DDTHH:MM" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. "అమ్మ"). Leave a field "" when not said.','- Cancel / stop this ride or step: "రద్దు".','- Hello / menu\
 / help: "0". English: "ENGLISH". Telugu: "TELUGU". Stop all messages: "STOP".','- Workers, services, house rent, transport, join Seva: "SEVA". Make my shop: "SHOP". My shop: "MYSHOP". Demo shop: "DEMO". Hospital demo: "HDEMO". Hotel: "HOTEL". My bookings: "MY BOOKINGS". Register for the app: "REGISTER".','- Medicines, tablets, prescriptions, medical bills or payments: "order medicine".','- Anythi\
ng else (a name, an area, a product with price, a message for the driver like "నేను కింద ఉన్నాను"): the heard words as they are.','- If nothing clear was said: heard "" and say "".'].join(`
`)}async function oo(e){let t=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e));return[...new Uint8Array(t)].map(r=>r.toString(16).padStart(2,"0")).join("")}var _r=e=>e.length>4?"…"+e.slice(-4):"…";function $r(e,t,r,n){return async(i,a)=>{let u=String(i.to??"");if(n&&await n(u).catch(()=>(t("guard_held_failed"),!1)))return t("reply_held"),{id:null,status:"held",error:null};let m=(e(
"WA_TEST_RECIPIENTS")??"").split(",").map(l=>l.trim()).filter(Boolean),p=e("WHATSAPP_ACCESS_TOKEN"),d=m.includes(u)||e("WA_LIVE_SEND")==="true"&&/^\d{6,15}$/.test(u)&&!!r&&await r(u).catch(()=>!1);if(e("WA_LIVE_SEND")!=="true"||!d)return t("reply_dry_run",{to:_r(u)}),{id:null,status:"dry_run",error:null};if(!p||!a)return{id:null,status:"failed",error:"not_configured"};let f=await fetch(`https://gr\
aph.facebook.com/v21.0/${encodeURIComponent(a)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${p}`,"Content-Type":"application/json"},body:JSON.stringify(i)}),y=await f.text();if(!f.ok)return t("reply_failed",{status:f.status}),{id:null,status:"failed",error:`${f.status} ${y.slice(0,200)}`};let h=JSON.parse(y).messages?.[0]?.id??null;return t("reply_accepted",{to:_r(u)}),{id:h,status:"a\
ccepted",error:null}}}async function ao(e,t,r){let n=new Set;if(!t.guard)return n;let i=(r("WA_TEST_RECIPIENTS")??"").split(",").map(a=>a.trim()).filter(Boolean);for(let a of Ce(e).messages){if(i.includes(a.from)||n.has(a.from))continue;let u=await t.guard.check(a.from,pr(`${a.text}
${a.media?.caption??""}`)).catch(()=>(t.log("guard_check_failed"),"ok"));mr(u)&&(n.add(a.from),t.log("guard_held",{status:u}))}return n}async function so(e,t){return!t.drivers||e.kind==="location"||/^DRV_[A-Z]+(:|$)/.test(e.text.trim())?!1:(t.waJobs?await t.waJobs.state(e.from).catch(()=>null):null)?.st?!0:!!(t.hj?await t.hj.state(e.from).catch(()=>null):null)?.hj}async function yr(e,t,r){let n=await t.
claim(e);if(n)try{await t.archive(n.payload);let i=r("APP_PUBLIC_URL")||ro,a=t.ops,u=t.seva,m=t.shops,p=t.autos,d=t.later,f=await ao(n.payload,t,r),y=t.voice&&f.size?_=>f.has(_.from)?Promise.resolve(null):t.voice(_):t.voice,h=y&&t.hj?async _=>{let b=await y(_);if(!b||!b.heard)return b;let $=await t.hj.state(_.from).catch(()=>null);if($?.hj?.step==="details"||$?.hj?.step==="category"||$?.hj?.step===
"sub"||$?.hj?.step==="edu"||$?.hj?.step==="exp")return{heard:b.heard,say:b.heard};let O=t.waJobs?await t.waJobs.state(_.from).catch(()=>null):null;return O?.st?.a==="post"&&O.st.step!=="confirm"?{heard:b.heard,say:b.heard}:b}:y,l=t.bizmenu||t.drivers||t.waJobs||t.hj||t.vault||t.jobs||t.kaJoin||a||u||m||p||d||t.guard?async(_,b)=>{if(f.has(_.from))return null;let $=t.bizmenu?await hr(_,b,t.bizmenu):
void 0;if($!==void 0)return $;let O=await so(_,t);if(!O){let ae=t.drivers?await St(_,b,t.drivers):void 0;if(ae!==void 0)return ae}let I=t.waJobs?await Mn(_,b,t.waJobs):void 0;if(I!==void 0)return I;let D=t.hj?await de(_,b,t.hj):void 0;if(D!==void 0)return D;if(O){let ae=t.drivers?await St(_,b,t.drivers):void 0;if(ae!==void 0)return ae}let B=t.kaJoin?await Qn(_,b,t.kaJoin):void 0;if(B!==void 0)return B;
let U=t.jobs?await tr(_,b,i,t.jobs):void 0;if(U!==void 0)return U;let V=d?await zn(_,b,d):void 0;if(V!==void 0)return V;let $e=p?await an(_,b,p):void 0;if($e!==void 0)return $e;let te=m?await Qt(_,b,i,m):void 0;if(te!==void 0)return te;let Oe=t.vault?await cr(_,b,t.vault):void 0;if(Oe!==void 0)return Oe;let ie=u?await Wt(_,b,i,u):void 0;if(ie!==void 0)return ie;let oe=t.vault?await dr(_,b,t.vault):
void 0;return oe!==void 0?oe:a?Ct(_,b,i,a):void 0}:void 0,w=await Nt(n.payload,t.store,$r(r,t.log,t.replyOk,t.guard?.held),i,l,h);await t.finish(e),t.log("processed",{id:e,...w})}catch(i){await t.fail(e,n.attempts+1,String(i.message).slice(0,300)),t.log("process_error",{id:e,attempt:n.attempts+1})}}async function uo(e,t){if(!e.autoNews)return;let r=$r(t,e.log,e.replyOk,e.guard?.held);for(let{news:n,
phoneNumberId:i}of await e.autoNews()){let a=un(n);if(!a||!/^\d{6,15}$/.test(n.phone))continue;let u=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:a,preview_url:!1}},i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`auto:${n.ride_id}:${n.event}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("auto_news",{event:n.event,status:u.status})}if(e.driverNews)
for(let{news:n,phoneNumberId:i}of await e.driverNews()){let a=Vn(n),u=a?ot(a,n.phone):null;if(!u)continue;let m=await r(u,i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`autodrv:${n.kind}:${n.ride_id??crypto.randomUUID()}`,wa_message_id:m.id,status:m.status,error:m.error}),e.log("auto_driver_news",{kind:n.kind,status:m.status})}if(e.specialDue)for(let{row:n,phoneNumberId:i}of await e.
specialDue()){let a=lr(n);if(!a)continue;let u=await r(a,i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`special:${n.phone}:${new Date().toISOString().slice(0,10)}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("special_weekly",{status:u.status})}if(e.autoMsgs)for(let n of await e.autoMsgs()){if(!/^\d{6,15}$/.test(n.phone))continue;let i=await r({messaging_product:"wh\
atsapp",to:n.phone,type:"text",text:{body:sn(n.driver_name,n.body),preview_url:!1}},n.phoneNumberId);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`automsg:${crypto.randomUUID()}`,wa_message_id:i.id,status:i.status,error:i.error}),e.log("auto_msg",{status:i.status})}}async function br(e,t,r){r!==void 0&&await yr(r,e,t);for(let n of await e.pending(5))n!==r&&await yr(n,e,t)}async function kr(e,t,r){
let n=new URL(e.url);if(e.method==="GET"){let y=Tt(n.searchParams,r("WHATSAPP_VERIFY_TOKEN"));return t.log(y?"challenge_ok":"challenge_rejected",{token_configured:!!r("WHATSAPP_VERIFY_TOKEN")}),y?new Response(y,{status:200,headers:{"content-type":"text/plain"}}):new Response("forbidden",{status:403})}if(e.method!=="POST")return new Response("method not allowed",{status:405});let i=e.headers.get("x\
-auto-notify");if(i!==null)return i.length>=32&&i.length<=200&&!!t.newsKeyOk&&await t.newsKeyOk(i).catch(()=>!1)?(t.background(uo(t,r)),new Response("ok")):(t.log("auto_news_rejected"),new Response("forbidden",{status:403}));let a=r("WHATSAPP_APP_SECRET");if(!a)return t.log("rejected_no_app_secret"),new Response("not configured",{status:503});if(Number(e.headers.get("content-length")??"0")>wr)return new Response(
"too large",{status:413});let m=new Uint8Array(await e.arrayBuffer());if(m.length>wr)return new Response("too large",{status:413});if(!await Et(m,e.headers.get("x-hub-signature-256"),a))return t.log("rejected_bad_signature"),new Response("bad signature",{status:401});let p;try{p=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).decode(m)}catch{return t.log("rejected_bad_utf8"),new Response("bad bod\
y",{status:400})}let d;try{d=JSON.parse(p)}catch{return t.log("rejected_bad_json"),new Response("bad json",{status:400})}let f;try{f=await t.enqueue(await oo(p),d)}catch(y){return t.log("enqueue_failed",{err:String(y.message).slice(0,120)}),new Response("retry",{status:500})}return f==="duplicate"?(t.log("duplicate_delivery"),t.background(br(t,r)),new Response("ok")):(t.log("queued",{id:f.id}),t.background(
br(t,r,f.id)),new Response("ok"))}function Sr(e,t,r){let n=o=>{if(o.error)throw new Error(String(o.error.message??o.error));return o},i=(o,s={})=>console.log(JSON.stringify({fn:"smooth-responder",event:o,...s})),a={async claimEvent(o,s,c){let g=await e.from("wa_events").insert({wa_message_id:o,from_number:s,kind:c});if(!g.error)return!0;if(g.error.code!=="23505")throw new Error(g.error.message);let k=n(
await e.from("wa_events").select("processed_at, processing_error").eq("wa_message_id",o).single());return!k.data.processed_at||!!k.data.processing_error},async finishEvent(o,s,c){n(await e.from("wa_events").update({intent:s,processed_at:new Date().toISOString(),processing_error:c}).eq("wa_message_id",o))},async getContact(o){let s=n(await e.from("wa_contacts").select("opted_in, lang").eq("wa_numbe\
r",o).maybeSingle());return s.data?{opted_in:s.data.opted_in,lang:s.data.lang==="en"?"en":"te"}:null},async upsertContact(o,s){let c=new Date().toISOString();n(await e.from("wa_contacts").upsert({wa_number:o,...s,...s.opted_in===!1?{opted_out_at:c}:{},last_inbound_at:c,updated_at:c}))},async recordOutbound(o){n(await e.from("wa_outbound").upsert({to_number:o.to,kind:o.kind,reply_to:o.reply_to,wa_message_id:o.
wa_message_id,status:o.status,error:o.error,status_at:new Date().toISOString()},{onConflict:"reply_to"}))},async applyStatus(o){let s=n(await e.from("wa_outbound").select("status").eq("wa_message_id",o.id).maybeSingle());if(!s.data)return;let c=Lt(s.data.status,o.status);(c!==s.data.status||o.error)&&n(await e.from("wa_outbound").update({status:c,status_at:o.at??new Date().toISOString(),error:o.error}).
eq("wa_message_id",o.id))}},u={async whoami(o){let c=(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0];return{linked:!!c?.linked,first_name:c?.first_name??""}},async claimLink(o,s){return n(await e.rpc("wa_claim_link",{p_number:o,p_code:s})).data},async shopByCode(o){return(n(await e.rpc("preview_join_code",{p_code:o})).data??[])[0]?.shop_name??null},async unlink(o){return!!n(await e.rpc("wa_\
unlink_number",{p_number:o})).data},async myShops(o){return n(await e.rpc("wa_my_shops",{p_number:o})).data??[]},async submitPreorder(o,s,c,g){n(await e.rpc("wa_submit_preorder",{p_number:o,p_business:s,p_request:c,p_items:g}))},async getPending(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<
Date.now()?null:{action:s.data.action,...s.data.payload}},async setPending(o,s){let{action:c,...g}=s;n(await e.from("wa_pending").upsert({wa_number:o,action:c,payload:g,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearPending(o){n(await e.from("wa_pending").delete().eq("wa_number",o))},async saveMedia(o,s,c,g){let k=r?.("WHATSAPP_ACCESS_TOKEN");if(!k)return"not_configured";if(!dt.
includes(c))return"bad_type";let P=n(await e.rpc("wa_whoami",{p_number:o})).data?.[0];if(!P?.linked||!P.user_id)throw new Error("not_linked");let S=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(s)}`,{headers:{Authorization:`Bearer ${k}`}});if(!S.ok)throw new Error(`media_meta_${S.status}`);let E=await S.json();if(!E.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.
test(E.url))throw new Error("media_url");if((E.file_size??0)>10*1024*1024)return"too_big";let x=String(E.mime_type??c).toLowerCase().split(";")[0].trim();if(!dt.includes(x))return"bad_type";let N=await fetch(E.url,{headers:{Authorization:`Bearer ${k}`}});if(!N.ok)throw new Error(`media_get_${N.status}`);let F=new Uint8Array(await N.arrayBuffer());if(F.length>10*1024*1024)return"too_big";let G=crypto.
randomUUID(),nt=x==="application/pdf"?"pdf":x.split("/")[1].replace("jpeg","jpg"),X=`${P.user_id}/wa-${G}.${nt}`;n(await e.storage.from("patient-vault").upload(X,F,{contentType:x,upsert:!1}));let ge=`${g==="prescription"?"Prescription":g==="report"?"Report":"Document"} from WhatsApp ${new Date().toISOString().slice(0,10)}`;try{n(await e.rpc("wa_add_record",{p_number:o,p_record:G,p_kind:g,p_title:ge,
p_path:X}))}catch(rt){throw await e.storage.from("patient-vault").remove([X]),rt}return i("vault_saved",{kind:g}),"saved"},newRequestId(){return crypto.randomUUID()},async saveItems(o,s){let g=n(await e.rpc("wa_save_items",{p_number:o,p_items:s})).data??{};return i("saved_items",{saved:g.ids?.length??0,duplicates:g.duplicates??0}),{ids:g.ids??[],duplicates:g.duplicates??0}},async setItemCategory(o,s,c){
return Number(n(await e.rpc("wa_set_saved_category",{p_number:o,p_ids:s,p_category:c})).data??0)}},m=r?.("SEVA_WA_SECRET")??"",p=m.length>=32,d=async o=>{if(!p)throw new Error("seva_not_ready");let s=await crypto.subtle.importKey("raw",new TextEncoder().encode(m),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),c=await crypto.subtle.sign("HMAC",s,new TextEncoder().encode(`seva-wa:${o}`));return[...new Uint8Array(
c)].map(g=>g.toString(16).padStart(2,"0")).join("")},f={ready:p,async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{seva:null,other:!1}:s.data.action==="seva"?{seva:s.data.payload,other:!1}:{seva:null,other:!0}},async setState(o,s){n(await e.from("wa_pending").upsert(
{wa_number:o,action:"seva",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","seva"))},async catalog(){return n(await e.rpc("seva_catalog")).data??[]},async me(o){if(!p)return null;let s=(n(await e.rpc("seva_wa_me",{p_key:await d(o)})).data??[])[0];return s?{code:s.code,name:s.name,area:s.area??
null,free_today:!!s.free_today}:null},async myListings(o){return n(await e.rpc("seva_my_listings",{p_key:await d(o)})).data??[]},async join(o,s,c){let g=n(await e.rpc("seva_wa_join",{p_key:await d(o),p_name:s,p_phone:Ft(o),p_area:c}));return i("seva_joined"),String(g.data)},async list(o,s,c,g,k){n(await e.rpc("seva_listing_set",{p_key:await d(o),p_kind:s,p_item:c,p_side:g,p_on:k}))},async addItem(o,s,c,g){
return String(n(await e.rpc("seva_add_item",{p_key:await d(o),p_kind:s,p_label:c,p_side:g})).data)},async people(o,s,c){return n(await e.rpc("seva_wa_people",{p_kind:o,p_item:s,p_side:c,p_limit:5})).data??[]},async freeToday(o,s){n(await e.rpc("seva_free_today",{p_key:await d(o),p_on:s}))}},y=async(o,s)=>{let c=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(o)}`,{headers:{Authorization:`\
Bearer ${s}`}});if(!c.ok)throw new Error(`media_meta_${c.status}`);let g=await c.json();if(!g.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(g.url))throw new Error("media_url");return g},h=async(o,s)=>{let c=r?.("GEMINI_API_KEY")||r?.("GEMMA_API_KEY");if(!c)return"unsure";let g="";for(let P=0;P<o.length;P+=32768)g+=String.fromCharCode(...o.subarray(P,P+32768));let k="\
Look at this product photo from a small shop. Is the product a medicine or pharmaceutical/health product (tablets, capsules, strips, syrup, injection, ointment, medical drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICINE or UNSURE.";for(let P of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((S,E,x)=>!!S&&x.indexOf(S)===E))try{let S=await fetch(`http\
s://generativelanguage.googleapis.com/v1beta/models/${P}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":c},signal:AbortSignal.timeout(2e4),body:JSON.stringify({contents:[{role:"user",parts:[{text:k},{inline_data:{mime_type:s,data:btoa(g)}}]}],generationConfig:{maxOutputTokens:10,temperature:0,thinkingConfig:{thinkingLevel:"minimal"}}})});if(!S.ok){i("ph\
oto_check_status",{model:P,status:S.status});continue}let E=await S.json(),x=String((E?.candidates?.[0]?.content?.parts??[]).filter(N=>!N.thought).map(N=>N.text??"").join("")).toUpperCase();return/NOT_MEDICINE|NOT MEDICINE/.test(x)?"ok":/MEDICINE/.test(x)?"medicine":"unsure"}catch{i("photo_check_error",{model:P})}return"unsure"},l={botNumber:(r?.("BS_BOT_NUMBER")??"917842449808").replace(/\D/g,"")||
"917842449808",async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{shop:null,other:!1}:s.data.action==="shop"?{shop:s.data.payload,other:!1}:{shop:null,other:!0}},async setState(o,s){n(await e.from("wa_pending").upsert({wa_number:o,action:"shop",payload:s,expires_at:new Date(
Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","shop"))},async me(o){return(n(await e.rpc("bs_wa_me",{p_number:o})).data??[])[0]??null},async create(o,s,c,g,k){let P=n(await e.rpc("bs_wa_create_shop",{p_number:o,p_name:s,p_area:c,p_kind:g,p_word:k}));return i("shop_created"),String(P.data)},async keepPhoto(o,s,c){let g=r?.(
"WHATSAPP_ACCESS_TOKEN");if(!g||!c)return"not_configured";let k=await y(o,g);if((k.file_size??0)>5*1024*1024)return"too_big";let P=String(k.mime_type??s).toLowerCase().split(";")[0].trim();if(P!=="image/jpeg"&&P!=="image/png")return"bad_type";let S=await fetch(k.url,{headers:{Authorization:`Bearer ${g}`}});if(!S.ok)throw new Error(`media_get_${S.status}`);let E=new Uint8Array(await S.arrayBuffer());
if(E.length>5*1024*1024)return"too_big";let x=await h(E,P);if(x==="medicine")return i("shop_photo_refused"),{media_id:"",expires:"",check:x};let N=new FormData;N.append("messaging_product","whatsapp"),N.append("type",P),N.append("file",new Blob([E],{type:P}),P==="image/png"?"product.png":"product.jpg");let F=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(c)}/media`,{method:"POS\
T",headers:{Authorization:`Bearer ${g}`},body:N});if(!F.ok)throw new Error(`media_upload_${F.status}`);let G=String((await F.json()).id??"");if(!/^[0-9A-Za-z_-]{1,100}$/.test(G))throw new Error("media_upload_id");return{media_id:G,expires:new Date(Date.now()+29*864e5).toISOString(),check:x}},async addProduct(o,s,c,g,k,P){let S=n(await e.rpc("bs_wa_add_product",{p_number:o,p_section:s,p_name:c,p_price_paise:g,
p_media_id:k,p_expires:P}));return i("shop_product_added"),String(S.data)},async myProducts(o){return n(await e.rpc("bs_wa_my_products",{p_number:o})).data??[]},async hide(o,s){return!!n(await e.rpc("bs_wa_hide_product",{p_number:o,p_product:s})).data},async myRequests(o){return n(await e.rpc("bs_wa_my_requests",{p_number:o})).data??[]},async shopByWord(o){return(n(await e.rpc("bs_wa_shop",{p_word:o})).
data??[])[0]??null},async sections(o){return(n(await e.rpc("bs_wa_sections",{p_shop:o})).data??[]).map(s=>({section:s.section,items:Number(s.items)}))},async products(o,s,c){return n(await e.rpc("bs_wa_products",{p_shop:o,p_section:s,p_offset:c})).data??[]},async request(o,s){let c=(n(await e.rpc("bs_wa_request",{p_customer:o,p_product:s})).data??[])[0];if(!c)throw new Error("not_found");return i(
"shop_request"),c},photoUrl(o){return`${(r?.("SUPABASE_URL")??"").replace(/\/$/,"")}/storage/v1/object/public/bs-photos/${o.split("/").map(encodeURIComponent).join("/")}`}},w=o=>o&&o.id?{id:o.id,status:String(o.status),destination_name:o.destination_name??null,ride_code:String(o.ride_code??"")}:null,_={async awaiting(o){return w(n(await e.rpc("awaiting_ride_svc",{p_passenger_phone:o})).data)},async open(o){
return w(n(await e.rpc("open_ride_svc",{p_passenger_phone:o})).data)},async book(o,s,c){let g=w(n(await e.rpc("auto_wa_book_svc",{p_phone:o,p_transcript:s,p_destination:c})).data);if(!g)throw new Error("auto_book_failed");return i("auto_booked",{place:c??"?"}),g},async setPlace(o,s){return w(n(await e.rpc("set_destination_svc",{p_ride_id:o,p_destination:s})).data)},async search(o,s,c){let g=n(await e.
rpc("start_search_svc",{p_ride_id:o,p_lat:s,p_lng:c})).data??[];return i("auto_search",{drivers:g.length}),g.length},async fromPlace(o,s){let c=n(await e.rpc("auto_wa_pickup_svc",{p_ride_id:o,p_place:s})).data;return i("auto_pickup_place",{place:s,drivers:c}),c==null?null:Number(c)},async radiusKm(){let o=n(await e.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());return Math.
round(Number(o.data?.search_radius_m??3e3)/100)/10},async cancel(o){return!!n(await e.rpc("cancel_by_phone_svc",{p_passenger_phone:o})).data?.ok},async say(o,s){let c=n(await e.rpc("auto_wa_ride_say_svc",{p_phone:o,p_body:s})).data??{};return i("auto_say",{ok:!!c.ok}),{ok:!!c.ok,reason:c.reason}},async register(o,s){let c=n(await e.rpc("auto_wa_register_svc",{p_phone:o,p_name:s})).data??{};return i(
"auto_register",{ok:!!c.ok,new:!!c.new}),{ok:!!c.ok,code:c.code,new:!!c.new,reason:c.reason}},async hear(o){let s=r?.("SARVAM_API_KEY"),c=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!c)return null;try{let g=await y(o,c);if((g.file_size??0)>2e5)return"";let k=await fetch(g.url,{headers:{Authorization:`Bearer ${c}`}});if(!k.ok)return"";let P=new Uint8Array(await k.arrayBuffer());if(P.length>2e5)return"";let S=String(
g.mime_type??"audio/ogg").split(";")[0].trim(),E=new FormData;E.append("file",new Blob([P],{type:S}),"voice.ogg"),E.append("model","saaras:v4"),E.append("language_code","te-IN");let x=await fetch("https://api.sarvam.ai/speech-to-text",{method:"POST",headers:{"api-subscription-key":s},body:E,signal:AbortSignal.timeout(15e3)});return x.ok?String((await x.json()).transcript??"").trim().slice(0,300):(i(
"auto_voice_status",{status:x.status}),"")}catch{return i("auto_voice_error"),""}}},b=async o=>{let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim(),c=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!c||!o.media)return null;let g=await y(o.media.id,c);if((g.file_size??0)>1e6)return{heard:"",say:""};let k=await fetch(g.url,{headers:{Authorization:`Bearer ${c}`}});if(!k.ok)return null;let P=new Uint8Array(
await k.arrayBuffer());if(P.length>1e6)return{heard:"",say:""};let S="";for(let x=0;x<P.length;x+=32768)S+=String.fromCharCode(...P.subarray(x,x+32768));let E=String(g.mime_type??o.media.mime??"audio/ogg").split(";")[0].trim()||"audio/ogg";for(let x of[r?.("VOICE_AI_MODEL"),"gemini-3-flash-preview","gemini-3.8-flash","gemini-3.5-flash"].filter((N,F,G)=>!!N&&G.indexOf(N)===F))try{let N=await fetch(
`https://generativelanguage.googleapis.com/v1beta/models/${x}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(25e3),body:JSON.stringify({contents:[{role:"user",parts:[{text:io(Date.now())},{inline_data:{mime_type:E,data:btoa(S)}}]}],generationConfig:{maxOutputTokens:400,temperature:0,responseMimeType:"application/json"}})});
if(!N.ok){i("voice_status",{model:x,status:N.status});continue}let F=await N.json(),G=String((F?.candidates?.[0]?.content?.parts??[]).filter(ve=>!ve.thought).map(ve=>ve.text??"").join("")).trim(),nt=JSON.parse(G.replace(/^```(?:json)?|```$/g,"").trim()),X=(ve,Pr)=>String(nt[ve]??"").trim().slice(0,Pr),Me=X("heard",500),ge=X("say",500);i("voice_heard",{model:x,heard_chars:Me.length,understood:!!ge,
later:ge==="LATER"});let rt={when:X("when",20),to:X("to",40),from:X("from",40),for:X("for",40)};return ge==="LATER"?{heard:Me,say:ge,later:rt}:{heard:Me,say:ge}}catch{i("voice_error",{model:x})}return null},$=o=>o&&o.id?{id:String(o.id),for_whom:o.for_whom??null,destination_name:o.destination_name??null,pickup_place:o.pickup_place??null,pickup_lat:o.pickup_lat==null?null:Number(o.pickup_lat),pickup_lng:o.
pickup_lng==null?null:Number(o.pickup_lng),at:o.at??null}:null,O={now:()=>Date.now(),async draft(o){return $(n(await e.rpc("auto_later_get_svc",{p_phone:o})).data)},async set(o,s){let c=$(n(await e.rpc("auto_later_set_svc",{p_phone:o,p_patch:s})).data);if(!c)throw new Error("later_set_failed");return c},async confirm(o){let s=$(n(await e.rpc("auto_later_confirm_svc",{p_phone:o})).data);if(!s)throw new Error(
"later_confirm_failed");return i("auto_later_booked"),s},async cancel(o){return Number(n(await e.rpc("auto_later_cancel_svc",{p_phone:o})).data??0)},async drop(o){return Number(n(await e.rpc("auto_later_drop_svc",{p_phone:o})).data??0)},async list(o){return(n(await e.rpc("auto_later_list_svc",{p_phone:o})).data??[]).map($).filter(s=>!!s)}},I={async page(o){let s=n(await e.rpc("mx_page",{p_word:o})).
data;return s?{word:s.word,name:s.name,name_te:s.name_te,area:s.area,open_posts:Number(s.open_posts)||0}:null},async pages(){return(n(await e.rpc("mx_wa_pages")).data??[]).map(s=>({...s,open_posts:Number(s.open_posts)||0}))}},D=["vault_hold","vault_pick"],B=async o=>(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0]?.user_id??null,U={async state(o){let s=n(await e.from("wa_pending").select("ac\
tion, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{vault:null,other:!1}:D.includes(s.data.action)?{vault:s.data.payload,other:!1}:{vault:null,other:!0}},async setPick(o,s){let c=s.slice(0,10).map(g=>({id:g.id,title:g.title.slice(0,120),mime:g.mime,created_at:g.created_at}));n(await e.from("wa_pending").upsert({wa_number:o,action:"\
vault_pick",payload:{step:"pick",ids:c.map(g=>g.id),items:c},expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clear(o){n(await e.from("wa_pending").delete().eq("wa_number",o).in("action",D))},async account(o,s){if(await B(o))return{created:!1};let c=n(await e.rpc("wa_auto_account_user",{p_number:o})).data??null,g=!1;if(!c){let k=await e.auth.admin.createUser({phone:o,phone_confirm:!0,
user_metadata:{source:"whatsapp",...s?{full_name:s}:{}}});if(k.error&&i("wa_account_create_error",{err:String(k.error.message).slice(0,120)}),c=k.data?.user?.id??n(await e.rpc("wa_auto_account_user",{p_number:o})).data??null,!c)throw new Error("wa_account_failed");g=!k.error}return n(await e.rpc("wa_auto_link",{p_number:o,p_user:c})),i("wa_account",{created:g}),{created:g}},async save(o,s,c){let g=r?.(
"WHATSAPP_ACCESS_TOKEN");if(!g)throw new Error("not_configured");let k=await B(o);if(!k)throw new Error("not_linked");let P=await y(s.id,g);if((P.file_size??0)>10*1024*1024)return"too_big";let S=String(P.mime_type??s.mime).toLowerCase().split(";")[0].trim();if(!Ot.includes(S))return"bad_type";let E=await fetch(P.url,{headers:{Authorization:`Bearer ${g}`}});if(!E.ok)throw new Error(`media_get_${E.status}`);
let x=new Uint8Array(await E.arrayBuffer());if(x.length>10*1024*1024)return"too_big";if(x.length<1)return"bad_type";let N=S==="application/pdf"?"pdf":S.split("/")[1].replace("jpeg","jpg"),F=`${k}/wa-${crypto.randomUUID()}.${N}`;n(await e.storage.from("customer-vault").upload(F,x,{contentType:S,upsert:!1}));try{n(await e.rpc("wa_add_document",{p_number:o,p_path:F,p_mime:S,p_size:x.length,p_title:c}))}catch(G){
if(await e.storage.from("customer-vault").remove([F]),String(G.message).includes("vault_full"))return"limit";throw G}return i("vault_paper_saved",{pdf:S==="application/pdf"}),"saved"},async papers(o){return n(await e.rpc("wa_my_documents",{p_number:o})).data??[]},async find(o,s){return n(await e.rpc("wa_find_documents",{p_number:o,p_words:s})).data??[]},async remove(o,s){let c=n(await e.rpc("wa_de\
lete_document",{p_number:o,p_doc:s})).data;if(!c)return!1;let g=await e.storage.from("customer-vault").remove([c]);return g.error&&i("vault_remove_file_error",{err:String(g.error.message).slice(0,120)}),i("vault_paper_removed"),!0},async link(o,s){let c=n(await e.rpc("wa_document_path",{p_number:o,p_doc:s})).data;return c?n(await e.storage.from("customer-vault").createSignedUrl(c,600)).data?.signedUrl??
null:null}},V={async me(o){let s=n(await e.rpc("auto_wa_driver_me_svc",{p_phone:o})).data??{};return s.ok?{name:String(s.name??""),status:String(s.status),online:!!s.online,offer:s.offer??null,ride:s.ride??null}:null},async loc(o,s,c){let g=n(await e.rpc("auto_wa_driver_loc_svc",{p_phone:o,p_lat:s,p_lng:c})).data??{};return i("auto_driver_loc",{ok:!!g.ok}),{ok:!!g.ok,reason:g.reason,hours:g.hours}},
async off(o){let s=n(await e.rpc("auto_wa_driver_off_svc",{p_phone:o})).data??{};return i("auto_driver_off",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async accept(o,s){let c=n(await e.rpc("auto_wa_driver_accept_svc",{p_phone:o,p_ride:s})).data??{};return i("auto_driver_accept",{ok:!!c.ok,reason:c.reason??""}),{ok:!!c.ok,reason:c.reason,passenger_phone:c.passenger_phone,destination_name:c.destination_name,
pickup_place:c.pickup_place,pickup_lat:c.pickup_lat,pickup_lng:c.pickup_lng}},async skip(o,s){let c=n(await e.rpc("auto_wa_driver_skip_svc",{p_phone:o,p_ride:s})).data??{};return i("auto_driver_skip",{ok:!!c.ok}),{ok:!!c.ok}},async arrived(o){let s=n(await e.rpc("auto_wa_driver_arrived_svc",{p_phone:o})).data??{};return i("auto_driver_arrived",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async start(o,s){
let c=n(await e.rpc("auto_wa_driver_start_svc",{p_phone:o,p_code:s})).data??{};return i("auto_driver_start",{ok:!!c.ok,reason:c.reason??""}),{ok:!!c.ok,reason:c.reason,left:c.left,already:!!c.already}},async done(o){let s=n(await e.rpc("auto_wa_driver_done_svc",{p_phone:o})).data??{};return i("auto_driver_done",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason,online:!!s.online}},async say(o,s){let c=n(await e.
rpc("auto_wa_driver_say_svc",{p_phone:o,p_body:s})).data??{};return{ok:!!c.ok,reason:c.reason}}},$e=p?{admins:(r?.("WA_ADMIN_NUMBERS")||r?.("WA_TEST_RECIPIENTS")||"").split(",").map(o=>o.trim()).filter(o=>/^\d{6,15}$/.test(o)),async join(o,s,c,g){let k=await crypto.subtle.importKey("raw",new TextEncoder().encode(m),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),P=await crypto.subtle.sign("HMAC",k,new TextEncoder().
encode(`ka-wa:${o}`)),S=[...new Uint8Array(P)].map(x=>x.toString(16).padStart(2,"0")).join(""),E=String(n(await e.rpc("ka_join",{p_key:S,p_role:s,p_name:c,p_letters:g})).data);return i("ka_join",{role:s}),{code:E,key:S}}}:void 0,te=async(o,s)=>{let c=r?.("WHATSAPP_ACCESS_TOKEN");if(!c)throw new Error("not_configured");let g=await y(o,c);if((g.file_size??0)>10*1024*1024)return"too_big";let k=String(
g.mime_type??s).toLowerCase().split(";")[0].trim();if(!bt.includes(k))return"bad_type";let P=await fetch(g.url,{headers:{Authorization:`Bearer ${c}`}});if(!P.ok)throw new Error(`media_get_${P.status}`);let S=new Uint8Array(await P.arrayBuffer());return S.length>10*1024*1024?"too_big":S.length<1?"bad_type":{bytes:S,mime:k}},Oe={appUrl:r?.("HJ_APP_URL")||"https://karimnagar-health-connect.lovable.ap\
p",async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{hj:null,other:!1}:s.data.action==="hj_resume"?{hj:s.data.payload,other:!1}:{hj:null,other:!0}},async set(o,s){n(await e.from("wa_pending").upsert({wa_number:o,action:"hj_resume",payload:s,expires_at:new Date(Date.
now()+60*6e4).toISOString()}))},async clear(o){n(await e.from("wa_pending").delete().eq("wa_number",o))},async read(o){let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim();if(!s)return null;let c=[{text:_n}];if("text"in o)c.push({text:`Details:
`+o.text.slice(0,4e3)});else{let g=await te(o.media.id,o.media.mime);if(typeof g=="string")return null;let k="";for(let P=0;P<g.bytes.length;P+=32768)k+=String.fromCharCode(...g.bytes.subarray(P,P+32768));c.push({inline_data:{mime_type:g.mime,data:btoa(k)}})}for(let g of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((k,P,S)=>!!k&&S.indexOf(k)===P))try{let k=await fetch(`h\
ttps://generativelanguage.googleapis.com/v1beta/models/${g}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(4e4),body:JSON.stringify({contents:[{role:"user",parts:c}],generationConfig:{maxOutputTokens:800,temperature:0,responseMimeType:"application/json"}})});if(!k.ok){i("hj_read_status",{model:g,status:k.status});continue}let P=await k.
json(),S=String((P?.candidates?.[0]?.content?.parts??[]).filter(x=>!x.thought).map(x=>x.text??"").join("")).trim(),E=yn(JSON.parse(S.replace(/^```(?:json)?|```$/g,"").trim()));return i("hj_read",{model:g,ok:!!E}),E}catch{i("hj_read_error",{model:g})}return null},async finish(o,s,c){let g=await te(c.id,c.mime);if(typeof g=="string")return g;let k=g.mime==="application/pdf"?"pdf":g.mime.split("/")[1].
replace("jpeg","jpg"),P=`${o}/${crypto.randomUUID()}.${k}`;n(await e.storage.from("hj-proofs").upload(P,g.bytes,{contentType:g.mime,upsert:!1}));let E=[...n(await e.from("hj_wa_profiles").select("proof_paths").eq("wa_number",o).maybeSingle()).data?.proof_paths??[],P].slice(-5),x=n(await e.from("hj_wa_profiles").upsert({wa_number:o,profile:s,proof_paths:E,status:"pending",updated_at:new Date().toISOString()},
{onConflict:"wa_number"}).select("code").single());return i("hj_profile_saved",{pdf:g.mime==="application/pdf"}),{code:x.data.code}}},ie=o=>({id:String(o.id),code:String(o.code),title:String(o.title),place:String(o.place),pay:String(o.pay??""),note:String(o.note??""),employer:String(o.employer_number),status:String(o.status)}),oe="id, code, title, place, pay, note, employer_number, status",ae=o=>o?
{number:String(o.wa_number),code:String(o.code),p:o.profile,proofs:o.proof_paths??[]}:null,tt={async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{st:null,other:!1}:s.data.action==="hj_jobs"?{st:s.data.payload,other:!1}:{st:null,other:!0}},async set(o,s,c=1){n(await e.
from("wa_pending").upsert({wa_number:o,action:"hj_jobs",payload:s,expires_at:new Date(Date.now()+c*36e5).toISOString()}))},async offer(o,s,c){return(await tt.state(o)).other?!1:(await tt.set(o,s,c),!0)},async clear(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","hj_jobs"))},async open(o){return(n(await e.from("hj_wa_jobs").select(oe).eq("status","open").gt("closes_at",new Date().
toISOString()).order("created_at",{ascending:!1}).limit(o)).data??[]).map(ie)},async get(o){let s=n(await e.from("hj_wa_jobs").select(oe+", closes_at").eq("code",o).maybeSingle());if(!s.data)return null;let c=ie(s.data);return new Date(String(s.data.closes_at)).getTime()<Date.now()?{...c,status:"closed"}:c},async post(o,s){if((n(await e.from("hj_wa_jobs").select("id",{count:"exact",head:!0}).eq("e\
mployer_number",o).eq("status","open")).count??0)>=10)return"too_many";let g=n(await e.from("hj_wa_jobs").insert({employer_number:o,title:s.title,place:s.place,pay:s.pay,note:s.note}).select("code").single());return i("wajob_posted",{}),{code:String(g.data.code)}},async mine(o){let c=(n(await e.from("hj_wa_jobs").select(oe).eq("employer_number",o).eq("status","open").order("created_at",{ascending:!1}).
limit(10)).data??[]).map(ie);if(!c.length)return[];let k=n(await e.from("hj_wa_applications").select("job_id, seeker_number, status").in("job_id",c.map(x=>x.id)).order("created_at")).data??[],P=[...new Set(k.map(x=>x.seeker_number))],S=P.length?n(await e.from("hj_wa_profiles").select("wa_number, code").in("wa_number",P)):{data:[]},E=new Map((S.data??[]).map(x=>[x.wa_number,x.code]));return c.map(x=>({
...x,applicants:k.filter(N=>N.job_id===x.id).map(N=>({code:E.get(N.seeker_number)??"HJ-?",status:N.status}))}))},async close(o,s){return(n(await e.from("hj_wa_jobs").update({status:"closed"}).eq("code",s).eq("employer_number",o).eq("status","open").select("id")).data??[]).length>0},async seeker(o){let s=n(await e.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("wa_number",
o).maybeSingle());return ae(s.data)},async apply(o,s){let c=await e.from("hj_wa_applications").insert({job_id:s.id,seeker_number:o});if(c.error){if(c.error.code==="23505")return"again";throw new Error(c.error.message)}return i("wajob_applied",{}),"ok"},async shortlist(o,s,c){let g=n(await e.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("code",s).maybeSingle()),k=ae(g.data);
if(!k)return null;let P=e.from("hj_wa_applications").select(`id, status, created_at, hj_wa_jobs!inner(${oe})`).eq("seeker_number",k.number).in("status",["applied","shortlisted"]).eq("hj_wa_jobs.employer_number",o).eq("hj_wa_jobs.status","open");c&&(P=P.eq("hj_wa_jobs.code",c));let E=(n(await P.order("created_at",{ascending:!1}).limit(1)).data??[])[0];return E?(n(await e.from("hj_wa_applications").
update({status:"shortlisted",updated_at:new Date().toISOString()}).eq("id",String(E.id))),i("wajob_shortlisted",{}),{job:ie(E.hj_wa_jobs),seeker:k}):null},async share(o,s,c){let k=(n(await e.from("hj_wa_applications").select(`id, hj_wa_jobs!inner(${oe})`).eq("seeker_number",o).eq("status","shortlisted").eq("hj_wa_jobs.code",s).limit(1)).data??[])[0];return k?(n(await e.from("hj_wa_applications").update(
{status:c?"shared":"declined",updated_at:new Date().toISOString()}).eq("id",String(k.id))),i("wajob_share",{yes:c}),{job:ie(k.hj_wa_jobs)}):null},async startResume(o,s){return[{text:await de({id:"jobs-menu",from:o,text:"HEALTH JOBS",kind:"text",phoneNumberId:null},s,Oe)??""}]},async proofLinks(o){let s=[];for(let c of o.slice(-3)){let g=await e.storage.from("hj-proofs").createSignedUrl(c,600);g.data?.
signedUrl&&s.push(g.data.signedUrl)}return s}};return{bizmenu:{appBase:(r?.("APP_PUBLIC_URL")||"https://rx-fingertip.lovable.app").replace(/\/$/,""),async login(o,s){return(n(await e.rpc("wa_biz_login",{p_name:o,p_code:s})).data??[])[0]??null},async session(o){let s=n(await e.from("wa_biz_sessions").select("business_id, business_name, kind, worker_n, expires_at").eq("wa_number",o).maybeSingle()).data;
return!s||new Date(s.expires_at).getTime()<Date.now()?null:{business_id:s.business_id,business_name:s.business_name,member:s.kind==="owner"?{kind:"owner"}:{kind:"worker",n:s.worker_n}}},async setSession(o,s){n(await e.from("wa_biz_sessions").upsert({wa_number:o,business_id:s.business_id,business_name:s.business_name,kind:s.member.kind,worker_n:s.member.kind==="worker"?s.member.n:null,expires_at:new Date(
Date.now()+15*6e4).toISOString()}))},async clearSession(o){n(await e.from("wa_biz_sessions").delete().eq("wa_number",o))},async appRole(o,s){let c=n(await e.from("wa_links").select("user_id").eq("wa_number",o).maybeSingle()).data;if(!c?.user_id)return null;let g=n(await e.from("business_members").select("role").eq("business_id",s).eq("user_id",c.user_id).maybeSingle()).data;return g?.role?String(g.
role):null},async goCode(o,s){let c=n(await e.rpc("wa_go_create",{p_number:o,p_path:s})).data;return i("wa_go_link",{made:!!c,path:s}),c??null}},hj:Oe,waJobs:tt,kaJoin:$e,jobs:I,vault:U,store:a,ops:u,seva:f,shops:l,autos:_,voice:b,later:O,drivers:V,background:t,log:i,async specialDue(){let o=n(await e.rpc("special_wa_due_svc")).data??[],s=[];for(let c of o){let g=n(await e.from("whatsapp_inbox").select(
"phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({row:c,phoneNumberId:g.data?.phone_number_id??null})}return s},async driverNews(){let o=n(await e.rpc("auto_wa_driver_due_svc")).data??[],s=[];for(let c of o){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(
1).maybeSingle());s.push({news:c,phoneNumberId:g.data?.phone_number_id??null})}return s},async autoMsgs(){let o=n(await e.rpc("auto_wa_msgs_due_svc")).data??[],s=[];for(let c of o){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({...c,phoneNumberId:g.data?.phone_number_id??null})}return s},
async replyOk(o){return n(await e.rpc("wa_reply_ok",{p_number:o})).data===!0},guard:{async check(o,s){return String(n(await e.rpc("wa_guard_check",{p_number:o,p_signals:s})).data??"ok")},async held(o){return n(await e.rpc("wa_guard_held",{p_number:o})).data===!0}},async newsKeyOk(o){return n(await e.rpc("auto_wa_key_ok",{p_key:o})).data===!0},async autoNews(){let o=n(await e.rpc("auto_wa_due_svc")).
data??[],s=[];for(let c of o){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:c,phoneNumberId:g.data?.phone_number_id??null})}return s},async enqueue(o,s){let c=await e.from("whatsapp_webhook_queue").insert({event_key:o,payload:s}).select("id").single();return c.error?.code==="23505"?
"duplicate":(n(c),{id:c.data.id})},async claim(o){return n(await e.from("whatsapp_webhook_queue").update({status:"processing"}).eq("id",o).eq("status","pending").lte("available_at",new Date().toISOString()).select("id, payload, attempts").maybeSingle()).data??null},async pending(o){return(n(await e.from("whatsapp_webhook_queue").select("id").eq("status","pending").lte("available_at",new Date().toISOString()).
order("attempts").order("created_at").limit(o)).data??[]).map(c=>c.id)},async finish(o){n(await e.from("whatsapp_webhook_queue").update({status:"completed",processed_at:new Date().toISOString(),last_error:null}).eq("id",o))},async fail(o,s,c){let g=Math.min(3600,30*2**s);n(await e.from("whatsapp_webhook_queue").update({status:s>=no?"failed":"pending",attempts:s,last_error:c,available_at:new Date(Date.
now()+g*1e3).toISOString()}).eq("id",o))},async archive(o){let{messages:s,statuses:c}=Ce(o),g=(o?.entry??[]).flatMap(k=>k?.changes??[]).map(k=>k?.value??{});for(let k of g){let P=k?.metadata?.phone_number_id??null;for(let S of k?.messages??[]){if(!s.some(x=>x.id===S?.id))continue;let E=Number(S.timestamp);n(await e.from("whatsapp_inbox").upsert({wa_message_id:S.id,phone_number_id:P,from_number:S.from,
contact_name:k?.contacts?.[0]?.profile?.name??null,msg_type:S.type??null,text_body:S.text?.body??null,media_id:S.image?.id??S.document?.id??S.audio?.id??S.video?.id??null,sent_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:S},{onConflict:"wa_message_id",ignoreDuplicates:!0}))}for(let S of k?.statuses??[]){if(!c.some(N=>N.id===S?.id))continue;let E=Number(S.timestamp),x=S.errors?.[0];
n(await e.from("whatsapp_status").insert({wa_message_id:S.id,phone_number_id:P,recipient:S.recipient_id??null,status:S.status??null,error_code:x?.code??null,error_title:x?.title??null,error_message:x?.message??null,error_details:x?.error_data?.details??null,status_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:S}))}}}}}Deno.serve(e=>{let t=i=>Deno.env.get(i),r=co(t("SUPABASE_URL"),t("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:!1}});return kr(e,Sr(r,i=>{let a=globalThis.EdgeRuntime;a?.waitUntil?a.waitUntil(i):i.catch(()=>{})},t),t)});
