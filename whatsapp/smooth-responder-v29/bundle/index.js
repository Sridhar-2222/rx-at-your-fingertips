// Built by scripts/bundle-bot.mjs from whatsapp/smooth-responder-v29 — do not edit; change the source and rebuild.
import{createClient as Jo}from"npm:@supabase/supabase-js@2";var ir={patient:"patient",chemist:"chemist",distributor:"distributor",doctor:"doctor",hospital:"hospital",business:"business",search:"visitor"};function wt(e,t){if(!t||e.get("hub.mode")!=="subscribe"||!_t(e.get("hub.verify_token")??"",t))return null;let r=e.get("hub.challenge");return r&&/^[A-Za-z0-9_-]{1,200}$/.test(r)?r:null}function _t(e,t){if(e.length!==t.length)return!1;let r=0;for(let n=0;n<
e.length;n++)r|=e.charCodeAt(n)^t.charCodeAt(n);return r===0}async function ar(e,t){let r=await crypto.subtle.importKey("raw",new TextEncoder().encode(e),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=typeof t=="string"?new TextEncoder().encode(t):t,o=await crypto.subtle.sign("HMAC",r,n);return[...new Uint8Array(o)].map(a=>a.toString(16).padStart(2,"0")).join("")}async function yt(e,t,r){if(!r||!t)return!1;
let n=/^sha256=([0-9a-fA-F]{64})$/.exec(t.trim())?.[1];if(!n)return!1;let o=await ar(r,e);return _t(n.toLowerCase(),o)}function Te(e){let t=[],r=[],n=e?.entry;if(!Array.isArray(n))return{messages:t,statuses:r};for(let o of n)for(let a of Array.isArray(o?.changes)?o.changes:[]){let u=a?.value??{},m=typeof u.metadata?.phone_number_id=="string"?u.metadata.phone_number_id:null,p=Array.isArray(u.contacts)?
u.contacts:[];for(let d of Array.isArray(u.messages)?u.messages:[]){if(typeof d?.id!="string"||typeof d.from!="string"||!/^\d{6,15}$/.test(d.from))continue;let f=String(d.type??"unknown"),y=f==="text"?String(d.text?.body??""):f==="interactive"?String(d.interactive?.button_reply?.id??d.interactive?.list_reply?.id??""):f==="button"?String(d.button?.payload??""):"",_=f==="image"?d.image:f==="document"?
d.document:f==="audio"?d.audio:null,l=_&&typeof _.id=="string"&&/^[0-9A-Za-z_-]{1,100}$/.test(_.id)?{id:_.id,mime:String(_.mime_type??"").toLowerCase().split(";")[0].trim(),filename:typeof _.filename=="string"?_.filename.slice(0,120):null,...typeof _.caption=="string"&&_.caption.trim()?{caption:_.caption.slice(0,1e3)}:{}}:void 0,h=d.context?.forwarded===!0||d.context?.frequently_forwarded===!0,w=Number(
d.location?.latitude),b=Number(d.location?.longitude),$=f==="location"&&Number.isFinite(w)&&Number.isFinite(b)&&Math.abs(w)<=90&&Math.abs(b)<=180?{lat:w,lng:b}:void 0,O=p.find(R=>R?.wa_id===d.from)?.profile?.name,I=typeof O=="string"&&O.trim()?O.trim().slice(0,40):void 0;t.push({id:d.id,from:d.from,text:y.slice(0,4e3),kind:f,phoneNumberId:m,...l?{media:l}:{},...h?{forwarded:!0}:{},...$?{loc:$}:{},
...I?{name:I}:{}})}for(let d of Array.isArray(u.statuses)?u.statuses:[]){if(typeof d?.id!="string")continue;let f=Array.isArray(d.errors)?d.errors[0]:null,y=Number(d.timestamp);r.push({id:d.id,status:String(d.status??""),at:Number.isFinite(y)&&y>0?new Date(y*1e3).toISOString():null,error:f?`${f.code??""} ${f.title??""}`.trim():null})}}return{messages:t,statuses:r}}function sr(e){let t=e.trim().toLowerCase();
if(/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(t))return"stop";if(/^(start|subscribe)$/.test(t))return"start";if(/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(t))return"menu";if(t==="lang_te"||t==="తెలుగు"||t==="telugu")return"lang_te";if(t==="lang_en"||t==="english")return"lang_en";if(t==="1"||/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.
test(t))return"patient";if(t==="2"||/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(t))return"chemist";if(t==="3"||/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(t))return"distributor";if(t==="4"||/^(doctor|clinic|డాక్టర్|క్లినిక్)$/.test(t))return"doctor";if(t==="5"||/^(hospital|ఆసుపత్రి|హాస్పిటల్)$/.
test(t))return"hospital";if(t==="6"||/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(t))return"business";if(t==="7"||/^(search|find|ambulance|108|వెతకండి)$/.test(t))return"search";if(t==="hotel"||t==="హోటల్")return"hotel";if(/^(demo|డెమో|shop demo)$/.test(t))return"demo";let r=/^d\s*([1-4])$/.exec(t);if(r)return`demo_${r[1]}`;if(/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.
test(t))return"hdemo";let n=/^h\s*([1-5])$/.exec(t);return n?`hdemo_${n[1]}`:"unknown"}var bt="https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site",ht={search:"/directory",chemist:"/roles/chemist",distributor:"/roles/distributor",patient:"/roles/patient",doctor:"/roles/doctor",hospital:"/roles/hospital",business:"/business-app"},B={patient:["రోగి / కుటుంబం","Patient \
/ family"],chemist:["మెడికల్ షాప్","Medical shop"],distributor:["డిస్ట్రిబ్యూటర్","Distributor"],doctor:["డాక్టర్ / క్లినిక్","Doctor / clinic"],hospital:["ఆసుపత్రి","Hospital"],business:["ఇతర షాప్ / వ్యాపారం","Other shop / business"],search:["ఆసుపత్రి, అంబులెన్స్ వెతకడం",
"Find hospital / ambulance"]},ur={te:{demo:`🛍\uFE0F లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం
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
Menu: DEMO`}},cr={te:{hdemo:`🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం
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
Menu: HDEMO`}},dr=e=>e==="demo"||e.startsWith("demo_")||e==="hdemo"||e.startsWith("hdemo_");function _e(e,t,r){let n=t==="te",o=a=>`${r.replace(/\/$/,"")}${a}`;switch(e){case"stop":return n?"మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి.":"You will not get more messages. Send START to opt back in.";case"start":case"menu":case"\
unknown":return n?`Rx Fingertip కు స్వాగతం 🙏
మీరు ఎవరు? ఒక సంఖ్య పంపండి:
1 – ${B.patient[0]}
2 – ${B.chemist[0]}
3 – ${B.distributor[0]}
4 – ${B.doctor[0]}
5 – ${B.hospital[0]}
6 – ${B.business[0]}
7 – ${B.search[0]}
8 – 🤝 ఫింగర్\u200Cటిప్ సేవ (పని, సేవలు, అద్దె, రవాణా)
9 – 💼 ఉద్యోగాలు (ఉద్యోగం కావాలి · రెజ్యూమ్ · ఉద్యోగం ఇవ్వాలి)
🛺 ఆటో కావాలంటే AUTO అని పంపండి లేదా ఎక్కడికి వెళ్ళాలో వాయిస్ మెసేజ్ పంపండి. ముందుగా (రేపు) బుక్ చేయడానికి LATER.
📁 ఫోటో లేదా PDF పంపితే మీ ఉచిత Fingertip Vault లో దాచుకోవచ్చు (చూడడానికి MY PAPERS).
English కోసం ENGLISH. ఆపడానికి STOP.`:`Welcome to Rx Fingertip 🙏
Who are you? Reply one number:
1 – ${B.patient[1]}
2 – ${B.chemist[1]}
3 – ${B.distributor[1]}
4 – ${B.doctor[1]}
5 – ${B.hospital[1]}
6 – ${B.business[1]}
7 – ${B.search[1]}
8 – 🤝 Fingertip Seva (work, services, rent, transport)
9 – 💼 Jobs (find a job · send resume · hire)
🛺 Need an auto? Send AUTO, or a voice note saying where to go. To book for later (e.g. tomorrow), send LATER.
📁 Send a photo or PDF to keep it in your free Fingertip Vault (MY PAPERS to see them).
Send TELUGU for Telugu. Send STOP to opt out.`;case"demo":case"demo_1":case"demo_2":case"demo_3":case"demo_4":return ur[t][e];case"hdemo":case"hdemo_1":case"hdemo_2":case"hdemo_3":case"hdemo_4":case"hdemo_5":return cr[t][e];case"hotel":return(n?"Fingertip Easy Hotel యాప్ తెరవండి: ":"Open Fingertip Easy Hotel: ")+bt;case"lang_te":return _e("menu","te",r);case"lang_en":return _e(
"menu","en",r);case"search":case"patient":case"chemist":case"distributor":case"doctor":case"hospital":case"business":{let a=B[e][n?0:1];return n?`✅ ${a}
మీ యాప్ ఇక్కడ తెరవండి (ఉచితం):
${o(ht[e])}${e==="business"?`
🛍\uFE0F వాట్సాప్\u200Cలో ఉచిత షాప్ కోసం SHOP పంపండి.`:""}
మెనూ కోసం 0 పంపండి.`:`✅ ${a}
Open your app here (free):
${o(ht[e])}${e==="business"?`
🛍\uFE0F For a free shop on WhatsApp, send SHOP.`:""}
Send 0 for the menu.`}}}var lr={app_notice:{category:"UTILITY",params:["ref"]}};function $t(e,t,r,n){let o=lr[t];if(!/^\d{6,15}$/.test(e))throw new Error("bad_number");if(r.length!==o.params.length||r.some(a=>!/^[A-Za-z0-9 \-#/]{1,40}$/.test(a)))throw new Error("bad_params");return{messaging_product:"whatsapp",to:e,type:"template",template:{name:t,language:{code:n==="te"?"te":"en"},components:[{type:"\
body",parameters:r.map(a=>({type:"text",text:a}))}]}}}var Ke={dry_run:0,accepted:1,sent:2,delivered:3,read:4,failed:5};function St(e,t){return t in Ke&&(Ke[t]??0)>(Ke[e]??0)?t:e}function pr(e,t){let r=t.replace(/\s+/g," ").trim().slice(0,300);return r?e==="te"?`🎤 మీరు చెప్పింది: "${r}"`:`🎤 I heard: "${r}"`:e==="te"?"🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా ట\
ైప్ చేయండి. మెనూ కోసం 0.":"🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu."}function qe(e,t){let r=e.to??t;if(!/^\d{6,15}$/.test(r))return null;let n={messaging_product:"whatsapp",to:r};if(e.image){let o=e.image.id&&/^[0-9A-Za-z_-]{1,100}$/.test(e.image.id)?{id:e.image.id}:e.image.link&&/^https:\/\/[^\s]+$/.test(e.image.link)?
{link:e.image.link}:null;return o?{...n,type:"image",image:{...o,...e.image.caption?{caption:e.image.caption.slice(0,1e3)}:{}}}:null}if(e.document)return/^https:\/\/[^\s]+$/.test(e.document.link)?{...n,type:"document",document:{link:e.document.link,...e.document.filename?{filename:e.document.filename.slice(0,120)}:{},...e.document.caption?{caption:e.document.caption.slice(0,1e3)}:{}}}:null;if(!e.text)
return null;if(e.askLocation)return{...n,type:"interactive",interactive:{type:"location_request_message",body:{text:e.text.slice(0,1024)},action:{name:"send_location"}}};if(e.buttons?.length){let o=e.buttons.slice(0,3).filter(a=>/^[\x21-\x7e]{1,256}$/.test(a.id)&&a.title.trim());if(o.length)return{...n,type:"interactive",interactive:{type:"button",body:{text:e.text.slice(0,1024)},action:{buttons:o.
map(a=>({type:"reply",reply:{id:a.id,title:a.title.trim().slice(0,20)}}))}}}}return{...n,type:"text",text:{body:e.text.slice(0,4096),preview_url:!1}}}async function kt(e,t,r,n,o,a){let{messages:u,statuses:m}=Te(e);for(let p of m)await t.applyStatus(p);for(let p of u){if(!await t.claimEvent(p.id,p.from,p.kind))continue;let d=p;if(a&&d.kind==="audio"&&d.media){let y=await t.getContact(d.from),_=!y||
y.opted_in?await a(d).catch(()=>null):null;if(_){let l=y?.lang??"te",h=await r({messaging_product:"whatsapp",to:d.from,type:"text",text:{body:pr(l,_.say?_.heard||_.say:""),preview_url:!1}},d.phoneNumberId);if(await t.recordOutbound({to:d.from,kind:"reply",reply_to:`${d.id}#heard`,wa_message_id:h.id,status:h.status,error:h.error}),!_.say){await t.upsertContact(d.from,y?{}:{opted_in:!0,lang:l}),await t.
finishEvent(d.id,"voice_unheard",null);continue}let{media:w,...b}=d;d=_.say==="LATER"?{...b,kind:"text",text:"LATER",later:_.later??{}}:{...b,kind:"text",text:_.say.slice(0,4e3)}}}let f=sr(d.text);try{let y=await t.getContact(d.from),_=y?.lang??"te";if(f==="lang_te"&&(_="te"),f==="lang_en"&&(_="en"),f==="stop"?await t.upsertContact(d.from,{opted_in:!1,lang:_}):f==="start"||!y?await t.upsertContact(
d.from,{opted_in:!0,lang:_}):await t.upsertContact(d.from,{lang:_}),y&&!y.opted_in&&f!=="start"&&f!=="stop"){await t.finishEvent(d.id,f,null);continue}let h=!(f==="stop"||f==="start"||f==="lang_te"||f==="lang_en"||f==="hotel"||dr(f))&&o?await o(d,_):void 0,w=ir[f];if(w&&h===void 0&&await t.upsertContact(d.from,{segment:w,segment_at:new Date().toISOString()}),Array.isArray(h)){let $=0;for(let O of h){
let I=qe(O,d.from);if(!I)continue;let R=await r(I,d.phoneNumberId),J=String(I.to);await t.recordOutbound({to:J,kind:J===d.from?"reply":"alert",reply_to:$===0?d.id:`${d.id}#${$}`,wa_message_id:R.id,status:R.status,error:R.error}),$++}await t.finishEvent(d.id,f,null);continue}let b=h!==void 0?h:_e(f,_,n);if(b){let $={messaging_product:"whatsapp",to:d.from},O={...$,type:"text",text:{body:b,preview_url:!1}},
I=f==="hotel"?await r({...$,type:"interactive",interactive:{type:"cta_url",body:{text:_==="te"?"Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి.":"Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted."},action:{name:"cta_url",parameters:{display_text:"Open Hotel App",url:bt}}}},d.phoneNumberId):
await r(O,d.phoneNumberId);f==="hotel"&&I.status==="failed"&&/^4\d\d /.test(I.error??"")&&(I=await r(O,d.phoneNumberId)),await t.recordOutbound({to:d.from,kind:"reply",reply_to:d.id,wa_message_id:I.id,status:I.status,error:I.error})}await t.finishEvent(d.id,f,null)}catch(y){throw await t.finishEvent(d.id,f,String(y.message).slice(0,300)),y}}return{messages:u.length,statuses:m.length}}var Ae=["Medicine information","Bills & receipts","Warranty","Offers","Recipes","Learning","Family","Travel","Work","Home","Other"],mr=10,Ot=/https?:\/\/[^\s<>"'`]+/gi;function Ze(e){let t=[];for(let r of e.match(Ot)??[]){let n=r.replace(/[).,!?;:*_~]+$/,"");if(n.length<=2e3&&!t.includes(n)&&t.push(n),t.length===mr)break}return t}function Pt(e){if(!e)return null;let t="";try{t=new URL(e).hostname.
replace(/^www\.|^m\./,"").toLowerCase()}catch{return null}let r=[[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)(youtube\.com|youtu\.be)$/,"YouTube"],[/(^|\.)(facebook\.com|fb\.watch)$/,"Facebook"],[/(^|\.)(wa\.me|whatsapp\.com)$/,"WhatsApp"],[/(^|\.)(x\.com|twitter\.com)$/,"X"],[/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/,"Google Maps"],[/(^|\.)sharechat\.com$/,"ShareChat"],[/(^|\.)linkedin\.com$/,
"LinkedIn"],[/(^|\.)amazon\.(in|com)$/,"Amazon"],[/(^|\.)flipkart\.com$/,"Flipkart"]];for(let[n,o]of r)if(n.test(t))return o;return t.slice(0,40)||null}function xt(e,t){let r=Ze(e),n=e.replace(Ot," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim();if(r.length){let o=n.split(`
`)[0].trim().slice(0,200),a=n.length>o.length?n.slice(0,2e3):null;return r.map(u=>({kind:"link",url:u,title:o||Pt(u),note:a?`WhatsApp: ${a}`.slice(0,2e3):"WhatsApp",source:Pt(u)}))}return t&&n?[{kind:"note",url:null,title:null,note:n.slice(0,2e3),source:"WhatsApp"}]:[]}var fr=e=>Ae.map((t,r)=>`${r+1} – ${t}`).join(`
`)+M(e,`
(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)`,`
(No reply keeps it in Other.)`),Xe=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"];function gr(e){let t=e.trim(),r=t.toLowerCase(),n=/^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(t);if(n)return{t:"link",code:n[1]};let o=/^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(t);if(o&&/\d/.test(o[1]+o[2])&&
/[a-z]/i.test(o[1]+o[2]))return{t:"join",code:(o[1]+o[2]).toUpperCase()};if(/^(unlink|అన్\u200Cలింక్)$/i.test(r))return{t:"unlink"};if(/^(yes|y|ok|confirm|అవును|సరే)$/i.test(r))return{t:"yes"};if(/^(no|n|cancel|వద్దు|రద్దు)$/i.test(r))return{t:"no"};if(/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(r))return{t:"shop"};if(/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.
test(r))return{t:"help"};if(/^\d{1,2}$/.test(t))return{t:"pick",n:Number(t)};let a=/^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(t);if(a)return{t:"note",text:a[1].trim()};let u=/^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(t);return u?{t:"order",items:hr(u[1])}:{t:"other"}}function hr(e){let t=[];for(let r of e.
split(/[,;\n]+/)){let n=r.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,"").trim();if(!n)continue;let o=1,a=/^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(n),u=/^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(n);if(a&&(a[2]??a[3]??a[4])?(n=a[1].trim(),o=Number(a[2]??a[3]??a[4])):u&&(o=Number(u[1]),
n=u[2].trim()),!(!n||n.length>120||o<1||o>1e3)&&(t.push({name:n,qty:o}),t.length===20))break}return t}var M=(e,t,r)=>e==="te"?t:r;function Ve(e,t){return M(e,`ఇది యాప్\u200Cలో మాత్రమే చేయవచ్చు: ${t}`,`This is done in the app only: ${t}`)}function Ge(e,t){return M(e,`ఫోటోలు, పత్రాలు యాప్\u200Cలో చేర్చండి: ${t}\
/my-records?task=records`,`Please add photos and documents in the app: ${t}/my-records?task=records`)}function wr(e,t){return M(e,`ముందు మీ వాట్సాప్\u200Cను యాప్\u200Cతో లింక్ చేయండి: ${t}/whatsapp-link తెరిచి, చూపిన కోడ్\u200Cను LINK 123456 లా ఇక్కడ పంపండి.`,`First link this What\
sApp to your account: open ${t}/whatsapp-link and send the code shown there here, like LINK 123456.`)}function ze(e,t){let r=t?M(e,`నమస్తే ${t} 🙏`,`Hi ${t} 🙏`):M(e,"నమస్తే 🙏","Hi 🙏"),n=(_e("menu",e,"")??"").split(`
`).slice(1).join(`
`);return`${r}
${n}
`+M(e,`• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Fingertip Vault → Saved లో సేవ్
• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి`,`• Forward any link or message here – saved to Fingertip Vault → Saved
• UNLINK – remove this number's link`)}async function vt(e,t,r,n){let o=r.replace(/\/$/,""),a=e.media?{t:"other"}:gr(e.text);if(a.t==="link"){let p=await n.claimLink(e.from,a.code);if(p==="linked"){let d=await n.whoami(e.from);return M(t,`లింక్ అయింది ✅
`,`Linked ✅
`)+ze(t,d.first_name)}return p==="too_many"?M(t,"చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.","Too many wrong tries. Get a new code in the app after an hour."):M(t,"కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.",
"That code is wrong or expired. Get a new code in the app.")}if(a.t==="join"){let p=await n.shopByCode(a.code);return p?M(t,`${p} లో చేరడానికి ఈ లింక్ నొక్కి సైన్ ఇన్ చేయండి:
${o}/join/${a.code}`,`To join ${p}, tap this link and sign in:
${o}/join/${a.code}`):M(t,"ఈ షాప్ కోడ్ కనబడలేదు. షాప్\u200Cను సరైన కోడ్ అడగండి.","That shop code was not found. Ask the shop for the right code.")}let u=await n.whoami(e.from);if(!u.linked)return a.t==="order"?Ve(t,o):e.media?Ge(t,o):a.t==="shop"||a.t==="unlink"||a.t==="yes"||a.t==="note"||a.t==="other"&&(e.forwarded||Ze(e.text).
length)?wr(t,o):void 0;if(a.t==="unlink")return await n.unlink(e.from),M(t,"ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే యాప్\u200Cలో లింక్ చేయండి.","This number is no longer linked. You can link it again from the app.");if(!e.media&&(a.t==="note"||a.t==="other"&&(Ze(e.text).length>0||e.forwarded))){let p=a.
t==="note"?xt(a.text,!0):xt(e.text,!!e.forwarded);if(!p.length)return ze(t,u.first_name);let d;try{d=await n.saveItems(e.from,p)}catch(h){if(String(h.message).includes("saved_limit"))return M(t,`మీ వాల్ట్\u200Cలో 10 000 అంశాలు ఉన్నాయి. పాతవి తీసివేయండి: ${o}/vault/saved`,`Your Vault has 10 000 saved items. Remove old ones: ${o}\
/vault/saved`);throw h}let f=`${o}/vault/saved`;if(!d.ids.length)return M(t,`ఇది ఇప్పటికే మీ Fingertip Vault లో ఉంది: ${f}`,`Already in your Fingertip Vault: ${f}`);await n.setPending(e.from,{action:"item_category",ids:d.ids});let y=p.find(h=>h.kind==="note")?M(t,"నోట్","Note"):(p[0].title??p[0].url??"").slice(0,80),_=d.ids.length===1?M(t,`Fingertip Va\
ult లో సేవ్ అయింది ✅ ${y}`,`Saved to Fingertip Vault ✅ ${y}`):M(t,`${d.ids.length} లింకులు Fingertip Vault లో సేవ్ అయ్యాయి ✅`,`${d.ids.length} links saved to Fingertip Vault ✅`),l=d.duplicates?M(t,` (${d.duplicates} ఇప్పటికే ఉన్నాయి)`,` (${d.duplicates} already there)`):"";return`${_}${l}
${M(t,"విభాగం? సంఖ్య పంపండి:","Category? Reply a number:")}
${fr(t)}
${f}`}if(e.media)return Ge(t,o);let m=await n.getPending(e.from);if(a.t==="no")return m?(await n.clearPending(e.from),M(t,"రద్దు చేశాం.","Cancelled.")):M(t,"రద్దు చేయడానికి ఏమీ లేదు.","Nothing to cancel.");if(a.t==="pick"&&m?.action==="save_media")return await n.clearPending(e.from),Ge(t,o);if(a.t==="pick"&&m?.action==="item_category"){
let p=Ae[a.n-1];return p?(await n.setItemCategory(e.from,m.ids,p),await n.clearPending(e.from),M(t,`విభాగం: ${p} ✅ ${o}/vault/saved`,`Category: ${p} ✅ ${o}/vault/saved`)):M(t,`1 నుండి ${Ae.length} వరకు సంఖ్య పంపండి.`,`Reply a number from 1 to ${Ae.length}.`)}if(a.t==="pick"&&m?.action==="pick_shop"||a.t==="yes"&&m?.action==="order")return await n.
clearPending(e.from),Ve(t,o);if(a.t==="yes")return M(t,"నిర్ధారించడానికి ఏమీ లేదు.","Nothing waiting for YES.");if(a.t==="order")return Ve(t,o);if(a.t==="shop")return M(t,`మీ షాపులు యాప్\u200Cలో: ${o}/my-shops`,`Your shops are in the app: ${o}/my-shops`);if(a.t!=="pick"&&(a.t==="help"||a.t==="other"))return ze(t,u.first_name)}var j=(e,t,r)=>e==="te"?t:r,ue=(e,t)=>t==="te"?e.te:e.en,pe=(e,t,r)=>t==="a"?r==="te"?e.a_te:e.a_en:r==="te"?e.b_te:e.b_en,_r=e=>e==="a"?"b":"a";function yr(e){return/^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(e.trim())}var Tt=e=>/^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(e),br=e=>/^(busy|not free|బిజీ)$/i.test(e),$r=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.
test(e);function Sr(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>40||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}function kr(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}var jt=e=>`+${e}`;function At(e,t,r){let n=j(e,"🤝 ఫింగర్\u200Cటిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు",
"🤝 Fingertip Seva – work, services, rent, transport, supplies"),o=t?`
${j(e,"మీ కోడ్","Your code")}: ${t.code}${t.free_today?j(e," · 🟢 ఈరోజు ఫ్రీ"," · 🟢 free today"):""}`:"",a=[j(e,"1 – 🔎 ఎవరినైనా వెతకండి","1 – 🔎 Find someone"),j(e,"2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)","2 – ➕ List me (I offer / I need)")];
t&&a.push(j(e,`3 – 🟢 ఈరోజు ఫ్రీ ${t.free_today?"ఆపు":"చేయి"}`,`3 – 🟢 Free today ${t.free_today?"off":"on"}`),j(e,"4 – 👤 నా జాబితాలు","4 – 👤 My listings")),a.push(j(e,"0 – ప్రధాన మెనూ","0 – Main menu"));let u=r?"":`
${j(e,"(వాట్సాప్\u200Cలో చేరడం త్వరలో.)","(Joining on WhatsApp opens soon.)")}`;return`${n}${o}
${a.join(`
`)}${u}`}function Ee(e,t,r){return`${r==="find"?j(e,"ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:","What are you looking for? Reply a number:"):j(e,"దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:","Where do you want to be listed? Reply a number:")}
${t.map((o,a)=>`${a+1} – ${o.icon} ${ue(o,e)}`).join(`
`)}
${j(e,"0 – ప్రధాన మెనూ","0 – Main menu")}`}function Et(e,t){return`${t.icon} ${ue(t,e)} – ${j(e,"మీరు ఎవరు?","Which are you?")}
1 – ${pe(t,"a",e)}
2 – ${pe(t,"b",e)}`}function Qe(e,t,r){let n=r==="list"?`
${j(e,"లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).","Or type a name if it is not in the list (e.g. Wedding cook).")}`:"";return`${t.icon} ${ue(t,e)} – ${j(e,"సంఖ్య పంపండి:","reply a number:")}
${t.items.map((o,a)=>`${a+1} – ${o.icon} ${ue(o,e)}`).join(`
`)}${n}`}var It=e=>j(e,"1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ","1 – Find again · 2 – List me · 0 – Menu");function Pr(e,t,r,n,o,a){let u=`${r.icon} ${ue(r,e)} – ${pe(t,n,e)}`;if(!o.length)return`${u}
${j(e,"ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్\u200Cకు SEVA పంపమని చెప్పండి.","Nobody yet. Tell people you know to send SEVA to this number.")}
${It(e)}`;let m=o.map((d,f)=>`${f+1}. ${d.free_today?"🟢 ":""}${d.name}${d.area?` · ${d.area}`:""} · ${d.code}${d.phone?`
   📞 ${d.phone}`:""}`),p=o.some(d=>d.free_today)?`
${j(e,"🟢 = ఈరోజు ఫ్రీ","🟢 = free today")}`:"";return`${u}
${m.join(`
`)}${p}
${j(e,"అందరినీ చూడండి","See everyone")}: ${a}/seva
${It(e)}`}async function Lt(e,t,r,n){if(e.media)return;let o=e.text.trim(),a=r.replace(/\/$/,""),{seva:u,other:m}=await n.state(e.from),p=async()=>(await n.setState(e.from,{step:"home"}),At(t,n.ready?await n.me(e.from):null,n.ready)),d=()=>j(t,`వాట్సాప్\u200Cలో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${a}/seva`,`Joining on W\
hatsApp opens soon. For now join here: ${a}/seva`);if(yr(o)||o==="8"&&!u&&!m)return p();if(n.ready&&(Tt(o)||br(o)))return y(Tt(o));if(!u)return;if($r(o)||e.forwarded||/https?:\/\//i.test(o)){await n.clearState(e.from);return}let f=/^\d{1,2}$/.test(o)?Number(o):null;async function y(l){if(!await n.me(e.from))return j(t,"ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.",
"Join first: send SEVA and choose 2.");try{await n.freeToday(e.from,l)}catch(w){if(String(w.message).includes("no_listing"))return j(t,"ముందు ఒక జాబితాలో చేరండి (2).","List yourself for something first (2).");throw w}return await n.setState(e.from,{step:"home"}),l?j(t,"🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.",
"🟢 You show as free today until midnight. People searching see you first."):j(t,"సరే, ఈరోజు ఫ్రీ ఆపాం.","OK, free today is off.")}async function _(){return n.ready?await n.me(e.from)?(await n.setState(e.from,{step:"kind",mode:"list"}),Ee(t,await n.catalog(),"list")):(await n.setState(e.from,{step:"name"}),j(t,`చేరడం ఉచితం ✅
మీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).
మీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.`,`Joining is free ✅
Send your name (everyone will see it).
People who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.`)):d()}switch(u.step){case"home":{if(f===null){await n.clearState(e.from);return}if(f===1)return await n.setState(e.from,{step:"kind",mode:"find"}),Ee(t,await n.catalog(),"find");if(f===2)return _();if(f===3&&n.ready){let l=await n.me(e.from);if(l)return y(!l.free_today)}if(f===4&&n.ready){let l=await n.
me(e.from);if(l){let h=await n.myListings(e.from),w=await n.catalog();if(!h.length)return j(t,`మీ కోడ్ ${l.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`,`Your code ${l.code}. You are not listed anywhere yet. Send 2.`);let b=$=>{let O=w.find(R=>R.id===$.kind),I=O?.items.find(R=>R.id===$.item);return O?`${I?.icon??O.icon} ${I?ue(I,t):$.item} \
– ${pe(O,$.side,t)}`:$.item};return await n.setState(e.from,{step:"mine",tags:h.map($=>`${$.kind}:${$.item}:${$.side}`)}),`👤 ${l.name}${l.area?` · ${l.area}`:""} · ${l.code}
${h.map(($,O)=>`${O+1}. ${b($)}`).join(`
`)}
${j(t,"తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to remove that listing. 0 – Menu")}`}}return p()}case"kind":{let l=await n.catalog(),h=f?l[f-1]:void 0;return h?(await n.setState(e.from,{step:"side",mode:u.mode,kind:h.id}),Et(t,h)):Ee(t,l,u.mode)}case"side":{let l=(await n.catalog()).find(w=>w.id===u.kind);if(!l)return p();
if(f!==1&&f!==2)return Et(t,l);let h=f===1?"a":"b";return await n.setState(e.from,{step:"item",mode:u.mode,kind:l.id,side:h}),Qe(t,l,u.mode)}case"item":{let l=(await n.catalog()).find($=>$.id===u.kind);if(!l)return p();let h=f?l.items[f-1]:void 0;if(u.mode==="find"){if(!h)return Qe(t,l,"find");let $=_r(u.side);return await n.setState(e.from,{step:"home"}),Pr(t,l,h,$,await n.people(l.id,h.id,$),a)}
let w=h?`${h.icon} ${ue(h,t)}`:"";try{if(h)await n.list(e.from,l.id,h.id,u.side,!0);else{if(f!==null||o.length<2)return Qe(t,l,"list");await n.addItem(e.from,l.id,o,u.side),w=`✍\uFE0F ${o.replace(/\s+/g," ").slice(0,40)}`}}catch($){let O=String($.message);if(O.includes("not_allowed"))return j(t,"ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.",
"That can't be listed on Seva (no medicines here). Send another name.");if(O.includes("bad_label"))return j(t,"పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.","The name must be 2 to 40 letters.");if(O.includes("too_many"))return await n.setState(e.from,{step:"home"}),j(t,"మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.",
"You have the most listings allowed. Send 4 and remove old ones.");throw $}await n.setState(e.from,{step:"home"});let b=await n.me(e.from);return j(t,`✅ చేర్చాం: ${w} – ${pe(l,u.side,t)}
మీ కోడ్ ${b?.code??""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.
1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,`✅ Listed: ${w} – ${pe(l,u.side,t)}
Your code ${b?.code??""}. People who search see your WhatsApp number.
1 – Find · 2 – List more · 3 – Free today · 0 – Menu`)}case"name":{let l=Sr(o);return l?(await n.setState(e.from,{step:"area",name:l}),j(t,`ధన్యవాదాలు ${l} 🙏
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`,`Thanks ${l} 🙏
Send your area / village (e.g. Kothirampur).`)):j(t,"పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a name of 2 to 40 letters. 0 to stop.")}case"area":{let l=kr(o);if(!l)return j(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).","Send your area name (2 to 60 letters).");let h;try{h=
await n.join(e.from,u.name,l)}catch(w){if(String(w.message).includes("busy"))return j(t,"ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.","Many people are joining right now. Send it again in a minute.");throw w}return await n.setState(e.from,{step:"kind",mode:"list"}),j(t,`🎉 మీ సే\
వ కోడ్: ${h}
ఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.
`,`🎉 Your Seva code: ${h}
Now list what you offer or need.
`)+Ee(t,await n.catalog(),"list")}case"mine":{let l=f?u.tags[f-1]:void 0;if(!l)return j(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a number to remove, or 0.");let[h,w,b]=l.split(":");return await n.list(e.from,h,w,b,!1),await n.setState(e.from,{step:"home"}),j(t,`తీసివేశాం ✅
`,`Removed ✅
`)+At(t,await n.me(e.from),n.ready)}}}var v=(e,t,r)=>e==="te"?t:r,A=(e,t)=>({en:e,te:t}),$e=[{kind:"sarees",icon:"🥻",name:A("Sarees","చీరలు"),sections:[A("Silk","పట్టు"),A("Cotton","కాటన్"),A("Bridal","పెళ్లి"),A("Party wear","పార్టీ వేర్"),A("Kids","పిల్లలు")],welcome:A("Pick a section to see our sarees.","చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.")},
{kind:"kirana",icon:"🛒",name:A("Kirana","కిరాణా"),sections:[A("Rice & atta","బియ్యం, పిండి"),A("Oil","నూనె"),A("Pulses","పప్పులు"),A("Snacks","స్నాక్స్"),A("Household","ఇంటి సామాన్లు")],welcome:A("Daily needs at fair prices.","రోజువారీ సామాన్లు, సరైన ధరలు.")},
{kind:"furniture",icon:"🪑",name:A("Furniture","ఫర్నిచర్"),sections:[A("Beds","మంచాలు"),A("Sofas","సోఫాలు"),A("Tables","టేబుళ్లు"),A("Chairs","కుర్చీలు"),A("Cupboards","బీరువాలు")],welcome:A("Furniture for every home.","ప్రతి ఇంటికి ఫర్నిచర్.")},{kind:"hotel",icon:"🏨",
name:A("Hotel","హోటల్"),sections:[A("Rooms","గదులు"),A("Menu","మెనూ")],welcome:A("Rooms and food, book in one tap.","గదులు, భోజనం — ఒక్క తాకుతో.")},{kind:"tailor",icon:"✂\uFE0F",name:A("Tailor","టైలర్"),sections:[A("Blouses","బ్లౌజులు"),A("Dresses","డ్రెస్\u200Cలు"),A("Alterations","ఆల్టరేషన\
్లు")],welcome:A("Stitching with care.","జాగ్రత్తగా కుట్టు.")},{kind:"matching",icon:"🧵",name:A("Matching centre","మ్యాచింగ్ సెంటర్"),sections:[A("Blouse pieces","బ్లౌజ్ పీసులు"),A("Falls","ఫాల్స్"),A("Linings","లైనింగ్స్"),A("Sarees","చీరలు"),A("Laces & borders","\
లేసులు, బార్డర్లు")],welcome:A("Find the perfect match for your saree.","మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.")},{kind:"other",icon:"🏪",name:A("Other shop","ఇతర షాప్"),sections:[A("Products","వస్తువులు"),A("Services","సేవలు")],welcome:A("Welcome to our shop.","మా షాప్\u200C\
కు స్వాగతం.")}],rt=e=>$e.find(t=>t.kind===e)??$e[$e.length-1],xr=/(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i,et=e=>xr.test(e),Or=new Set(["MENU","HELLO","HEY","STOP","START","SEVA","JOIN","DEMO","HDEM\
O","HOTEL","SHOP","MYSHOP","SAVE","LINK","ORDER","UNLINK","YES","ENGLISH","TELUGU","HELP","MORE","SUBSCRIBE","UNSUBSCRIBE","NAMASTE","SEARCH","FIND","AMBULANCE","PATIENT","FAMILY","CHEMIST","PHARMACY","DOCTOR","CLINIC","HOSPITAL","BUSINESS","KIRANA","STORE","DISTRIBUTOR","WHOLESALE","FREE","BUSY","CANCEL","BACK","DONE","JOBS","JOB","VAULT","TEST","PAGES"]),be=e=>e.toUpperCase().replace(/[^A-Z0-9]/g,
"").slice(0,12),Ne=e=>/^[A-Z0-9]{3,12}$/.test(e)&&!/^\d+$/.test(e)&&!Or.has(e),tt=e=>Ne(e.trim().toUpperCase())&&/^[A-Za-z0-9]+$/.test(e.trim());function vr(e){let t=be(e.split(/\s+/).find(n=>be(n).length>=3&&!/^(SRI|SHRI|THE|NEW)$/i.test(be(n)))??"");if(Ne(t))return t;let r=be(e);return Ne(r)?r:""}var Tr=e=>/^(shop|my ?shop|నా షాప్|షాప్|🛍\uFE0F?)$/i.test(e.trim()),Ar=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.
test(e),Er=e=>/^(m|more|ఇంకా|మరిన్ని)$/i.test(e);function Ie(e,t){let r=e.replace(/\s+/g," ").trim();return r.length<2||r.length>t||/^\d+$/.test(r)||/https?:\/\//i.test(r)?null:r}function Nt(e){let t=e.replace(/₹\s*/g," ₹").replace(/\s+/g," ").trim(),r=/₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(
t),n=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)],o=r?r[1]??r[2]??"":n.length?n[n.length-1][0]:"",a=t;if(r)a=a.replace(r[0]," ");else if(o){let p=a.lastIndexOf(o);a=a.slice(0,p)+" "+a.slice(p+o.length)}a=a.replace(/\b(rs\.?|rupees?|price)\b/gi," ").replace(/(రూపాయలు|రూపాయి|ధర)/g," ").replace(/₹/g," ").replace(/\s+/g," ").trim().slice(0,80);let u=o.replace(/,/g,""),m=/^\d{1,9}(\.\d{1,2})?$/.
test(u)?Math.round(Number(u)*100):null;return{name:a,price:m}}function Dt(e,t){let r=rt(e),n=t.toLowerCase();return(r.sections.find(a=>new RegExp(`\\b${a.en.toLowerCase().replace(/[^a-z ]/g,"").split(" ")[0]}`).test(n)||t.includes(a.te))??r.sections[0]).en}var Ir=[["colour",A("Colour","రంగు")],["fabric",A("Fabric","బట్ట")],["size",A("Size","సైజు")],["brand",A("Brand","బ్రాం\
డ్")]],Rt=A("Made with Fingertip · BharoSearch","Fingertip · భరోసెర్చ్ తో తయారైంది");function Jt(e,t){let r=e.name_te?.trim();return!r||r===e.name.trim()?r||e.name:t==="te"?`${r} (${e.name})`:`${e.name} (${r})`}function jr(e,t,r){let n=t.price_paise!=null?` · ${Le(t.price_paise)}${t.unit?.trim()?` / ${t.unit.trim()}`:""}`:"",o=Ir.map(([a,u])=>{let m=String(
t[a]??"").trim();return m?`${r==="te"?u.te:u.en}: ${m}`:""}).filter(Boolean);return t.note?.trim()&&o.push(t.note.trim()),(`${e}. ${Jt(t,r)}${n}`+(o.length?`
${o.join(" · ")}`:"")).slice(0,1e3)}var Le=e=>e==null?"":"₹"+(e/100).toLocaleString("en-IN",{maximumFractionDigits:2}),Lr=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function je(e){let t=new Date(new Date(e).getTime()+198e5);return`${t.getUTCDate()} ${Lr[t.getUTCMonth()]}`}var Nr=864e5;function Dr(e,t=Date.now()){return e.filter(r=>r.active&&r.wa_media_expires&&new Date(
r.wa_media_expires).getTime()-t<5*Nr)}function Rr(e,t,r){let n=r?`
${v(e,`⚠\uFE0F ${r} ఫోటోల సమయం అయిపోతోంది — 2 పంపి చూడండి, మళ్ళీ పంపండి.`,`⚠\uFE0F ${r} photo(s) end soon — send 2 to see them, then send them again.`)}`:"",o=t.active?"":`
${v(e,"⛔ మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది.","⛔ Your shop is switched off right now.")}`;return`🛍\uFE0F ${t.name} · ${t.word}${o}${n}
${v(e,`1 – 📥 కస్టమర్ అభ్యర్థనలు
2 – 🧾 నా వస్తువులు
3 – 🔗 నా షాప్ లింక్
➕ కొత్త వస్తువు: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800)
0 – మెనూ`,`1 – 📥 Customer requests
2 – 🧾 My products
3 – 🔗 My shop link
➕ New product: send a photo with name and price (e.g. Pochampally silk 4800)
0 – Menu`)}`}var Mt=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`;function Ct(e,t,r,n){return v(e,`🔗 కస్టమర్లు ఈ నంబర్\u200Cకు ${t} పంపితే మీ షాప్ చూస్తారు.
ఈ లింక్ పంచండి: ${Mt(r,t)}
షాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${n}/shop/${t}`,`🔗 Customers send ${t} to this number to see your shop.
Share this link: ${Mt(r,t)}
Shop page (QR poster there): ${n}/shop/${t}`)+`
— ${e==="te"?Rt.te:Rt.en}`}function Ht(e){return`${v(e,"మీ షాప్ రకం? సంఖ్య పంపండి:","What kind of shop? Reply a number:")}
${$e.map((t,r)=>`${r+1} – ${t.icon} ${e==="te"?t.name.te:t.name.en}`).join(`
`)}`}function nt(e,t){let r=t?v(e,`1 – ${t} వాడండి
`,`1 – Use ${t}
`):"";return v(e,`కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.
${r}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,`Customers send one word to see your shop.
${r}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`)}var ye=e=>v(e,"ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్\u200Cలో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.","This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");async function Bt(e,t,r,n){
let o=r.replace(/\/$/,"");if(e.media){if(!/^image\/(jpeg|png)$/.test(e.media.mime))return;let l=await n.me(e.from);if(!l)return;if(!l.active)return v(t,"మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది. వస్తువులు చేర్చలేము.","Your shop is switched off, so products can't be added.");let h=(e.media.caption??"").trim();if(et(h))return ye(t);
let w=await n.keepPhoto(e.media.id,e.media.mime,e.phoneNumberId);if(w==="too_big")return v(t,"ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The photo is over 5 MB. Send a smaller photo.");if(w==="bad_type")return v(t,"JPG లేదా PNG ఫోటో మాత్రమే.","Only JPG or PNG photos.");if(w==="not_configured")return v(t,"ఫో\
టోలు చేర్చడం త్వరలో. ఇప్పటికి యాప్\u200Cలో చేర్చండి: ","Adding photos on WhatsApp opens soon. For now add them in the app: ")+`${o}/shop/${l.word}`;if(w.check==="medicine")return ye(t);let{name:b,price:$}=Nt(h);return Ie(b,80)?f(l,w.media_id,w.expires,w.check,b,$,Dt(l.kind,h)):(await n.setState(e.from,{step:"caption",media_id:w.
media_id,expires:w.expires,check:w.check}),v(t,"ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).","Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800)."))}let a=e.text.trim();if(Tr(a)){let l=await n.me(e.from);return l?d(l):(await n.setState(e.from,{step:"name"}),
v(t,`🛍\uFE0F మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅
మీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.`,`🛍\uFE0F Let's make your free WhatsApp shop ✅
Send your shop name (e.g. Lakshmi Silks). Send 0 to stop.`))}let{shop:u,other:m}=await n.state(e.from);if(!u){if(m||!tt(a))return;let l=await n.shopByWord(a);return l?y(l):void 0}if(Ar(a)||e.forwarded||/https?:\/\//i.test(a)){await n.clearState(e.from);return}let p=/^\d{1,3}$/.test(a)?Number(a):null;async function d(l){return await n.setState(e.from,{step:"owner"}),Rr(t,l,Dr(await n.myProducts(e.from)).
length)}async function f(l,h,w,b,$,O,I){if(et($))return await n.clearState(e.from),ye(t);if(b==="unsure")return await n.setState(e.from,{step:"confirm",media_id:h,expires:w,name:$,price:O,section:I}),v(t,`"${$}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?
1 – కాదు, చేర్చండి
2 – అవును, చేర్చవద్దు`,`"${$}" — is this a medicine or health product?
1 – No, add it
2 – Yes, don't add it`);try{await n.addProduct(e.from,I,$,O,h,w)}catch(J){let U=String(J.message);if(await n.clearState(e.from),U.includes("medicine_not_allowed"))return ye(t);if(U.includes("too_many_products"))return v(t,"300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.","Your shop has 300 products. Rem\
ove old ones: MYSHOP → 2.");if(U.includes("no_shop"))return v(t,"మీ షాప్ ఆఫ్\u200Cలో ఉంది.","Your shop is switched off.");throw J}await n.setState(e.from,{step:"owner"});let R=rt(l.kind).sections.find(J=>J.en===I);return v(t,`✅ చేర్చాం: ${$}${O!=null?` ${Le(O)}`:""} (${R?.te??I})
${je(w)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.
ఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,`✅ Added: ${$}${O!=null?` ${Le(O)}`:""} (${I})
Shown until ${je(w)} — send it again before then.
Send another photo, or MYSHOP.`)}async function y(l){let h=(await n.sections(l.id)).map(O=>O.section),w=rt(l.kind),b=`${w.icon} ${Jt(l,t)}${l.area?` · ${l.area}`:""}${l.about?.trim()?`
${l.about.trim()}`:""}`;if(!h.length)return await n.clearState(e.from),`${b}
${v(t,"ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.","No products yet. Please check again soon.")}`;if(h.length===1)return _(l.id,l.word,h,h[0],0,[],b);await n.setState(e.from,{step:"browse",shop:l.id,word:l.word,sections:h});let $=O=>{let I=w.sections.find(R=>R.en===O);return t==="te"&&I?I.te:O};return`${b}
${t==="te"?w.welcome.te:w.welcome.en}
${v(t,"సంఖ్య పంపండి:","Reply a number:")}
${h.map((O,I)=>`${I+1} – ${$(O)}`).join(`
`)}
${v(t,"0 – మెనూ","0 – Menu")}`}async function _(l,h,w,b,$,O,I){let R=await n.products(l,b,$);if(!R.length)return $?v(t,`ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${h} – విభాగాలు.`,`That's all. Reply the number you want, or ${h} for sections.`):v(t,"ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.","N\
othing in this section right now.");let J=[...O,...R.map(q=>q.id)];await n.setState(e.from,{step:"items",shop:l,word:h,sections:w,section:b,offset:$+R.length,ids:J});let U=I?[{text:I}]:[];return R.forEach((q,le)=>{let ee=jr(O.length+le+1,q,t);q.wa_media_id?U.push({image:{id:q.wa_media_id,caption:ee}}):q.photo_path?U.push({image:{link:n.photoUrl(q.photo_path),caption:ee}}):U.push({text:ee})}),U.push(
{text:v(t,`కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${O.length+1}).${R.length===5?`
M – ఇంకా చూడండి`:""}${w.length>1?`
${h} – విభాగాలు`:""}
0 – మెనూ`,`Want one? Reply its number (e.g. ${O.length+1}).${R.length===5?`
M – see more`:""}${w.length>1?`
${h} – sections`:""}
0 – Menu`)}),U}switch(u.step){case"name":{let l=Ie(a,60);return l?(await n.setState(e.from,{step:"area",name:l}),v(t,`${l} ✅
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`,`${l} ✅
Send your area / town (e.g. Karimnagar).`)):v(t,"షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a shop name of 2 to 60 letters. 0 to stop.")}case"area":{let l=Ie(a,60);return l?(await n.setState(e.from,{step:"kind",name:u.name,area:l}),Ht(t)):v(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).",
"Send your area name (2 to 60 letters).")}case"kind":{let l=p?$e[p-1]:void 0;if(!l)return Ht(t);let h=vr(u.name);return await n.setState(e.from,{step:"word",name:u.name,area:u.area,kind:l.kind,suggest:h}),nt(t,h)}case"word":{let l=p===1&&u.suggest?u.suggest:be(a);if(!Ne(l)||p!==null&&p!==1)return nt(t,u.suggest);let h;try{h=await n.create(e.from,u.name,u.area,u.kind,l)}catch(w){let b=String(w.message);
if(b.includes("word_taken"))return v(t,`${l} ఇప్పటికే వేరే షాప్\u200Cది. వేరే పదం టైప్ చేయండి.`,`${l} is already another shop's word. Type another word.`);if(b.includes("word_reserved")||b.includes("bad_word"))return nt(t,"");if(b.includes("already_owner")){let $=await n.me(e.from);if($)return d($)}throw w}return await n.setState(e.
from,{step:"owner"}),v(t,`🎉 మీ షాప్ ${h} సిద్ధం!
`,`🎉 Your shop ${h} is ready!
`)+Ct(t,h,n.botNumber,o)+`
`+v(t,`➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).
MYSHOP – మీ మెనూ`,`➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).
MYSHOP – your menu`)}case"owner":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(p===1){let h=await n.myRequests(e.from);return h.length?`📥 ${v(t,"కస్టమర్ అభ్యర్థనలు","Customer requests")}
${h.map((w,b)=>{let $=w.customer_wa?`+${w.customer_wa}`:w.phone??v(t,"యాప్ కస్టమర్","app customer");return`${b+1}. ${w.product??"—"} · ${$} · ${je(w.created_at)}${w.customer_wa?`
   💬 https://wa.me/${w.customer_wa}`:""}`}).join(`
`)}
${v(t,"అన్నీ యాప్\u200Cలో","All in the app")}: ${o}/shop/${l.word}?tab=edit
0 – ${v(t,"మెనూ","Menu")}`:v(t,"ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).","No requests yet. Share your shop link (3).")}if(p===2){let h=(await n.myProducts(e.from)).filter(b=>b.active).slice(0,20);if(!h.length)return v(t,"ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.",
"No products yet. Send a photo with name and price.");await n.setState(e.from,{step:"remove",ids:h.map(b=>b.id)});let w=Date.now();return`🧾 ${v(t,"నా వస్తువులు","My products")}
${h.map((b,$)=>{let O=b.wa_media_expires?new Date(b.wa_media_expires).getTime():null,I=O==null?"":O<=w?v(t," · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి"," · ⛔ photo ended – send again"):` · ${v(t,"వరకు","until")} ${je(b.wa_media_expires)}`;return`${$+1}. ${b.name}${b.price_paise!=null?` ${Le(b.price_paise)}`:""}${I}`}).join(`
`)}
${v(t,"షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to take it off the shop. 0 – Menu")}`}return p===3?Ct(t,l.word,n.botNumber,o):d(l)}case"remove":{let l=p?u.ids[p-1]:void 0;if(!l)return v(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a numbe\
r to remove, or 0.");await n.hide(e.from,l);let h=await n.me(e.from);return v(t,`తీసివేశాం ✅
`,`Taken off ✅
`)+(h?await d(h):"")}case"caption":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(et(a))return await n.clearState(e.from),ye(t);let{name:h,price:w}=Nt(a);return Ie(h,80)?f(l,u.media_id,u.expires,u.check,h,w,Dt(l.kind,a)):v(t,"పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.","Send the name and \
price (e.g. Pochampally silk 4800). 0 to stop.")}case"confirm":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}return p===2?(await n.setState(e.from,{step:"owner"}),v(t,"సరే, చేర్చలేదు.","OK, not added.")):p!==1?v(t,"1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు","1 – No, add it · 2 – Yes, don't add \
it"):f(l,u.media_id,u.expires,"ok",u.name,u.price,u.section)}case"browse":{let l=p?u.sections[p-1]:void 0;if(l)return _(u.shop,u.word,u.sections,l,0,[]);if(tt(a)){let h=await n.shopByWord(a);if(h)return y(h)}return v(t,"విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.","Reply a section number, or 0 for the menu.")}case"items":{if(Er(a))return _(u.shop,u.word,
u.sections,u.section,u.offset,u.ids);let l=/^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(a),h=l?u.ids[Number(l[1])-1]:void 0;if(h){let w;try{w=await n.request(e.from,h)}catch($){let O=String($.message);if(O.includes("too_many_requests"))return v(t,"మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.",
"You have many open requests. Please wait for the shop to call.");if(O.includes("not_found"))return v(t,"ఈ వస్తువు ఇప్పుడు లేదు.","This product is no longer available.");throw $}let b=[{text:v(t,`✅ ${w.shop_name} కు పంపాం: ${w.product}
వారు ఈ నంబర్\u200Cకు కాల్ / మెసేజ్ చేస్తారు.
ఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,`✅ Sent to ${w.shop_name}: ${w.product}
They will call or message this number.
Want another? Reply its number. 0 – Menu`)}];return w.owner_wa&&w.owner_wa!==e.from&&b.push({to:w.owner_wa,text:`🛍\uFE0F ${v(t,"కొత్త అభ్యర్థన","New request")} – ${w.product}
${v(t,"కస్టమర్","Customer")}: +${e.from}
💬 https://wa.me/${e.from}
MYSHOP → 1`}),b}if(tt(a)){let w=await n.shopByWord(a);if(w)return y(w)}return v(t,"కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.","Reply the number you want, M for more, or 0 for the menu.")}}}var Z={KOTHIRAMPUR:{te:"కోతిరాంపూర్",en:"Kothirampur",say:["కోతిరాంపూర్","కొత్తిరాంపూర్","కొత్తరాంపూర్","kothirampur","kotirampur"]},ALGUNUR:{te:"అలుగునూరు",en:"Algunur",say:["అలుగునూరు","అలుగునూర్","అల్గునూర్","algunur","alugunur"]},
BUS_STAND:{te:"కరీంనగర్ బస్ స్టాండ్",en:"Karimnagar Bus Stand",say:["బస్ స్టాండ్","బస్టాండ్","బస్సు స్టాండ్","బస్ స్టేషన్","bus stand","busstand","bus station"]},CIVIL_HOSPITAL:{te:"సివిల్ హాస్పిటల్",en:"Civil Hospital",say:["సివిల్ హాస్పిటల్",
"సివిల్ ఆసుపత్రి","ప్రభుత్వ ఆసుపత్రి","పెద్దాసుపత్రి","civil hospital","government hospital","govt hospital"]},KAMAN:{te:"కమాన్",en:"Kaman",say:["కమాన్","కమాను","kaman","kamaan"]},HUSNABAD:{te:"హుస్నాబాద్",en:"Husnabad",say:["హుస్నాబాద్","హుస్న\
ాబాదు","husnabad"]}},Ce=Object.keys(Z),De=Ce,Re=e=>(e||"").normalize("NFC").toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[^\p{L}\p{M}\p{N}]+/gu,"");function re(e){let t=Re(e);if(!t)return null;let r=null;for(let[n,o]of Object.entries(Z))for(let a of o.say){let u=t.lastIndexOf(Re(a));u>=0&&(!r||u>r.pos)&&(r={key:n,pos:u})}return r?.key??null}var Mr=e=>/^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.
test(e.trim()),Cr=e=>e.length<=80&&/(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(e),Me=e=>{let t=Re(e);return t.length<=30&&["రద్దు","క్యాన్సిల్","cancel","raddu"].some(r=>t.startsWith(Re(r)))},ke=(e,t,r)=>e==="te"?t:r,Ut=(e,t)=>{let r=t?Z[t]:null;return r?ke(e,r.te,r.en):ke(e,"మీరు చెప్పిన చోటు","your place")};function Se(e,t=!1){let r=De.
map((n,o)=>`${o+1} – ${Z[n].te} · ${Z[n].en}`).join(`
`);return ke(e,`${t?"క్షమించండి, వినిపించలేదు. ":""}🛺 ఎక్కడికి వెళ్ళాలి? ఒక సంఖ్య పంపండి, లేదా చోటు పేరు టైప్ చేయండి / వాయిస్ మెసేజ్ పంపండి:
${r}
రద్దు చేయడానికి "రద్దు".`,`${t?"Sorry, we could not hear that. ":""}🛺 Where do you want to go? Reply a number, or type the place / send a voice note:
${r}
Send CANCEL to stop.`)}var Kt=(e,t)=>{let r=De.map((n,o)=>`${o+1} – ${Z[n].te} · ${Z[n].en}`).join(`
`);return{askLocation:!0,text:ke(e,`🛺 ${Ut("te",t)} కి ఆటో వెతుకుతాం.
📍 మీరు ఇప్పుడు ఎక్కడ ఉన్నారు? సంఖ్య పంపండి:
${r}
లేదా క్రింద "Send location" నొక్కండి (సరిగ్గా అదే చోటుకు ఆటో వస్తుంది).
ℹ\uFE0F ఆటో దొరికితే మీ నంబర్ ఆ డ్రైవర్\u200Cకి మాత్రమే ఇస్తాం.`,`🛺 We'll find an auto to ${Ut("en",t)}.
📍 Where are you now? Reply a number:
${r}
Or tap "Send location" below (the auto comes to that exact spot).
ℹ\uFE0F Your number goes only to the driver who accepts.`)}},G=(e,t,r)=>[{text:ke(e,t,r)}],qt=[["నేను కింద / బయట ఉన్నాను","I'm downstairs / outside"],["5 నిమిషాల్లో వస్తాను","Coming in 5 minutes"],["మీరు ఎక్కడ ఉన్నారు?","Where are you?"],["గేట్ దగ్గర ఉన్నాను","I'm at\
 the gate"],["దయచేసి కాల్ చేయండి","Please call me"]],Hr=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking)$/i,Jr=e=>/^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(e.trim()),
Ft="https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";async function Vt(e,t,r){let n=e.from,o=e.text.trim();if(e.kind==="location"&&e.loc){let m=await r.awaiting(n);if(!m){let p=await r.open(n);return p?.status==="SEARCHING"?G(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.",
"Still looking for your auto, please wait a few seconds."):p?.status==="CONFIRMED"?G(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):[{text:Se(t)}]}return m.destination_name?Wt(t,r,await r.search(m.id,e.loc.lat,e.loc.lng)):[{text:Se(
t)}]}if(e.kind==="audio"&&e.media){let m=await r.hear(e.media.id,e.phoneNumberId);return m===null?G(t,"🛺 ఆటో కోసం AUTO అని టైప్ చేయండి, తర్వాత చోటు సంఖ్య పంపండి.","🛺 For an auto, type AUTO, then reply with the place number."):Me(m)?Yt(n,t,r):ot(n,t,r,m,re(m),!0)}if(!o)return;let a=Jr(o);if(a){let m=await r.register(
n,a[2]?.trim()||e.name||null);if(!m.ok)return G(t,"ఈ నంబర్\u200Cతో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).","This number can't be registered (an Indian mobile number is needed).");let p=n.replace(/^91/,"");return G(t,`✅ ${m.new?"నమోదు అయింది":"మీ కోడ్"}! Fingertip ఆటో యాప్\u200Cలో ప్రయాణికు\
డిగా చేరండి:
1. యాప్: ${Ft}
2. "🧍 ప్రయాణికుడు" ఎంచుకోండి
3. ఫోన్: *${p}* · కోడ్: *${m.code}*
(వాట్సాప్\u200Cలో బుక్ చేయడానికి యాప్ అవసరం లేదు: AUTO పంపండి.)`,`✅ ${m.new?"Registered":"Your code"}! Join the Fingertip Auto app as a passenger:
1. App: ${Ft}
2. Choose "🧍 Passenger"
3. Phone: *${p}* · Code: *${m.code}*
(No app needed to book on WhatsApp: send AUTO.)`)}if(Mr(o)){let m=await r.open(n);return m?.status==="CONFIRMED"?G(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):m?.status==="SEARCHING"?G(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన\
్లు ఆగండి.","Still looking for your auto, please wait a few seconds."):(await r.book(n,null,null),[{text:Se(t)}])}let u=await r.awaiting(n);if(Me(o))return u||await r.open(n)?Yt(n,t,r):void 0;if(!u&&!Hr.test(o)&&o.length<=200&&!(/^\d+$/.test(o)&&!/^[1-5]$/.test(o))&&(await r.open(n))?.status==="CONFIRMED"){let p=/^[1-5]$/.test(o)?qt[Number(o)-1]:null,d=p?`${p[0]} · ${p[1]}`:o,f=await r.
say(n,d);if(f.ok)return G(t,`✅ డ్రైవర్\u200Cకి పంపాం: "${p?p[0]:o}"`,`✅ Sent to your driver: "${p?p[1]:o}"`);if(f.reason==="too_many")return G(t,"చాలా మెసేజ్\u200Cలు పంపారు. డ్రైవర్\u200Cకి కాల్ చేయండి.","Too many messages. Please call the driver.")}if(u&&!u.destination_name){let p=(/^[1-9]$/.test(o)?De[Number(
o)-1]??null:null)??re(o);return p?ot(n,t,r,o,p,!1,u):[{text:Se(t)}]}if(u&&u.destination_name){let p=(/^[1-9]$/.test(o)?De[Number(o)-1]??null:null)??re(o);if(p){let d=await r.fromPlace(u.id,p);if(d!==null)return Wt(t,r,d)}if(/^\d{1,2}$/.test(o))return[Kt(t,u.destination_name)]}if(Cr(o)){let m=re(o);if(m&&!await r.open(n))return ot(n,t,r,o,m,!1)}}async function ot(e,t,r,n,o,a,u){if(!o)return n&&await r.
book(e,n,null),[{text:Se(t,a&&!n)}];let m=u===void 0?await r.awaiting(e):u,p=m&&!m.destination_name?await r.setPlace(m.id,o):await r.book(e,n||null,o);return[Kt(t,p?.destination_name??o)]}async function Wt(e,t,r){if(!r){let n=await t.radiusKm();return G(e,`😔 క్షమించండి, ఇప్పుడు ${n} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి.`,
`😔 Sorry, no free autos within ${n} km right now. Send AUTO again in a few minutes.`)}return G(e,`🔔 దగ్గరలో ఉన్న ${r} ఆటోలకు చెప్పాము. 30 సెకన్లలో తెలియజేస్తాం.`,`🔔 We alerted ${r} nearby auto${r===1?"":"s"}. We'll tell you within 30 seconds.`)}async function Yt(e,t,r){let n=await r.cancel(e);return G(
t,n?"❌ మీ రైడ్ రద్దు చేశాము.":"రద్దు చేయడానికి రైడ్ ఏదీ లేదు.",n?"❌ Your ride is cancelled.":"You have no ride to cancel.")}function Gt(e,t){return`🛺 ${e||"డ్రైవర్ / Driver"}: ${t}`.slice(0,1e3)}function zt(e){let t=e.ride_code.split("").join(" ");switch(e.event){case"CONFIRMED":return["✅ ఆటో వ\
స్తోంది! / Auto is coming!",`డ్రైవర్ / Driver: ${e.driver_name_te||e.driver_name||""}`,`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,`📞 +${e.driver_phone??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఆటో ఎక్కినప్పుడు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver when you get in.",
"","💬 డ్రైవర్\u200Cకి చెప్పడానికి సంఖ్య పంపండి / Reply a number to tell the driver:",...qt.map(([r,n],o)=>`${o+1} – ${r} · ${n}`),"",'రద్దు చేయడానికి "రద్దు" పంపండి. / Send CANCEL to cancel.'].join(`
`);case"ARRIVED":return["📍 డ్రైవర్ వచ్చారు! / Your driver has arrived!",`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఎక్కేముందు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver before you get in."].join(`
`);case"STARTED":return"▶\uFE0F ట్రిప్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Trip started. Have a safe ride!";case"COMPLETED":return"🙏 ప్రయాణం పూర్తయింది. ధన్యవాదాలు! మళ్ళీ కావాలంటే AUTO పంపండి. / Trip done. Thank you! Send AUTO for another.";case"\
NO_AUTO":return"😔 ఏ ఆటో అంగీకరించలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి. / No auto accepted. Please send AUTO again in a few minutes.";case"CANCELLED":return"❌ మీ రైడ్ రద్దయింది. మళ్ళీ కావాలంటే AUTO పంపండి. / Your ride was cancelled. Send AUTO to book again."}
return null}var L=(e,t,r)=>e==="te"?t:r,at=/^(health\s*jobs?|hospital\s*jobs?|resume|హెల్త్ జాబ్స్|ఆసుపత్రి ఉద్యోగం|ఆసుపత్రి ఉద్యోగాలు|రెజ్యూమ్)$/i,Br=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,st=/^(hi+|hii+|hello|helo|hey|hai|namaste|namaskar|start|నమస్తే|నమస్కారం|హాయ్|హలో)[\s!.🙏]*$/i,
ut=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],Ur=/(ward|aaya|ayah|housekeep|security|attendant|cleaner|helper|sweeper|catering|cook|వార్డ్|ఆయా|సెక్యూరిటీ)/i,Fr=/(driver|డ్రైవర్)/i;function Wr(e){return Fr.test(e)?"licence":Ur.test(e)?"id":"certificate"}var me=[{en:"Staff nurse",te:"స్టాఫ్ నర్స్",
re:/nurs|నర్స్|anm|gnm|b\.?sc/i},{en:"Pharmacist",te:"ఫార్మసిస్ట్",re:/pharma|ఫార్మ/i},{en:"Lab technician",te:"ల్యాబ్ టెక్నీషియన్",re:/lab|ల్యాబ్|dmlt|bmlt/i},{en:"Doctor",te:"డాక్టర్",re:/doctor|mbbs|duty|డాక్టర్|వైద్య/i},{en:"Front office / Reception",te:"రిసెప్షన్ / ఫ్ర\
ంట్ ఆఫీస్",re:/recep|front|office|billing|రిసెప్షన్|ఆఫీస్/i},{en:"Ward / OT assistant",te:"వార్డ్ / OT అసిస్టెంట్",re:/ward|ot\b|theat|వార్డ్/i},{en:"Housekeeping / Security",te:"హౌస్\u200Cకీపింగ్ / సెక్యూరిటీ",re:/house|clean|secur|aaya|ayah|హౌస్|సెక్యూరిటీ|ఆయా/i},
{en:"Ambulance / Hospital driver",te:"అంబులెన్స్ / ఆసుపత్రి డ్రైవర్",re:/driver|ambulance|డ్రైవర్|అంబులెన్స్/i}];function it(e){return[L(e,`👩\u200D⚕\uFE0F *BharoSearch Health Jobs*
మీకు ఏ ఉద్యోగం కావాలి? సంఖ్య పంపండి:`,`👩\u200D⚕\uFE0F *BharoSearch Health Jobs*
Which job do you want? Reply a number:`),...me.map((t,r)=>`${r+1} – ${L(e,t.te,t.en)}`),L(e,`${me.length+1} – ఇతర (ఉద్యోగం పేరు టైప్ చేయండి)`,`${me.length+1} – Other (type the job name)`),L(e,"రెజ్యూమ్ రెడీగా ఉంటే నేరుగా పంపవచ్చు. ఆపడానికి 0.","Have a resume ready? \
You can send it straight away. Send 0 to stop.")].join(`
`)}function Yr(e,t){let r=e.trim();if(/^\d{1,2}$/.test(r)){let o=me[Number(r)-1];return o?L(t,o.te,o.en):null}let n=me.find(o=>o.re.test(r));return n?L(t,n.te,n.en):null}function Zt(e,t){return(t?L(e,`💼 *${t}* ✅`,`💼 *${t}* ✅`):L(e,"👩\u200D⚕\uFE0F *BharoSearch Health Jobs*","👩\u200D⚕\uFE0F *BharoSearch Health Jobs*"))+`
`+L(e,`మీ వివరాలు ఎలా పంపుతారు? సంఖ్య పంపండి, లేదా నేరుగా పంపండి:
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
Google AI reads them. Send 0 to stop.`)}function Kr(e,t){return[L(t,"📄 మీ రెజ్యూమ్ PDF లేదా ఫోటో ఇప్పుడు పంపండి (📎 నొక్కి).","📄 Send your resume PDF or photo now (tap 📎)."),L(t,"🎤 మైక్ బటన్ నొక్కి పట్టుకుని మీ పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం చెప్పండి.",
"🎤 Hold the mic button and say your name, job, qualification, experience, town and salary."),L(t,"⌨\uFE0F ఒకే మెసేజ్\u200Cలో టైప్ చేయండి. ఉదా: రవి, GNM నర్స్, 3 సంవత్సరాలు, కరీంనగర్, 15000","⌨\uFE0F Type it in one message. e.g. Ravi, GNM nurse, 3 years, Karimnagar, 15000"),L(t,"📝 కాగితంపై మీ వివరాలు \
రాసి, దాని ఫోటో పంపండి (📷 నొక్కి).","📝 Write your details on paper and send a photo of it (tap 📷).")][e-1]}var te=e=>e&&e.trim()?e.trim():"—";function Xt(e,t){let r=e.experience_years===null?"—":`${e.experience_years}`;return[L(t,"📋 *మీ వివరాలు*","📋 *Your details*"),`👤 ${te(e.name)}`,`💼 ${te(e.title)}`,`🎓 ${te(
e.qualification)}`,L(t,`⏳ అనుభవం: ${r} సం.`,`⏳ Experience: ${r} yrs`),`🏥 ${te(e.past_work)}`,`🛠 ${te(e.skills)}`,`📍 ${te(e.town)}`,`💰 ${te(e.expected_salary)}`,`🕐 ${te(e.shift)}`,`🗣 ${te(e.languages)}`,"",L(t,`సరైనవేనా?
1 – అవును ✅
2 – మళ్ళీ పంపుతాను ✏\uFE0F`,`Is this correct?
1 – Yes ✅
2 – Send again ✏\uFE0F`)].join(`
`)}function Qt(e,t){let r=Wr(e.title),n=r==="licence"?L(t,"డ్రైవింగ్ లైసెన్స్","driving licence"):r==="id"?L(t,"ఆధార్ లేదా ఏదైనా ID","Aadhaar or any ID"):L(t,"చదువు సర్టిఫికెట్ (కౌన్సిల్ రిజిస్ట్రేషన్ ఉంటే అది కూడా)","qualification certificat\
e (and council registration, if you have one)");return L(t,`🪪 ప్రూఫ్ తప్పనిసరి. మీ ${n} ఫోటో లేదా PDF పంపండి.
ఇది మా వద్ద ప్రైవేట్\u200Cగా ఉంటుంది; ఉద్యోగ ఇచ్చేవారికి మీరు ఒప్పుకున్నాకే.`,`🪪 Proof is a must. Send a photo or PDF of your ${n}.
It stays private with us; employers see it only after you agree.`)}var qr=e=>(e.kind==="image"||e.kind==="document")&&e.media&&ut.includes(String(e.media.mime).toLowerCase().split(";")[0].trim())?{id:e.media.id,mime:String(e.media.mime).toLowerCase().split(";")[0].trim()}:null;async function Pe(e,t,r){let n=(e.kind==="text"&&e.text||"").trim();if(e.kind==="text"&&/^jobs\s+login\s+[A-Z0-9]{10}$/i.test(n))return L(t,"✅ లాగిన్ అయింది. ఇప్పుడు యాప్\u200Cకి తిరిగి వెళ్ళండి\
.","✅ Logged in. Go back to the app now.");if(e.kind==="text"&&at.test(n)){let m=await r.state(e.from);return m.other&&!m.hj&&await r.clear(e.from).catch(()=>{}),await r.set(e.from,{step:"category"}),it(t)}let{hj:o}=await r.state(e.from);if(!o)return;if(e.kind==="text"&&Br.test(n))return await r.clear(e.from),L(t,"సరే, ఆపాం. మళ్ళీ మొదలు పెట్టడానికి HEALTH JOBS పంపండి.",
"OK, stopped. Send HEALTH JOBS to start again.");if(e.kind==="text"&&st.test(n)){await r.clear(e.from);return}let a=qr(e);if(o.step==="category"){if(!(!!a||n.length>30||/\d.*\D|\D.*\d/.test(n)&&n.length>8)){if(!n)return it(t);if(n===String(me.length+1))return await r.set(e.from,{step:"category",other:!0}),L(t,"✍\uFE0F ఏ ఉద్యోగం? పేరు టైప్ చేయండి (ఉదా: ఫిజియోథెరపిస్ట్, X-ray టెక్నీషియన్).",
"✍\uFE0F Which job? Type its name (e.g. Physiotherapist, X-ray technician).");let p=Yr(n,t)??(o.other||!/^\d+$/.test(n)&&n.length>=3?n.slice(0,60):null);return p?(await r.set(e.from,{step:"details",cat:p}),Zt(t,p)):it(t)}return await r.set(e.from,{step:"details"}),Pe(e,t,r)}if(o.step==="details"){if(!a&&!n)return L(t,"వివరాలు టైప్ చేయండి, వాయిస్ నోట్ లేదా రెజ్యూమ్ ఫోటో / PDF పంపండి.",
"Type your details, or send a voice note or resume photo / PDF.");if(!a&&/^[1-4]$/.test(n))return Kr(Number(n),t);if(!a&&n.length<12&&!/\d/.test(n))return L(t,`మీ వివరాలన్నీ ఒకే మెసేజ్\u200Cలో పంపండి — పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం. లేదా రెజ్యూమ్ PDF / ఫోటో పంపండి.
ఆపడానికి 0 · మెనూకి Hi`,`Send all your details in one message — name, job, qualification, experience, town, salary. Or send your resume PDF / photo.
Stop: 0 · Menu: Hi`);let m=await r.read(a?{media:a}:{text:n}),p=m?{...m}:null;return p?(!p.title.trim()&&o.cat&&(p.title=o.cat),p.title.trim()?(await r.set(e.from,{step:"confirm",p}),Xt(p,t)):L(t,"ఏ ఉద్యోగం కావాలి? (ఉదా: స్టాఫ్ నర్స్, ఫార్మసిస్ట్, OT అసిస్టెంట్) — ఉద్యోగం పేరుతో మళ్ళీ వివరాలు పంపండి.",
"Which job do you want? (e.g. staff nurse, pharmacist, OT assistant) — send your details again with the job.")):L(t,`😔 చదవలేకపోయాం. స్పష్టమైన ఫోటో పంపండి లేదా టైప్ చేయండి.
ఆపడానికి 0 · మెనూకి Hi`,`😔 Could not read that. Send a clearer photo, or type it.
Stop: 0 · Menu: Hi`)}if(o.step==="confirm")return n==="1"?(await r.set(e.from,{step:"proof",p:o.p}),Qt(o.p,t)):n==="2"?(await r.set(e.from,{step:"details",cat:o.p.title}),Zt(t)):a||n&&n.length>15?(await r.set(e.from,{step:"details",cat:o.p.title}),Pe(e,t,r)):Xt(o.p,t);if(!a)return Qt(o.p,t);let u=await r.finish(e.from,o.p,a);return u==="too_big"?L(t,"ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.",
"The file is over 10 MB. Send a smaller photo."):u==="bad_type"?L(t,"ఫోటో (JPG/PNG) లేదా PDF మాత్రమే.","Only a photo (JPG/PNG) or PDF."):(await r.clear(e.from),L(t,`✅ మీ దరఖాస్తు సమర్పించబడింది!
🔖 మీ రిఫరెన్స్ నంబర్: *${u.code}* (దాచుకోండి)
• *9* పంపి, తర్వాత *2* – ఉద్యోగాలు చూసి ఇక్కడే అప్లై చేయండి (లేదా JOBS)
• ఉద్యోగ యజమాని షార్ట్\u200Cలిస్ట్ చేస్తే ఇక్కడే చెబుతాం; మీరు ఒప్పుకుంటేనే మీ నంబర్ వారికి వెళ్తుంది.
🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది.`,`✅ Your application is submitted!
🔖 Your reference number: *${u.code}* (keep it)
• Send *9*, then *2* – see jobs and apply right here (or JOBS)
• If an employer shortlists you, we'll tell you here; your number goes to them only if you agree.
🪪 Proof received — ✅ Verified after our check.`))}var en=["You read a job seeker's details for a healthcare job board in Karimnagar, Telangana, India.","The input is a resume, a photo of handwritten notes, or words typed or spoken in Telugu, English or a mix.",'Reply with JSON only: {"name":"","title":"","qualification":"","experience_years":null,"past_work":"","skills":"","town":"","expect\
ed_salary":"","shift":"","languages":""}.',"title = the job wanted, in English (e.g. Staff nurse, Pharmacist, OT assistant, Lab technician, Doctor, Ward boy, Ambulance driver).","experience_years = a number or null. past_work = hospitals/places and years, short. expected_salary = as said, e.g. ₹18,000/month.",'Write values in English letters except names and towns, which keep the spelling given.\
 Use only what is in the input; never invent. Unknown = "".',`If the input is not a person's job details at all, reply {"name":"","title":"","not_details":true}.`].join(`
`);function tn(e){if(!e||typeof e!="object")return null;let t=e;if(t.not_details===!0)return null;let r=(a,u=120)=>typeof t[a]=="string"?String(t[a]).replace(/\s+/g," ").trim().slice(0,u):"",n=Number(t.experience_years),o={name:r("name",60),title:r("title",60),qualification:r("qualification"),past_work:r("past_work",300),experience_years:t.experience_years===null||t.experience_years===void 0||t.experience_years===
""||!Number.isFinite(n)||n<0||n>60?null:Math.round(n*10)/10,skills:r("skills",200),town:r("town",60),expected_salary:r("expected_salary",60),shift:r("shift",40),languages:r("languages",80)};return o.name||o.title||o.qualification?o:null}var T=(e,t,r)=>e==="te"?t:r,N=e=>[{text:e}],ln=/^(jobs?|see jobs|job list|ఉద్యోగాలు|ఉద్యోగం|ఉద్యోగాలు కావాలి|జాబ్స్|naukri|नौकरी)$/i,pn=/^(post\s*(a\s*)?jobs?|hiring|i\s*am\s*hiring|hire|ఉద్యోగం ఇస్తాను|జాబ్ పోస్ట్|పోస్ట్ జాబ్)$/i,mn=/^(my\s*jobs|నా ఉద్యోగాలు)$/i,
Be=/^(apply|అప్లై)(?:\s+(jb-?\d{1,7}))?$/i,fn=/^shortlist\s+(hj-?\d{1,7})(?:\s+(jb-?\d{1,7}))?$/i,gn=/^close\s+(jb-?\d{1,7})$/i,hn=/^(?:share|yes)\s+(jb-?\d{1,7})$/i,wn=/^(?:no|dont share|don't share)\s+(jb-?\d{1,7})$/i,Vr=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,Gr=/^(skip|-|no|none|వద్దు|లేదు)$/i,nn=/(https?:\/\/|www\.|\.com\b|\b\d{10}\b|\+\s?91|\bfees?\b|deposit|advance\s*(amount|payment|money)|registration\s*(fee|charge|amount)|pay\s*first|ఫీజు|డిపాజిట్|అడ్వాన్స్)/i,
fe=e=>e.toUpperCase().replace(/^(JB|HJ)-?/,"$1-"),_n=e=>{let t=e.trim();return ln.test(t)||pn.test(t)||mn.test(t)||Be.test(t)||fn.test(t)||gn.test(t)||hn.test(t)||wn.test(t)},zr="9";function rn(e){return T(e,`💼 *ఉద్యోగాలు* — ఒక సంఖ్య పంపండి:
1 – 🙋 నాకు ఉద్యోగం కావాలి (రెజ్యూమ్ పంపండి)
2 – 🔎 ఉద్యోగాలు చూసి అప్లై చేయండి
3 – 🏥 ఉద్యోగం ఇవ్వాలి (ఉద్యోగ ప్రకటన)
4 – 📋 నేను పోస్ట్ చేసిన ఉద్యోగాలు
వెనక్కి: 0`,`💼 *Jobs* — reply a number:
1 – 🙋 I want a job (send my resume)
2 – 🔎 See open jobs and apply
3 – 🏥 I want to hire (post a job)
4 – 📋 My posted jobs
Back: 0`)}var on={title:"",place:"",pay:"",note:""},Y=e=>e&&e.trim()?e.trim():"—";function yn(e){return`${e.title} · ${e.place}${e.pay?` · 💰 ${e.pay}`:""}`}function Zr(e,t){return[`💼 *${e.code} · ${e.title}*`,`📍 ${e.place}`,e.pay?`💰 ${e.pay}`:"",e.note?`📝 ${e.note}`:"","",T(t,"అప్లై చేయడానికి *APPLY* పంపండి. జాబితాకు: JOBS",
"Reply *APPLY* to apply. Back to the list: JOBS")].filter((r,n)=>r!==""||n===4).join(`
`)}function an(e,t){return[T(t,"📋 *మీ ఉద్యోగ ప్రకటన*","📋 *Your job post*"),`💼 ${Y(e.title)}`,`📍 ${Y(e.place)}`,`💰 ${Y(e.pay)}`,`📝 ${Y(e.note)}`,"",T(t,`1 – పోస్ట్ చేయండి ✅
2 – రద్దు`,`1 – Post it ✅
2 – Cancel`)].join(`
`)}function Xr(e,t,r){let n=t.p,o=n.experience_years===null?"—":`${n.experience_years}`;return[T(r,`📩 *కొత్త దరఖాస్తు* · *${e.code} · ${e.title}*`,`📩 *New applicant* for *${e.code} · ${e.title}*`),`👤 ${t.code} · ${Y(n.name)}`,`💼 ${Y(n.title)} · 🎓 ${Y(n.qualification)}`,T(r,`⏳ అనుభవం: ${o} సం.`,`⏳ Experience: ${o} yrs`),`🏥 ${Y(n.
past_work)}`,`📍 ${Y(n.town)} · 💰 ${Y(n.expected_salary)} · 🕐 ${Y(n.shift)}`,`🗣 ${Y(n.languages)}`,"",T(r,`షార్ట్\u200Cలిస్ట్ చేయడానికి *1* పంపండి (లేదా SHORTLIST ${t.code}). వారు ఒప్పుకుంటేనే వారి ఫోన్ నంబర్, ప్రూఫ్ మీకు వస్తాయి.`,`Rep\
ly *1* to shortlist (or SHORTLIST ${t.code}). Their phone number and proof come to you only if they agree.`)].join(`
`)}async function sn(e,t,r){let n=await r.open(9);return n.length?(await r.set(e,{a:"browse",codes:n.map(o=>o.code)},1),N([T(t,"💼 *ఉద్యోగాలు*","💼 *Open jobs*"),...n.map((o,a)=>`${a+1} – ${yn(o)}`),"",T(t,`ఉద్యోగం చూడటానికి దాని సంఖ్య పంపండి.
HEALTH JOBS – మీ రెజ్యూమ్ · POST JOB – ఉద్యోగం ఇవ్వడానికి`,`Reply a number to see the job.
HEALTH JOBS – send your resume · POST JOB – to hire`)].join(`
`))):(await r.clear(e),N(T(t,`💼 ఇంకా ఉద్యోగాలు పోస్ట్ కాలేదు.
• *HEALTH JOBS* – ఇప్పుడే మీ రెజ్యూమ్ పంపండి; ఉద్యోగం రాగానే అప్లై చేయవచ్చు.
• *POST JOB* – మీరు ఉద్యోగం ఇస్తుంటే.`,`💼 No jobs posted yet.
• *HEALTH JOBS* – send your resume now, so you are ready to apply.
• *POST JOB* – if you are hiring.`)))}async function un(e,t,r,n){let o=await n.get(t);if(!o||o.status!=="open")return N(T(r,"ఆ ఉద్యోగం మూసివేశారు లేదా దొరకలేదు. JOBS పంపండి.","That job is closed or not found. Send JOBS."));if(o.employer===e)return N(T(r,"ఇది మీరు పోస్ట్ చేసిన ఉద్యోగమే.",
"This is your own job post."));let a=await n.seeker(e);if(!a)return N(T(r,`అప్లై చేయడానికి ముందు మీ రెజ్యూమ్ పంపండి: *HEALTH JOBS* పంపండి. HJ కోడ్ వచ్చాక *APPLY ${o.code}* పంపండి.`,`To apply, first send your resume: send *HEALTH JOBS*. When you get your HJ code, send *APPLY ${o.code}*.`));
if(await n.apply(e,o)==="again")return N(T(r,`మీరు ఇప్పటికే ${o.code} కి అప్లై చేశారు. షార్ట్\u200Cలిస్ట్ అయితే ఇక్కడ చెబుతాం.`,`You already applied to ${o.code}. We'll tell you here if they shortlist you.`));await n.offer(o.employer,{a:"review",job:o.code,seeker:a.code},24);let m=Xr(o,a,r);return[
{text:T(r,`✅ *${o.code} · ${o.title}* (${o.place}) కి అప్లై చేశారు.
ఉద్యోగ యజమానికి మీ వివరాలు కనిపిస్తాయి — మీ ఫోన్ నంబర్ కాదు. వారు షార్ట్\u200Cలిస్ట్ చేస్తే, నంబర్, ప్రూఫ్ పంపే ముందు మిమ్మల్ని అడుగుతాం.`,`✅ Applied to *${o.code} · ${o.title}* (${o.
place}).
The employer sees your details — not your phone number. If they shortlist you, we'll ask you before sharing your number and proof.`)},{to:o.employer,text:m}]}async function cn(e,t,r,n,o){let a=await o.shortlist(e,t,r);if(!a)return N(T(n,`మీ ఉద్యోగాలకు ${t} దరఖాస్తు లేదు. MY JOBS లో మీ దరఖాస్తులు చూడండి.`,`${t}\
 has not applied to your open jobs. MY JOBS shows your applicants.`));await o.clear(e);let u=await o.offer(a.seeker.number,{a:"share",job:a.job.code},48),m=T(n,`🎉 *${a.job.code} · ${a.job.title}* (${a.job.place}) మిమ్మల్ని షార్ట్\u200Cలిస్ట్ చేశారు!
మీ ఫోన్ నంబర్, ప్రూఫ్ ఈ ఉద్యోగ యజమానికి పంపమంటారా?
`+(u?`1 – అవును ✅
2 – వద్దు`:`అవును అంటే *SHARE ${a.job.code}*, వద్దు అంటే *NO ${a.job.code}* పంపండి.`),`🎉 *${a.job.code} · ${a.job.title}* (${a.job.place}) shortlisted you!
Share your phone number and proof with this employer?
`+(u?`1 – Yes ✅
2 – No`:`Send *SHARE ${a.job.code}* for yes, or *NO ${a.job.code}*.`));return[{text:T(n,`✅ ${a.seeker.code} ని ${a.job.code} కి షార్ట్\u200Cలిస్ట్ చేశారు. వారిని అడిగాం; ఒప్పుకుంటే వారి నంబర్ ఇక్కడ వస్తుంది.`,`✅ Shortlisted ${a.seeker.code} for ${a.job.code}. We as\
ked them; their number comes here if they agree.`)},{to:a.seeker.number,text:m}]}async function He(e,t,r,n,o){let a=await o.share(e,t,r);if(!a)return N(T(n,`${t} కోసం ఏదీ వేచి లేదు.`,`Nothing is waiting for ${t}.`));await o.clear(e);let u=await o.seeker(e),m=u?`${u.code} · ${Y(u.p.name)}`:`+${e}`;if(!r)return[{text:T(n,"సరే, మీ నంబర్ పంపలేదు.",
"OK, your number was not shared.")},{to:a.job.employer,text:T(n,`${m} ${a.job.code} కోసం నంబర్ పంపడానికి ఒప్పుకోలేదు.`,`${m} chose not to share their number for ${a.job.code}.`)}];let d=(u?await o.proofLinks(u.proofs).catch(()=>[]):[]).map((f,y)=>({to:a.job.employer,document:{link:f,filename:`${u.code}-proof-${y+1}.${(u.proofs[y]??"").split(
".").pop()||"pdf"}`,caption:`${u.code} · ${a.job.code}`}}));return[{text:T(n,`✅ ${a.job.code} ఉద్యోగ యజమానికి పంపాం. వారు మీకు కాల్ చేయవచ్చు. ఆల్ ది బెస్ట్!`,`✅ Shared with the employer of ${a.job.code}. They may call you. All the best!`)},{to:a.job.employer,text:T(n,`📞 *${m}* ${a.job.code} \
కోసం ఒప్పుకున్నారు: +${e}`,`📞 *${m}* agreed for ${a.job.code}: +${e}`)},...d]}async function dn(e,t,r){let n=await r.mine(e);if(!n.length)return N(T(t,"మీకు తెరిచిన ఉద్యోగాలు లేవు. పోస్ట్ చేయడానికి POST JOB పంపండి.","You have no open jobs. Send POST JOB to post one."));let o=u=>({
applied:T(t,"అప్లై","applied"),shortlisted:T(t,"షార్ట్\u200Cలిస్ట్","shortlisted"),shared:T(t,"నంబర్ ఇచ్చారు","number shared"),declined:T(t,"వద్దన్నారు","declined")})[u]??u,a=n.map(u=>[`*${u.code}* · ${yn(u)}`,u.applicants.length?u.applicants.map(m=>`   ${m.code} (${o(m.status)})`).join(`
`):T(t,"   ఇంకా దరఖాస్తులు లేవు","   No applicants yet")].join(`
`));return N([T(t,"📋 *మీ ఉద్యోగాలు*","📋 *Your jobs*"),...a,"",T(t,"SHORTLIST HJ-… · CLOSE JB-… (ఉద్యోగం భర్తీ అయితే)","SHORTLIST HJ-… · CLOSE JB-… (when filled)")].join(`
`))}var ct={title:60,place:40,pay:30,note:300};function Je(e,t){return{title:T(t,"💼 ఏ ఉద్యోగం? (ఉదా: స్టాఫ్ నర్స్, ఫార్మసిస్ట్, ల్యాబ్ టెక్నీషియన్)","💼 Which job? (e.g. Staff nurse, Pharmacist, Lab technician)"),place:T(t,"📍 ఎక్కడ? (ఊరు / ప్రాంతం)","📍 Where? (\
town / area)"),pay:T(t,"💰 నెల జీతం? (ఉదా: 15000, లేదా 'మాట్లాడుదాం')","💰 Pay per month? (e.g. 15000, or 'talk')"),note:T(t,"🏥 ఆసుపత్రి / క్లినిక్ పేరు, ఇతర వివరాలు (సమయం, అనుభవం). లేకపోతే SKIP.","🏥 Hospital / clinic name and other details (timing\
s, experience). Or SKIP.")}[e]}async function bn(e,t,r){if(e.kind!=="text"&&e.kind!=="interactive"&&e.kind!=="button")return;let n=(e.text||"").trim().replace(/\s+/g," ");if(!n)return;let o=e.from,a;if(ln.test(n))return sn(o,t,r);if(pn.test(n))return await r.set(o,{a:"post",step:"title",d:{...on}},1),N(Je("title",t));if(mn.test(n))return dn(o,t,r);if(a=gn.exec(n)){let _=fe(a[1]);return N(await r.close(
o,_)?T(t,`${_} మూసివేశాం.`,`Closed ${_}.`):T(t,`${_} మీ ఉద్యోగం కాదు లేదా దొరకలేదు.`,`${_} is not your open job.`))}if(a=fn.exec(n))return cn(o,fe(a[1]),a[2]?fe(a[2]):null,t,r);if(a=hn.exec(n))return He(o,fe(a[1]),!0,t,r);if(a=wn.exec(n))return He(o,fe(a[1]),!1,t,r);if((a=Be.exec(n))&&a[2])return un(o,fe(a[2]),t,r);let{st:u,other:m}=await r.
state(o);if(!u&&n===zr&&!m)return await r.set(o,{a:"menu"},1),N(rn(t));if(u?.a==="menu"){if(n==="1")return await r.clear(o),r.startResume(o,t);if(n==="2")return sn(o,t,r);if(n==="3")return await r.set(o,{a:"post",step:"title",d:{...on}},1),N(Je("title",t));if(n==="4")return await r.clear(o),dn(o,t,r);if(/^\d$/.test(n)&&n!=="0")return N(rn(t));await r.clear(o);return}if(!u)return Be.test(n)?N(T(t,"\
JOBS పంపి, ఉద్యోగం ఎంచుకుని, తర్వాత APPLY పంపండి.","Send JOBS, pick a job, then send APPLY.")):void 0;if(st.test(n)){await r.clear(o);return}if(Vr.test(n))return await r.clear(o),u.a==="post"?N(T(t,"సరే, ఆపాం. మళ్ళీ POST JOB పంపవచ్చు.","OK, stopped. Send POST JOB to start again.")):void 0;if(u.a===
"browse"){if(/^\d{1,2}$/.test(n)){let _=u.codes[Number(n)-1];if(!_)return N(T(t,`1 నుండి ${u.codes.length} వరకు ఒక సంఖ్య పంపండి.`,`Reply a number from 1 to ${u.codes.length}.`));let l=await r.get(_);return!l||l.status!=="open"?N(T(t,"ఆ ఉద్యోగం మూసివేశారు. JOBS పంపండి.","That job is closed. Send JOBS.")):(await r.
set(o,{...u,sel:_},1),N(Zr(l,t)))}return Be.test(n)&&u.sel?un(o,u.sel,t,r):void 0}if(u.a==="review")return n==="1"?cn(o,u.seeker,u.job,t,r):void 0;if(u.a==="share")return n==="1"?He(o,u.job,!0,t,r):n==="2"?He(o,u.job,!1,t,r):void 0;let p={...u.d};if(u.step==="confirm"){if(n==="1"){if(nn.test(`${p.title} ${p.place} ${p.pay} ${p.note}`))return await r.clear(o),N(T(t,"ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లిం\
కులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ POST JOB పంపండి.","A job post can't ask for money or contain links or phone numbers. Send POST JOB to start again."));let _=await r.post(o,p);return await r.clear(o),N(_==="too_many"?T(t,"మీకు ఇప్పటికే 10 తెరిచిన ఉద్యోగాలు ఉన్నాయి. ముందు ఒకటి CLOSE చేయండి (MY JOBS).",
"You already have 10 open jobs. CLOSE one first (see MY JOBS)."):T(t,`✅ పోస్ట్ అయింది: *${_.code} · ${p.title}*
JOBS పంపిన వారికి ఇది కనిపిస్తుంది. ఎవరైనా అప్లై చేస్తే వారి వివరాలు ఇక్కడే వస్తాయి.
MY JOBS – మీ ఉద్యోగాలు · CLOSE ${_.code} – భర్తీ అయితే`,`✅ Posted: *${_.code} · ${p.title}*
People who send JOBS will see it. When someone applies, their details come here.
MY JOBS – your jobs · CLOSE ${_.code} – when filled`))}return n==="2"?(await r.clear(o),N(T(t,"రద్దు చేశాం.","Cancelled."))):N(an(p,t))}let d=u.step,f=d==="note"&&Gr.test(n)?"":n;if(f.length>ct[d])return N(T(t,`దయచేసి చిన్నగా పంపండి (${ct[d]} అక్షరాల లోపు).`,`Please keep it shorter (under ${ct[d]} letters).`));if((d===
"title"||d==="place")&&f.length<2)return N(Je(d,t));if(nn.test(f))return N(T(t,"ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లింకులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ పంపండి.","A job post can't ask for money or contain links or phone numbers. Please send it again."));p[d]=f;let y={title:"place",place:"\
pay",pay:"note",note:"confirm"}[d];return await r.set(o,{a:"post",step:y,d:p},1),N(y==="confirm"?an(p,t):Je(y,t))}var C=(e,t,r)=>e==="te"?t:r;var K={online:"DRV_ONLINE",offline:"DRV_OFFLINE",ride:"DRV_RIDE",arrived:"DRV_ARRIVED",start:"DRV_START",done:"DRV_DONE",menu:"DRV_MENU"},Qr=/^DRV_(ACCEPT|SKIP)(?::([0-9a-f-]{36}))?$/i,$n=e=>/^(driver|డ్రైవర్|డ్రైవరు|ఆటో డ్రైవర్|auto driver|duty)$/i.test(e.trim()),Sn=e=>/^(online|ఆన్\u200Cలైన్|ఆన్లైన్|go online|duty on)$/i.test(
e.trim()),kn=e=>/^(offline|ఆఫ్\u200Cలైన్|ఆఫ్లైన్|go offline|duty off)$/i.test(e.trim()),dt=e=>/^(accept|ok|yes|అంగీకరించు|సరే)$/i.test(e.trim()),Pn=e=>/^(skip|no|వద్దు|స్కిప్)$/i.test(e.trim()),xn=e=>/^(arrived|reached|వచ్చాను|చేరుకున్నాను)$/i.test(e.trim()),On=e=>/^(done|complete|completed|finish|trip done|పూర్తి|పూర్తయింది)$/i.
test(e.trim()),eo=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|auto|my bookings|cancel booking|jobs|vault|my papers)$/i,to=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी|jobs? login\b.*|help|undo|తీసేయి|తీసేయండి)$/i,
vn=e=>eo.test(e)||at.test(e.trim())||to.test(e.trim())||_n(e);var An=[["నేను వస్తున్నాను","I'm on my way"],["నేను పికప్ దగ్గర ఉన్నాను","I'm at the pickup point"],["దయచేసి కాల్ చేయండి","Please call me"]],En=(e,t)=>typeof e=="number"&&typeof t=="number"?`https://maps.google.com/?q=${e.toFixed(5)},${t.toFixed(5)}`:null;var xe=(e,t)=>({text:e,buttons:t});function no(e,t){if(t.ride){let r=t.ride,n=r.destination_name??"",o=En(r.pickup_lat,r.pickup_lng),a=C(e,`🛺 మీ రైడ్ – ${n}
📞 ప్రయాణికుడు: +${r.passenger_phone}${r.pickup_place?`
📍 పికప్: ${r.pickup_place}`:""}${o?`
🗺\uFE0F ${o}`:""}`,`🛺 Your ride – ${n}
📞 Passenger: +${r.passenger_phone}${r.pickup_place?`
📍 Pickup: ${r.pickup_place}`:""}${o?`
🗺\uFE0F ${o}`:""}`);return r.started?xe(`${a}

${C(e,"▶\uFE0F ట్రిప్ జరుగుతోంది. గమ్యం చేరాక నొక్కండి.","▶\uFE0F Trip is on. Tap when you reach the destination.")}`,[{id:K.done,title:C(e,"✅ రైడ్ పూర్తి","✅ Complete ride")}]):r.arrived?xe(`${a}

${C(e,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.")}`,[{id:K.start,title:C(e,"🔐 PIN ఇవ్వండి","🔐 Enter PIN")}]):xe(`${a}

${C(e,'పికప్ చోటుకు చేరాక "చేరుకున్నాను" నొక్కండి. ప్రయాణికుడికి చెప్పడానికి 1–3 పంపండి:',"Tap Arrived when you reach the pickup. Reply 1–3 to tell the passenger:")}
${An.map(([u,m],p)=>`${p+1} – ${C(e,u,m)}`).join(`
`)}`,[{id:K.arrived,title:C(e,"📍 చేరుకున్నాను","📍 I've arrived")}])}return t.online?xe(C(e,`🛺 ${t.name}, మీరు ఆన్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్ వస్తే ఇక్కడ చెబుతాం – Accept నొక్కండి.
📍 మీరు కదిలితే "Go online" మళ్ళీ నొక్కి లొకేషన్ పంపండి.`,`🛺 ${t.name}, you are online. When a ride comes you'll see it here – tap Accept.
📍 If you move far, tap Go online again and share your location.`),[{id:K.online,title:C(e,"📍 లొకేషన్ అప్\u200Cడేట్","📍 Update location")},{id:K.offline,title:C(e,"⏹ ఆఫ్\u200Cలైన్","⏹ Go offline")}]):xe(C(e,`🛺 ${t.name}, మీరు ఆఫ్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్లు రావడానికి ఆన్\u200Cలైన్ అవ్వండి.`,
`🛺 ${t.name}, you are offline. Go online to get rides.`),[{id:K.online,title:C(e,"🟢 ఆన్\u200Cలైన్ అవ్వండి","🟢 Go online")}])}var ro=e=>({askLocation:!0,text:C(e,'📍 ఆన్\u200Cలైన్ అవ్వడానికి మీ ప్రస్తుత లొకేషన్ పంపండి (క్రింద "Send location" నొక్కండి). దగ్గరలో ఉన్న రైడ్లు మీకు వస్తాయి.',
`📍 To go online, share your current location (tap "Send location" below). You'll get rides near you.`)}),W=(e,t,r)=>[{text:C(e,t,r)}],Tn=(e,t)=>{switch(t){case"taken":case"no_offer":return W(e,"ఈ రైడ్ ఇప్పటికే వేరే ఆటోకు వెళ్ళింది లేదా ముగిసింది.","This ride was already taken or has ended.");case"expired":return W(
e,"ఈ రైడ్ సమయం ముగిసింది.","This ride has timed out.");case"cancelled":return W(e,"ప్రయాణికుడు రైడ్ రద్దు చేశారు.","The passenger cancelled this ride.");case"driver_not_available":return W(e,"మీరు ఇప్పుడు ఖాళీగా లేరు (ఆన్\u200Cలైన్ అవ్వండి లేదా ప్రస్తుత రైడ్ పూర్తి చేయండి).",
"You are not free right now (go online, or finish your current ride).");default:return W(e,"ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.","That didn't work. Please try again.")}};async function lt(e,t,r){let n=e.from,o=e.text.trim(),a=e.kind==="location"&&!!e.loc,u=/^DRV_[A-Z]+(:|$)/.test(o);if(!a&&e.kind!=="text"&&e.kind!=="interactive"&&
e.kind!=="button"||!a&&!o||!(a||u||$n(o)||Sn(o)||kn(o)||dt(o)||Pn(o)||xn(o)||On(o)||/^\d{1,4}$/.test(o.replace(/[\s-]/g,""))||o.length<=200&&!vn(o)))return;let p=await r.me(n);if(!p)return;let d=async()=>{let y=await r.me(n);return no(t,y??p)};if(a){let y=await r.loc(n,e.loc.lat,e.loc.lng);return y.reason==="passenger"?void 0:y.ok?[{text:C(t,`🟢 మీరు ఆన్\u200Cలైన్ అయ్యారు (${y.
hours??4} గంటలు). దగ్గరలో రైడ్ వస్తే ఇక్కడ చెబుతాం.`,`🟢 You're online for ${y.hours??4} hours. We'll tell you here when a ride comes near you.`)},await d()]:W(t,"లొకేషన్ అందలేదు. మళ్ళీ పంపండి.","We couldn't use that location. Please send it again.")}let f=Qr.exec(o);if(f||p.offer&&
!p.ride&&(dt(o)||Pn(o))){let y=f?f[1].toUpperCase()==="ACCEPT":dt(o),_=f?.[2]?.toLowerCase()??null;if(!y)return await r.skip(n,_),W(t,"సరే, ఈ రైడ్ వదిలేశాం.","OK, skipped this ride.");let l=await r.accept(n,_);if(!l.ok)return Tn(t,l.reason);let h=En(l.pickup_lat,l.pickup_lng);return[{text:C(t,`✅ రైడ్ మీది! ${l.destination_name??""}
📞 ప్రయాణికుడు: +${l.passenger_phone}${l.pickup_place?`
📍 పికప్: ${l.pickup_place}`:""}${h?`
🗺\uFE0F ${h}`:""}
ప్రయాణికుడికి మీ వివరాలు పంపాం.`,`✅ Ride is yours! ${l.destination_name??""}
📞 Passenger: +${l.passenger_phone}${l.pickup_place?`
📍 Pickup: ${l.pickup_place}`:""}${h?`
🗺\uFE0F ${h}`:""}
We've sent your details to the passenger.`)},await d()]}if($n(o)||o===K.menu||o===K.ride)return[await d()];if(o===K.online||Sn(o))return[ro(t)];if(o===K.offline||kn(o))return(await r.off(n)).reason==="busy"?[{text:C(t,"రైడ్ నడుస్తోంది – ముందు పూర్తి చేయండి.","A ride is on – finish it first.")},await d()]:W(t,'⏹ మీరు ఆఫ్\u200Cలైన్ అయ్యారు\
. మళ్ళీ "DRIVER" పంపండి.',"⏹ You're offline. Send DRIVER to come back.");if(p.ride){if(o===K.arrived||xn(o))return(await r.arrived(n)).ok?[{text:C(t,"📍 ప్రయాణికుడికి చెప్పాం. వారు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","📍 Passenger told. Send the 4-digit PIN they say to you here.")},
await d()]:[{text:C(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip has already started.")},await d()];if(o===K.start)return W(t,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.");let y=o.replace(/[\s-]/g,"");if(/^\d{4}$/.test(y)&&!p.ride.started){let _=await r.
start(n,y);return _.ok?[{text:_.already?C(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip had already started."):C(t,"▶\uFE0F ట్రిప్ మొదలైంది. సురక్షిత ప్రయాణం!","▶\uFE0F Trip started. Drive safe!")},await d()]:_.reason==="locked"?W(t,"🔒 చాలా తప్పు PINలు. 15 నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి లేదా ప్రయాణిక\
ుడికి కాల్ చేయండి.","🔒 Too many wrong PINs. Try again in 15 minutes, or call the passenger."):_.reason==="wrong"?W(t,`❌ PIN తప్పు. ${_.left??""} ప్రయత్నాలు మిగిలాయి. ప్రయాణికుడిని మళ్ళీ అడగండి.`,`❌ Wrong PIN. ${_.left??""} tries left. Ask the passenger again.`):Tn(t,_.
reason)}if(o===K.done||On(o)){let _=await r.done(n);return _.reason==="not_started"?W(t,"ముందు ప్రయాణికుడి PIN తో ట్రిప్ మొదలుపెట్టండి.","Start the trip with the passenger's PIN first."):_.ok?[{text:C(t,`🙏 రైడ్ పూర్తయింది. ధన్యవాదాలు! ${_.online?"మీరు ఇంకా ఆన్\u200Cలైన్\u200Cలోనే ఉన్న\
ారు.":'మళ్ళీ రైడ్లకు "DRIVER" పంపి ఆన్\u200Cలైన్ అవ్వండి.'}`,`🙏 Ride completed. Thank you! ${_.online?"You're still online.":"Send DRIVER to go online for more rides."}`)},await d()]:[await d()]}if(!vn(o)&&o.length<=200&&!(/^\d+$/.test(o)&&!/^[1-3]$/.test(o))){let _=/^[1-3]$/.test(o)?An[Number(o)-1]:null,l=await r.say(n,_?`${_[0]} ·\
 ${_[1]}`:o);if(l.ok)return W(t,`✅ ప్రయాణికుడికి పంపాం: "${_?_[0]:o}"`,`✅ Sent to the passenger: "${_?_[1]:o}"`);if(l.reason==="too_many")return W(t,"చాలా మెసేజ్\u200Cలు పంపారు. ప్రయాణికుడికి కాల్ చేయండి.","Too many messages. Please call the passenger.")}}}function In(e){if(!/^\d{6,15}$/.
test(e.phone))return null;let t=e.phone;switch(e.kind){case"OFFER":{let r=e.ride_id??"",n=e.distance_km===null?"":`${e.distance_km} కి.మీ. / km`,o=e.expires_at?Math.max(0,Math.round((new Date(e.expires_at).getTime()-Date.now())/1e3)):0;return{to:t,text:`🔔 కొత్త రైడ్! / New ride!
📍 ${n?`${n} · `:""}${e.pickup_place??""}
➡\uFE0F ${e.destination_name??""}
⏱\uFE0F ${o?`${o} సెకన్లు / sec`:""}`.trim(),buttons:[{id:`DRV_ACCEPT:${r}`,title:"✅ Accept / అంగీకరించు".slice(0,20)},{id:`DRV_SKIP:${r}`,title:"⏭ Skip / వద్దు".slice(0,20)}]}}case"CLOSED":return{to:t,text:e.body==="TAKEN"?"ℹ\uFE0F ఆ రైడ్ వేరే ఆటోకు వెళ్ళింది. / That ride went to another auto.":"ℹ\uFE0F ఆ రైడ్ \
ముగిసింది. / That ride has ended."};case"CANCELLED":return{to:t,text:"❌ ప్రయాణికుడు రైడ్ రద్దు చేశారు. మీరు మళ్ళీ ఖాళీ. / The passenger cancelled the ride. You're free again."};case"MSG":return{to:t,text:`💬 ప్రయాణికుడు / Passenger: ${(e.body??"").slice(0,300)}`}}return null}var Q=(e,t,r)=>e==="te"?t:r,oe=(e,t,r)=>[{text:Q(e,t,r)}],ge=330*6e4,oo=e=>/^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(e.trim()),io=e=>/^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(e.trim()),ao=e=>/^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.
test(e.trim()),so=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(e.trim());function ce(e,t,r,n){let o=new Date(e+ge),a=Date.UTC(o.getUTCFullYear(),o.getUTCMonth(),o.getUTCDate()+t,r,n)-ge;return new Date(a).toISOString()}function uo(e,t){let r=e.toLowerCase(),n=/(\d{1,2})(?:[:.](\d{2}))?/.exec(r.replace(/\d{1,2}\/\d{1,2}/,""));if(!n)return null;let o=Number(n[1]),a=Number(n[2]??
0);if(o>23||a>59)return null;let u=/pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(r),m=/am|ఉదయం|పొద్దున|morning/.test(r);u&&o<12&&(o+=12),m&&o===12&&(o=0);let p=/(\d{1,2})\/(\d{1,2})/.exec(r);if(p){let f=new Date(t+ge),y=Date.UTC(f.getUTCFullYear(),Number(p[2])-1,Number(p[1])),_=Date.UTC(f.getUTCFullYear(),f.getUTCMonth(),
f.getUTCDate()),l=Math.round((y-_)/864e5);return l>=0&&l<=7?ce(t,l,o,a):null}if(/రేపు|tomorrow/.test(r))return ce(t,1,o,a);let d=ce(t,0,o,a);return Date.parse(d)>t+5*6e4?d:ce(t,1,o,a)}function co(e){let t=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e??"");return t?new Date(Date.UTC(+t[1],+t[2]-1,+t[3],+t[4],+t[5])-ge).toISOString():null}function de(e,t,r){let n=new Date(Date.parse(t)+ge),
o=new Date(r+ge),a=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(o.getUTCFullYear(),o.getUTCMonth(),o.getUTCDate()))/864e5),u=n.getUTCHours(),m=String(n.getUTCMinutes()).padStart(2,"0"),p=(u+11)%12+1,d=a===0?"ఈ రోజు":a===1?"రేపు":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,f=a===0?"Today":a===1?"Tomorrow":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,y=u<
12?"ఉదయం":u<16?"మధ్యాహ్నం":u<19?"సాయంత్రం":"రాత్రి";return Q(e,`${d} ${y} ${p}:${m}`,`${f} ${p}:${m} ${u<12?"am":"pm"}`)}var pt=[[6,0],[7,0],[8,0],[9,0],[18,0]],Oe=(e,t)=>{let r=t?Z[t]:null;return r?Q(e,r.te,r.en):"—"},Ue=()=>Ce.map((e,t)=>`${t+1} – ${Z[e].te} · ${Z[e].en}`).join(`
`),lo=e=>(/^[1-9]$/.test(e)?Ce[Number(e)-1]??null:null)??re(e),jn=e=>e.at?e.destination_name?!e.pickup_place&&e.pickup_lat==null?"from":"confirm":"to":"when";function ie(e,t,r,n=""){let o=n?`${n}
`:"",a=t.for_whom?Q(e,` (${t.for_whom} కోసం)`,` (for ${t.for_whom})`):"";switch(jn(t)){case"when":return[{text:o+Q(e,`🕒 ఆటో ఎప్పుడు కావాలి${a}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):
${pt.map(([u],m)=>`${m+1} – ${de("te",ce(r,1,u,0),r)}`).join(`
`)}
ఆపడానికి "రద్దు".`,`🕒 When do you need the auto${a}? Reply a number or type a time (e.g. tomorrow 7:30):
${pt.map(([u],m)=>`${m+1} – ${de("en",ce(r,1,u,0),r)}`).join(`
`)}
Send CANCEL to stop.`)}];case"to":return[{text:o+Q(e,`🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:
${Ue()}`,`🛺 Where to? Reply a number:
${Ue()}`)}];case"from":return[{askLocation:!0,text:o+Q(e,`📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:
${Ue()}
లేదా "Send location" నొక్కండి.`,`📍 Where should the auto pick up? Reply a number:
${Ue()}
Or tap "Send location".`)}];case"confirm":{let u=t.pickup_place?Oe(e,t.pickup_place):Q(e,"మీరు పంపిన లొకేషన్","your shared location");return[{text:o+Q(e,`✅ సరిచూడండి${a}:
🕒 ${de("te",t.at,r)}
📍 ${u} → ${Oe("te",t.destination_name)}
1 – బుక్ చేయండి · 2 – రద్దు`,`✅ Please check${a}:
🕒 ${de("en",t.at,r)}
📍 ${u} → ${Oe("en",t.destination_name)}
1 – Book it · 2 – Cancel`)}]}}}async function Ln(e,t,r){let n=e.from,o=e.text.trim(),a=r.now();if(io(o)){let d=await r.list(n);if(!d.length)return oe(t,"మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.","You have no booked autos. Send LATER to book one.");let f=d.map((y,_)=>`${_+1}.\
 🕒 ${de(t,y.at,a)} · ${y.pickup_place?Oe(t,y.pickup_place):"📍"} → ${Oe(t,y.destination_name)}${y.for_whom?` · ${y.for_whom}`:""}`);return oe(t,`📅 మీ బుకింగ్స్:
${f.join(`
`)}
అన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`,`📅 Your bookings:
${f.join(`
`)}
To cancel them all, send CANCEL BOOKING.`)}if(ao(o)){let d=await r.cancel(n);return oe(t,d?"❌ మీ ముందు బుకింగ్ రద్దు చేశాం.":"రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.",d?"❌ Your booking is cancelled.":"You have no booking to cancel.")}let u=oo(o)||!!e.later,m=await r.draft(n);if(!m&&!u)return;if(u){
let d=e.later??{},f={},y=co(d.when);y&&(f.at=y);let _=d.to?re(d.to):null;_&&(f.destination=_);let l=d.from?re(d.from):null;l&&(f.pickup_place=l),d.for&&(f.for_whom=d.for);try{m=await r.set(n,f)}catch{delete f.at,m=await r.set(n,f)}return ie(t,m,a)}if(m=m,Me(o))return await r.drop(n),oe(t,"❌ ముందు బుకింగ్ ఆపాం.","❌ Booking stopped.");if(so(o)){await r.drop(n);return}
let p=jn(m);if(e.kind==="location"&&e.loc&&p==="from")return ie(t,await r.set(n,{pickup_lat:e.loc.lat,pickup_lng:e.loc.lng}),a);if(p==="when"){let d=/^[1-5]$/.test(o)?pt[Number(o)-1]:null,f=d?ce(a,1,d[0],d[1]):uo(o,a);if(!f)return ie(t,m,a);try{return ie(t,await r.set(n,{at:f}),a)}catch{return ie(t,m,a,Q(t,"⚠\uFE0F సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.",
"⚠\uFE0F The time must be at least 5 minutes ahead and within 7 days."))}}if(p==="to"||p==="from"){let d=lo(o);return d?ie(t,await r.set(n,p==="to"?{destination:d}:{pickup_place:d}),a):ie(t,m,a)}if(o==="2")return await r.drop(n),oe(t,"❌ సరే, బుక్ చేయలేదు.","❌ OK, not booked.");if(o==="1"||/^(yes|ok|అవును|సరే)$/i.test(o)){try{m=await r.confirm(n)}catch(d){
let f=String(d.message);if(f.includes("too_many"))return oe(t,'మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. "నా బుకింగ్స్" పంపి చూడండి.',"You already have 3 bookings. Send MY BOOKINGS to see them.");if(f.includes("bad_time"))return await r.drop(n),oe(t,"⚠\uFE0F ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోం\
డి.","⚠\uFE0F That time has passed. Send LATER again and pick a new time.");throw d}return oe(t,`✅ బుక్ అయింది: ${de("te",m.at,a)}${m.for_whom?` (${m.for_whom} కోసం)`:""}.
ఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.
చూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,`✅ Booked for ${de("en",m.at,a)}${m.for_whom?` (for ${m.for_whom})`:""}.
At that time we alert nearby autos. The driver's name, phone and PIN come here.
Send MY BOOKINGS to see it · CANCEL BOOKING to cancel.`)}return ie(t,m,a)}var po="https://karimnagar-auto.lovable.app",mo=[[/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i,"driver"],[/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i,"traveler"],[/^(patient|pa|రోగి)$/i,"patient"]],Nn=(e,t,r)=>e==="te"?t:r;function fo(e){let t=e.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);if(!t)return null;
let r=mo.find(([n])=>n.test(t[2]));return r?{role:r[1],name:t[3].trim()}:null}async function Dn(e,t,r){if(e.kind!=="text")return;let n=fo(e.text||"");if(!n)return;let o=(n.name||e.name||"").replace(/\s+/g," ").slice(0,40),a=o.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),u=n.role==="driver"?"DRIVER":n.role==="patient"?"PATIENT":"AUTO";if(o.length<2||a.length<2)return[{text:Nn(t,`మీ పేరు ఇంగ్లీ\
ష్ అక్షరాలలో పంపండి, ఇలా:
JOIN ${u} Raju`,`Please send your name in English letters, like:
JOIN ${u} Raju`)}];let m=await r.join(e.from,n.role,o,a),p=`${po}/${n.role==="driver"?"d":""}#k=${m.key}`,d=n.role==="driver"?"డ్రైవర్":n.role==="patient"?"రోగి":"ప్రయాణికుడు",f=n.role==="driver"?"Driver":n.role==="patient"?"Patient":"Traveler",y="━━━━━━━━━━━━━━";return[...r.admins.filter(l=>l!==e.from).map(l=>({to:l,text:`📖 \
*Karimnagar Auto – new member*
${y}
📤 Sender: Rx Fingertip bot
📥 Receiver: ${o} · +${e.from}
👤 Role: ${f}
🔑 Code: *${m.code}*
🔓 Sign-in: WhatsApp link (sent to member only)
🧾 Needs: internet, location on
${y}`})),{text:Nn(t,`📖 *కరీంనగర్ ఆటో*
${y}
📤 పంపినవారు: Rx Fingertip బాట్
📥 అందుకునేవారు: ${o}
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
📥 To: ${o}
👤 Role: ${f}
🔑 Code: *${m.code}*
📱 WhatsApp: +${e.from}
🔓 Sign-in: not needed – just tap the link
🔗 Link: ${p}
🧾 Needs: internet, location on
${y}
⚠\uFE0F This link is for your phone only – don't forward it.`)}]}var ae=(e,t,r)=>e==="te"?t:r,go=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i,ho=/^(vault|వాల్ట్|my vault)$/i,wo=e=>/^[A-Za-z0-9]{3,12}$/.test(e.trim())&&!/^\d+$/.test(e.trim()),Rn=(e,t)=>t==="te"&&e.name_te||e.name;function Mn(e,t,r){let n=`${r.replace(/\/$/,"")}/p/${e.word}`;return[`💼 *${Rn(e,t)}\
*${e.area?` · ${e.area}`:""}`,ae(t,`తెరిచిన ఉద్యోగాలు: ${e.open_posts}`,`Open jobs: ${e.open_posts}`),"",ae(t,`🙋 ఉద్యోగం కావాలి: ${n}?tab=me&side=b`,`🙋 I want a job: ${n}?tab=me&side=b`),ae(t,`🏢 ఉద్యోగం ఇస్తాను: ${n}?tab=me&side=a`,`🏢 I am hiring: ${n}?tab=me&side=a`),"",ae(t,"🔐 చేరగానే మీకు ఉచిత *F\
ingertip Vault* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.","🔐 Joining also gives you a free *Fingertip Vault* — your resume, certificates and papers in one place."),ae(t,"ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.",
"Forward this message to friends.")].join(`
`)}function _o(e,t,r){if(e.length===0)return ae(t,"ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.","No jobs pages yet. Coming soon.");if(e.length===1)return Mn(e[0],t,r);let n=e.map(o=>`• *${o.word}* — ${Rn(o,t)}${o.area?` · ${o.area}`:""} (${o.open_posts})`);return[ae(t,"💼 ఉద్యోగ పేజీలు — పదం పంపండి:",
"💼 Jobs pages — send the word:"),...n].join(`
`)}function yo(e,t){let r=`${t.replace(/\/$/,"")}/vault`;return ae(e,`🔐 *Fingertip Vault* — మీ పత్రాలు, బిల్లులు, లింకులు, రెజ్యూమ్ ఒకే చోట, మీకు మాత్రమే.
ఉచితం. ఈమెయిల్\u200Cతో లాగిన్ అవ్వండి:
${r}
ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,`🔐 *Fingertip Vault* — your papers, bills, links and resume in one place, private to you.
Free. Sign in with your email:
${r}
Forward this message to friends.`)}async function Cn(e,t,r,n){if(e.kind!=="text")return;let o=(e.text||"").trim();if(go.test(o))return _o(await n.pages(),t,r);if(ho.test(o))return yo(t,r);if(!wo(o))return;let a=await n.page(o.toUpperCase());return a?Mn(a,t,r):void 0}var ft=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],H=(e,t,r)=>e==="te"?t:r,bo=/(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i,
$o=/(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i,So=/(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i,
Hn=e=>!!e&&bo.test(e)&&!($o.test(e)&&!So.test(e)),ko=/^(my papers|my files|papers|files|vault papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i,Po=/^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i,Jn=/^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i,
Bn=/^(2|no|n|cancel|వద్దు|రద్దు)$/i,Fn=/^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;function xo(e){return!e.media||e.kind!=="image"&&e.kind!=="document"?null:{id:e.media.id,mime:e.media.mime,name:e.media.filename,caption:e.media.caption?.trim()||null}}function mt(e,t){let r=new Date(t+198e5),n=`${r.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][r.getUTCMonth()]} ${r.getUTCFullYear()}`;return(e.caption??e.name??"").replace(/\s+/g," ").trim().
slice(0,100)||`${e.mime==="application/pdf"?"PDF":"Photo"} · ${n}`}function Oo(e){let t=e.replace(/\s+/g," ").trim();if(!t||t.length>40||Fn.test(t)||/^\d+$/.test(t)||/https?:\/\/|www\./i.test(t))return null;let r=t.split(" ");return r.length>3||r.some(n=>n.length<2||n.length>30||!/^[\p{L}\p{M}\p{N}.\-]+$/u.test(n))?null:r}function vo(e,t){if(e.mime==="image/jpeg"||e.mime==="image/png")return{image:{
link:t,caption:e.title}};let r=e.mime==="application/pdf"?"pdf":e.mime.split("/")[1]??"file",n=e.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().slice(0,60)||"paper";return{document:{link:t,filename:n.toLowerCase().endsWith(`.${r}`)?n:`${n}.${r}`,caption:e.title}}}var To=e=>H(e,"🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్\u200Cలో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ \
పదం లేకుండా మళ్ళీ పంపండి.","🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");function Wn(e,t,r){let n=t.map((o,a)=>`${a+1}. ${o.mime==="application/pdf"?"📄":"🖼\uFE0F"} ${o.title}`);return[r,...n,H(e,"కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.",
"Reply a number and the file comes right here.")].join(`
`)}async function Yn(e,t,r,n){let o=await n.link(e,t.id);return o?[vo(t,o)]:H(r,"ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.","That paper was not found. Send MY PAPERS.")}async function Un(e,t,r,n){let o=e.from,a=await r.account(o,e.name??null),u=Date.now(),m=(await r.papers(o)).filter(b=>u-new Date(b.created_at).getTime()<45e3).length,p=0,d=0,f=0,y=!1;for(let b of n){
let $=await r.save(o,b,mt(b,Date.now()));if($==="saved")p++;else if($==="too_big")d++;else if($==="bad_type")f++;else{y=!0;break}}let _=[];if(d&&_.push(H(t,"⚠\uFE0F ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.","⚠\uFE0F That file is over 10 MB — send a smaller one.")),f&&_.push(H(t,"⚠\uFE0F ఇది ఫోటో/PDF కాదు.","⚠\uFE0F That was\
 not a photo or PDF.")),y&&_.push(H(t,"⚠\uFE0F Vault నిండింది (500 పత్రాలు).","⚠\uFE0F Your Vault is full (500 papers).")),!p)return _.join(`
`)||null;let l=Date.now();if(m>0&&!a.created&&!_.length){let b=m+p;return b%5===0?H(t,`✅ ${b} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${b} papers saved.`):null}let h=n[0],w=!!(h.caption||h.name);return a.created&&_.unshift(H(t,"🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్\u200Cవర్డ్ అవసరం లేదు.",
"🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account, no password needed.")),_.push(n.length===1?H(t,`✅ సేవ్ అయింది: ${mt(h,l)}`,`✅ Saved: ${mt(h,l)}`):H(t,`✅ ${p} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${p} papers saved.`)),_.push(w||n.length>1?H(t,"తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. త\
ప్పు ఫైల్ అయితే UNDO.","To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO."):H(t,"చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
"Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO.")),_.join(`
`)}async function Kn(e,t,r){let n=e.from,o=xo(e);if(o){if(!ft.includes(o.mime))return H(t,"ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.","Only photos (JPG, PNG) and PDFs can be saved.");if(Hn(o.caption)||Hn(o.name))return To(t);let{vault:m,other:p}=await r.state(n);if(p)return;let d=m?.step==="hold"?[...m.files.filter(f=>f.id!==o.id),o]:[o];return m&&
await r.clear(n),Un(e,t,r,d)}if(e.kind!=="text")return;let a=e.text.trim();if(ko.test(a)){let{other:m}=await r.state(n);m&&await r.clear(n);let p=await r.papers(n);return p.length?(await r.setPick(n,p),Wn(t,p,H(t,"📁 మీ పత్రాలు (తాజా 10):","📁 Your papers (latest 10):"))):(await r.clear(n),H(t,"📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ\
్ చేయండి.","📁 No papers in your Vault yet. Send or forward a photo or PDF here."))}if(Po.test(a)){let m=(await r.papers(n))[0];return m&&await r.remove(n,m.id)?(await r.clear(n),H(t,`🗑\uFE0F తీసేశాం: ${m.title}`,`🗑\uFE0F Removed: ${m.title}`)):H(t,"గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి యాప్\u200Cలోని Vault లో తీసేయవచ్చు.",
"Nothing saved here in the last hour to remove. Older papers can be removed in the Vault in the app.")}let{vault:u}=await r.state(n);if(u){if(Fn.test(a)&&!Jn.test(a)&&!Bn.test(a)||e.forwarded||/https?:\/\//i.test(a)){await r.clear(n);return}if(u.step==="pick"){let m=/^\d{1,2}$/.test(a)?Number(a):0,p=m?u.ids[m-1]:void 0;if(!p){await r.clear(n);return}let d=u.items?.find(f=>f.id===p)??(await r.papers(
n)).find(f=>f.id===p);return d?Yn(n,d,t,r):H(t,"ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.","That paper was not found. Send MY PAPERS again.")}if(Bn.test(a))return await r.clear(n),H(t,"సరే, సేవ్ చేయలేదు.","OK, nothing saved.");if(!Jn.test(a)){await r.clear(n);return}return await r.clear(n),Un(e,t,r,u.files)}}async function qn(e,t,r){
if(e.kind!=="text"||e.media||e.forwarded)return;let n=Oo(e.text);if(!n)return;let{other:o}=await r.state(e.from);if(o)return;let a=await r.find(e.from,n);if(a.length)return a.length===1?Yn(e.from,a[0],t,r):(await r.setPick(e.from,a),Wn(t,a,H(t,`📁 "${n.join(" ")}" ఉన్న పత్రాలు:`,`📁 Papers with "${n.join(" ")}":`)))}function Vn(e){let t=Math.floor(Number(e.open_count));if(!/^\d{6,15}$/.test(e.phone)||!Number.isFinite(t)||t<1||t>9999)return null;let r=e.lang==="en"?"en":"te";return $t(e.phone,"app_notice",[`SD ${t}`],r)}var Ao=/https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i,Eo=/\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i,Io=/\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i,
jo=/bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;function Gn(e){let t=String(e??"").slice(0,5e3),r=[];return Ao.test(t)&&r.push("link"),Eo.test(t)&&r.push("otp"),Io.test(t)&&r.push("money"),jo.test(
t)&&r.push("bank"),r}var zn=e=>e==="flagged"||e==="blocked";var Zn=1e6,Lo=8,No="https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";function Do(e){let t=new Date(e+198e5),r=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][t.getUTCDay()];return["You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",`Now in India: ${`${t.toISOString().slice(0,16).
replace("T"," ")} (${r})`}.`,'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',"Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
"Rules for say:",'- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. "2".','- Wants an auto / ride now: "ఆటో" plus the destination if named, e.g. "బస్ స్టాండ్ ఆటో".','- Only names one of the places (e.g. telling where they are now): just that place name, e.g. "కమాన్".','- Wants an auto for a later time (tomor\
row, evening, at 7 ...): "LATER", and fill when = "YYYY-MM-DDTHH:MM" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. "అమ్మ"). Leave a field "" when not said.','- Cancel / stop this ride or step: "రద్దు".','- Hello / menu\
 / help: "0". English: "ENGLISH". Telugu: "TELUGU". Stop all messages: "STOP".','- Workers, services, house rent, transport, join Seva: "SEVA". Make my shop: "SHOP". My shop: "MYSHOP". Demo shop: "DEMO". Hospital demo: "HDEMO". Hotel: "HOTEL". My bookings: "MY BOOKINGS". Register for the app: "REGISTER".','- Medicines, tablets, prescriptions, medical bills or payments: "order medicine".','- Anythi\
ng else (a name, an area, a product with price, a message for the driver like "నేను కింద ఉన్నాను"): the heard words as they are.','- If nothing clear was said: heard "" and say "".'].join(`
`)}async function Ro(e){let t=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e));return[...new Uint8Array(t)].map(r=>r.toString(16).padStart(2,"0")).join("")}var Xn=e=>e.length>4?"…"+e.slice(-4):"…";function tr(e,t,r,n){return async(o,a)=>{let u=String(o.to??"");if(n&&await n(u).catch(()=>(t("guard_held_failed"),!1)))return t("reply_held"),{id:null,status:"held",error:null};let m=(e(
"WA_TEST_RECIPIENTS")??"").split(",").map(l=>l.trim()).filter(Boolean),p=e("WHATSAPP_ACCESS_TOKEN"),d=m.includes(u)||e("WA_LIVE_SEND")==="true"&&/^\d{6,15}$/.test(u)&&!!r&&await r(u).catch(()=>!1);if(e("WA_LIVE_SEND")!=="true"||!d)return t("reply_dry_run",{to:Xn(u)}),{id:null,status:"dry_run",error:null};if(!p||!a)return{id:null,status:"failed",error:"not_configured"};let f=await fetch(`https://gr\
aph.facebook.com/v21.0/${encodeURIComponent(a)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${p}`,"Content-Type":"application/json"},body:JSON.stringify(o)}),y=await f.text();if(!f.ok)return t("reply_failed",{status:f.status}),{id:null,status:"failed",error:`${f.status} ${y.slice(0,200)}`};let _=JSON.parse(y).messages?.[0]?.id??null;return t("reply_accepted",{to:Xn(u)}),{id:_,status:"a\
ccepted",error:null}}}async function Mo(e,t,r){let n=new Set;if(!t.guard)return n;let o=(r("WA_TEST_RECIPIENTS")??"").split(",").map(a=>a.trim()).filter(Boolean);for(let a of Te(e).messages){if(o.includes(a.from)||n.has(a.from))continue;let u=await t.guard.check(a.from,Gn(`${a.text}
${a.media?.caption??""}`)).catch(()=>(t.log("guard_check_failed"),"ok"));zn(u)&&(n.add(a.from),t.log("guard_held",{status:u}))}return n}async function Co(e,t){return!t.drivers||e.kind==="location"||/^DRV_[A-Z]+(:|$)/.test(e.text.trim())?!1:(t.waJobs?await t.waJobs.state(e.from).catch(()=>null):null)?.st?!0:!!(t.hj?await t.hj.state(e.from).catch(()=>null):null)?.hj}async function Qn(e,t,r){let n=await t.
claim(e);if(n)try{await t.archive(n.payload);let o=r("APP_PUBLIC_URL")||No,a=t.ops,u=t.seva,m=t.shops,p=t.autos,d=t.later,f=await Mo(n.payload,t,r),y=t.voice&&f.size?w=>f.has(w.from)?Promise.resolve(null):t.voice(w):t.voice,_=y&&t.hj?async w=>{let b=await y(w);if(!b||!b.heard)return b;let $=await t.hj.state(w.from).catch(()=>null);if($?.hj?.step==="details"||$?.hj?.step==="category")return{heard:b.
heard,say:b.heard};let O=t.waJobs?await t.waJobs.state(w.from).catch(()=>null):null;return O?.st?.a==="post"&&O.st.step!=="confirm"?{heard:b.heard,say:b.heard}:b}:y,l=t.drivers||t.waJobs||t.hj||t.vault||t.jobs||t.kaJoin||a||u||m||p||d||t.guard?async(w,b)=>{if(f.has(w.from))return null;let $=await Co(w,t);if(!$){let z=t.drivers?await lt(w,b,t.drivers):void 0;if(z!==void 0)return z}let O=t.waJobs?await bn(
w,b,t.waJobs):void 0;if(O!==void 0)return O;let I=t.hj?await Pe(w,b,t.hj):void 0;if(I!==void 0)return I;if($){let z=t.drivers?await lt(w,b,t.drivers):void 0;if(z!==void 0)return z}let R=t.kaJoin?await Dn(w,b,t.kaJoin):void 0;if(R!==void 0)return R;let J=t.jobs?await Cn(w,b,o,t.jobs):void 0;if(J!==void 0)return J;let U=d?await Ln(w,b,d):void 0;if(U!==void 0)return U;let q=p?await Vt(w,b,p):void 0;if(q!==
void 0)return q;let le=m?await Bt(w,b,o,m):void 0;if(le!==void 0)return le;let ee=t.vault?await Kn(w,b,t.vault):void 0;if(ee!==void 0)return ee;let he=u?await Lt(w,b,o,u):void 0;if(he!==void 0)return he;let ne=t.vault?await qn(w,b,t.vault):void 0;return ne!==void 0?ne:a?vt(w,b,o,a):void 0}:void 0,h=await kt(n.payload,t.store,tr(r,t.log,t.replyOk,t.guard?.held),o,l,_);await t.finish(e),t.log("proce\
ssed",{id:e,...h})}catch(o){await t.fail(e,n.attempts+1,String(o.message).slice(0,300)),t.log("process_error",{id:e,attempt:n.attempts+1})}}async function Ho(e,t){if(!e.autoNews)return;let r=tr(t,e.log,e.replyOk,e.guard?.held);for(let{news:n,phoneNumberId:o}of await e.autoNews()){let a=zt(n);if(!a||!/^\d{6,15}$/.test(n.phone))continue;let u=await r({messaging_product:"whatsapp",to:n.phone,type:"te\
xt",text:{body:a,preview_url:!1}},o);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`auto:${n.ride_id}:${n.event}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("auto_news",{event:n.event,status:u.status})}if(e.driverNews)for(let{news:n,phoneNumberId:o}of await e.driverNews()){let a=In(n),u=a?qe(a,n.phone):null;if(!u)continue;let m=await r(u,o);await e.store.recordOutbound(
{to:n.phone,kind:"alert",reply_to:`autodrv:${n.kind}:${n.ride_id??crypto.randomUUID()}`,wa_message_id:m.id,status:m.status,error:m.error}),e.log("auto_driver_news",{kind:n.kind,status:m.status})}if(e.specialDue)for(let{row:n,phoneNumberId:o}of await e.specialDue()){let a=Vn(n);if(!a)continue;let u=await r(a,o);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`special:${n.phone}:${new Date().
toISOString().slice(0,10)}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("special_weekly",{status:u.status})}if(e.autoMsgs)for(let n of await e.autoMsgs()){if(!/^\d{6,15}$/.test(n.phone))continue;let o=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:Gt(n.driver_name,n.body),preview_url:!1}},n.phoneNumberId);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`\
automsg:${crypto.randomUUID()}`,wa_message_id:o.id,status:o.status,error:o.error}),e.log("auto_msg",{status:o.status})}}async function er(e,t,r){r!==void 0&&await Qn(r,e,t);for(let n of await e.pending(5))n!==r&&await Qn(n,e,t)}async function nr(e,t,r){let n=new URL(e.url);if(e.method==="GET"){let y=wt(n.searchParams,r("WHATSAPP_VERIFY_TOKEN"));return t.log(y?"challenge_ok":"challenge_rejected",{token_configured:!!r(
"WHATSAPP_VERIFY_TOKEN")}),y?new Response(y,{status:200,headers:{"content-type":"text/plain"}}):new Response("forbidden",{status:403})}if(e.method!=="POST")return new Response("method not allowed",{status:405});let o=e.headers.get("x-auto-notify");if(o!==null)return o.length>=32&&o.length<=200&&!!t.newsKeyOk&&await t.newsKeyOk(o).catch(()=>!1)?(t.background(Ho(t,r)),new Response("ok")):(t.log("aut\
o_news_rejected"),new Response("forbidden",{status:403}));let a=r("WHATSAPP_APP_SECRET");if(!a)return t.log("rejected_no_app_secret"),new Response("not configured",{status:503});if(Number(e.headers.get("content-length")??"0")>Zn)return new Response("too large",{status:413});let m=new Uint8Array(await e.arrayBuffer());if(m.length>Zn)return new Response("too large",{status:413});if(!await yt(m,e.headers.
get("x-hub-signature-256"),a))return t.log("rejected_bad_signature"),new Response("bad signature",{status:401});let p;try{p=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).decode(m)}catch{return t.log("rejected_bad_utf8"),new Response("bad body",{status:400})}let d;try{d=JSON.parse(p)}catch{return t.log("rejected_bad_json"),new Response("bad json",{status:400})}let f;try{f=await t.enqueue(await Ro(
p),d)}catch(y){return t.log("enqueue_failed",{err:String(y.message).slice(0,120)}),new Response("retry",{status:500})}return f==="duplicate"?(t.log("duplicate_delivery"),t.background(er(t,r)),new Response("ok")):(t.log("queued",{id:f.id}),t.background(er(t,r,f.id)),new Response("ok"))}function rr(e,t,r){let n=i=>{if(i.error)throw new Error(String(i.error.message??i.error));return i},o=(i,s={})=>console.
log(JSON.stringify({fn:"smooth-responder",event:i,...s})),a={async claimEvent(i,s,c){let g=await e.from("wa_events").insert({wa_message_id:i,from_number:s,kind:c});if(!g.error)return!0;if(g.error.code!=="23505")throw new Error(g.error.message);let S=n(await e.from("wa_events").select("processed_at, processing_error").eq("wa_message_id",i).single());return!S.data.processed_at||!!S.data.processing_error},
async finishEvent(i,s,c){n(await e.from("wa_events").update({intent:s,processed_at:new Date().toISOString(),processing_error:c}).eq("wa_message_id",i))},async getContact(i){let s=n(await e.from("wa_contacts").select("opted_in, lang").eq("wa_number",i).maybeSingle());return s.data?{opted_in:s.data.opted_in,lang:s.data.lang==="en"?"en":"te"}:null},async upsertContact(i,s){let c=new Date().toISOString();
n(await e.from("wa_contacts").upsert({wa_number:i,...s,...s.opted_in===!1?{opted_out_at:c}:{},last_inbound_at:c,updated_at:c}))},async recordOutbound(i){n(await e.from("wa_outbound").upsert({to_number:i.to,kind:i.kind,reply_to:i.reply_to,wa_message_id:i.wa_message_id,status:i.status,error:i.error,status_at:new Date().toISOString()},{onConflict:"reply_to"}))},async applyStatus(i){let s=n(await e.from(
"wa_outbound").select("status").eq("wa_message_id",i.id).maybeSingle());if(!s.data)return;let c=St(s.data.status,i.status);(c!==s.data.status||i.error)&&n(await e.from("wa_outbound").update({status:c,status_at:i.at??new Date().toISOString(),error:i.error}).eq("wa_message_id",i.id))}},u={async whoami(i){let c=(n(await e.rpc("wa_whoami",{p_number:i})).data??[])[0];return{linked:!!c?.linked,first_name:c?.
first_name??""}},async claimLink(i,s){return n(await e.rpc("wa_claim_link",{p_number:i,p_code:s})).data},async shopByCode(i){return(n(await e.rpc("preview_join_code",{p_code:i})).data??[])[0]?.shop_name??null},async unlink(i){return!!n(await e.rpc("wa_unlink_number",{p_number:i})).data},async myShops(i){return n(await e.rpc("wa_my_shops",{p_number:i})).data??[]},async submitPreorder(i,s,c,g){n(await e.
rpc("wa_submit_preorder",{p_number:i,p_business:s,p_request:c,p_items:g}))},async getPending(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?null:{action:s.data.action,...s.data.payload}},async setPending(i,s){let{action:c,...g}=s;n(await e.from("wa_pending").upsert({wa_number:i,
action:c,payload:g,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearPending(i){n(await e.from("wa_pending").delete().eq("wa_number",i))},async saveMedia(i,s,c,g){let S=r?.("WHATSAPP_ACCESS_TOKEN");if(!S)return"not_configured";if(!Xe.includes(c))return"bad_type";let P=n(await e.rpc("wa_whoami",{p_number:i})).data?.[0];if(!P?.linked||!P.user_id)throw new Error("not_linked");let k=await fetch(
`https://graph.facebook.com/v21.0/${encodeURIComponent(s)}`,{headers:{Authorization:`Bearer ${S}`}});if(!k.ok)throw new Error(`media_meta_${k.status}`);let E=await k.json();if(!E.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(E.url))throw new Error("media_url");if((E.file_size??0)>10*1024*1024)return"too_big";let x=String(E.mime_type??c).toLowerCase().split(";")[0].trim();
if(!Xe.includes(x))return"bad_type";let D=await fetch(E.url,{headers:{Authorization:`Bearer ${S}`}});if(!D.ok)throw new Error(`media_get_${D.status}`);let F=new Uint8Array(await D.arrayBuffer());if(F.length>10*1024*1024)return"too_big";let V=crypto.randomUUID(),We=x==="application/pdf"?"pdf":x.split("/")[1].replace("jpeg","jpg"),X=`${P.user_id}/wa-${V}.${We}`;n(await e.storage.from("patient-vault").
upload(X,F,{contentType:x,upsert:!1}));let se=`${g==="prescription"?"Prescription":g==="report"?"Report":"Document"} from WhatsApp ${new Date().toISOString().slice(0,10)}`;try{n(await e.rpc("wa_add_record",{p_number:i,p_record:V,p_kind:g,p_title:se,p_path:X}))}catch(Ye){throw await e.storage.from("patient-vault").remove([X]),Ye}return o("vault_saved",{kind:g}),"saved"},newRequestId(){return crypto.
randomUUID()},async saveItems(i,s){let g=n(await e.rpc("wa_save_items",{p_number:i,p_items:s})).data??{};return o("saved_items",{saved:g.ids?.length??0,duplicates:g.duplicates??0}),{ids:g.ids??[],duplicates:g.duplicates??0}},async setItemCategory(i,s,c){return Number(n(await e.rpc("wa_set_saved_category",{p_number:i,p_ids:s,p_category:c})).data??0)}},m=r?.("SEVA_WA_SECRET")??"",p=m.length>=32,d=async i=>{
if(!p)throw new Error("seva_not_ready");let s=await crypto.subtle.importKey("raw",new TextEncoder().encode(m),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),c=await crypto.subtle.sign("HMAC",s,new TextEncoder().encode(`seva-wa:${i}`));return[...new Uint8Array(c)].map(g=>g.toString(16).padStart(2,"0")).join("")},f={ready:p,async state(i){let s=n(await e.from("wa_pending").select("action, payload, expire\
s_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{seva:null,other:!1}:s.data.action==="seva"?{seva:s.data.payload,other:!1}:{seva:null,other:!0}},async setState(i,s){n(await e.from("wa_pending").upsert({wa_number:i,action:"seva",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(i){n(await e.from("wa_pending").
delete().eq("wa_number",i).eq("action","seva"))},async catalog(){return n(await e.rpc("seva_catalog")).data??[]},async me(i){if(!p)return null;let s=(n(await e.rpc("seva_wa_me",{p_key:await d(i)})).data??[])[0];return s?{code:s.code,name:s.name,area:s.area??null,free_today:!!s.free_today}:null},async myListings(i){return n(await e.rpc("seva_my_listings",{p_key:await d(i)})).data??[]},async join(i,s,c){
let g=n(await e.rpc("seva_wa_join",{p_key:await d(i),p_name:s,p_phone:jt(i),p_area:c}));return o("seva_joined"),String(g.data)},async list(i,s,c,g,S){n(await e.rpc("seva_listing_set",{p_key:await d(i),p_kind:s,p_item:c,p_side:g,p_on:S}))},async addItem(i,s,c,g){return String(n(await e.rpc("seva_add_item",{p_key:await d(i),p_kind:s,p_label:c,p_side:g})).data)},async people(i,s,c){return n(await e.rpc(
"seva_wa_people",{p_kind:i,p_item:s,p_side:c,p_limit:5})).data??[]},async freeToday(i,s){n(await e.rpc("seva_free_today",{p_key:await d(i),p_on:s}))}},y=async(i,s)=>{let c=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(i)}`,{headers:{Authorization:`Bearer ${s}`}});if(!c.ok)throw new Error(`media_meta_${c.status}`);let g=await c.json();if(!g.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.
test(g.url))throw new Error("media_url");return g},_=async(i,s)=>{let c=r?.("GEMINI_API_KEY")||r?.("GEMMA_API_KEY");if(!c)return"unsure";let g="";for(let P=0;P<i.length;P+=32768)g+=String.fromCharCode(...i.subarray(P,P+32768));let S="Look at this product photo from a small shop. Is the product a medicine or pharmaceutical/health product (tablets, capsules, strips, syrup, injection, ointment, medic\
al drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICINE or UNSURE.";for(let P of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((k,E,x)=>!!k&&x.indexOf(k)===E))try{let k=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${P}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":c},signal:AbortSignal.
timeout(2e4),body:JSON.stringify({contents:[{role:"user",parts:[{text:S},{inline_data:{mime_type:s,data:btoa(g)}}]}],generationConfig:{maxOutputTokens:10,temperature:0,thinkingConfig:{thinkingLevel:"minimal"}}})});if(!k.ok){o("photo_check_status",{model:P,status:k.status});continue}let E=await k.json(),x=String((E?.candidates?.[0]?.content?.parts??[]).filter(D=>!D.thought).map(D=>D.text??"").join(
"")).toUpperCase();return/NOT_MEDICINE|NOT MEDICINE/.test(x)?"ok":/MEDICINE/.test(x)?"medicine":"unsure"}catch{o("photo_check_error",{model:P})}return"unsure"},l={botNumber:(r?.("BS_BOT_NUMBER")??"917842449808").replace(/\D/g,"")||"917842449808",async state(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).
getTime()<Date.now()?{shop:null,other:!1}:s.data.action==="shop"?{shop:s.data.payload,other:!1}:{shop:null,other:!0}},async setState(i,s){n(await e.from("wa_pending").upsert({wa_number:i,action:"shop",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(i){n(await e.from("wa_pending").delete().eq("wa_number",i).eq("action","shop"))},async me(i){return(n(await e.rpc("\
bs_wa_me",{p_number:i})).data??[])[0]??null},async create(i,s,c,g,S){let P=n(await e.rpc("bs_wa_create_shop",{p_number:i,p_name:s,p_area:c,p_kind:g,p_word:S}));return o("shop_created"),String(P.data)},async keepPhoto(i,s,c){let g=r?.("WHATSAPP_ACCESS_TOKEN");if(!g||!c)return"not_configured";let S=await y(i,g);if((S.file_size??0)>5*1024*1024)return"too_big";let P=String(S.mime_type??s).toLowerCase().
split(";")[0].trim();if(P!=="image/jpeg"&&P!=="image/png")return"bad_type";let k=await fetch(S.url,{headers:{Authorization:`Bearer ${g}`}});if(!k.ok)throw new Error(`media_get_${k.status}`);let E=new Uint8Array(await k.arrayBuffer());if(E.length>5*1024*1024)return"too_big";let x=await _(E,P);if(x==="medicine")return o("shop_photo_refused"),{media_id:"",expires:"",check:x};let D=new FormData;D.append(
"messaging_product","whatsapp"),D.append("type",P),D.append("file",new Blob([E],{type:P}),P==="image/png"?"product.png":"product.jpg");let F=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(c)}/media`,{method:"POST",headers:{Authorization:`Bearer ${g}`},body:D});if(!F.ok)throw new Error(`media_upload_${F.status}`);let V=String((await F.json()).id??"");if(!/^[0-9A-Za-z_-]{1,100}$/.
test(V))throw new Error("media_upload_id");return{media_id:V,expires:new Date(Date.now()+29*864e5).toISOString(),check:x}},async addProduct(i,s,c,g,S,P){let k=n(await e.rpc("bs_wa_add_product",{p_number:i,p_section:s,p_name:c,p_price_paise:g,p_media_id:S,p_expires:P}));return o("shop_product_added"),String(k.data)},async myProducts(i){return n(await e.rpc("bs_wa_my_products",{p_number:i})).data??[]},
async hide(i,s){return!!n(await e.rpc("bs_wa_hide_product",{p_number:i,p_product:s})).data},async myRequests(i){return n(await e.rpc("bs_wa_my_requests",{p_number:i})).data??[]},async shopByWord(i){return(n(await e.rpc("bs_wa_shop",{p_word:i})).data??[])[0]??null},async sections(i){return(n(await e.rpc("bs_wa_sections",{p_shop:i})).data??[]).map(s=>({section:s.section,items:Number(s.items)}))},async products(i,s,c){
return n(await e.rpc("bs_wa_products",{p_shop:i,p_section:s,p_offset:c})).data??[]},async request(i,s){let c=(n(await e.rpc("bs_wa_request",{p_customer:i,p_product:s})).data??[])[0];if(!c)throw new Error("not_found");return o("shop_request"),c},photoUrl(i){return`${(r?.("SUPABASE_URL")??"").replace(/\/$/,"")}/storage/v1/object/public/bs-photos/${i.split("/").map(encodeURIComponent).join("/")}`}},h=i=>i&&
i.id?{id:i.id,status:String(i.status),destination_name:i.destination_name??null,ride_code:String(i.ride_code??"")}:null,w={async awaiting(i){return h(n(await e.rpc("awaiting_ride_svc",{p_passenger_phone:i})).data)},async open(i){return h(n(await e.rpc("open_ride_svc",{p_passenger_phone:i})).data)},async book(i,s,c){let g=h(n(await e.rpc("auto_wa_book_svc",{p_phone:i,p_transcript:s,p_destination:c})).
data);if(!g)throw new Error("auto_book_failed");return o("auto_booked",{place:c??"?"}),g},async setPlace(i,s){return h(n(await e.rpc("set_destination_svc",{p_ride_id:i,p_destination:s})).data)},async search(i,s,c){let g=n(await e.rpc("start_search_svc",{p_ride_id:i,p_lat:s,p_lng:c})).data??[];return o("auto_search",{drivers:g.length}),g.length},async fromPlace(i,s){let c=n(await e.rpc("auto_wa_pic\
kup_svc",{p_ride_id:i,p_place:s})).data;return o("auto_pickup_place",{place:s,drivers:c}),c==null?null:Number(c)},async radiusKm(){let i=n(await e.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());return Math.round(Number(i.data?.search_radius_m??3e3)/100)/10},async cancel(i){return!!n(await e.rpc("cancel_by_phone_svc",{p_passenger_phone:i})).data?.ok},async say(i,s){let c=n(
await e.rpc("auto_wa_ride_say_svc",{p_phone:i,p_body:s})).data??{};return o("auto_say",{ok:!!c.ok}),{ok:!!c.ok,reason:c.reason}},async register(i,s){let c=n(await e.rpc("auto_wa_register_svc",{p_phone:i,p_name:s})).data??{};return o("auto_register",{ok:!!c.ok,new:!!c.new}),{ok:!!c.ok,code:c.code,new:!!c.new,reason:c.reason}},async hear(i){let s=r?.("SARVAM_API_KEY"),c=r?.("WHATSAPP_ACCESS_TOKEN");
if(!s||!c)return null;try{let g=await y(i,c);if((g.file_size??0)>2e5)return"";let S=await fetch(g.url,{headers:{Authorization:`Bearer ${c}`}});if(!S.ok)return"";let P=new Uint8Array(await S.arrayBuffer());if(P.length>2e5)return"";let k=String(g.mime_type??"audio/ogg").split(";")[0].trim(),E=new FormData;E.append("file",new Blob([P],{type:k}),"voice.ogg"),E.append("model","saaras:v4"),E.append("lan\
guage_code","te-IN");let x=await fetch("https://api.sarvam.ai/speech-to-text",{method:"POST",headers:{"api-subscription-key":s},body:E,signal:AbortSignal.timeout(15e3)});return x.ok?String((await x.json()).transcript??"").trim().slice(0,300):(o("auto_voice_status",{status:x.status}),"")}catch{return o("auto_voice_error"),""}}},b=async i=>{let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim(),
c=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!c||!i.media)return null;let g=await y(i.media.id,c);if((g.file_size??0)>1e6)return{heard:"",say:""};let S=await fetch(g.url,{headers:{Authorization:`Bearer ${c}`}});if(!S.ok)return null;let P=new Uint8Array(await S.arrayBuffer());if(P.length>1e6)return{heard:"",say:""};let k="";for(let x=0;x<P.length;x+=32768)k+=String.fromCharCode(...P.subarray(x,x+32768));let E=String(
g.mime_type??i.media.mime??"audio/ogg").split(";")[0].trim()||"audio/ogg";for(let x of[r?.("VOICE_AI_MODEL"),"gemini-3-flash-preview","gemini-3.8-flash","gemini-3.5-flash"].filter((D,F,V)=>!!D&&V.indexOf(D)===F))try{let D=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${x}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.
timeout(25e3),body:JSON.stringify({contents:[{role:"user",parts:[{text:Do(Date.now())},{inline_data:{mime_type:E,data:btoa(k)}}]}],generationConfig:{maxOutputTokens:400,temperature:0,responseMimeType:"application/json"}})});if(!D.ok){o("voice_status",{model:x,status:D.status});continue}let F=await D.json(),V=String((F?.candidates?.[0]?.content?.parts??[]).filter(we=>!we.thought).map(we=>we.text??"").
join("")).trim(),We=JSON.parse(V.replace(/^```(?:json)?|```$/g,"").trim()),X=(we,or)=>String(We[we]??"").trim().slice(0,or),ve=X("heard",500),se=X("say",500);o("voice_heard",{model:x,heard_chars:ve.length,understood:!!se,later:se==="LATER"});let Ye={when:X("when",20),to:X("to",40),from:X("from",40),for:X("for",40)};return se==="LATER"?{heard:ve,say:se,later:Ye}:{heard:ve,say:se}}catch{o("voice_err\
or",{model:x})}return null},$=i=>i&&i.id?{id:String(i.id),for_whom:i.for_whom??null,destination_name:i.destination_name??null,pickup_place:i.pickup_place??null,pickup_lat:i.pickup_lat==null?null:Number(i.pickup_lat),pickup_lng:i.pickup_lng==null?null:Number(i.pickup_lng),at:i.at??null}:null,O={now:()=>Date.now(),async draft(i){return $(n(await e.rpc("auto_later_get_svc",{p_phone:i})).data)},async set(i,s){
let c=$(n(await e.rpc("auto_later_set_svc",{p_phone:i,p_patch:s})).data);if(!c)throw new Error("later_set_failed");return c},async confirm(i){let s=$(n(await e.rpc("auto_later_confirm_svc",{p_phone:i})).data);if(!s)throw new Error("later_confirm_failed");return o("auto_later_booked"),s},async cancel(i){return Number(n(await e.rpc("auto_later_cancel_svc",{p_phone:i})).data??0)},async drop(i){return Number(
n(await e.rpc("auto_later_drop_svc",{p_phone:i})).data??0)},async list(i){return(n(await e.rpc("auto_later_list_svc",{p_phone:i})).data??[]).map($).filter(s=>!!s)}},I={async page(i){let s=n(await e.rpc("mx_page",{p_word:i})).data;return s?{word:s.word,name:s.name,name_te:s.name_te,area:s.area,open_posts:Number(s.open_posts)||0}:null},async pages(){return(n(await e.rpc("mx_wa_pages")).data??[]).map(
s=>({...s,open_posts:Number(s.open_posts)||0}))}},R=["vault_hold","vault_pick"],J=async i=>(n(await e.rpc("wa_whoami",{p_number:i})).data??[])[0]?.user_id??null,U={async state(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{vault:null,other:!1}:R.includes(s.data.action)?{vault:s.
data.payload,other:!1}:{vault:null,other:!0}},async setPick(i,s){let c=s.slice(0,10).map(g=>({id:g.id,title:g.title.slice(0,120),mime:g.mime,created_at:g.created_at}));n(await e.from("wa_pending").upsert({wa_number:i,action:"vault_pick",payload:{step:"pick",ids:c.map(g=>g.id),items:c},expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clear(i){n(await e.from("wa_pending").delete().eq("\
wa_number",i).in("action",R))},async account(i,s){if(await J(i))return{created:!1};let c=n(await e.rpc("wa_auto_account_user",{p_number:i})).data??null,g=!1;if(!c){let S=await e.auth.admin.createUser({phone:i,phone_confirm:!0,user_metadata:{source:"whatsapp",...s?{full_name:s}:{}}});if(S.error&&o("wa_account_create_error",{err:String(S.error.message).slice(0,120)}),c=S.data?.user?.id??n(await e.rpc(
"wa_auto_account_user",{p_number:i})).data??null,!c)throw new Error("wa_account_failed");g=!S.error}return n(await e.rpc("wa_auto_link",{p_number:i,p_user:c})),o("wa_account",{created:g}),{created:g}},async save(i,s,c){let g=r?.("WHATSAPP_ACCESS_TOKEN");if(!g)throw new Error("not_configured");let S=await J(i);if(!S)throw new Error("not_linked");let P=await y(s.id,g);if((P.file_size??0)>10*1024*1024)
return"too_big";let k=String(P.mime_type??s.mime).toLowerCase().split(";")[0].trim();if(!ft.includes(k))return"bad_type";let E=await fetch(P.url,{headers:{Authorization:`Bearer ${g}`}});if(!E.ok)throw new Error(`media_get_${E.status}`);let x=new Uint8Array(await E.arrayBuffer());if(x.length>10*1024*1024)return"too_big";if(x.length<1)return"bad_type";let D=k==="application/pdf"?"pdf":k.split("/")[1].
replace("jpeg","jpg"),F=`${S}/wa-${crypto.randomUUID()}.${D}`;n(await e.storage.from("customer-vault").upload(F,x,{contentType:k,upsert:!1}));try{n(await e.rpc("wa_add_document",{p_number:i,p_path:F,p_mime:k,p_size:x.length,p_title:c}))}catch(V){if(await e.storage.from("customer-vault").remove([F]),String(V.message).includes("vault_full"))return"limit";throw V}return o("vault_paper_saved",{pdf:k===
"application/pdf"}),"saved"},async papers(i){return n(await e.rpc("wa_my_documents",{p_number:i})).data??[]},async find(i,s){return n(await e.rpc("wa_find_documents",{p_number:i,p_words:s})).data??[]},async remove(i,s){let c=n(await e.rpc("wa_delete_document",{p_number:i,p_doc:s})).data;if(!c)return!1;let g=await e.storage.from("customer-vault").remove([c]);return g.error&&o("vault_remove_file_err\
or",{err:String(g.error.message).slice(0,120)}),o("vault_paper_removed"),!0},async link(i,s){let c=n(await e.rpc("wa_document_path",{p_number:i,p_doc:s})).data;return c?n(await e.storage.from("customer-vault").createSignedUrl(c,600)).data?.signedUrl??null:null}},q={async me(i){let s=n(await e.rpc("auto_wa_driver_me_svc",{p_phone:i})).data??{};return s.ok?{name:String(s.name??""),status:String(s.status),
online:!!s.online,offer:s.offer??null,ride:s.ride??null}:null},async loc(i,s,c){let g=n(await e.rpc("auto_wa_driver_loc_svc",{p_phone:i,p_lat:s,p_lng:c})).data??{};return o("auto_driver_loc",{ok:!!g.ok}),{ok:!!g.ok,reason:g.reason,hours:g.hours}},async off(i){let s=n(await e.rpc("auto_wa_driver_off_svc",{p_phone:i})).data??{};return o("auto_driver_off",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async accept(i,s){
let c=n(await e.rpc("auto_wa_driver_accept_svc",{p_phone:i,p_ride:s})).data??{};return o("auto_driver_accept",{ok:!!c.ok,reason:c.reason??""}),{ok:!!c.ok,reason:c.reason,passenger_phone:c.passenger_phone,destination_name:c.destination_name,pickup_place:c.pickup_place,pickup_lat:c.pickup_lat,pickup_lng:c.pickup_lng}},async skip(i,s){let c=n(await e.rpc("auto_wa_driver_skip_svc",{p_phone:i,p_ride:s})).
data??{};return o("auto_driver_skip",{ok:!!c.ok}),{ok:!!c.ok}},async arrived(i){let s=n(await e.rpc("auto_wa_driver_arrived_svc",{p_phone:i})).data??{};return o("auto_driver_arrived",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async start(i,s){let c=n(await e.rpc("auto_wa_driver_start_svc",{p_phone:i,p_code:s})).data??{};return o("auto_driver_start",{ok:!!c.ok,reason:c.reason??""}),{ok:!!c.ok,reason:c.
reason,left:c.left,already:!!c.already}},async done(i){let s=n(await e.rpc("auto_wa_driver_done_svc",{p_phone:i})).data??{};return o("auto_driver_done",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason,online:!!s.online}},async say(i,s){let c=n(await e.rpc("auto_wa_driver_say_svc",{p_phone:i,p_body:s})).data??{};return{ok:!!c.ok,reason:c.reason}}},le=p?{admins:(r?.("WA_ADMIN_NUMBERS")||r?.("WA_TEST_RECIPIEN\
TS")||"").split(",").map(i=>i.trim()).filter(i=>/^\d{6,15}$/.test(i)),async join(i,s,c,g){let S=await crypto.subtle.importKey("raw",new TextEncoder().encode(m),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),P=await crypto.subtle.sign("HMAC",S,new TextEncoder().encode(`ka-wa:${i}`)),k=[...new Uint8Array(P)].map(x=>x.toString(16).padStart(2,"0")).join(""),E=String(n(await e.rpc("ka_join",{p_key:k,p_role:s,
p_name:c,p_letters:g})).data);return o("ka_join",{role:s}),{code:E,key:k}}}:void 0,ee=async(i,s)=>{let c=r?.("WHATSAPP_ACCESS_TOKEN");if(!c)throw new Error("not_configured");let g=await y(i,c);if((g.file_size??0)>10*1024*1024)return"too_big";let S=String(g.mime_type??s).toLowerCase().split(";")[0].trim();if(!ut.includes(S))return"bad_type";let P=await fetch(g.url,{headers:{Authorization:`Bearer ${c}`}});
if(!P.ok)throw new Error(`media_get_${P.status}`);let k=new Uint8Array(await P.arrayBuffer());return k.length>10*1024*1024?"too_big":k.length<1?"bad_type":{bytes:k,mime:S}},he={appUrl:r?.("HJ_APP_URL")||"https://karimnagar-health-connect.lovable.app",async state(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.
expires_at).getTime()<Date.now()?{hj:null,other:!1}:s.data.action==="hj_resume"?{hj:s.data.payload,other:!1}:{hj:null,other:!0}},async set(i,s){n(await e.from("wa_pending").upsert({wa_number:i,action:"hj_resume",payload:s,expires_at:new Date(Date.now()+60*6e4).toISOString()}))},async clear(i){n(await e.from("wa_pending").delete().eq("wa_number",i))},async read(i){let s=(r?.("GEMINI_API_KEY")??r?.(
"GEMMA_API_KEY")??"").trim();if(!s)return null;let c=[{text:en}];if("text"in i)c.push({text:`Details:
`+i.text.slice(0,4e3)});else{let g=await ee(i.media.id,i.media.mime);if(typeof g=="string")return null;let S="";for(let P=0;P<g.bytes.length;P+=32768)S+=String.fromCharCode(...g.bytes.subarray(P,P+32768));c.push({inline_data:{mime_type:g.mime,data:btoa(S)}})}for(let g of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((S,P,k)=>!!S&&k.indexOf(S)===P))try{let S=await fetch(`h\
ttps://generativelanguage.googleapis.com/v1beta/models/${g}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(4e4),body:JSON.stringify({contents:[{role:"user",parts:c}],generationConfig:{maxOutputTokens:800,temperature:0,responseMimeType:"application/json"}})});if(!S.ok){o("hj_read_status",{model:g,status:S.status});continue}let P=await S.
json(),k=String((P?.candidates?.[0]?.content?.parts??[]).filter(x=>!x.thought).map(x=>x.text??"").join("")).trim(),E=tn(JSON.parse(k.replace(/^```(?:json)?|```$/g,"").trim()));return o("hj_read",{model:g,ok:!!E}),E}catch{o("hj_read_error",{model:g})}return null},async finish(i,s,c){let g=await ee(c.id,c.mime);if(typeof g=="string")return g;let S=g.mime==="application/pdf"?"pdf":g.mime.split("/")[1].
replace("jpeg","jpg"),P=`${i}/${crypto.randomUUID()}.${S}`;n(await e.storage.from("hj-proofs").upload(P,g.bytes,{contentType:g.mime,upsert:!1}));let E=[...n(await e.from("hj_wa_profiles").select("proof_paths").eq("wa_number",i).maybeSingle()).data?.proof_paths??[],P].slice(-5),x=n(await e.from("hj_wa_profiles").upsert({wa_number:i,profile:s,proof_paths:E,status:"pending",updated_at:new Date().toISOString()},
{onConflict:"wa_number"}).select("code").single());return o("hj_profile_saved",{pdf:g.mime==="application/pdf"}),{code:x.data.code}}},ne=i=>({id:String(i.id),code:String(i.code),title:String(i.title),place:String(i.place),pay:String(i.pay??""),note:String(i.note??""),employer:String(i.employer_number),status:String(i.status)}),z="id, code, title, place, pay, note, employer_number, status",gt=i=>i?
{number:String(i.wa_number),code:String(i.code),p:i.profile,proofs:i.proof_paths??[]}:null,Fe={async state(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{st:null,other:!1}:s.data.action==="hj_jobs"?{st:s.data.payload,other:!1}:{st:null,other:!0}},async set(i,s,c=1){n(await e.
from("wa_pending").upsert({wa_number:i,action:"hj_jobs",payload:s,expires_at:new Date(Date.now()+c*36e5).toISOString()}))},async offer(i,s,c){return(await Fe.state(i)).other?!1:(await Fe.set(i,s,c),!0)},async clear(i){n(await e.from("wa_pending").delete().eq("wa_number",i).eq("action","hj_jobs"))},async open(i){return(n(await e.from("hj_wa_jobs").select(z).eq("status","open").gt("closes_at",new Date().
toISOString()).order("created_at",{ascending:!1}).limit(i)).data??[]).map(ne)},async get(i){let s=n(await e.from("hj_wa_jobs").select(z+", closes_at").eq("code",i).maybeSingle());if(!s.data)return null;let c=ne(s.data);return new Date(String(s.data.closes_at)).getTime()<Date.now()?{...c,status:"closed"}:c},async post(i,s){if((n(await e.from("hj_wa_jobs").select("id",{count:"exact",head:!0}).eq("em\
ployer_number",i).eq("status","open")).count??0)>=10)return"too_many";let g=n(await e.from("hj_wa_jobs").insert({employer_number:i,title:s.title,place:s.place,pay:s.pay,note:s.note}).select("code").single());return o("wajob_posted",{}),{code:String(g.data.code)}},async mine(i){let c=(n(await e.from("hj_wa_jobs").select(z).eq("employer_number",i).eq("status","open").order("created_at",{ascending:!1}).
limit(10)).data??[]).map(ne);if(!c.length)return[];let S=n(await e.from("hj_wa_applications").select("job_id, seeker_number, status").in("job_id",c.map(x=>x.id)).order("created_at")).data??[],P=[...new Set(S.map(x=>x.seeker_number))],k=P.length?n(await e.from("hj_wa_profiles").select("wa_number, code").in("wa_number",P)):{data:[]},E=new Map((k.data??[]).map(x=>[x.wa_number,x.code]));return c.map(x=>({
...x,applicants:S.filter(D=>D.job_id===x.id).map(D=>({code:E.get(D.seeker_number)??"HJ-?",status:D.status}))}))},async close(i,s){return(n(await e.from("hj_wa_jobs").update({status:"closed"}).eq("code",s).eq("employer_number",i).eq("status","open").select("id")).data??[]).length>0},async seeker(i){let s=n(await e.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("wa_number",
i).maybeSingle());return gt(s.data)},async apply(i,s){let c=await e.from("hj_wa_applications").insert({job_id:s.id,seeker_number:i});if(c.error){if(c.error.code==="23505")return"again";throw new Error(c.error.message)}return o("wajob_applied",{}),"ok"},async shortlist(i,s,c){let g=n(await e.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("code",s).maybeSingle()),S=gt(g.data);
if(!S)return null;let P=e.from("hj_wa_applications").select(`id, status, created_at, hj_wa_jobs!inner(${z})`).eq("seeker_number",S.number).in("status",["applied","shortlisted"]).eq("hj_wa_jobs.employer_number",i).eq("hj_wa_jobs.status","open");c&&(P=P.eq("hj_wa_jobs.code",c));let E=(n(await P.order("created_at",{ascending:!1}).limit(1)).data??[])[0];return E?(n(await e.from("hj_wa_applications").update(
{status:"shortlisted",updated_at:new Date().toISOString()}).eq("id",String(E.id))),o("wajob_shortlisted",{}),{job:ne(E.hj_wa_jobs),seeker:S}):null},async share(i,s,c){let S=(n(await e.from("hj_wa_applications").select(`id, hj_wa_jobs!inner(${z})`).eq("seeker_number",i).eq("status","shortlisted").eq("hj_wa_jobs.code",s).limit(1)).data??[])[0];return S?(n(await e.from("hj_wa_applications").update({status:c?
"shared":"declined",updated_at:new Date().toISOString()}).eq("id",String(S.id))),o("wajob_share",{yes:c}),{job:ne(S.hj_wa_jobs)}):null},async startResume(i,s){return[{text:await Pe({id:"jobs-menu",from:i,text:"HEALTH JOBS",kind:"text",phoneNumberId:null},s,he)??""}]},async proofLinks(i){let s=[];for(let c of i.slice(-3)){let g=await e.storage.from("hj-proofs").createSignedUrl(c,600);g.data?.signedUrl&&
s.push(g.data.signedUrl)}return s}};return{hj:he,waJobs:Fe,kaJoin:le,jobs:I,vault:U,store:a,ops:u,seva:f,shops:l,autos:w,voice:b,later:O,drivers:q,background:t,log:o,async specialDue(){let i=n(await e.rpc("special_wa_due_svc")).data??[],s=[];for(let c of i){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());
s.push({row:c,phoneNumberId:g.data?.phone_number_id??null})}return s},async driverNews(){let i=n(await e.rpc("auto_wa_driver_due_svc")).data??[],s=[];for(let c of i){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:c,phoneNumberId:g.data?.phone_number_id??null})}return s},async autoMsgs(){
let i=n(await e.rpc("auto_wa_msgs_due_svc")).data??[],s=[];for(let c of i){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({...c,phoneNumberId:g.data?.phone_number_id??null})}return s},async replyOk(i){return n(await e.rpc("wa_reply_ok",{p_number:i})).data===!0},guard:{async check(i,s){return String(
n(await e.rpc("wa_guard_check",{p_number:i,p_signals:s})).data??"ok")},async held(i){return n(await e.rpc("wa_guard_held",{p_number:i})).data===!0}},async newsKeyOk(i){return n(await e.rpc("auto_wa_key_ok",{p_key:i})).data===!0},async autoNews(){let i=n(await e.rpc("auto_wa_due_svc")).data??[],s=[];for(let c of i){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.
phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:c,phoneNumberId:g.data?.phone_number_id??null})}return s},async enqueue(i,s){let c=await e.from("whatsapp_webhook_queue").insert({event_key:i,payload:s}).select("id").single();return c.error?.code==="23505"?"duplicate":(n(c),{id:c.data.id})},async claim(i){return n(await e.from("whatsapp_webhook_queue").update({status:"\
processing"}).eq("id",i).eq("status","pending").lte("available_at",new Date().toISOString()).select("id, payload, attempts").maybeSingle()).data??null},async pending(i){return(n(await e.from("whatsapp_webhook_queue").select("id").eq("status","pending").lte("available_at",new Date().toISOString()).order("attempts").order("created_at").limit(i)).data??[]).map(c=>c.id)},async finish(i){n(await e.from(
"whatsapp_webhook_queue").update({status:"completed",processed_at:new Date().toISOString(),last_error:null}).eq("id",i))},async fail(i,s,c){let g=Math.min(3600,30*2**s);n(await e.from("whatsapp_webhook_queue").update({status:s>=Lo?"failed":"pending",attempts:s,last_error:c,available_at:new Date(Date.now()+g*1e3).toISOString()}).eq("id",i))},async archive(i){let{messages:s,statuses:c}=Te(i),g=(i?.entry??
[]).flatMap(S=>S?.changes??[]).map(S=>S?.value??{});for(let S of g){let P=S?.metadata?.phone_number_id??null;for(let k of S?.messages??[]){if(!s.some(x=>x.id===k?.id))continue;let E=Number(k.timestamp);n(await e.from("whatsapp_inbox").upsert({wa_message_id:k.id,phone_number_id:P,from_number:k.from,contact_name:S?.contacts?.[0]?.profile?.name??null,msg_type:k.type??null,text_body:k.text?.body??null,
media_id:k.image?.id??k.document?.id??k.audio?.id??k.video?.id??null,sent_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:k},{onConflict:"wa_message_id",ignoreDuplicates:!0}))}for(let k of S?.statuses??[]){if(!c.some(D=>D.id===k?.id))continue;let E=Number(k.timestamp),x=k.errors?.[0];n(await e.from("whatsapp_status").insert({wa_message_id:k.id,phone_number_id:P,recipient:k.recipient_id??
null,status:k.status??null,error_code:x?.code??null,error_title:x?.title??null,error_message:x?.message??null,error_details:x?.error_data?.details??null,status_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:k}))}}}}}Deno.serve(e=>{let t=o=>Deno.env.get(o),r=Jo(t("SUPABASE_URL"),t("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:!1}});return nr(e,rr(r,o=>{let a=globalThis.EdgeRuntime;a?.waitUntil?a.waitUntil(o):o.catch(()=>{})},t),t)});
