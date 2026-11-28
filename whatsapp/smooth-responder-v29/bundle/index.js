// Built by scripts/bundle-bot.mjs from whatsapp/smooth-responder-v29 — do not edit; change the source and rebuild.
import{createClient as Lo}from"npm:@supabase/supabase-js@2";var Qn={patient:"patient",chemist:"chemist",distributor:"distributor",doctor:"doctor",hospital:"hospital",business:"business",search:"visitor"};function mt(e,t){if(!t||e.get("hub.mode")!=="subscribe"||!ft(e.get("hub.verify_token")??"",t))return null;let r=e.get("hub.challenge");return r&&/^[A-Za-z0-9_-]{1,200}$/.test(r)?r:null}function ft(e,t){if(e.length!==t.length)return!1;let r=0;for(let n=0;n<
e.length;n++)r|=e.charCodeAt(n)^t.charCodeAt(n);return r===0}async function Xn(e,t){let r=await crypto.subtle.importKey("raw",new TextEncoder().encode(e),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=typeof t=="string"?new TextEncoder().encode(t):t,o=await crypto.subtle.sign("HMAC",r,n);return[...new Uint8Array(o)].map(a=>a.toString(16).padStart(2,"0")).join("")}async function gt(e,t,r){if(!r||!t)return!1;
let n=/^sha256=([0-9a-fA-F]{64})$/.exec(t.trim())?.[1];if(!n)return!1;let o=await Xn(r,e);return ft(n.toLowerCase(),o)}function xe(e){let t=[],r=[],n=e?.entry;if(!Array.isArray(n))return{messages:t,statuses:r};for(let o of n)for(let a of Array.isArray(o?.changes)?o.changes:[]){let c=a?.value??{},p=typeof c.metadata?.phone_number_id=="string"?c.metadata.phone_number_id:null,m=Array.isArray(c.contacts)?
c.contacts:[];for(let d of Array.isArray(c.messages)?c.messages:[]){if(typeof d?.id!="string"||typeof d.from!="string"||!/^\d{6,15}$/.test(d.from))continue;let f=String(d.type??"unknown"),_=f==="text"?String(d.text?.body??""):f==="interactive"?String(d.interactive?.button_reply?.id??d.interactive?.list_reply?.id??""):f==="button"?String(d.button?.payload??""):"",y=f==="image"?d.image:f==="document"?
d.document:f==="audio"?d.audio:null,l=y&&typeof y.id=="string"&&/^[0-9A-Za-z_-]{1,100}$/.test(y.id)?{id:y.id,mime:String(y.mime_type??"").toLowerCase().split(";")[0].trim(),filename:typeof y.filename=="string"?y.filename.slice(0,120):null,...typeof y.caption=="string"&&y.caption.trim()?{caption:y.caption.slice(0,1e3)}:{}}:void 0,h=d.context?.forwarded===!0||d.context?.frequently_forwarded===!0,w=Number(
d.location?.latitude),b=Number(d.location?.longitude),S=f==="location"&&Number.isFinite(w)&&Number.isFinite(b)&&Math.abs(w)<=90&&Math.abs(b)<=180?{lat:w,lng:b}:void 0,x=m.find(N=>N?.wa_id===d.from)?.profile?.name,I=typeof x=="string"&&x.trim()?x.trim().slice(0,40):void 0;t.push({id:d.id,from:d.from,text:_.slice(0,4e3),kind:f,phoneNumberId:p,...l?{media:l}:{},...h?{forwarded:!0}:{},...S?{loc:S}:{},
...I?{name:I}:{}})}for(let d of Array.isArray(c.statuses)?c.statuses:[]){if(typeof d?.id!="string")continue;let f=Array.isArray(d.errors)?d.errors[0]:null,_=Number(d.timestamp);r.push({id:d.id,status:String(d.status??""),at:Number.isFinite(_)&&_>0?new Date(_*1e3).toISOString():null,error:f?`${f.code??""} ${f.title??""}`.trim():null})}}return{messages:t,statuses:r}}function er(e){let t=e.trim().toLowerCase();
if(/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(t))return"stop";if(/^(start|subscribe)$/.test(t))return"start";if(/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(t))return"menu";if(t==="lang_te"||t==="తెలుగు"||t==="telugu")return"lang_te";if(t==="lang_en"||t==="english")return"lang_en";if(t==="1"||/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.
test(t))return"patient";if(t==="2"||/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(t))return"chemist";if(t==="3"||/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(t))return"distributor";if(t==="4"||/^(doctor|clinic|డాక్టర్|క్లినిక్)$/.test(t))return"doctor";if(t==="5"||/^(hospital|ఆసుపత్రి|హాస్పిటల్)$/.
test(t))return"hospital";if(t==="6"||/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(t))return"business";if(t==="7"||/^(search|find|ambulance|108|వెతకండి)$/.test(t))return"search";if(t==="hotel"||t==="హోటల్")return"hotel";if(/^(demo|డెమో|shop demo)$/.test(t))return"demo";let r=/^d\s*([1-4])$/.exec(t);if(r)return`demo_${r[1]}`;if(/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.
test(t))return"hdemo";let n=/^h\s*([1-5])$/.exec(t);return n?`hdemo_${n[1]}`:"unknown"}var ht="https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site",pt={search:"/directory",chemist:"/roles/chemist",distributor:"/roles/distributor",patient:"/roles/patient",doctor:"/roles/doctor",hospital:"/roles/hospital",business:"/business-app"},B={patient:["రోగి / కుటుంబం","Patient \
/ family"],chemist:["మెడికల్ షాప్","Medical shop"],distributor:["డిస్ట్రిబ్యూటర్","Distributor"],doctor:["డాక్టర్ / క్లినిక్","Doctor / clinic"],hospital:["ఆసుపత్రి","Hospital"],business:["ఇతర షాప్ / వ్యాపారం","Other shop / business"],search:["ఆసుపత్రి, అంబులెన్స్ వెతకడం",
"Find hospital / ambulance"]},tr={te:{demo:`🛍\uFE0F లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం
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
Menu: DEMO`}},nr={te:{hdemo:`🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం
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
Menu: HDEMO`}},rr=e=>e==="demo"||e.startsWith("demo_")||e==="hdemo"||e.startsWith("hdemo_");function he(e,t,r){let n=t==="te",o=a=>`${r.replace(/\/$/,"")}${a}`;switch(e){case"stop":return n?"మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి.":"You will not get more messages. Send START to opt back in.";case"start":case"menu":case"\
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
🛺 ఆటో కావాలంటే AUTO అని పంపండి లేదా ఎక్కడికి వెళ్ళాలో వాయిస్ మెసేజ్ పంపండి. ముందుగా (రేపు) బుక్ చేయడానికి LATER.
💼 ఉద్యోగాలు: JOBS – ఉద్యోగాలు చూసి అప్లై · HEALTH JOBS – మీ రెజ్యూమ్ · POST JOB – ఉద్యోగం ఇవ్వడానికి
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
🛺 Need an auto? Send AUTO, or a voice note saying where to go. To book for later (e.g. tomorrow), send LATER.
💼 Jobs: JOBS – see jobs and apply · HEALTH JOBS – send your resume · POST JOB – to hire
📁 Send a photo or PDF to keep it in your free Fingertip Vault (MY PAPERS to see them).
Send TELUGU for Telugu. Send STOP to opt out.`;case"demo":case"demo_1":case"demo_2":case"demo_3":case"demo_4":return tr[t][e];case"hdemo":case"hdemo_1":case"hdemo_2":case"hdemo_3":case"hdemo_4":case"hdemo_5":return nr[t][e];case"hotel":return(n?"Fingertip Easy Hotel యాప్ తెరవండి: ":"Open Fingertip Easy Hotel: ")+ht;case"lang_te":return he("menu","te",r);case"lang_en":return he(
"menu","en",r);case"search":case"patient":case"chemist":case"distributor":case"doctor":case"hospital":case"business":{let a=B[e][n?0:1];return n?`✅ ${a}
మీ యాప్ ఇక్కడ తెరవండి (ఉచితం):
${o(pt[e])}${e==="business"?`
🛍\uFE0F వాట్సాప్\u200Cలో ఉచిత షాప్ కోసం SHOP పంపండి.`:""}
మెనూ కోసం 0 పంపండి.`:`✅ ${a}
Open your app here (free):
${o(pt[e])}${e==="business"?`
🛍\uFE0F For a free shop on WhatsApp, send SHOP.`:""}
Send 0 for the menu.`}}}var or={app_notice:{category:"UTILITY",params:["ref"]}};function _t(e,t,r,n){let o=or[t];if(!/^\d{6,15}$/.test(e))throw new Error("bad_number");if(r.length!==o.params.length||r.some(a=>!/^[A-Za-z0-9 \-#/]{1,40}$/.test(a)))throw new Error("bad_params");return{messaging_product:"whatsapp",to:e,type:"template",template:{name:t,language:{code:n==="te"?"te":"en"},components:[{type:"\
body",parameters:r.map(a=>({type:"text",text:a}))}]}}}var Fe={dry_run:0,accepted:1,sent:2,delivered:3,read:4,failed:5};function wt(e,t){return t in Fe&&(Fe[t]??0)>(Fe[e]??0)?t:e}function ir(e,t){let r=t.replace(/\s+/g," ").trim().slice(0,300);return r?e==="te"?`🎤 మీరు చెప్పింది: "${r}"`:`🎤 I heard: "${r}"`:e==="te"?"🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా ట\
ైప్ చేయండి. మెనూ కోసం 0.":"🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu."}function Ye(e,t){let r=e.to??t;if(!/^\d{6,15}$/.test(r))return null;let n={messaging_product:"whatsapp",to:r};if(e.image){let o=e.image.id&&/^[0-9A-Za-z_-]{1,100}$/.test(e.image.id)?{id:e.image.id}:e.image.link&&/^https:\/\/[^\s]+$/.test(e.image.link)?
{link:e.image.link}:null;return o?{...n,type:"image",image:{...o,...e.image.caption?{caption:e.image.caption.slice(0,1e3)}:{}}}:null}if(e.document)return/^https:\/\/[^\s]+$/.test(e.document.link)?{...n,type:"document",document:{link:e.document.link,...e.document.filename?{filename:e.document.filename.slice(0,120)}:{},...e.document.caption?{caption:e.document.caption.slice(0,1e3)}:{}}}:null;if(!e.text)
return null;if(e.askLocation)return{...n,type:"interactive",interactive:{type:"location_request_message",body:{text:e.text.slice(0,1024)},action:{name:"send_location"}}};if(e.buttons?.length){let o=e.buttons.slice(0,3).filter(a=>/^[\x21-\x7e]{1,256}$/.test(a.id)&&a.title.trim());if(o.length)return{...n,type:"interactive",interactive:{type:"button",body:{text:e.text.slice(0,1024)},action:{buttons:o.
map(a=>({type:"reply",reply:{id:a.id,title:a.title.trim().slice(0,20)}}))}}}}return{...n,type:"text",text:{body:e.text.slice(0,4096),preview_url:!1}}}async function yt(e,t,r,n,o,a){let{messages:c,statuses:p}=xe(e);for(let m of p)await t.applyStatus(m);for(let m of c){if(!await t.claimEvent(m.id,m.from,m.kind))continue;let d=m;if(a&&d.kind==="audio"&&d.media){let _=await t.getContact(d.from),y=!_||
_.opted_in?await a(d).catch(()=>null):null;if(y){let l=_?.lang??"te",h=await r({messaging_product:"whatsapp",to:d.from,type:"text",text:{body:ir(l,y.say?y.heard||y.say:""),preview_url:!1}},d.phoneNumberId);if(await t.recordOutbound({to:d.from,kind:"reply",reply_to:`${d.id}#heard`,wa_message_id:h.id,status:h.status,error:h.error}),!y.say){await t.upsertContact(d.from,_?{}:{opted_in:!0,lang:l}),await t.
finishEvent(d.id,"voice_unheard",null);continue}let{media:w,...b}=d;d=y.say==="LATER"?{...b,kind:"text",text:"LATER",later:y.later??{}}:{...b,kind:"text",text:y.say.slice(0,4e3)}}}let f=er(d.text);try{let _=await t.getContact(d.from),y=_?.lang??"te";if(f==="lang_te"&&(y="te"),f==="lang_en"&&(y="en"),f==="stop"?await t.upsertContact(d.from,{opted_in:!1,lang:y}):f==="start"||!_?await t.upsertContact(
d.from,{opted_in:!0,lang:y}):await t.upsertContact(d.from,{lang:y}),_&&!_.opted_in&&f!=="start"&&f!=="stop"){await t.finishEvent(d.id,f,null);continue}let h=!(f==="stop"||f==="start"||f==="lang_te"||f==="lang_en"||f==="hotel"||rr(f))&&o?await o(d,y):void 0,w=Qn[f];if(w&&h===void 0&&await t.upsertContact(d.from,{segment:w,segment_at:new Date().toISOString()}),Array.isArray(h)){let S=0;for(let x of h){
let I=Ye(x,d.from);if(!I)continue;let N=await r(I,d.phoneNumberId),J=String(I.to);await t.recordOutbound({to:J,kind:J===d.from?"reply":"alert",reply_to:S===0?d.id:`${d.id}#${S}`,wa_message_id:N.id,status:N.status,error:N.error}),S++}await t.finishEvent(d.id,f,null);continue}let b=h!==void 0?h:he(f,y,n);if(b){let S={messaging_product:"whatsapp",to:d.from},x={...S,type:"text",text:{body:b,preview_url:!1}},
I=f==="hotel"?await r({...S,type:"interactive",interactive:{type:"cta_url",body:{text:y==="te"?"Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి.":"Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted."},action:{name:"cta_url",parameters:{display_text:"Open Hotel App",url:ht}}}},d.phoneNumberId):
await r(x,d.phoneNumberId);f==="hotel"&&I.status==="failed"&&/^4\d\d /.test(I.error??"")&&(I=await r(x,d.phoneNumberId)),await t.recordOutbound({to:d.from,kind:"reply",reply_to:d.id,wa_message_id:I.id,status:I.status,error:I.error})}await t.finishEvent(d.id,f,null)}catch(_){throw await t.finishEvent(d.id,f,String(_.message).slice(0,300)),_}}return{messages:c.length,statuses:p.length}}var ve=["Medicine information","Bills & receipts","Warranty","Offers","Recipes","Learning","Family","Travel","Work","Home","Other"],ar=10,St=/https?:\/\/[^\s<>"'`]+/gi;function Ve(e){let t=[];for(let r of e.match(St)??[]){let n=r.replace(/[).,!?;:*_~]+$/,"");if(n.length<=2e3&&!t.includes(n)&&t.push(n),t.length===ar)break}return t}function bt(e){if(!e)return null;let t="";try{t=new URL(e).hostname.
replace(/^www\.|^m\./,"").toLowerCase()}catch{return null}let r=[[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)(youtube\.com|youtu\.be)$/,"YouTube"],[/(^|\.)(facebook\.com|fb\.watch)$/,"Facebook"],[/(^|\.)(wa\.me|whatsapp\.com)$/,"WhatsApp"],[/(^|\.)(x\.com|twitter\.com)$/,"X"],[/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/,"Google Maps"],[/(^|\.)sharechat\.com$/,"ShareChat"],[/(^|\.)linkedin\.com$/,
"LinkedIn"],[/(^|\.)amazon\.(in|com)$/,"Amazon"],[/(^|\.)flipkart\.com$/,"Flipkart"]];for(let[n,o]of r)if(n.test(t))return o;return t.slice(0,40)||null}function $t(e,t){let r=Ve(e),n=e.replace(St," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim();if(r.length){let o=n.split(`
`)[0].trim().slice(0,200),a=n.length>o.length?n.slice(0,2e3):null;return r.map(c=>({kind:"link",url:c,title:o||bt(c),note:a?`WhatsApp: ${a}`.slice(0,2e3):"WhatsApp",source:bt(c)}))}return t&&n?[{kind:"note",url:null,title:null,note:n.slice(0,2e3),source:"WhatsApp"}]:[]}var sr=e=>ve.map((t,r)=>`${r+1} – ${t}`).join(`
`)+D(e,`
(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)`,`
(No reply keeps it in Other.)`),Ge=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"];function cr(e){let t=e.trim(),r=t.toLowerCase(),n=/^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(t);if(n)return{t:"link",code:n[1]};let o=/^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(t);if(o&&/\d/.test(o[1]+o[2])&&
/[a-z]/i.test(o[1]+o[2]))return{t:"join",code:(o[1]+o[2]).toUpperCase()};if(/^(unlink|అన్\u200Cలింక్)$/i.test(r))return{t:"unlink"};if(/^(yes|y|ok|confirm|అవును|సరే)$/i.test(r))return{t:"yes"};if(/^(no|n|cancel|వద్దు|రద్దు)$/i.test(r))return{t:"no"};if(/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(r))return{t:"shop"};if(/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.
test(r))return{t:"help"};if(/^\d{1,2}$/.test(t))return{t:"pick",n:Number(t)};let a=/^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(t);if(a)return{t:"note",text:a[1].trim()};let c=/^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(t);return c?{t:"order",items:ur(c[1])}:{t:"other"}}function ur(e){let t=[];for(let r of e.
split(/[,;\n]+/)){let n=r.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,"").trim();if(!n)continue;let o=1,a=/^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(n),c=/^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(n);if(a&&(a[2]??a[3]??a[4])?(n=a[1].trim(),o=Number(a[2]??a[3]??a[4])):c&&(o=Number(c[1]),
n=c[2].trim()),!(!n||n.length>120||o<1||o>1e3)&&(t.push({name:n,qty:o}),t.length===20))break}return t}var D=(e,t,r)=>e==="te"?t:r;function We(e,t){return D(e,`ఇది యాప్\u200Cలో మాత్రమే చేయవచ్చు: ${t}`,`This is done in the app only: ${t}`)}function Ke(e,t){return D(e,`ఫోటోలు, పత్రాలు యాప్\u200Cలో చేర్చండి: ${t}\
/my-records?task=records`,`Please add photos and documents in the app: ${t}/my-records?task=records`)}function dr(e,t){return D(e,`ముందు మీ వాట్సాప్\u200Cను యాప్\u200Cతో లింక్ చేయండి: ${t}/whatsapp-link తెరిచి, చూపిన కోడ్\u200Cను LINK 123456 లా ఇక్కడ పంపండి.`,`First link this What\
sApp to your account: open ${t}/whatsapp-link and send the code shown there here, like LINK 123456.`)}function qe(e,t){let r=t?D(e,`నమస్తే ${t} 🙏`,`Hi ${t} 🙏`):D(e,"నమస్తే 🙏","Hi 🙏"),n=(he("menu",e,"")??"").split(`
`).slice(1).join(`
`);return`${r}
${n}
`+D(e,`• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Fingertip Vault → Saved లో సేవ్
• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి`,`• Forward any link or message here – saved to Fingertip Vault → Saved
• UNLINK – remove this number's link`)}async function kt(e,t,r,n){let o=r.replace(/\/$/,""),a=e.media?{t:"other"}:cr(e.text);if(a.t==="link"){let m=await n.claimLink(e.from,a.code);if(m==="linked"){let d=await n.whoami(e.from);return D(t,`లింక్ అయింది ✅
`,`Linked ✅
`)+qe(t,d.first_name)}return m==="too_many"?D(t,"చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.","Too many wrong tries. Get a new code in the app after an hour."):D(t,"కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.",
"That code is wrong or expired. Get a new code in the app.")}if(a.t==="join"){let m=await n.shopByCode(a.code);return m?D(t,`${m} లో చేరడానికి ఈ లింక్ నొక్కి సైన్ ఇన్ చేయండి:
${o}/join/${a.code}`,`To join ${m}, tap this link and sign in:
${o}/join/${a.code}`):D(t,"ఈ షాప్ కోడ్ కనబడలేదు. షాప్\u200Cను సరైన కోడ్ అడగండి.","That shop code was not found. Ask the shop for the right code.")}let c=await n.whoami(e.from);if(!c.linked)return a.t==="order"?We(t,o):e.media?Ke(t,o):a.t==="shop"||a.t==="unlink"||a.t==="yes"||a.t==="note"||a.t==="other"&&(e.forwarded||Ve(e.text).
length)?dr(t,o):void 0;if(a.t==="unlink")return await n.unlink(e.from),D(t,"ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే యాప్\u200Cలో లింక్ చేయండి.","This number is no longer linked. You can link it again from the app.");if(!e.media&&(a.t==="note"||a.t==="other"&&(Ve(e.text).length>0||e.forwarded))){let m=a.
t==="note"?$t(a.text,!0):$t(e.text,!!e.forwarded);if(!m.length)return qe(t,c.first_name);let d;try{d=await n.saveItems(e.from,m)}catch(h){if(String(h.message).includes("saved_limit"))return D(t,`మీ వాల్ట్\u200Cలో 10 000 అంశాలు ఉన్నాయి. పాతవి తీసివేయండి: ${o}/vault/saved`,`Your Vault has 10 000 saved items. Remove old ones: ${o}\
/vault/saved`);throw h}let f=`${o}/vault/saved`;if(!d.ids.length)return D(t,`ఇది ఇప్పటికే మీ Fingertip Vault లో ఉంది: ${f}`,`Already in your Fingertip Vault: ${f}`);await n.setPending(e.from,{action:"item_category",ids:d.ids});let _=m.find(h=>h.kind==="note")?D(t,"నోట్","Note"):(m[0].title??m[0].url??"").slice(0,80),y=d.ids.length===1?D(t,`Fingertip Va\
ult లో సేవ్ అయింది ✅ ${_}`,`Saved to Fingertip Vault ✅ ${_}`):D(t,`${d.ids.length} లింకులు Fingertip Vault లో సేవ్ అయ్యాయి ✅`,`${d.ids.length} links saved to Fingertip Vault ✅`),l=d.duplicates?D(t,` (${d.duplicates} ఇప్పటికే ఉన్నాయి)`,` (${d.duplicates} already there)`):"";return`${y}${l}
${D(t,"విభాగం? సంఖ్య పంపండి:","Category? Reply a number:")}
${sr(t)}
${f}`}if(e.media)return Ke(t,o);let p=await n.getPending(e.from);if(a.t==="no")return p?(await n.clearPending(e.from),D(t,"రద్దు చేశాం.","Cancelled.")):D(t,"రద్దు చేయడానికి ఏమీ లేదు.","Nothing to cancel.");if(a.t==="pick"&&p?.action==="save_media")return await n.clearPending(e.from),Ke(t,o);if(a.t==="pick"&&p?.action==="item_category"){
let m=ve[a.n-1];return m?(await n.setItemCategory(e.from,p.ids,m),await n.clearPending(e.from),D(t,`విభాగం: ${m} ✅ ${o}/vault/saved`,`Category: ${m} ✅ ${o}/vault/saved`)):D(t,`1 నుండి ${ve.length} వరకు సంఖ్య పంపండి.`,`Reply a number from 1 to ${ve.length}.`)}if(a.t==="pick"&&p?.action==="pick_shop"||a.t==="yes"&&p?.action==="order")return await n.
clearPending(e.from),We(t,o);if(a.t==="yes")return D(t,"నిర్ధారించడానికి ఏమీ లేదు.","Nothing waiting for YES.");if(a.t==="order")return We(t,o);if(a.t==="shop")return D(t,`మీ షాపులు యాప్\u200Cలో: ${o}/my-shops`,`Your shops are in the app: ${o}/my-shops`);if(a.t!=="pick"&&(a.t==="help"||a.t==="other"))return qe(t,c.first_name)}var L=(e,t,r)=>e==="te"?t:r,se=(e,t)=>t==="te"?e.te:e.en,le=(e,t,r)=>t==="a"?r==="te"?e.a_te:e.a_en:r==="te"?e.b_te:e.b_en,lr=e=>e==="a"?"b":"a";function pr(e){return/^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(e.trim())}var Pt=e=>/^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(e),mr=e=>/^(busy|not free|బిజీ)$/i.test(e),fr=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.
test(e);function gr(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>40||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}function hr(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}var Tt=e=>`+${e}`;function Ot(e,t,r){let n=L(e,"🤝 ఫింగర్\u200Cటిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు",
"🤝 Fingertip Seva – work, services, rent, transport, supplies"),o=t?`
${L(e,"మీ కోడ్","Your code")}: ${t.code}${t.free_today?L(e," · 🟢 ఈరోజు ఫ్రీ"," · 🟢 free today"):""}`:"",a=[L(e,"1 – 🔎 ఎవరినైనా వెతకండి","1 – 🔎 Find someone"),L(e,"2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)","2 – ➕ List me (I offer / I need)")];
t&&a.push(L(e,`3 – 🟢 ఈరోజు ఫ్రీ ${t.free_today?"ఆపు":"చేయి"}`,`3 – 🟢 Free today ${t.free_today?"off":"on"}`),L(e,"4 – 👤 నా జాబితాలు","4 – 👤 My listings")),a.push(L(e,"0 – ప్రధాన మెనూ","0 – Main menu"));let c=r?"":`
${L(e,"(వాట్సాప్\u200Cలో చేరడం త్వరలో.)","(Joining on WhatsApp opens soon.)")}`;return`${n}${o}
${a.join(`
`)}${c}`}function Te(e,t,r){return`${r==="find"?L(e,"ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:","What are you looking for? Reply a number:"):L(e,"దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:","Where do you want to be listed? Reply a number:")}
${t.map((o,a)=>`${a+1} – ${o.icon} ${se(o,e)}`).join(`
`)}
${L(e,"0 – ప్రధాన మెనూ","0 – Main menu")}`}function xt(e,t){return`${t.icon} ${se(t,e)} – ${L(e,"మీరు ఎవరు?","Which are you?")}
1 – ${le(t,"a",e)}
2 – ${le(t,"b",e)}`}function ze(e,t,r){let n=r==="list"?`
${L(e,"లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).","Or type a name if it is not in the list (e.g. Wedding cook).")}`:"";return`${t.icon} ${se(t,e)} – ${L(e,"సంఖ్య పంపండి:","reply a number:")}
${t.items.map((o,a)=>`${a+1} – ${o.icon} ${se(o,e)}`).join(`
`)}${n}`}var vt=e=>L(e,"1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ","1 – Find again · 2 – List me · 0 – Menu");function _r(e,t,r,n,o,a){let c=`${r.icon} ${se(r,e)} – ${le(t,n,e)}`;if(!o.length)return`${c}
${L(e,"ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్\u200Cకు SEVA పంపమని చెప్పండి.","Nobody yet. Tell people you know to send SEVA to this number.")}
${vt(e)}`;let p=o.map((d,f)=>`${f+1}. ${d.free_today?"🟢 ":""}${d.name}${d.area?` · ${d.area}`:""} · ${d.code}${d.phone?`
   📞 ${d.phone}`:""}`),m=o.some(d=>d.free_today)?`
${L(e,"🟢 = ఈరోజు ఫ్రీ","🟢 = free today")}`:"";return`${c}
${p.join(`
`)}${m}
${L(e,"అందరినీ చూడండి","See everyone")}: ${a}/seva
${vt(e)}`}async function At(e,t,r,n){if(e.media)return;let o=e.text.trim(),a=r.replace(/\/$/,""),{seva:c,other:p}=await n.state(e.from),m=async()=>(await n.setState(e.from,{step:"home"}),Ot(t,n.ready?await n.me(e.from):null,n.ready)),d=()=>L(t,`వాట్సాప్\u200Cలో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${a}/seva`,`Joining on W\
hatsApp opens soon. For now join here: ${a}/seva`);if(pr(o)||o==="8"&&!c&&!p)return m();if(n.ready&&(Pt(o)||mr(o)))return _(Pt(o));if(!c)return;if(fr(o)||e.forwarded||/https?:\/\//i.test(o)){await n.clearState(e.from);return}let f=/^\d{1,2}$/.test(o)?Number(o):null;async function _(l){if(!await n.me(e.from))return L(t,"ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.",
"Join first: send SEVA and choose 2.");try{await n.freeToday(e.from,l)}catch(w){if(String(w.message).includes("no_listing"))return L(t,"ముందు ఒక జాబితాలో చేరండి (2).","List yourself for something first (2).");throw w}return await n.setState(e.from,{step:"home"}),l?L(t,"🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.",
"🟢 You show as free today until midnight. People searching see you first."):L(t,"సరే, ఈరోజు ఫ్రీ ఆపాం.","OK, free today is off.")}async function y(){return n.ready?await n.me(e.from)?(await n.setState(e.from,{step:"kind",mode:"list"}),Te(t,await n.catalog(),"list")):(await n.setState(e.from,{step:"name"}),L(t,`చేరడం ఉచితం ✅
మీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).
మీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.`,`Joining is free ✅
Send your name (everyone will see it).
People who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.`)):d()}switch(c.step){case"home":{if(f===null){await n.clearState(e.from);return}if(f===1)return await n.setState(e.from,{step:"kind",mode:"find"}),Te(t,await n.catalog(),"find");if(f===2)return y();if(f===3&&n.ready){let l=await n.me(e.from);if(l)return _(!l.free_today)}if(f===4&&n.ready){let l=await n.
me(e.from);if(l){let h=await n.myListings(e.from),w=await n.catalog();if(!h.length)return L(t,`మీ కోడ్ ${l.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`,`Your code ${l.code}. You are not listed anywhere yet. Send 2.`);let b=S=>{let x=w.find(N=>N.id===S.kind),I=x?.items.find(N=>N.id===S.item);return x?`${I?.icon??x.icon} ${I?se(I,t):S.item} \
– ${le(x,S.side,t)}`:S.item};return await n.setState(e.from,{step:"mine",tags:h.map(S=>`${S.kind}:${S.item}:${S.side}`)}),`👤 ${l.name}${l.area?` · ${l.area}`:""} · ${l.code}
${h.map((S,x)=>`${x+1}. ${b(S)}`).join(`
`)}
${L(t,"తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to remove that listing. 0 – Menu")}`}}return m()}case"kind":{let l=await n.catalog(),h=f?l[f-1]:void 0;return h?(await n.setState(e.from,{step:"side",mode:c.mode,kind:h.id}),xt(t,h)):Te(t,l,c.mode)}case"side":{let l=(await n.catalog()).find(w=>w.id===c.kind);if(!l)return m();
if(f!==1&&f!==2)return xt(t,l);let h=f===1?"a":"b";return await n.setState(e.from,{step:"item",mode:c.mode,kind:l.id,side:h}),ze(t,l,c.mode)}case"item":{let l=(await n.catalog()).find(S=>S.id===c.kind);if(!l)return m();let h=f?l.items[f-1]:void 0;if(c.mode==="find"){if(!h)return ze(t,l,"find");let S=lr(c.side);return await n.setState(e.from,{step:"home"}),_r(t,l,h,S,await n.people(l.id,h.id,S),a)}
let w=h?`${h.icon} ${se(h,t)}`:"";try{if(h)await n.list(e.from,l.id,h.id,c.side,!0);else{if(f!==null||o.length<2)return ze(t,l,"list");await n.addItem(e.from,l.id,o,c.side),w=`✍\uFE0F ${o.replace(/\s+/g," ").slice(0,40)}`}}catch(S){let x=String(S.message);if(x.includes("not_allowed"))return L(t,"ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.",
"That can't be listed on Seva (no medicines here). Send another name.");if(x.includes("bad_label"))return L(t,"పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.","The name must be 2 to 40 letters.");if(x.includes("too_many"))return await n.setState(e.from,{step:"home"}),L(t,"మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.",
"You have the most listings allowed. Send 4 and remove old ones.");throw S}await n.setState(e.from,{step:"home"});let b=await n.me(e.from);return L(t,`✅ చేర్చాం: ${w} – ${le(l,c.side,t)}
మీ కోడ్ ${b?.code??""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.
1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,`✅ Listed: ${w} – ${le(l,c.side,t)}
Your code ${b?.code??""}. People who search see your WhatsApp number.
1 – Find · 2 – List more · 3 – Free today · 0 – Menu`)}case"name":{let l=gr(o);return l?(await n.setState(e.from,{step:"area",name:l}),L(t,`ధన్యవాదాలు ${l} 🙏
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`,`Thanks ${l} 🙏
Send your area / village (e.g. Kothirampur).`)):L(t,"పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a name of 2 to 40 letters. 0 to stop.")}case"area":{let l=hr(o);if(!l)return L(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).","Send your area name (2 to 60 letters).");let h;try{h=
await n.join(e.from,c.name,l)}catch(w){if(String(w.message).includes("busy"))return L(t,"ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.","Many people are joining right now. Send it again in a minute.");throw w}return await n.setState(e.from,{step:"kind",mode:"list"}),L(t,`🎉 మీ సే\
వ కోడ్: ${h}
ఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.
`,`🎉 Your Seva code: ${h}
Now list what you offer or need.
`)+Te(t,await n.catalog(),"list")}case"mine":{let l=f?c.tags[f-1]:void 0;if(!l)return L(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a number to remove, or 0.");let[h,w,b]=l.split(":");return await n.list(e.from,h,w,b,!1),await n.setState(e.from,{step:"home"}),L(t,`తీసివేశాం ✅
`,`Removed ✅
`)+Ot(t,await n.me(e.from),n.ready)}}}var v=(e,t,r)=>e==="te"?t:r,T=(e,t)=>({en:e,te:t}),ye=[{kind:"sarees",icon:"🥻",name:T("Sarees","చీరలు"),sections:[T("Silk","పట్టు"),T("Cotton","కాటన్"),T("Bridal","పెళ్లి"),T("Party wear","పార్టీ వేర్"),T("Kids","పిల్లలు")],welcome:T("Pick a section to see our sarees.","చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.")},
{kind:"kirana",icon:"🛒",name:T("Kirana","కిరాణా"),sections:[T("Rice & atta","బియ్యం, పిండి"),T("Oil","నూనె"),T("Pulses","పప్పులు"),T("Snacks","స్నాక్స్"),T("Household","ఇంటి సామాన్లు")],welcome:T("Daily needs at fair prices.","రోజువారీ సామాన్లు, సరైన ధరలు.")},
{kind:"furniture",icon:"🪑",name:T("Furniture","ఫర్నిచర్"),sections:[T("Beds","మంచాలు"),T("Sofas","సోఫాలు"),T("Tables","టేబుళ్లు"),T("Chairs","కుర్చీలు"),T("Cupboards","బీరువాలు")],welcome:T("Furniture for every home.","ప్రతి ఇంటికి ఫర్నిచర్.")},{kind:"hotel",icon:"🏨",
name:T("Hotel","హోటల్"),sections:[T("Rooms","గదులు"),T("Menu","మెనూ")],welcome:T("Rooms and food, book in one tap.","గదులు, భోజనం — ఒక్క తాకుతో.")},{kind:"tailor",icon:"✂\uFE0F",name:T("Tailor","టైలర్"),sections:[T("Blouses","బ్లౌజులు"),T("Dresses","డ్రెస్\u200Cలు"),T("Alterations","ఆల్టరేషన\
్లు")],welcome:T("Stitching with care.","జాగ్రత్తగా కుట్టు.")},{kind:"matching",icon:"🧵",name:T("Matching centre","మ్యాచింగ్ సెంటర్"),sections:[T("Blouse pieces","బ్లౌజ్ పీసులు"),T("Falls","ఫాల్స్"),T("Linings","లైనింగ్స్"),T("Sarees","చీరలు"),T("Laces & borders","\
లేసులు, బార్డర్లు")],welcome:T("Find the perfect match for your saree.","మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.")},{kind:"other",icon:"🏪",name:T("Other shop","ఇతర షాప్"),sections:[T("Products","వస్తువులు"),T("Services","సేవలు")],welcome:T("Welcome to our shop.","మా షాప్\u200C\
కు స్వాగతం.")}],et=e=>ye.find(t=>t.kind===e)??ye[ye.length-1],wr=/(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i,Ze=e=>wr.test(e),yr=new Set(["MENU","HELLO","HEY","STOP","START","SEVA","JOIN","DEMO","HDEM\
O","HOTEL","SHOP","MYSHOP","SAVE","LINK","ORDER","UNLINK","YES","ENGLISH","TELUGU","HELP","MORE","SUBSCRIBE","UNSUBSCRIBE","NAMASTE","SEARCH","FIND","AMBULANCE","PATIENT","FAMILY","CHEMIST","PHARMACY","DOCTOR","CLINIC","HOSPITAL","BUSINESS","KIRANA","STORE","DISTRIBUTOR","WHOLESALE","FREE","BUSY","CANCEL","BACK","DONE","JOBS","JOB","VAULT","TEST","PAGES"]),we=e=>e.toUpperCase().replace(/[^A-Z0-9]/g,
"").slice(0,12),Le=e=>/^[A-Z0-9]{3,12}$/.test(e)&&!/^\d+$/.test(e)&&!yr.has(e),Qe=e=>Le(e.trim().toUpperCase())&&/^[A-Za-z0-9]+$/.test(e.trim());function br(e){let t=we(e.split(/\s+/).find(n=>we(n).length>=3&&!/^(SRI|SHRI|THE|NEW)$/i.test(we(n)))??"");if(Le(t))return t;let r=we(e);return Le(r)?r:""}var $r=e=>/^(shop|my ?shop|నా షాప్|షాప్|🛍\uFE0F?)$/i.test(e.trim()),Sr=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.
test(e),kr=e=>/^(m|more|ఇంకా|మరిన్ని)$/i.test(e);function Ae(e,t){let r=e.replace(/\s+/g," ").trim();return r.length<2||r.length>t||/^\d+$/.test(r)||/https?:\/\//i.test(r)?null:r}function Et(e){let t=e.replace(/₹\s*/g," ₹").replace(/\s+/g," ").trim(),r=/₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(
t),n=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)],o=r?r[1]??r[2]??"":n.length?n[n.length-1][0]:"",a=t;if(r)a=a.replace(r[0]," ");else if(o){let m=a.lastIndexOf(o);a=a.slice(0,m)+" "+a.slice(m+o.length)}a=a.replace(/\b(rs\.?|rupees?|price)\b/gi," ").replace(/(రూపాయలు|రూపాయి|ధర)/g," ").replace(/₹/g," ").replace(/\s+/g," ").trim().slice(0,80);let c=o.replace(/,/g,""),p=/^\d{1,9}(\.\d{1,2})?$/.
test(c)?Math.round(Number(c)*100):null;return{name:a,price:p}}function It(e,t){let r=et(e),n=t.toLowerCase();return(r.sections.find(a=>new RegExp(`\\b${a.en.toLowerCase().replace(/[^a-z ]/g,"").split(" ")[0]}`).test(n)||t.includes(a.te))??r.sections[0]).en}var Pr=[["colour",T("Colour","రంగు")],["fabric",T("Fabric","బట్ట")],["size",T("Size","సైజు")],["brand",T("Brand","బ్రాం\
డ్")]],Lt=T("Made with Fingertip · BharoSearch","Fingertip · భరోసెర్చ్ తో తయారైంది");function Rt(e,t){let r=e.name_te?.trim();return!r||r===e.name.trim()?r||e.name:t==="te"?`${r} (${e.name})`:`${e.name} (${r})`}function Or(e,t,r){let n=t.price_paise!=null?` · ${Ie(t.price_paise)}${t.unit?.trim()?` / ${t.unit.trim()}`:""}`:"",o=Pr.map(([a,c])=>{let p=String(
t[a]??"").trim();return p?`${r==="te"?c.te:c.en}: ${p}`:""}).filter(Boolean);return t.note?.trim()&&o.push(t.note.trim()),(`${e}. ${Rt(t,r)}${n}`+(o.length?`
${o.join(" · ")}`:"")).slice(0,1e3)}var Ie=e=>e==null?"":"₹"+(e/100).toLocaleString("en-IN",{maximumFractionDigits:2}),xr=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function Ee(e){let t=new Date(new Date(e).getTime()+198e5);return`${t.getUTCDate()} ${xr[t.getUTCMonth()]}`}var vr=864e5;function Tr(e,t=Date.now()){return e.filter(r=>r.active&&r.wa_media_expires&&new Date(
r.wa_media_expires).getTime()-t<5*vr)}function Ar(e,t,r){let n=r?`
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
0 – Menu`)}`}var jt=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`;function Nt(e,t,r,n){return v(e,`🔗 కస్టమర్లు ఈ నంబర్\u200Cకు ${t} పంపితే మీ షాప్ చూస్తారు.
ఈ లింక్ పంచండి: ${jt(r,t)}
షాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${n}/shop/${t}`,`🔗 Customers send ${t} to this number to see your shop.
Share this link: ${jt(r,t)}
Shop page (QR poster there): ${n}/shop/${t}`)+`
— ${e==="te"?Lt.te:Lt.en}`}function Dt(e){return`${v(e,"మీ షాప్ రకం? సంఖ్య పంపండి:","What kind of shop? Reply a number:")}
${ye.map((t,r)=>`${r+1} – ${t.icon} ${e==="te"?t.name.te:t.name.en}`).join(`
`)}`}function Xe(e,t){let r=t?v(e,`1 – ${t} వాడండి
`,`1 – Use ${t}
`):"";return v(e,`కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.
${r}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,`Customers send one word to see your shop.
${r}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`)}var _e=e=>v(e,"ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్\u200Cలో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.","This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");async function Mt(e,t,r,n){
let o=r.replace(/\/$/,"");if(e.media){if(!/^image\/(jpeg|png)$/.test(e.media.mime))return;let l=await n.me(e.from);if(!l)return;if(!l.active)return v(t,"మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది. వస్తువులు చేర్చలేము.","Your shop is switched off, so products can't be added.");let h=(e.media.caption??"").trim();if(Ze(h))return _e(t);
let w=await n.keepPhoto(e.media.id,e.media.mime,e.phoneNumberId);if(w==="too_big")return v(t,"ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The photo is over 5 MB. Send a smaller photo.");if(w==="bad_type")return v(t,"JPG లేదా PNG ఫోటో మాత్రమే.","Only JPG or PNG photos.");if(w==="not_configured")return v(t,"ఫో\
టోలు చేర్చడం త్వరలో. ఇప్పటికి యాప్\u200Cలో చేర్చండి: ","Adding photos on WhatsApp opens soon. For now add them in the app: ")+`${o}/shop/${l.word}`;if(w.check==="medicine")return _e(t);let{name:b,price:S}=Et(h);return Ae(b,80)?f(l,w.media_id,w.expires,w.check,b,S,It(l.kind,h)):(await n.setState(e.from,{step:"caption",media_id:w.
media_id,expires:w.expires,check:w.check}),v(t,"ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).","Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800)."))}let a=e.text.trim();if($r(a)){let l=await n.me(e.from);return l?d(l):(await n.setState(e.from,{step:"name"}),
v(t,`🛍\uFE0F మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅
మీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.`,`🛍\uFE0F Let's make your free WhatsApp shop ✅
Send your shop name (e.g. Lakshmi Silks). Send 0 to stop.`))}let{shop:c,other:p}=await n.state(e.from);if(!c){if(p||!Qe(a))return;let l=await n.shopByWord(a);return l?_(l):void 0}if(Sr(a)||e.forwarded||/https?:\/\//i.test(a)){await n.clearState(e.from);return}let m=/^\d{1,3}$/.test(a)?Number(a):null;async function d(l){return await n.setState(e.from,{step:"owner"}),Ar(t,l,Tr(await n.myProducts(e.from)).
length)}async function f(l,h,w,b,S,x,I){if(Ze(S))return await n.clearState(e.from),_e(t);if(b==="unsure")return await n.setState(e.from,{step:"confirm",media_id:h,expires:w,name:S,price:x,section:I}),v(t,`"${S}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?
1 – కాదు, చేర్చండి
2 – అవును, చేర్చవద్దు`,`"${S}" — is this a medicine or health product?
1 – No, add it
2 – Yes, don't add it`);try{await n.addProduct(e.from,I,S,x,h,w)}catch(J){let U=String(J.message);if(await n.clearState(e.from),U.includes("medicine_not_allowed"))return _e(t);if(U.includes("too_many_products"))return v(t,"300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.","Your shop has 300 products. Rem\
ove old ones: MYSHOP → 2.");if(U.includes("no_shop"))return v(t,"మీ షాప్ ఆఫ్\u200Cలో ఉంది.","Your shop is switched off.");throw J}await n.setState(e.from,{step:"owner"});let N=et(l.kind).sections.find(J=>J.en===I);return v(t,`✅ చేర్చాం: ${S}${x!=null?` ${Ie(x)}`:""} (${N?.te??I})
${Ee(w)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.
ఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,`✅ Added: ${S}${x!=null?` ${Ie(x)}`:""} (${I})
Shown until ${Ee(w)} — send it again before then.
Send another photo, or MYSHOP.`)}async function _(l){let h=(await n.sections(l.id)).map(x=>x.section),w=et(l.kind),b=`${w.icon} ${Rt(l,t)}${l.area?` · ${l.area}`:""}${l.about?.trim()?`
${l.about.trim()}`:""}`;if(!h.length)return await n.clearState(e.from),`${b}
${v(t,"ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.","No products yet. Please check again soon.")}`;if(h.length===1)return y(l.id,l.word,h,h[0],0,[],b);await n.setState(e.from,{step:"browse",shop:l.id,word:l.word,sections:h});let S=x=>{let I=w.sections.find(N=>N.en===x);return t==="te"&&I?I.te:x};return`${b}
${t==="te"?w.welcome.te:w.welcome.en}
${v(t,"సంఖ్య పంపండి:","Reply a number:")}
${h.map((x,I)=>`${I+1} – ${S(x)}`).join(`
`)}
${v(t,"0 – మెనూ","0 – Menu")}`}async function y(l,h,w,b,S,x,I){let N=await n.products(l,b,S);if(!N.length)return S?v(t,`ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${h} – విభాగాలు.`,`That's all. Reply the number you want, or ${h} for sections.`):v(t,"ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.","N\
othing in this section right now.");let J=[...x,...N.map(q=>q.id)];await n.setState(e.from,{step:"items",shop:l,word:h,sections:w,section:b,offset:S+N.length,ids:J});let U=I?[{text:I}]:[];return N.forEach((q,de)=>{let X=Or(x.length+de+1,q,t);q.wa_media_id?U.push({image:{id:q.wa_media_id,caption:X}}):q.photo_path?U.push({image:{link:n.photoUrl(q.photo_path),caption:X}}):U.push({text:X})}),U.push({text:v(
t,`కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${x.length+1}).${N.length===5?`
M – ఇంకా చూడండి`:""}${w.length>1?`
${h} – విభాగాలు`:""}
0 – మెనూ`,`Want one? Reply its number (e.g. ${x.length+1}).${N.length===5?`
M – see more`:""}${w.length>1?`
${h} – sections`:""}
0 – Menu`)}),U}switch(c.step){case"name":{let l=Ae(a,60);return l?(await n.setState(e.from,{step:"area",name:l}),v(t,`${l} ✅
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`,`${l} ✅
Send your area / town (e.g. Karimnagar).`)):v(t,"షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a shop name of 2 to 60 letters. 0 to stop.")}case"area":{let l=Ae(a,60);return l?(await n.setState(e.from,{step:"kind",name:c.name,area:l}),Dt(t)):v(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).",
"Send your area name (2 to 60 letters).")}case"kind":{let l=m?ye[m-1]:void 0;if(!l)return Dt(t);let h=br(c.name);return await n.setState(e.from,{step:"word",name:c.name,area:c.area,kind:l.kind,suggest:h}),Xe(t,h)}case"word":{let l=m===1&&c.suggest?c.suggest:we(a);if(!Le(l)||m!==null&&m!==1)return Xe(t,c.suggest);let h;try{h=await n.create(e.from,c.name,c.area,c.kind,l)}catch(w){let b=String(w.message);
if(b.includes("word_taken"))return v(t,`${l} ఇప్పటికే వేరే షాప్\u200Cది. వేరే పదం టైప్ చేయండి.`,`${l} is already another shop's word. Type another word.`);if(b.includes("word_reserved")||b.includes("bad_word"))return Xe(t,"");if(b.includes("already_owner")){let S=await n.me(e.from);if(S)return d(S)}throw w}return await n.setState(e.
from,{step:"owner"}),v(t,`🎉 మీ షాప్ ${h} సిద్ధం!
`,`🎉 Your shop ${h} is ready!
`)+Nt(t,h,n.botNumber,o)+`
`+v(t,`➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).
MYSHOP – మీ మెనూ`,`➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).
MYSHOP – your menu`)}case"owner":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(m===1){let h=await n.myRequests(e.from);return h.length?`📥 ${v(t,"కస్టమర్ అభ్యర్థనలు","Customer requests")}
${h.map((w,b)=>{let S=w.customer_wa?`+${w.customer_wa}`:w.phone??v(t,"యాప్ కస్టమర్","app customer");return`${b+1}. ${w.product??"—"} · ${S} · ${Ee(w.created_at)}${w.customer_wa?`
   💬 https://wa.me/${w.customer_wa}`:""}`}).join(`
`)}
${v(t,"అన్నీ యాప్\u200Cలో","All in the app")}: ${o}/shop/${l.word}?tab=edit
0 – ${v(t,"మెనూ","Menu")}`:v(t,"ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).","No requests yet. Share your shop link (3).")}if(m===2){let h=(await n.myProducts(e.from)).filter(b=>b.active).slice(0,20);if(!h.length)return v(t,"ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.",
"No products yet. Send a photo with name and price.");await n.setState(e.from,{step:"remove",ids:h.map(b=>b.id)});let w=Date.now();return`🧾 ${v(t,"నా వస్తువులు","My products")}
${h.map((b,S)=>{let x=b.wa_media_expires?new Date(b.wa_media_expires).getTime():null,I=x==null?"":x<=w?v(t," · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి"," · ⛔ photo ended – send again"):` · ${v(t,"వరకు","until")} ${Ee(b.wa_media_expires)}`;return`${S+1}. ${b.name}${b.price_paise!=null?` ${Ie(b.price_paise)}`:""}${I}`}).join(`
`)}
${v(t,"షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to take it off the shop. 0 – Menu")}`}return m===3?Nt(t,l.word,n.botNumber,o):d(l)}case"remove":{let l=m?c.ids[m-1]:void 0;if(!l)return v(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a numbe\
r to remove, or 0.");await n.hide(e.from,l);let h=await n.me(e.from);return v(t,`తీసివేశాం ✅
`,`Taken off ✅
`)+(h?await d(h):"")}case"caption":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(Ze(a))return await n.clearState(e.from),_e(t);let{name:h,price:w}=Et(a);return Ae(h,80)?f(l,c.media_id,c.expires,c.check,h,w,It(l.kind,a)):v(t,"పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.","Send the name and \
price (e.g. Pochampally silk 4800). 0 to stop.")}case"confirm":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}return m===2?(await n.setState(e.from,{step:"owner"}),v(t,"సరే, చేర్చలేదు.","OK, not added.")):m!==1?v(t,"1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు","1 – No, add it · 2 – Yes, don't add \
it"):f(l,c.media_id,c.expires,"ok",c.name,c.price,c.section)}case"browse":{let l=m?c.sections[m-1]:void 0;if(l)return y(c.shop,c.word,c.sections,l,0,[]);if(Qe(a)){let h=await n.shopByWord(a);if(h)return _(h)}return v(t,"విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.","Reply a section number, or 0 for the menu.")}case"items":{if(kr(a))return y(c.shop,c.word,
c.sections,c.section,c.offset,c.ids);let l=/^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(a),h=l?c.ids[Number(l[1])-1]:void 0;if(h){let w;try{w=await n.request(e.from,h)}catch(S){let x=String(S.message);if(x.includes("too_many_requests"))return v(t,"మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.",
"You have many open requests. Please wait for the shop to call.");if(x.includes("not_found"))return v(t,"ఈ వస్తువు ఇప్పుడు లేదు.","This product is no longer available.");throw S}let b=[{text:v(t,`✅ ${w.shop_name} కు పంపాం: ${w.product}
వారు ఈ నంబర్\u200Cకు కాల్ / మెసేజ్ చేస్తారు.
ఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,`✅ Sent to ${w.shop_name}: ${w.product}
They will call or message this number.
Want another? Reply its number. 0 – Menu`)}];return w.owner_wa&&w.owner_wa!==e.from&&b.push({to:w.owner_wa,text:`🛍\uFE0F ${v(t,"కొత్త అభ్యర్థన","New request")} – ${w.product}
${v(t,"కస్టమర్","Customer")}: +${e.from}
💬 https://wa.me/${e.from}
MYSHOP → 1`}),b}if(Qe(a)){let w=await n.shopByWord(a);if(w)return _(w)}return v(t,"కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.","Reply the number you want, M for more, or 0 for the menu.")}}}var z={KOTHIRAMPUR:{te:"కోతిరాంపూర్",en:"Kothirampur",say:["కోతిరాంపూర్","కొత్తిరాంపూర్","కొత్తరాంపూర్","kothirampur","kotirampur"]},ALGUNUR:{te:"అలుగునూరు",en:"Algunur",say:["అలుగునూరు","అలుగునూర్","అల్గునూర్","algunur","alugunur"]},
BUS_STAND:{te:"కరీంనగర్ బస్ స్టాండ్",en:"Karimnagar Bus Stand",say:["బస్ స్టాండ్","బస్టాండ్","బస్సు స్టాండ్","బస్ స్టేషన్","bus stand","busstand","bus station"]},CIVIL_HOSPITAL:{te:"సివిల్ హాస్పిటల్",en:"Civil Hospital",say:["సివిల్ హాస్పిటల్",
"సివిల్ ఆసుపత్రి","ప్రభుత్వ ఆసుపత్రి","పెద్దాసుపత్రి","civil hospital","government hospital","govt hospital"]},KAMAN:{te:"కమాన్",en:"Kaman",say:["కమాన్","కమాను","kaman","kamaan"]},HUSNABAD:{te:"హుస్నాబాద్",en:"Husnabad",say:["హుస్నాబాద్","హుస్న\
ాబాదు","husnabad"]}},Re=Object.keys(z),je=Re,Ne=e=>(e||"").normalize("NFC").toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[^\p{L}\p{M}\p{N}]+/gu,"");function ne(e){let t=Ne(e);if(!t)return null;let r=null;for(let[n,o]of Object.entries(z))for(let a of o.say){let c=t.lastIndexOf(Ne(a));c>=0&&(!r||c>r.pos)&&(r={key:n,pos:c})}return r?.key??null}var Er=e=>/^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.
test(e.trim()),Ir=e=>e.length<=80&&/(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(e),De=e=>{let t=Ne(e);return t.length<=30&&["రద్దు","క్యాన్సిల్","cancel","raddu"].some(r=>t.startsWith(Ne(r)))},$e=(e,t,r)=>e==="te"?t:r,Ct=(e,t)=>{let r=t?z[t]:null;return r?$e(e,r.te,r.en):$e(e,"మీరు చెప్పిన చోటు","your place")};function be(e,t=!1){let r=je.
map((n,o)=>`${o+1} – ${z[n].te} · ${z[n].en}`).join(`
`);return $e(e,`${t?"క్షమించండి, వినిపించలేదు. ":""}🛺 ఎక్కడికి వెళ్ళాలి? ఒక సంఖ్య పంపండి, లేదా చోటు పేరు టైప్ చేయండి / వాయిస్ మెసేజ్ పంపండి:
${r}
రద్దు చేయడానికి "రద్దు".`,`${t?"Sorry, we could not hear that. ":""}🛺 Where do you want to go? Reply a number, or type the place / send a voice note:
${r}
Send CANCEL to stop.`)}var Ut=(e,t)=>{let r=je.map((n,o)=>`${o+1} – ${z[n].te} · ${z[n].en}`).join(`
`);return{askLocation:!0,text:$e(e,`🛺 ${Ct("te",t)} కి ఆటో వెతుకుతాం.
📍 మీరు ఇప్పుడు ఎక్కడ ఉన్నారు? సంఖ్య పంపండి:
${r}
లేదా క్రింద "Send location" నొక్కండి (సరిగ్గా అదే చోటుకు ఆటో వస్తుంది).
ℹ\uFE0F ఆటో దొరికితే మీ నంబర్ ఆ డ్రైవర్\u200Cకి మాత్రమే ఇస్తాం.`,`🛺 We'll find an auto to ${Ct("en",t)}.
📍 Where are you now? Reply a number:
${r}
Or tap "Send location" below (the auto comes to that exact spot).
ℹ\uFE0F Your number goes only to the driver who accepts.`)}},G=(e,t,r)=>[{text:$e(e,t,r)}],Ft=[["నేను కింద / బయట ఉన్నాను","I'm downstairs / outside"],["5 నిమిషాల్లో వస్తాను","Coming in 5 minutes"],["మీరు ఎక్కడ ఉన్నారు?","Where are you?"],["గేట్ దగ్గర ఉన్నాను","I'm at\
 the gate"],["దయచేసి కాల్ చేయండి","Please call me"]],Lr=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking)$/i,jr=e=>/^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(e.trim()),
Ht="https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";async function Yt(e,t,r){let n=e.from,o=e.text.trim();if(e.kind==="location"&&e.loc){let p=await r.awaiting(n);if(!p){let m=await r.open(n);return m?.status==="SEARCHING"?G(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.",
"Still looking for your auto, please wait a few seconds."):m?.status==="CONFIRMED"?G(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):[{text:be(t)}]}return p.destination_name?Jt(t,r,await r.search(p.id,e.loc.lat,e.loc.lng)):[{text:be(
t)}]}if(e.kind==="audio"&&e.media){let p=await r.hear(e.media.id,e.phoneNumberId);return p===null?G(t,"🛺 ఆటో కోసం AUTO అని టైప్ చేయండి, తర్వాత చోటు సంఖ్య పంపండి.","🛺 For an auto, type AUTO, then reply with the place number."):De(p)?Bt(n,t,r):tt(n,t,r,p,ne(p),!0)}if(!o)return;let a=jr(o);if(a){let p=await r.register(
n,a[2]?.trim()||e.name||null);if(!p.ok)return G(t,"ఈ నంబర్\u200Cతో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).","This number can't be registered (an Indian mobile number is needed).");let m=n.replace(/^91/,"");return G(t,`✅ ${p.new?"నమోదు అయింది":"మీ కోడ్"}! Fingertip ఆటో యాప్\u200Cలో ప్రయాణికు\
డిగా చేరండి:
1. యాప్: ${Ht}
2. "🧍 ప్రయాణికుడు" ఎంచుకోండి
3. ఫోన్: *${m}* · కోడ్: *${p.code}*
(వాట్సాప్\u200Cలో బుక్ చేయడానికి యాప్ అవసరం లేదు: AUTO పంపండి.)`,`✅ ${p.new?"Registered":"Your code"}! Join the Fingertip Auto app as a passenger:
1. App: ${Ht}
2. Choose "🧍 Passenger"
3. Phone: *${m}* · Code: *${p.code}*
(No app needed to book on WhatsApp: send AUTO.)`)}if(Er(o)){let p=await r.open(n);return p?.status==="CONFIRMED"?G(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):p?.status==="SEARCHING"?G(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన\
్లు ఆగండి.","Still looking for your auto, please wait a few seconds."):(await r.book(n,null,null),[{text:be(t)}])}let c=await r.awaiting(n);if(De(o))return c||await r.open(n)?Bt(n,t,r):void 0;if(!c&&!Lr.test(o)&&o.length<=200&&!(/^\d+$/.test(o)&&!/^[1-5]$/.test(o))&&(await r.open(n))?.status==="CONFIRMED"){let m=/^[1-5]$/.test(o)?Ft[Number(o)-1]:null,d=m?`${m[0]} · ${m[1]}`:o,f=await r.
say(n,d);if(f.ok)return G(t,`✅ డ్రైవర్\u200Cకి పంపాం: "${m?m[0]:o}"`,`✅ Sent to your driver: "${m?m[1]:o}"`);if(f.reason==="too_many")return G(t,"చాలా మెసేజ్\u200Cలు పంపారు. డ్రైవర్\u200Cకి కాల్ చేయండి.","Too many messages. Please call the driver.")}if(c&&!c.destination_name){let m=(/^[1-9]$/.test(o)?je[Number(
o)-1]??null:null)??ne(o);return m?tt(n,t,r,o,m,!1,c):[{text:be(t)}]}if(c&&c.destination_name){let m=(/^[1-9]$/.test(o)?je[Number(o)-1]??null:null)??ne(o);if(m){let d=await r.fromPlace(c.id,m);if(d!==null)return Jt(t,r,d)}if(/^\d{1,2}$/.test(o))return[Ut(t,c.destination_name)]}if(Ir(o)){let p=ne(o);if(p&&!await r.open(n))return tt(n,t,r,o,p,!1)}}async function tt(e,t,r,n,o,a,c){if(!o)return n&&await r.
book(e,n,null),[{text:be(t,a&&!n)}];let p=c===void 0?await r.awaiting(e):c,m=p&&!p.destination_name?await r.setPlace(p.id,o):await r.book(e,n||null,o);return[Ut(t,m?.destination_name??o)]}async function Jt(e,t,r){if(!r){let n=await t.radiusKm();return G(e,`😔 క్షమించండి, ఇప్పుడు ${n} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి.`,
`😔 Sorry, no free autos within ${n} km right now. Send AUTO again in a few minutes.`)}return G(e,`🔔 దగ్గరలో ఉన్న ${r} ఆటోలకు చెప్పాము. 30 సెకన్లలో తెలియజేస్తాం.`,`🔔 We alerted ${r} nearby auto${r===1?"":"s"}. We'll tell you within 30 seconds.`)}async function Bt(e,t,r){let n=await r.cancel(e);return G(
t,n?"❌ మీ రైడ్ రద్దు చేశాము.":"రద్దు చేయడానికి రైడ్ ఏదీ లేదు.",n?"❌ Your ride is cancelled.":"You have no ride to cancel.")}function Wt(e,t){return`🛺 ${e||"డ్రైవర్ / Driver"}: ${t}`.slice(0,1e3)}function Kt(e){let t=e.ride_code.split("").join(" ");switch(e.event){case"CONFIRMED":return["✅ ఆటో వ\
స్తోంది! / Auto is coming!",`డ్రైవర్ / Driver: ${e.driver_name_te||e.driver_name||""}`,`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,`📞 +${e.driver_phone??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఆటో ఎక్కినప్పుడు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver when you get in.",
"","💬 డ్రైవర్\u200Cకి చెప్పడానికి సంఖ్య పంపండి / Reply a number to tell the driver:",...Ft.map(([r,n],o)=>`${o+1} – ${r} · ${n}`),"",'రద్దు చేయడానికి "రద్దు" పంపండి. / Send CANCEL to cancel.'].join(`
`);case"ARRIVED":return["📍 డ్రైవర్ వచ్చారు! / Your driver has arrived!",`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఎక్కేముందు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver before you get in."].join(`
`);case"STARTED":return"▶\uFE0F ట్రిప్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Trip started. Have a safe ride!";case"COMPLETED":return"🙏 ప్రయాణం పూర్తయింది. ధన్యవాదాలు! మళ్ళీ కావాలంటే AUTO పంపండి. / Trip done. Thank you! Send AUTO for another.";case"\
NO_AUTO":return"😔 ఏ ఆటో అంగీకరించలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి. / No auto accepted. Please send AUTO again in a few minutes.";case"CANCELLED":return"❌ మీ రైడ్ రద్దయింది. మళ్ళీ కావాలంటే AUTO పంపండి. / Your ride was cancelled. Send AUTO to book again."}
return null}var H=(e,t,r)=>e==="te"?t:r,nt=/^(health\s*jobs?|hospital\s*jobs?|resume|హెల్త్ జాబ్స్|ఆసుపత్రి ఉద్యోగం|ఆసుపత్రి ఉద్యోగాలు|రెజ్యూమ్)$/i,Nr=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,rt=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],Dr=/(ward|aaya|ayah|housekeep|security|attendant|cleaner|helper|sweeper|catering|cook|వార్డ్|ఆయా|సెక్యూరిటీ)/i,
Rr=/(driver|డ్రైవర్)/i;function Mr(e){return Rr.test(e)?"licence":Dr.test(e)?"id":"certificate"}function qt(e){return H(e,`👩\u200D⚕\uFE0F *BharoSearch Health Jobs*
మీ వివరాలు ఏ రూపంలోనైనా పంపండి:
📄 రెజ్యూమ్ (PDF / ఫోటో)
🎤 వాయిస్ నోట్
⌨\uFE0F టైప్ చేసి
📝 చేతితో రాసిన కాగితం ఫోటో
(పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం)
వివరాలను Google AI చదువుతుంది. ఆపడానికి 0.`,`👩\u200D⚕\uFE0F *BharoSearch Health Jobs*
Send your details in any form:
📄 Resume (PDF / photo)
🎤 Voice note
⌨\uFE0F Typed message
📝 Photo of handwritten details
(name, job, qualification, experience, town, salary)
Google AI reads them. Send 0 to stop.`)}var ee=e=>e&&e.trim()?e.trim():"—";function Vt(e,t){let r=e.experience_years===null?"—":`${e.experience_years}`;return[H(t,"📋 *మీ వివరాలు*","📋 *Your details*"),`👤 ${ee(e.name)}`,`💼 ${ee(e.title)}`,`🎓 ${ee(e.qualification)}`,H(t,`⏳ అనుభవం: ${r} సం.`,`⏳ Experience: ${r} yrs`),`🏥 ${ee(e.past_work)}`,`🛠\
 ${ee(e.skills)}`,`📍 ${ee(e.town)}`,`💰 ${ee(e.expected_salary)}`,`🕐 ${ee(e.shift)}`,`🗣 ${ee(e.languages)}`,"",H(t,`సరైనవేనా?
1 – అవును ✅
2 – మళ్ళీ పంపుతాను ✏\uFE0F`,`Is this correct?
1 – Yes ✅
2 – Send again ✏\uFE0F`)].join(`
`)}function Gt(e,t){let r=Mr(e.title),n=r==="licence"?H(t,"డ్రైవింగ్ లైసెన్స్","driving licence"):r==="id"?H(t,"ఆధార్ లేదా ఏదైనా ID","Aadhaar or any ID"):H(t,"చదువు సర్టిఫికెట్ (కౌన్సిల్ రిజిస్ట్రేషన్ ఉంటే అది కూడా)","qualification certificat\
e (and council registration, if you have one)");return H(t,`🪪 ప్రూఫ్ తప్పనిసరి. మీ ${n} ఫోటో లేదా PDF పంపండి.
ఇది మా వద్ద ప్రైవేట్\u200Cగా ఉంటుంది; ఉద్యోగ ఇచ్చేవారికి మీరు ఒప్పుకున్నాకే.`,`🪪 Proof is a must. Send a photo or PDF of your ${n}.
It stays private with us; employers see it only after you agree.`)}var Cr=e=>(e.kind==="image"||e.kind==="document")&&e.media&&rt.includes(String(e.media.mime).toLowerCase().split(";")[0].trim())?{id:e.media.id,mime:String(e.media.mime).toLowerCase().split(";")[0].trim()}:null;async function ot(e,t,r){let n=(e.kind==="text"&&e.text||"").trim();if(e.kind==="text"&&/^jobs\s+login\s+[A-Z0-9]{10}$/i.test(n))return H(t,"✅ లాగిన్ అయింది. ఇప్పుడు యాప్\u200Cకి తిరిగి వెళ్ళండి\
.","✅ Logged in. Go back to the app now.");if(e.kind==="text"&&nt.test(n)){let p=await r.state(e.from);return p.other&&!p.hj&&await r.clear(e.from).catch(()=>{}),await r.set(e.from,{step:"details"}),qt(t)}let{hj:o}=await r.state(e.from);if(!o)return;if(e.kind==="text"&&Nr.test(n))return await r.clear(e.from),H(t,"సరే, ఆపాం. మళ్ళీ మొదలు పెట్టడానికి HEALTH JOBS పంపండి.",
"OK, stopped. Send HEALTH JOBS to start again.");let a=Cr(e);if(o.step==="details"){if(!a&&!n)return H(t,"వివరాలు టైప్ చేయండి, వాయిస్ నోట్ లేదా రెజ్యూమ్ ఫోటో / PDF పంపండి.","Type your details, or send a voice note or resume photo / PDF.");let p=await r.read(a?{media:a}:{text:n});return p?p.title.trim()?
(await r.set(e.from,{step:"confirm",p}),Vt(p,t)):H(t,"ఏ ఉద్యోగం కావాలి? (ఉదా: స్టాఫ్ నర్స్, ఫార్మసిస్ట్, OT అసిస్టెంట్) — ఉద్యోగం పేరుతో మళ్ళీ వివరాలు పంపండి.","Which job do you want? (e.g. staff nurse, pharmacist, OT assistant) — send yo\
ur details again with the job."):H(t,"😔 చదవలేకపోయాం. స్పష్టమైన ఫోటో పంపండి లేదా టైప్ చేయండి.","😔 Could not read that. Send a clearer photo, or type it.")}if(o.step==="confirm")return n==="1"?(await r.set(e.from,{step:"proof",p:o.p}),Gt(o.p,t)):n==="2"?(await r.set(e.from,{step:"details"}),qt(t)):a||n&&n.length>
15?(await r.set(e.from,{step:"details"}),ot(e,t,r)):Vt(o.p,t);if(!a)return Gt(o.p,t);let c=await r.finish(e.from,o.p,a);return c==="too_big"?H(t,"ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The file is over 10 MB. Send a smaller photo."):c==="bad_type"?H(t,"ఫోటో (JPG/PNG) లేదా PDF మాత్రమే.","Only a photo (J\
PG/PNG) or PDF."):(await r.clear(e.from),H(t,`✅ మీ రెజ్యూమ్ సేవ్ అయింది. మీ కోడ్: *${c.code}*
• *JOBS* – ఉద్యోగాలు చూసి ఇక్కడే అప్లై చేయండి
• ఉద్యోగ యజమాని షార్ట్\u200Cలిస్ట్ చేస్తే ఇక్కడే చెబుతాం; మీరు ఒప్పుకుంటేనే మీ నంబర్ వారికి వెళ్తుంది.
🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది.`,`✅ Your resume is saved. Your code: *${c.code}*
• *JOBS* – see jobs and apply right here
• If an employer shortlists you, we'll tell you here; your number goes to them only if you agree.
🪪 Proof received — ✅ Verified after our check.`))}var zt=["You read a job seeker's details for a healthcare job board in Karimnagar, Telangana, India.","The input is a resume, a photo of handwritten notes, or words typed or spoken in Telugu, English or a mix.",'Reply with JSON only: {"name":"","title":"","qualification":"","experience_years":null,"past_work":"","skills":"","town":"","expect\
ed_salary":"","shift":"","languages":""}.',"title = the job wanted, in English (e.g. Staff nurse, Pharmacist, OT assistant, Lab technician, Doctor, Ward boy, Ambulance driver).","experience_years = a number or null. past_work = hospitals/places and years, short. expected_salary = as said, e.g. ₹18,000/month.",'Write values in English letters except names and towns, which keep the spelling given.\
 Use only what is in the input; never invent. Unknown = "".',`If the input is not a person's job details at all, reply {"name":"","title":"","not_details":true}.`].join(`
`);function Zt(e){if(!e||typeof e!="object")return null;let t=e;if(t.not_details===!0)return null;let r=(a,c=120)=>typeof t[a]=="string"?String(t[a]).replace(/\s+/g," ").trim().slice(0,c):"",n=Number(t.experience_years),o={name:r("name",60),title:r("title",60),qualification:r("qualification"),past_work:r("past_work",300),experience_years:t.experience_years===null||t.experience_years===void 0||t.experience_years===
""||!Number.isFinite(n)||n<0||n>60?null:Math.round(n*10)/10,skills:r("skills",200),town:r("town",60),expected_salary:r("expected_salary",60),shift:r("shift",40),languages:r("languages",80)};return o.name||o.title||o.qualification?o:null}var A=(e,t,r)=>e==="te"?t:r,R=e=>[{text:e}],nn=/^(jobs?|see jobs|job list|ఉద్యోగాలు|ఉద్యోగం|ఉద్యోగాలు కావాలి|జాబ్స్|naukri|नौकरी)$/i,rn=/^(post\s*(a\s*)?jobs?|hiring|i\s*am\s*hiring|hire|ఉద్యోగం ఇస్తాను|జాబ్ పోస్ట్|పోస్ట్ జాబ్)$/i,on=/^(my\s*jobs|నా ఉద్యోగాలు)$/i,
Ce=/^(apply|అప్లై)(?:\s+(jb-?\d{1,7}))?$/i,an=/^shortlist\s+(hj-?\d{1,7})(?:\s+(jb-?\d{1,7}))?$/i,sn=/^close\s+(jb-?\d{1,7})$/i,cn=/^(?:share|yes)\s+(jb-?\d{1,7})$/i,un=/^(?:no|dont share|don't share)\s+(jb-?\d{1,7})$/i,Hr=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,Jr=/^(skip|-|no|none|వద్దు|లేదు)$/i,Qt=/(https?:\/\/|www\.|\.com\b|\b\d{10}\b|\+\s?91|\bfees?\b|deposit|advance\s*(amount|payment|money)|registration\s*(fee|charge|amount)|pay\s*first|ఫీజు|డిపాజిట్|అడ్వాన్స్)/i,
pe=e=>e.toUpperCase().replace(/^(JB|HJ)-?/,"$1-"),dn=e=>{let t=e.trim();return nn.test(t)||rn.test(t)||on.test(t)||Ce.test(t)||an.test(t)||sn.test(t)||cn.test(t)||un.test(t)},Br={title:"",place:"",pay:"",note:""},W=e=>e&&e.trim()?e.trim():"—";function ln(e){return`${e.title} · ${e.place}${e.pay?` · 💰 ${e.pay}`:""}`}function Ur(e,t){return[`💼 *${e.code} · ${e.title}*`,`📍 ${e.place}`,e.
pay?`💰 ${e.pay}`:"",e.note?`📝 ${e.note}`:"","",A(t,"అప్లై చేయడానికి *APPLY* పంపండి. జాబితాకు: JOBS","Reply *APPLY* to apply. Back to the list: JOBS")].filter((r,n)=>r!==""||n===4).join(`
`)}function Xt(e,t){return[A(t,"📋 *మీ ఉద్యోగ ప్రకటన*","📋 *Your job post*"),`💼 ${W(e.title)}`,`📍 ${W(e.place)}`,`💰 ${W(e.pay)}`,`📝 ${W(e.note)}`,"",A(t,`1 – పోస్ట్ చేయండి ✅
2 – రద్దు`,`1 – Post it ✅
2 – Cancel`)].join(`
`)}function Fr(e,t,r){let n=t.p,o=n.experience_years===null?"—":`${n.experience_years}`;return[A(r,`📩 *కొత్త దరఖాస్తు* · *${e.code} · ${e.title}*`,`📩 *New applicant* for *${e.code} · ${e.title}*`),`👤 ${t.code} · ${W(n.name)}`,`💼 ${W(n.title)} · 🎓 ${W(n.qualification)}`,A(r,`⏳ అనుభవం: ${o} సం.`,`⏳ Experience: ${o} yrs`),`🏥 ${W(n.
past_work)}`,`📍 ${W(n.town)} · 💰 ${W(n.expected_salary)} · 🕐 ${W(n.shift)}`,`🗣 ${W(n.languages)}`,"",A(r,`షార్ట్\u200Cలిస్ట్ చేయడానికి *1* పంపండి (లేదా SHORTLIST ${t.code}). వారు ఒప్పుకుంటేనే వారి ఫోన్ నంబర్, ప్రూఫ్ మీకు వస్తాయి.`,`Rep\
ly *1* to shortlist (or SHORTLIST ${t.code}). Their phone number and proof come to you only if they agree.`)].join(`
`)}async function Yr(e,t,r){let n=await r.open(9);return n.length?(await r.set(e,{a:"browse",codes:n.map(o=>o.code)},1),R([A(t,"💼 *ఉద్యోగాలు*","💼 *Open jobs*"),...n.map((o,a)=>`${a+1} – ${ln(o)}`),"",A(t,`ఉద్యోగం చూడటానికి దాని సంఖ్య పంపండి.
HEALTH JOBS – మీ రెజ్యూమ్ · POST JOB – ఉద్యోగం ఇవ్వడానికి`,`Reply a number to see the job.
HEALTH JOBS – send your resume · POST JOB – to hire`)].join(`
`))):(await r.clear(e),R(A(t,`💼 ఇంకా ఉద్యోగాలు పోస్ట్ కాలేదు.
• *HEALTH JOBS* – ఇప్పుడే మీ రెజ్యూమ్ పంపండి; ఉద్యోగం రాగానే అప్లై చేయవచ్చు.
• *POST JOB* – మీరు ఉద్యోగం ఇస్తుంటే.`,`💼 No jobs posted yet.
• *HEALTH JOBS* – send your resume now, so you are ready to apply.
• *POST JOB* – if you are hiring.`)))}async function en(e,t,r,n){let o=await n.get(t);if(!o||o.status!=="open")return R(A(r,"ఆ ఉద్యోగం మూసివేశారు లేదా దొరకలేదు. JOBS పంపండి.","That job is closed or not found. Send JOBS."));if(o.employer===e)return R(A(r,"ఇది మీరు పోస్ట్ చేసిన ఉద్యోగమే.",
"This is your own job post."));let a=await n.seeker(e);if(!a)return R(A(r,`అప్లై చేయడానికి ముందు మీ రెజ్యూమ్ పంపండి: *HEALTH JOBS* పంపండి. HJ కోడ్ వచ్చాక *APPLY ${o.code}* పంపండి.`,`To apply, first send your resume: send *HEALTH JOBS*. When you get your HJ code, send *APPLY ${o.code}*.`));
if(await n.apply(e,o)==="again")return R(A(r,`మీరు ఇప్పటికే ${o.code} కి అప్లై చేశారు. షార్ట్\u200Cలిస్ట్ అయితే ఇక్కడ చెబుతాం.`,`You already applied to ${o.code}. We'll tell you here if they shortlist you.`));await n.offer(o.employer,{a:"review",job:o.code,seeker:a.code},24);let p=Fr(o,a,r);return[
{text:A(r,`✅ *${o.code} · ${o.title}* (${o.place}) కి అప్లై చేశారు.
ఉద్యోగ యజమానికి మీ వివరాలు కనిపిస్తాయి — మీ ఫోన్ నంబర్ కాదు. వారు షార్ట్\u200Cలిస్ట్ చేస్తే, నంబర్, ప్రూఫ్ పంపే ముందు మిమ్మల్ని అడుగుతాం.`,`✅ Applied to *${o.code} · ${o.title}* (${o.
place}).
The employer sees your details — not your phone number. If they shortlist you, we'll ask you before sharing your number and proof.`)},{to:o.employer,text:p}]}async function tn(e,t,r,n,o){let a=await o.shortlist(e,t,r);if(!a)return R(A(n,`మీ ఉద్యోగాలకు ${t} దరఖాస్తు లేదు. MY JOBS లో మీ దరఖాస్తులు చూడండి.`,`${t}\
 has not applied to your open jobs. MY JOBS shows your applicants.`));await o.clear(e);let c=await o.offer(a.seeker.number,{a:"share",job:a.job.code},48),p=A(n,`🎉 *${a.job.code} · ${a.job.title}* (${a.job.place}) మిమ్మల్ని షార్ట్\u200Cలిస్ట్ చేశారు!
మీ ఫోన్ నంబర్, ప్రూఫ్ ఈ ఉద్యోగ యజమానికి పంపమంటారా?
`+(c?`1 – అవును ✅
2 – వద్దు`:`అవును అంటే *SHARE ${a.job.code}*, వద్దు అంటే *NO ${a.job.code}* పంపండి.`),`🎉 *${a.job.code} · ${a.job.title}* (${a.job.place}) shortlisted you!
Share your phone number and proof with this employer?
`+(c?`1 – Yes ✅
2 – No`:`Send *SHARE ${a.job.code}* for yes, or *NO ${a.job.code}*.`));return[{text:A(n,`✅ ${a.seeker.code} ని ${a.job.code} కి షార్ట్\u200Cలిస్ట్ చేశారు. వారిని అడిగాం; ఒప్పుకుంటే వారి నంబర్ ఇక్కడ వస్తుంది.`,`✅ Shortlisted ${a.seeker.code} for ${a.job.code}. We as\
ked them; their number comes here if they agree.`)},{to:a.seeker.number,text:p}]}async function Me(e,t,r,n,o){let a=await o.share(e,t,r);if(!a)return R(A(n,`${t} కోసం ఏదీ వేచి లేదు.`,`Nothing is waiting for ${t}.`));await o.clear(e);let c=await o.seeker(e),p=c?`${c.code} · ${W(c.p.name)}`:`+${e}`;if(!r)return[{text:A(n,"సరే, మీ నంబర్ పంపలేదు.",
"OK, your number was not shared.")},{to:a.job.employer,text:A(n,`${p} ${a.job.code} కోసం నంబర్ పంపడానికి ఒప్పుకోలేదు.`,`${p} chose not to share their number for ${a.job.code}.`)}];let d=(c?await o.proofLinks(c.proofs).catch(()=>[]):[]).map((f,_)=>({to:a.job.employer,document:{link:f,filename:`${c.code}-proof-${_+1}.${(c.proofs[_]??"").split(
".").pop()||"pdf"}`,caption:`${c.code} · ${a.job.code}`}}));return[{text:A(n,`✅ ${a.job.code} ఉద్యోగ యజమానికి పంపాం. వారు మీకు కాల్ చేయవచ్చు. ఆల్ ది బెస్ట్!`,`✅ Shared with the employer of ${a.job.code}. They may call you. All the best!`)},{to:a.job.employer,text:A(n,`📞 *${p}* ${a.job.code} \
కోసం ఒప్పుకున్నారు: +${e}`,`📞 *${p}* agreed for ${a.job.code}: +${e}`)},...d]}async function Wr(e,t,r){let n=await r.mine(e);if(!n.length)return R(A(t,"మీకు తెరిచిన ఉద్యోగాలు లేవు. పోస్ట్ చేయడానికి POST JOB పంపండి.","You have no open jobs. Send POST JOB to post one."));let o=c=>({
applied:A(t,"అప్లై","applied"),shortlisted:A(t,"షార్ట్\u200Cలిస్ట్","shortlisted"),shared:A(t,"నంబర్ ఇచ్చారు","number shared"),declined:A(t,"వద్దన్నారు","declined")})[c]??c,a=n.map(c=>[`*${c.code}* · ${ln(c)}`,c.applicants.length?c.applicants.map(p=>`   ${p.code} (${o(p.status)})`).join(`
`):A(t,"   ఇంకా దరఖాస్తులు లేవు","   No applicants yet")].join(`
`));return R([A(t,"📋 *మీ ఉద్యోగాలు*","📋 *Your jobs*"),...a,"",A(t,"SHORTLIST HJ-… · CLOSE JB-… (ఉద్యోగం భర్తీ అయితే)","SHORTLIST HJ-… · CLOSE JB-… (when filled)")].join(`
`))}var it={title:60,place:40,pay:30,note:300};function at(e,t){return{title:A(t,"💼 ఏ ఉద్యోగం? (ఉదా: స్టాఫ్ నర్స్, ఫార్మసిస్ట్, ల్యాబ్ టెక్నీషియన్)","💼 Which job? (e.g. Staff nurse, Pharmacist, Lab technician)"),place:A(t,"📍 ఎక్కడ? (ఊరు / ప్రాంతం)","📍 Where? (\
town / area)"),pay:A(t,"💰 నెల జీతం? (ఉదా: 15000, లేదా 'మాట్లాడుదాం')","💰 Pay per month? (e.g. 15000, or 'talk')"),note:A(t,"🏥 ఆసుపత్రి / క్లినిక్ పేరు, ఇతర వివరాలు (సమయం, అనుభవం). లేకపోతే SKIP.","🏥 Hospital / clinic name and other details (timing\
s, experience). Or SKIP.")}[e]}async function pn(e,t,r){if(e.kind!=="text"&&e.kind!=="interactive"&&e.kind!=="button")return;let n=(e.text||"").trim().replace(/\s+/g," ");if(!n)return;let o=e.from,a;if(nn.test(n))return Yr(o,t,r);if(rn.test(n))return await r.set(o,{a:"post",step:"title",d:{...Br}},1),R(at("title",t));if(on.test(n))return Wr(o,t,r);if(a=sn.exec(n)){let _=pe(a[1]);return R(await r.close(
o,_)?A(t,`${_} మూసివేశాం.`,`Closed ${_}.`):A(t,`${_} మీ ఉద్యోగం కాదు లేదా దొరకలేదు.`,`${_} is not your open job.`))}if(a=an.exec(n))return tn(o,pe(a[1]),a[2]?pe(a[2]):null,t,r);if(a=cn.exec(n))return Me(o,pe(a[1]),!0,t,r);if(a=un.exec(n))return Me(o,pe(a[1]),!1,t,r);if((a=Ce.exec(n))&&a[2])return en(o,pe(a[2]),t,r);let{st:c}=await r.
state(o);if(!c)return Ce.test(n)?R(A(t,"JOBS పంపి, ఉద్యోగం ఎంచుకుని, తర్వాత APPLY పంపండి.","Send JOBS, pick a job, then send APPLY.")):void 0;if(Hr.test(n))return await r.clear(o),c.a==="post"?R(A(t,"సరే, ఆపాం. మళ్ళీ POST JOB పంపవచ్చు.","OK, stopped. Send POST JOB to start again.")):void 0;if(c.a===
"browse"){if(/^\d{1,2}$/.test(n)){let _=c.codes[Number(n)-1];if(!_)return R(A(t,`1 నుండి ${c.codes.length} వరకు ఒక సంఖ్య పంపండి.`,`Reply a number from 1 to ${c.codes.length}.`));let y=await r.get(_);return!y||y.status!=="open"?R(A(t,"ఆ ఉద్యోగం మూసివేశారు. JOBS పంపండి.","That job is closed. Send JOBS.")):(await r.
set(o,{...c,sel:_},1),R(Ur(y,t)))}return Ce.test(n)&&c.sel?en(o,c.sel,t,r):void 0}if(c.a==="review")return n==="1"?tn(o,c.seeker,c.job,t,r):void 0;if(c.a==="share")return n==="1"?Me(o,c.job,!0,t,r):n==="2"?Me(o,c.job,!1,t,r):void 0;let p={...c.d};if(c.step==="confirm"){if(n==="1"){if(Qt.test(`${p.title} ${p.place} ${p.pay} ${p.note}`))return await r.clear(o),R(A(t,"ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లిం\
కులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ POST JOB పంపండి.","A job post can't ask for money or contain links or phone numbers. Send POST JOB to start again."));let _=await r.post(o,p);return await r.clear(o),R(_==="too_many"?A(t,"మీకు ఇప్పటికే 10 తెరిచిన ఉద్యోగాలు ఉన్నాయి. ముందు ఒకటి CLOSE చేయండి (MY JOBS).",
"You already have 10 open jobs. CLOSE one first (see MY JOBS)."):A(t,`✅ పోస్ట్ అయింది: *${_.code} · ${p.title}*
JOBS పంపిన వారికి ఇది కనిపిస్తుంది. ఎవరైనా అప్లై చేస్తే వారి వివరాలు ఇక్కడే వస్తాయి.
MY JOBS – మీ ఉద్యోగాలు · CLOSE ${_.code} – భర్తీ అయితే`,`✅ Posted: *${_.code} · ${p.title}*
People who send JOBS will see it. When someone applies, their details come here.
MY JOBS – your jobs · CLOSE ${_.code} – when filled`))}return n==="2"?(await r.clear(o),R(A(t,"రద్దు చేశాం.","Cancelled."))):R(Xt(p,t))}let m=c.step,d=m==="note"&&Jr.test(n)?"":n;if(d.length>it[m])return R(A(t,`దయచేసి చిన్నగా పంపండి (${it[m]} అక్షరాల లోపు).`,`Please keep it shorter (under ${it[m]} letters).`));if((m===
"title"||m==="place")&&d.length<2)return R(at(m,t));if(Qt.test(d))return R(A(t,"ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లింకులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ పంపండి.","A job post can't ask for money or contain links or phone numbers. Please send it again."));p[m]=d;let f={title:"place",place:"\
pay",pay:"note",note:"confirm"}[m];return await r.set(o,{a:"post",step:f,d:p},1),R(f==="confirm"?Xt(p,t):at(f,t))}var M=(e,t,r)=>e==="te"?t:r;var K={online:"DRV_ONLINE",offline:"DRV_OFFLINE",ride:"DRV_RIDE",arrived:"DRV_ARRIVED",start:"DRV_START",done:"DRV_DONE",menu:"DRV_MENU"},Kr=/^DRV_(ACCEPT|SKIP)(?::([0-9a-f-]{36}))?$/i,mn=e=>/^(driver|డ్రైవర్|డ్రైవరు|ఆటో డ్రైవర్|auto driver|duty)$/i.test(e.trim()),fn=e=>/^(online|ఆన్\u200Cలైన్|ఆన్లైన్|go online|duty on)$/i.test(
e.trim()),gn=e=>/^(offline|ఆఫ్\u200Cలైన్|ఆఫ్లైన్|go offline|duty off)$/i.test(e.trim()),st=e=>/^(accept|ok|yes|అంగీకరించు|సరే)$/i.test(e.trim()),hn=e=>/^(skip|no|వద్దు|స్కిప్)$/i.test(e.trim()),_n=e=>/^(arrived|reached|వచ్చాను|చేరుకున్నాను)$/i.test(e.trim()),wn=e=>/^(done|complete|completed|finish|trip done|పూర్తి|పూర్తయింది)$/i.
test(e.trim()),qr=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|auto|my bookings|cancel booking|jobs|vault|my papers)$/i,Vr=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी|jobs? login\b.*|help|undo|తీసేయి|తీసేయండి)$/i,
yn=e=>qr.test(e)||nt.test(e.trim())||Vr.test(e.trim())||dn(e);var $n=[["నేను వస్తున్నాను","I'm on my way"],["నేను పికప్ దగ్గర ఉన్నాను","I'm at the pickup point"],["దయచేసి కాల్ చేయండి","Please call me"]],Sn=(e,t)=>typeof e=="number"&&typeof t=="number"?`https://maps.google.com/?q=${e.toFixed(5)},${t.toFixed(5)}`:null;var Se=(e,t)=>({text:e,buttons:t});function Gr(e,t){if(t.ride){let r=t.ride,n=r.destination_name??"",o=Sn(r.pickup_lat,r.pickup_lng),a=M(e,`🛺 మీ రైడ్ – ${n}
📞 ప్రయాణికుడు: +${r.passenger_phone}${r.pickup_place?`
📍 పికప్: ${r.pickup_place}`:""}${o?`
🗺\uFE0F ${o}`:""}`,`🛺 Your ride – ${n}
📞 Passenger: +${r.passenger_phone}${r.pickup_place?`
📍 Pickup: ${r.pickup_place}`:""}${o?`
🗺\uFE0F ${o}`:""}`);return r.started?Se(`${a}

${M(e,"▶\uFE0F ట్రిప్ జరుగుతోంది. గమ్యం చేరాక నొక్కండి.","▶\uFE0F Trip is on. Tap when you reach the destination.")}`,[{id:K.done,title:M(e,"✅ రైడ్ పూర్తి","✅ Complete ride")}]):r.arrived?Se(`${a}

${M(e,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.")}`,[{id:K.start,title:M(e,"🔐 PIN ఇవ్వండి","🔐 Enter PIN")}]):Se(`${a}

${M(e,'పికప్ చోటుకు చేరాక "చేరుకున్నాను" నొక్కండి. ప్రయాణికుడికి చెప్పడానికి 1–3 పంపండి:',"Tap Arrived when you reach the pickup. Reply 1–3 to tell the passenger:")}
${$n.map(([c,p],m)=>`${m+1} – ${M(e,c,p)}`).join(`
`)}`,[{id:K.arrived,title:M(e,"📍 చేరుకున్నాను","📍 I've arrived")}])}return t.online?Se(M(e,`🛺 ${t.name}, మీరు ఆన్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్ వస్తే ఇక్కడ చెబుతాం – Accept నొక్కండి.
📍 మీరు కదిలితే "Go online" మళ్ళీ నొక్కి లొకేషన్ పంపండి.`,`🛺 ${t.name}, you are online. When a ride comes you'll see it here – tap Accept.
📍 If you move far, tap Go online again and share your location.`),[{id:K.online,title:M(e,"📍 లొకేషన్ అప్\u200Cడేట్","📍 Update location")},{id:K.offline,title:M(e,"⏹ ఆఫ్\u200Cలైన్","⏹ Go offline")}]):Se(M(e,`🛺 ${t.name}, మీరు ఆఫ్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్లు రావడానికి ఆన్\u200Cలైన్ అవ్వండి.`,
`🛺 ${t.name}, you are offline. Go online to get rides.`),[{id:K.online,title:M(e,"🟢 ఆన్\u200Cలైన్ అవ్వండి","🟢 Go online")}])}var zr=e=>({askLocation:!0,text:M(e,'📍 ఆన్\u200Cలైన్ అవ్వడానికి మీ ప్రస్తుత లొకేషన్ పంపండి (క్రింద "Send location" నొక్కండి). దగ్గరలో ఉన్న రైడ్లు మీకు వస్తాయి.',
`📍 To go online, share your current location (tap "Send location" below). You'll get rides near you.`)}),Y=(e,t,r)=>[{text:M(e,t,r)}],bn=(e,t)=>{switch(t){case"taken":case"no_offer":return Y(e,"ఈ రైడ్ ఇప్పటికే వేరే ఆటోకు వెళ్ళింది లేదా ముగిసింది.","This ride was already taken or has ended.");case"expired":return Y(
e,"ఈ రైడ్ సమయం ముగిసింది.","This ride has timed out.");case"cancelled":return Y(e,"ప్రయాణికుడు రైడ్ రద్దు చేశారు.","The passenger cancelled this ride.");case"driver_not_available":return Y(e,"మీరు ఇప్పుడు ఖాళీగా లేరు (ఆన్\u200Cలైన్ అవ్వండి లేదా ప్రస్తుత రైడ్ పూర్తి చేయండి).",
"You are not free right now (go online, or finish your current ride).");default:return Y(e,"ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.","That didn't work. Please try again.")}};async function kn(e,t,r){let n=e.from,o=e.text.trim(),a=e.kind==="location"&&!!e.loc,c=/^DRV_[A-Z]+(:|$)/.test(o);if(!a&&e.kind!=="text"&&e.kind!=="interactive"&&
e.kind!=="button"||!a&&!o||!(a||c||mn(o)||fn(o)||gn(o)||st(o)||hn(o)||_n(o)||wn(o)||/^\d{1,4}$/.test(o.replace(/[\s-]/g,""))||o.length<=200&&!yn(o)))return;let m=await r.me(n);if(!m)return;let d=async()=>{let _=await r.me(n);return Gr(t,_??m)};if(a){let _=await r.loc(n,e.loc.lat,e.loc.lng);return _.reason==="passenger"?void 0:_.ok?[{text:M(t,`🟢 మీరు ఆన్\u200Cలైన్ అయ్యారు (${_.
hours??4} గంటలు). దగ్గరలో రైడ్ వస్తే ఇక్కడ చెబుతాం.`,`🟢 You're online for ${_.hours??4} hours. We'll tell you here when a ride comes near you.`)},await d()]:Y(t,"లొకేషన్ అందలేదు. మళ్ళీ పంపండి.","We couldn't use that location. Please send it again.")}let f=Kr.exec(o);if(f||m.offer&&
!m.ride&&(st(o)||hn(o))){let _=f?f[1].toUpperCase()==="ACCEPT":st(o),y=f?.[2]?.toLowerCase()??null;if(!_)return await r.skip(n,y),Y(t,"సరే, ఈ రైడ్ వదిలేశాం.","OK, skipped this ride.");let l=await r.accept(n,y);if(!l.ok)return bn(t,l.reason);let h=Sn(l.pickup_lat,l.pickup_lng);return[{text:M(t,`✅ రైడ్ మీది! ${l.destination_name??""}
📞 ప్రయాణికుడు: +${l.passenger_phone}${l.pickup_place?`
📍 పికప్: ${l.pickup_place}`:""}${h?`
🗺\uFE0F ${h}`:""}
ప్రయాణికుడికి మీ వివరాలు పంపాం.`,`✅ Ride is yours! ${l.destination_name??""}
📞 Passenger: +${l.passenger_phone}${l.pickup_place?`
📍 Pickup: ${l.pickup_place}`:""}${h?`
🗺\uFE0F ${h}`:""}
We've sent your details to the passenger.`)},await d()]}if(mn(o)||o===K.menu||o===K.ride)return[await d()];if(o===K.online||fn(o))return[zr(t)];if(o===K.offline||gn(o))return(await r.off(n)).reason==="busy"?[{text:M(t,"రైడ్ నడుస్తోంది – ముందు పూర్తి చేయండి.","A ride is on – finish it first.")},await d()]:Y(t,'⏹ మీరు ఆఫ్\u200Cలైన్ అయ్యారు\
. మళ్ళీ "DRIVER" పంపండి.',"⏹ You're offline. Send DRIVER to come back.");if(m.ride){if(o===K.arrived||_n(o))return(await r.arrived(n)).ok?[{text:M(t,"📍 ప్రయాణికుడికి చెప్పాం. వారు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","📍 Passenger told. Send the 4-digit PIN they say to you here.")},
await d()]:[{text:M(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip has already started.")},await d()];if(o===K.start)return Y(t,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.");let _=o.replace(/[\s-]/g,"");if(/^\d{4}$/.test(_)&&!m.ride.started){let y=await r.
start(n,_);return y.ok?[{text:y.already?M(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip had already started."):M(t,"▶\uFE0F ట్రిప్ మొదలైంది. సురక్షిత ప్రయాణం!","▶\uFE0F Trip started. Drive safe!")},await d()]:y.reason==="locked"?Y(t,"🔒 చాలా తప్పు PINలు. 15 నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి లేదా ప్రయాణిక\
ుడికి కాల్ చేయండి.","🔒 Too many wrong PINs. Try again in 15 minutes, or call the passenger."):y.reason==="wrong"?Y(t,`❌ PIN తప్పు. ${y.left??""} ప్రయత్నాలు మిగిలాయి. ప్రయాణికుడిని మళ్ళీ అడగండి.`,`❌ Wrong PIN. ${y.left??""} tries left. Ask the passenger again.`):bn(t,y.
reason)}if(o===K.done||wn(o)){let y=await r.done(n);return y.reason==="not_started"?Y(t,"ముందు ప్రయాణికుడి PIN తో ట్రిప్ మొదలుపెట్టండి.","Start the trip with the passenger's PIN first."):y.ok?[{text:M(t,`🙏 రైడ్ పూర్తయింది. ధన్యవాదాలు! ${y.online?"మీరు ఇంకా ఆన్\u200Cలైన్\u200Cలోనే ఉన్న\
ారు.":'మళ్ళీ రైడ్లకు "DRIVER" పంపి ఆన్\u200Cలైన్ అవ్వండి.'}`,`🙏 Ride completed. Thank you! ${y.online?"You're still online.":"Send DRIVER to go online for more rides."}`)},await d()]:[await d()]}if(!yn(o)&&o.length<=200&&!(/^\d+$/.test(o)&&!/^[1-3]$/.test(o))){let y=/^[1-3]$/.test(o)?$n[Number(o)-1]:null,l=await r.say(n,y?`${y[0]} ·\
 ${y[1]}`:o);if(l.ok)return Y(t,`✅ ప్రయాణికుడికి పంపాం: "${y?y[0]:o}"`,`✅ Sent to the passenger: "${y?y[1]:o}"`);if(l.reason==="too_many")return Y(t,"చాలా మెసేజ్\u200Cలు పంపారు. ప్రయాణికుడికి కాల్ చేయండి.","Too many messages. Please call the passenger.")}}}function Pn(e){if(!/^\d{6,15}$/.
test(e.phone))return null;let t=e.phone;switch(e.kind){case"OFFER":{let r=e.ride_id??"",n=e.distance_km===null?"":`${e.distance_km} కి.మీ. / km`,o=e.expires_at?Math.max(0,Math.round((new Date(e.expires_at).getTime()-Date.now())/1e3)):0;return{to:t,text:`🔔 కొత్త రైడ్! / New ride!
📍 ${n?`${n} · `:""}${e.pickup_place??""}
➡\uFE0F ${e.destination_name??""}
⏱\uFE0F ${o?`${o} సెకన్లు / sec`:""}`.trim(),buttons:[{id:`DRV_ACCEPT:${r}`,title:"✅ Accept / అంగీకరించు".slice(0,20)},{id:`DRV_SKIP:${r}`,title:"⏭ Skip / వద్దు".slice(0,20)}]}}case"CLOSED":return{to:t,text:e.body==="TAKEN"?"ℹ\uFE0F ఆ రైడ్ వేరే ఆటోకు వెళ్ళింది. / That ride went to another auto.":"ℹ\uFE0F ఆ రైడ్ \
ముగిసింది. / That ride has ended."};case"CANCELLED":return{to:t,text:"❌ ప్రయాణికుడు రైడ్ రద్దు చేశారు. మీరు మళ్ళీ ఖాళీ. / The passenger cancelled the ride. You're free again."};case"MSG":return{to:t,text:`💬 ప్రయాణికుడు / Passenger: ${(e.body??"").slice(0,300)}`}}return null}var Q=(e,t,r)=>e==="te"?t:r,re=(e,t,r)=>[{text:Q(e,t,r)}],me=330*6e4,Zr=e=>/^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(e.trim()),Qr=e=>/^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(e.trim()),Xr=e=>/^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.
test(e.trim()),eo=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(e.trim());function ce(e,t,r,n){let o=new Date(e+me),a=Date.UTC(o.getUTCFullYear(),o.getUTCMonth(),o.getUTCDate()+t,r,n)-me;return new Date(a).toISOString()}function to(e,t){let r=e.toLowerCase(),n=/(\d{1,2})(?:[:.](\d{2}))?/.exec(r.replace(/\d{1,2}\/\d{1,2}/,""));if(!n)return null;let o=Number(n[1]),a=Number(n[2]??
0);if(o>23||a>59)return null;let c=/pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(r),p=/am|ఉదయం|పొద్దున|morning/.test(r);c&&o<12&&(o+=12),p&&o===12&&(o=0);let m=/(\d{1,2})\/(\d{1,2})/.exec(r);if(m){let f=new Date(t+me),_=Date.UTC(f.getUTCFullYear(),Number(m[2])-1,Number(m[1])),y=Date.UTC(f.getUTCFullYear(),f.getUTCMonth(),
f.getUTCDate()),l=Math.round((_-y)/864e5);return l>=0&&l<=7?ce(t,l,o,a):null}if(/రేపు|tomorrow/.test(r))return ce(t,1,o,a);let d=ce(t,0,o,a);return Date.parse(d)>t+5*6e4?d:ce(t,1,o,a)}function no(e){let t=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e??"");return t?new Date(Date.UTC(+t[1],+t[2]-1,+t[3],+t[4],+t[5])-me).toISOString():null}function ue(e,t,r){let n=new Date(Date.parse(t)+me),
o=new Date(r+me),a=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(o.getUTCFullYear(),o.getUTCMonth(),o.getUTCDate()))/864e5),c=n.getUTCHours(),p=String(n.getUTCMinutes()).padStart(2,"0"),m=(c+11)%12+1,d=a===0?"ఈ రోజు":a===1?"రేపు":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,f=a===0?"Today":a===1?"Tomorrow":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,_=c<
12?"ఉదయం":c<16?"మధ్యాహ్నం":c<19?"సాయంత్రం":"రాత్రి";return Q(e,`${d} ${_} ${m}:${p}`,`${f} ${m}:${p} ${c<12?"am":"pm"}`)}var ct=[[6,0],[7,0],[8,0],[9,0],[18,0]],ke=(e,t)=>{let r=t?z[t]:null;return r?Q(e,r.te,r.en):"—"},He=()=>Re.map((e,t)=>`${t+1} – ${z[e].te} · ${z[e].en}`).join(`
`),ro=e=>(/^[1-9]$/.test(e)?Re[Number(e)-1]??null:null)??ne(e),On=e=>e.at?e.destination_name?!e.pickup_place&&e.pickup_lat==null?"from":"confirm":"to":"when";function oe(e,t,r,n=""){let o=n?`${n}
`:"",a=t.for_whom?Q(e,` (${t.for_whom} కోసం)`,` (for ${t.for_whom})`):"";switch(On(t)){case"when":return[{text:o+Q(e,`🕒 ఆటో ఎప్పుడు కావాలి${a}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):
${ct.map(([c],p)=>`${p+1} – ${ue("te",ce(r,1,c,0),r)}`).join(`
`)}
ఆపడానికి "రద్దు".`,`🕒 When do you need the auto${a}? Reply a number or type a time (e.g. tomorrow 7:30):
${ct.map(([c],p)=>`${p+1} – ${ue("en",ce(r,1,c,0),r)}`).join(`
`)}
Send CANCEL to stop.`)}];case"to":return[{text:o+Q(e,`🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:
${He()}`,`🛺 Where to? Reply a number:
${He()}`)}];case"from":return[{askLocation:!0,text:o+Q(e,`📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:
${He()}
లేదా "Send location" నొక్కండి.`,`📍 Where should the auto pick up? Reply a number:
${He()}
Or tap "Send location".`)}];case"confirm":{let c=t.pickup_place?ke(e,t.pickup_place):Q(e,"మీరు పంపిన లొకేషన్","your shared location");return[{text:o+Q(e,`✅ సరిచూడండి${a}:
🕒 ${ue("te",t.at,r)}
📍 ${c} → ${ke("te",t.destination_name)}
1 – బుక్ చేయండి · 2 – రద్దు`,`✅ Please check${a}:
🕒 ${ue("en",t.at,r)}
📍 ${c} → ${ke("en",t.destination_name)}
1 – Book it · 2 – Cancel`)}]}}}async function xn(e,t,r){let n=e.from,o=e.text.trim(),a=r.now();if(Qr(o)){let d=await r.list(n);if(!d.length)return re(t,"మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.","You have no booked autos. Send LATER to book one.");let f=d.map((_,y)=>`${y+1}.\
 🕒 ${ue(t,_.at,a)} · ${_.pickup_place?ke(t,_.pickup_place):"📍"} → ${ke(t,_.destination_name)}${_.for_whom?` · ${_.for_whom}`:""}`);return re(t,`📅 మీ బుకింగ్స్:
${f.join(`
`)}
అన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`,`📅 Your bookings:
${f.join(`
`)}
To cancel them all, send CANCEL BOOKING.`)}if(Xr(o)){let d=await r.cancel(n);return re(t,d?"❌ మీ ముందు బుకింగ్ రద్దు చేశాం.":"రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.",d?"❌ Your booking is cancelled.":"You have no booking to cancel.")}let c=Zr(o)||!!e.later,p=await r.draft(n);if(!p&&!c)return;if(c){
let d=e.later??{},f={},_=no(d.when);_&&(f.at=_);let y=d.to?ne(d.to):null;y&&(f.destination=y);let l=d.from?ne(d.from):null;l&&(f.pickup_place=l),d.for&&(f.for_whom=d.for);try{p=await r.set(n,f)}catch{delete f.at,p=await r.set(n,f)}return oe(t,p,a)}if(p=p,De(o))return await r.drop(n),re(t,"❌ ముందు బుకింగ్ ఆపాం.","❌ Booking stopped.");if(eo(o)){await r.drop(n);return}
let m=On(p);if(e.kind==="location"&&e.loc&&m==="from")return oe(t,await r.set(n,{pickup_lat:e.loc.lat,pickup_lng:e.loc.lng}),a);if(m==="when"){let d=/^[1-5]$/.test(o)?ct[Number(o)-1]:null,f=d?ce(a,1,d[0],d[1]):to(o,a);if(!f)return oe(t,p,a);try{return oe(t,await r.set(n,{at:f}),a)}catch{return oe(t,p,a,Q(t,"⚠\uFE0F సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.",
"⚠\uFE0F The time must be at least 5 minutes ahead and within 7 days."))}}if(m==="to"||m==="from"){let d=ro(o);return d?oe(t,await r.set(n,m==="to"?{destination:d}:{pickup_place:d}),a):oe(t,p,a)}if(o==="2")return await r.drop(n),re(t,"❌ సరే, బుక్ చేయలేదు.","❌ OK, not booked.");if(o==="1"||/^(yes|ok|అవును|సరే)$/i.test(o)){try{p=await r.confirm(n)}catch(d){
let f=String(d.message);if(f.includes("too_many"))return re(t,'మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. "నా బుకింగ్స్" పంపి చూడండి.',"You already have 3 bookings. Send MY BOOKINGS to see them.");if(f.includes("bad_time"))return await r.drop(n),re(t,"⚠\uFE0F ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోం\
డి.","⚠\uFE0F That time has passed. Send LATER again and pick a new time.");throw d}return re(t,`✅ బుక్ అయింది: ${ue("te",p.at,a)}${p.for_whom?` (${p.for_whom} కోసం)`:""}.
ఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.
చూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,`✅ Booked for ${ue("en",p.at,a)}${p.for_whom?` (for ${p.for_whom})`:""}.
At that time we alert nearby autos. The driver's name, phone and PIN come here.
Send MY BOOKINGS to see it · CANCEL BOOKING to cancel.`)}return oe(t,p,a)}var oo="https://karimnagar-auto.lovable.app",io=[[/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i,"driver"],[/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i,"traveler"],[/^(patient|pa|రోగి)$/i,"patient"]],vn=(e,t,r)=>e==="te"?t:r;function ao(e){let t=e.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);if(!t)return null;
let r=io.find(([n])=>n.test(t[2]));return r?{role:r[1],name:t[3].trim()}:null}async function Tn(e,t,r){if(e.kind!=="text")return;let n=ao(e.text||"");if(!n)return;let o=(n.name||e.name||"").replace(/\s+/g," ").slice(0,40),a=o.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),c=n.role==="driver"?"DRIVER":n.role==="patient"?"PATIENT":"AUTO";if(o.length<2||a.length<2)return[{text:vn(t,`మీ పేరు ఇంగ్లీ\
ష్ అక్షరాలలో పంపండి, ఇలా:
JOIN ${c} Raju`,`Please send your name in English letters, like:
JOIN ${c} Raju`)}];let p=await r.join(e.from,n.role,o,a),m=`${oo}/${n.role==="driver"?"d":""}#k=${p.key}`,d=n.role==="driver"?"డ్రైవర్":n.role==="patient"?"రోగి":"ప్రయాణికుడు",f=n.role==="driver"?"Driver":n.role==="patient"?"Patient":"Traveler",_="━━━━━━━━━━━━━━";return[...r.admins.filter(l=>l!==e.from).map(l=>({to:l,text:`📖 \
*Karimnagar Auto – new member*
${_}
📤 Sender: Rx Fingertip bot
📥 Receiver: ${o} · +${e.from}
👤 Role: ${f}
🔑 Code: *${p.code}*
🔓 Sign-in: WhatsApp link (sent to member only)
🧾 Needs: internet, location on
${_}`})),{text:vn(t,`📖 *కరీంనగర్ ఆటో*
${_}
📤 పంపినవారు: Rx Fingertip బాట్
📥 అందుకునేవారు: ${o}
👤 పాత్ర: ${d}
🔑 కోడ్: *${p.code}*
📱 వాట్సాప్: +${e.from}
🔓 సైన్ ఇన్: అవసరం లేదు – లింక్ నొక్కండి
🔗 లింక్: ${m}
🧾 కావాల్సినవి: ఫోన్ ఇంటర్నెట్, లొకేషన్ ఆన్
${_}
⚠\uFE0F ఈ లింక్ మీ ఫోన్ కోసం మాత్రమే, ఎవరికీ పంపకండి.`,`📖 *Karimnagar Auto*
${_}
📤 From: Rx Fingertip bot
📥 To: ${o}
👤 Role: ${f}
🔑 Code: *${p.code}*
📱 WhatsApp: +${e.from}
🔓 Sign-in: not needed – just tap the link
🔗 Link: ${m}
🧾 Needs: internet, location on
${_}
⚠\uFE0F This link is for your phone only – don't forward it.`)}]}var ie=(e,t,r)=>e==="te"?t:r,so=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i,co=/^(vault|వాల్ట్|my vault)$/i,uo=e=>/^[A-Za-z0-9]{3,12}$/.test(e.trim())&&!/^\d+$/.test(e.trim()),An=(e,t)=>t==="te"&&e.name_te||e.name;function En(e,t,r){let n=`${r.replace(/\/$/,"")}/p/${e.word}`;return[`💼 *${An(e,t)}\
*${e.area?` · ${e.area}`:""}`,ie(t,`తెరిచిన ఉద్యోగాలు: ${e.open_posts}`,`Open jobs: ${e.open_posts}`),"",ie(t,`🙋 ఉద్యోగం కావాలి: ${n}?tab=me&side=b`,`🙋 I want a job: ${n}?tab=me&side=b`),ie(t,`🏢 ఉద్యోగం ఇస్తాను: ${n}?tab=me&side=a`,`🏢 I am hiring: ${n}?tab=me&side=a`),"",ie(t,"🔐 చేరగానే మీకు ఉచిత *F\
ingertip Vault* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.","🔐 Joining also gives you a free *Fingertip Vault* — your resume, certificates and papers in one place."),ie(t,"ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.",
"Forward this message to friends.")].join(`
`)}function lo(e,t,r){if(e.length===0)return ie(t,"ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.","No jobs pages yet. Coming soon.");if(e.length===1)return En(e[0],t,r);let n=e.map(o=>`• *${o.word}* — ${An(o,t)}${o.area?` · ${o.area}`:""} (${o.open_posts})`);return[ie(t,"💼 ఉద్యోగ పేజీలు — పదం పంపండి:",
"💼 Jobs pages — send the word:"),...n].join(`
`)}function po(e,t){let r=`${t.replace(/\/$/,"")}/vault`;return ie(e,`🔐 *Fingertip Vault* — మీ పత్రాలు, బిల్లులు, లింకులు, రెజ్యూమ్ ఒకే చోట, మీకు మాత్రమే.
ఉచితం. ఈమెయిల్\u200Cతో లాగిన్ అవ్వండి:
${r}
ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,`🔐 *Fingertip Vault* — your papers, bills, links and resume in one place, private to you.
Free. Sign in with your email:
${r}
Forward this message to friends.`)}async function In(e,t,r,n){if(e.kind!=="text")return;let o=(e.text||"").trim();if(so.test(o))return lo(await n.pages(),t,r);if(co.test(o))return po(t,r);if(!uo(o))return;let a=await n.page(o.toUpperCase());return a?En(a,t,r):void 0}var dt=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],C=(e,t,r)=>e==="te"?t:r,mo=/(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i,
fo=/(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i,go=/(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i,
Ln=e=>!!e&&mo.test(e)&&!(fo.test(e)&&!go.test(e)),ho=/^(my papers|my files|papers|files|vault papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i,_o=/^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i,jn=/^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i,
Nn=/^(2|no|n|cancel|వద్దు|రద్దు)$/i,Rn=/^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;function wo(e){return!e.media||e.kind!=="image"&&e.kind!=="document"?null:{id:e.media.id,mime:e.media.mime,name:e.media.filename,caption:e.media.caption?.trim()||null}}function ut(e,t){let r=new Date(t+198e5),n=`${r.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][r.getUTCMonth()]} ${r.getUTCFullYear()}`;return(e.caption??e.name??"").replace(/\s+/g," ").trim().
slice(0,100)||`${e.mime==="application/pdf"?"PDF":"Photo"} · ${n}`}function yo(e){let t=e.replace(/\s+/g," ").trim();if(!t||t.length>40||Rn.test(t)||/^\d+$/.test(t)||/https?:\/\/|www\./i.test(t))return null;let r=t.split(" ");return r.length>3||r.some(n=>n.length<2||n.length>30||!/^[\p{L}\p{M}\p{N}.\-]+$/u.test(n))?null:r}function bo(e,t){if(e.mime==="image/jpeg"||e.mime==="image/png")return{image:{
link:t,caption:e.title}};let r=e.mime==="application/pdf"?"pdf":e.mime.split("/")[1]??"file",n=e.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().slice(0,60)||"paper";return{document:{link:t,filename:n.toLowerCase().endsWith(`.${r}`)?n:`${n}.${r}`,caption:e.title}}}var $o=e=>C(e,"🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్\u200Cలో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ \
పదం లేకుండా మళ్ళీ పంపండి.","🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");function Mn(e,t,r){let n=t.map((o,a)=>`${a+1}. ${o.mime==="application/pdf"?"📄":"🖼\uFE0F"} ${o.title}`);return[r,...n,C(e,"కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.",
"Reply a number and the file comes right here.")].join(`
`)}async function Cn(e,t,r,n){let o=await n.link(e,t.id);return o?[bo(t,o)]:C(r,"ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.","That paper was not found. Send MY PAPERS.")}async function Dn(e,t,r,n){let o=e.from,a=await r.account(o,e.name??null),c=Date.now(),p=(await r.papers(o)).filter(b=>c-new Date(b.created_at).getTime()<45e3).length,m=0,d=0,f=0,_=!1;for(let b of n){
let S=await r.save(o,b,ut(b,Date.now()));if(S==="saved")m++;else if(S==="too_big")d++;else if(S==="bad_type")f++;else{_=!0;break}}let y=[];if(d&&y.push(C(t,"⚠\uFE0F ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.","⚠\uFE0F That file is over 10 MB — send a smaller one.")),f&&y.push(C(t,"⚠\uFE0F ఇది ఫోటో/PDF కాదు.","⚠\uFE0F That was\
 not a photo or PDF.")),_&&y.push(C(t,"⚠\uFE0F Vault నిండింది (500 పత్రాలు).","⚠\uFE0F Your Vault is full (500 papers).")),!m)return y.join(`
`)||null;let l=Date.now();if(p>0&&!a.created&&!y.length){let b=p+m;return b%5===0?C(t,`✅ ${b} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${b} papers saved.`):null}let h=n[0],w=!!(h.caption||h.name);return a.created&&y.unshift(C(t,"🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్\u200Cవర్డ్ అవసరం లేదు.",
"🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account, no password needed.")),y.push(n.length===1?C(t,`✅ సేవ్ అయింది: ${ut(h,l)}`,`✅ Saved: ${ut(h,l)}`):C(t,`✅ ${m} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${m} papers saved.`)),y.push(w||n.length>1?C(t,"తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. త\
ప్పు ఫైల్ అయితే UNDO.","To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO."):C(t,"చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
"Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO.")),y.join(`
`)}async function Hn(e,t,r){let n=e.from,o=wo(e);if(o){if(!dt.includes(o.mime))return C(t,"ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.","Only photos (JPG, PNG) and PDFs can be saved.");if(Ln(o.caption)||Ln(o.name))return $o(t);let{vault:p,other:m}=await r.state(n);if(m)return;let d=p?.step==="hold"?[...p.files.filter(f=>f.id!==o.id),o]:[o];return p&&
await r.clear(n),Dn(e,t,r,d)}if(e.kind!=="text")return;let a=e.text.trim();if(ho.test(a)){let{other:p}=await r.state(n);p&&await r.clear(n);let m=await r.papers(n);return m.length?(await r.setPick(n,m),Mn(t,m,C(t,"📁 మీ పత్రాలు (తాజా 10):","📁 Your papers (latest 10):"))):(await r.clear(n),C(t,"📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ\
్ చేయండి.","📁 No papers in your Vault yet. Send or forward a photo or PDF here."))}if(_o.test(a)){let p=(await r.papers(n))[0];return p&&await r.remove(n,p.id)?(await r.clear(n),C(t,`🗑\uFE0F తీసేశాం: ${p.title}`,`🗑\uFE0F Removed: ${p.title}`)):C(t,"గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి యాప్\u200Cలోని Vault లో తీసేయవచ్చు.",
"Nothing saved here in the last hour to remove. Older papers can be removed in the Vault in the app.")}let{vault:c}=await r.state(n);if(c){if(Rn.test(a)&&!jn.test(a)&&!Nn.test(a)||e.forwarded||/https?:\/\//i.test(a)){await r.clear(n);return}if(c.step==="pick"){let p=/^\d{1,2}$/.test(a)?Number(a):0,m=p?c.ids[p-1]:void 0;if(!m){await r.clear(n);return}let d=c.items?.find(f=>f.id===m)??(await r.papers(
n)).find(f=>f.id===m);return d?Cn(n,d,t,r):C(t,"ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.","That paper was not found. Send MY PAPERS again.")}if(Nn.test(a))return await r.clear(n),C(t,"సరే, సేవ్ చేయలేదు.","OK, nothing saved.");if(!jn.test(a)){await r.clear(n);return}return await r.clear(n),Dn(e,t,r,c.files)}}async function Jn(e,t,r){
if(e.kind!=="text"||e.media||e.forwarded)return;let n=yo(e.text);if(!n)return;let{other:o}=await r.state(e.from);if(o)return;let a=await r.find(e.from,n);if(a.length)return a.length===1?Cn(e.from,a[0],t,r):(await r.setPick(e.from,a),Mn(t,a,C(t,`📁 "${n.join(" ")}" ఉన్న పత్రాలు:`,`📁 Papers with "${n.join(" ")}":`)))}function Bn(e){let t=Math.floor(Number(e.open_count));if(!/^\d{6,15}$/.test(e.phone)||!Number.isFinite(t)||t<1||t>9999)return null;let r=e.lang==="en"?"en":"te";return _t(e.phone,"app_notice",[`SD ${t}`],r)}var So=/https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i,ko=/\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i,Po=/\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i,
Oo=/bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;function Un(e){let t=String(e??"").slice(0,5e3),r=[];return So.test(t)&&r.push("link"),ko.test(t)&&r.push("otp"),Po.test(t)&&r.push("money"),Oo.test(
t)&&r.push("bank"),r}var Fn=e=>e==="flagged"||e==="blocked";var Yn=1e6,xo=8,vo="https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";function To(e){let t=new Date(e+198e5),r=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][t.getUTCDay()];return["You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",`Now in India: ${`${t.toISOString().slice(0,16).
replace("T"," ")} (${r})`}.`,'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',"Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
"Rules for say:",'- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. "2".','- Wants an auto / ride now: "ఆటో" plus the destination if named, e.g. "బస్ స్టాండ్ ఆటో".','- Only names one of the places (e.g. telling where they are now): just that place name, e.g. "కమాన్".','- Wants an auto for a later time (tomor\
row, evening, at 7 ...): "LATER", and fill when = "YYYY-MM-DDTHH:MM" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. "అమ్మ"). Leave a field "" when not said.','- Cancel / stop this ride or step: "రద్దు".','- Hello / menu\
 / help: "0". English: "ENGLISH". Telugu: "TELUGU". Stop all messages: "STOP".','- Workers, services, house rent, transport, join Seva: "SEVA". Make my shop: "SHOP". My shop: "MYSHOP". Demo shop: "DEMO". Hospital demo: "HDEMO". Hotel: "HOTEL". My bookings: "MY BOOKINGS". Register for the app: "REGISTER".','- Medicines, tablets, prescriptions, medical bills or payments: "order medicine".','- Anythi\
ng else (a name, an area, a product with price, a message for the driver like "నేను కింద ఉన్నాను"): the heard words as they are.','- If nothing clear was said: heard "" and say "".'].join(`
`)}async function Ao(e){let t=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e));return[...new Uint8Array(t)].map(r=>r.toString(16).padStart(2,"0")).join("")}var Wn=e=>e.length>4?"…"+e.slice(-4):"…";function Vn(e,t,r,n){return async(o,a)=>{let c=String(o.to??"");if(n&&await n(c).catch(()=>(t("guard_held_failed"),!1)))return t("reply_held"),{id:null,status:"held",error:null};let p=(e(
"WA_TEST_RECIPIENTS")??"").split(",").map(l=>l.trim()).filter(Boolean),m=e("WHATSAPP_ACCESS_TOKEN"),d=p.includes(c)||e("WA_LIVE_SEND")==="true"&&/^\d{6,15}$/.test(c)&&!!r&&await r(c).catch(()=>!1);if(e("WA_LIVE_SEND")!=="true"||!d)return t("reply_dry_run",{to:Wn(c)}),{id:null,status:"dry_run",error:null};if(!m||!a)return{id:null,status:"failed",error:"not_configured"};let f=await fetch(`https://gr\
aph.facebook.com/v21.0/${encodeURIComponent(a)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${m}`,"Content-Type":"application/json"},body:JSON.stringify(o)}),_=await f.text();if(!f.ok)return t("reply_failed",{status:f.status}),{id:null,status:"failed",error:`${f.status} ${_.slice(0,200)}`};let y=JSON.parse(_).messages?.[0]?.id??null;return t("reply_accepted",{to:Wn(c)}),{id:y,status:"a\
ccepted",error:null}}}async function Eo(e,t,r){let n=new Set;if(!t.guard)return n;let o=(r("WA_TEST_RECIPIENTS")??"").split(",").map(a=>a.trim()).filter(Boolean);for(let a of xe(e).messages){if(o.includes(a.from)||n.has(a.from))continue;let c=await t.guard.check(a.from,Un(`${a.text}
${a.media?.caption??""}`)).catch(()=>(t.log("guard_check_failed"),"ok"));Fn(c)&&(n.add(a.from),t.log("guard_held",{status:c}))}return n}async function Kn(e,t,r){let n=await t.claim(e);if(n)try{await t.archive(n.payload);let o=r("APP_PUBLIC_URL")||vo,a=t.ops,c=t.seva,p=t.shops,m=t.autos,d=t.later,f=await Eo(n.payload,t,r),_=t.voice&&f.size?w=>f.has(w.from)?Promise.resolve(null):t.voice(w):t.voice,y=_&&
t.hj?async w=>{let b=await _(w);if(!b||!b.heard)return b;if((await t.hj.state(w.from).catch(()=>null))?.hj?.step==="details")return{heard:b.heard,say:b.heard};let x=t.waJobs?await t.waJobs.state(w.from).catch(()=>null):null;return x?.st?.a==="post"&&x.st.step!=="confirm"?{heard:b.heard,say:b.heard}:b}:_,l=t.drivers||t.waJobs||t.hj||t.vault||t.jobs||t.kaJoin||a||c||p||m||d||t.guard?async(w,b)=>{if(f.
has(w.from))return null;let S=t.drivers?await kn(w,b,t.drivers):void 0;if(S!==void 0)return S;let x=t.waJobs?await pn(w,b,t.waJobs):void 0;if(x!==void 0)return x;let I=t.hj?await ot(w,b,t.hj):void 0;if(I!==void 0)return I;let N=t.kaJoin?await Tn(w,b,t.kaJoin):void 0;if(N!==void 0)return N;let J=t.jobs?await In(w,b,o,t.jobs):void 0;if(J!==void 0)return J;let U=d?await xn(w,b,d):void 0;if(U!==void 0)
return U;let q=m?await Yt(w,b,m):void 0;if(q!==void 0)return q;let de=p?await Mt(w,b,o,p):void 0;if(de!==void 0)return de;let X=t.vault?await Hn(w,b,t.vault):void 0;if(X!==void 0)return X;let Pe=c?await At(w,b,o,c):void 0;if(Pe!==void 0)return Pe;let te=t.vault?await Jn(w,b,t.vault):void 0;return te!==void 0?te:a?kt(w,b,o,a):void 0}:void 0,h=await yt(n.payload,t.store,Vn(r,t.log,t.replyOk,t.guard?.
held),o,l,y);await t.finish(e),t.log("processed",{id:e,...h})}catch(o){await t.fail(e,n.attempts+1,String(o.message).slice(0,300)),t.log("process_error",{id:e,attempt:n.attempts+1})}}async function Io(e,t){if(!e.autoNews)return;let r=Vn(t,e.log,e.replyOk,e.guard?.held);for(let{news:n,phoneNumberId:o}of await e.autoNews()){let a=Kt(n);if(!a||!/^\d{6,15}$/.test(n.phone))continue;let c=await r({messaging_product:"\
whatsapp",to:n.phone,type:"text",text:{body:a,preview_url:!1}},o);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`auto:${n.ride_id}:${n.event}`,wa_message_id:c.id,status:c.status,error:c.error}),e.log("auto_news",{event:n.event,status:c.status})}if(e.driverNews)for(let{news:n,phoneNumberId:o}of await e.driverNews()){let a=Pn(n),c=a?Ye(a,n.phone):null;if(!c)continue;let p=await r(c,
o);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`autodrv:${n.kind}:${n.ride_id??crypto.randomUUID()}`,wa_message_id:p.id,status:p.status,error:p.error}),e.log("auto_driver_news",{kind:n.kind,status:p.status})}if(e.specialDue)for(let{row:n,phoneNumberId:o}of await e.specialDue()){let a=Bn(n);if(!a)continue;let c=await r(a,o);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`\
special:${n.phone}:${new Date().toISOString().slice(0,10)}`,wa_message_id:c.id,status:c.status,error:c.error}),e.log("special_weekly",{status:c.status})}if(e.autoMsgs)for(let n of await e.autoMsgs()){if(!/^\d{6,15}$/.test(n.phone))continue;let o=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:Wt(n.driver_name,n.body),preview_url:!1}},n.phoneNumberId);await e.store.recordOutbound(
{to:n.phone,kind:"alert",reply_to:`automsg:${crypto.randomUUID()}`,wa_message_id:o.id,status:o.status,error:o.error}),e.log("auto_msg",{status:o.status})}}async function qn(e,t,r){r!==void 0&&await Kn(r,e,t);for(let n of await e.pending(5))n!==r&&await Kn(n,e,t)}async function Gn(e,t,r){let n=new URL(e.url);if(e.method==="GET"){let _=mt(n.searchParams,r("WHATSAPP_VERIFY_TOKEN"));return t.log(_?"ch\
allenge_ok":"challenge_rejected",{token_configured:!!r("WHATSAPP_VERIFY_TOKEN")}),_?new Response(_,{status:200,headers:{"content-type":"text/plain"}}):new Response("forbidden",{status:403})}if(e.method!=="POST")return new Response("method not allowed",{status:405});let o=e.headers.get("x-auto-notify");if(o!==null)return o.length>=32&&o.length<=200&&!!t.newsKeyOk&&await t.newsKeyOk(o).catch(()=>!1)?
(t.background(Io(t,r)),new Response("ok")):(t.log("auto_news_rejected"),new Response("forbidden",{status:403}));let a=r("WHATSAPP_APP_SECRET");if(!a)return t.log("rejected_no_app_secret"),new Response("not configured",{status:503});if(Number(e.headers.get("content-length")??"0")>Yn)return new Response("too large",{status:413});let p=new Uint8Array(await e.arrayBuffer());if(p.length>Yn)return new Response(
"too large",{status:413});if(!await gt(p,e.headers.get("x-hub-signature-256"),a))return t.log("rejected_bad_signature"),new Response("bad signature",{status:401});let m;try{m=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).decode(p)}catch{return t.log("rejected_bad_utf8"),new Response("bad body",{status:400})}let d;try{d=JSON.parse(m)}catch{return t.log("rejected_bad_json"),new Response("bad json",
{status:400})}let f;try{f=await t.enqueue(await Ao(m),d)}catch(_){return t.log("enqueue_failed",{err:String(_.message).slice(0,120)}),new Response("retry",{status:500})}return f==="duplicate"?(t.log("duplicate_delivery"),t.background(qn(t,r)),new Response("ok")):(t.log("queued",{id:f.id}),t.background(qn(t,r,f.id)),new Response("ok"))}function zn(e,t,r){let n=i=>{if(i.error)throw new Error(String(
i.error.message??i.error));return i},o=(i,s={})=>console.log(JSON.stringify({fn:"smooth-responder",event:i,...s})),a={async claimEvent(i,s,u){let g=await e.from("wa_events").insert({wa_message_id:i,from_number:s,kind:u});if(!g.error)return!0;if(g.error.code!=="23505")throw new Error(g.error.message);let $=n(await e.from("wa_events").select("processed_at, processing_error").eq("wa_message_id",i).single());
return!$.data.processed_at||!!$.data.processing_error},async finishEvent(i,s,u){n(await e.from("wa_events").update({intent:s,processed_at:new Date().toISOString(),processing_error:u}).eq("wa_message_id",i))},async getContact(i){let s=n(await e.from("wa_contacts").select("opted_in, lang").eq("wa_number",i).maybeSingle());return s.data?{opted_in:s.data.opted_in,lang:s.data.lang==="en"?"en":"te"}:null},
async upsertContact(i,s){let u=new Date().toISOString();n(await e.from("wa_contacts").upsert({wa_number:i,...s,...s.opted_in===!1?{opted_out_at:u}:{},last_inbound_at:u,updated_at:u}))},async recordOutbound(i){n(await e.from("wa_outbound").upsert({to_number:i.to,kind:i.kind,reply_to:i.reply_to,wa_message_id:i.wa_message_id,status:i.status,error:i.error,status_at:new Date().toISOString()},{onConflict:"\
reply_to"}))},async applyStatus(i){let s=n(await e.from("wa_outbound").select("status").eq("wa_message_id",i.id).maybeSingle());if(!s.data)return;let u=wt(s.data.status,i.status);(u!==s.data.status||i.error)&&n(await e.from("wa_outbound").update({status:u,status_at:i.at??new Date().toISOString(),error:i.error}).eq("wa_message_id",i.id))}},c={async whoami(i){let u=(n(await e.rpc("wa_whoami",{p_number:i})).
data??[])[0];return{linked:!!u?.linked,first_name:u?.first_name??""}},async claimLink(i,s){return n(await e.rpc("wa_claim_link",{p_number:i,p_code:s})).data},async shopByCode(i){return(n(await e.rpc("preview_join_code",{p_code:i})).data??[])[0]?.shop_name??null},async unlink(i){return!!n(await e.rpc("wa_unlink_number",{p_number:i})).data},async myShops(i){return n(await e.rpc("wa_my_shops",{p_number:i})).
data??[]},async submitPreorder(i,s,u,g){n(await e.rpc("wa_submit_preorder",{p_number:i,p_business:s,p_request:u,p_items:g}))},async getPending(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?null:{action:s.data.action,...s.data.payload}},async setPending(i,s){let{action:u,...g}=s;
n(await e.from("wa_pending").upsert({wa_number:i,action:u,payload:g,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearPending(i){n(await e.from("wa_pending").delete().eq("wa_number",i))},async saveMedia(i,s,u,g){let $=r?.("WHATSAPP_ACCESS_TOKEN");if(!$)return"not_configured";if(!Ge.includes(u))return"bad_type";let P=n(await e.rpc("wa_whoami",{p_number:i})).data?.[0];if(!P?.linked||
!P.user_id)throw new Error("not_linked");let k=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(s)}`,{headers:{Authorization:`Bearer ${$}`}});if(!k.ok)throw new Error(`media_meta_${k.status}`);let E=await k.json();if(!E.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(E.url))throw new Error("media_url");if((E.file_size??0)>10*1024*1024)return"too_big";
let O=String(E.mime_type??u).toLowerCase().split(";")[0].trim();if(!Ge.includes(O))return"bad_type";let j=await fetch(E.url,{headers:{Authorization:`Bearer ${$}`}});if(!j.ok)throw new Error(`media_get_${j.status}`);let F=new Uint8Array(await j.arrayBuffer());if(F.length>10*1024*1024)return"too_big";let V=crypto.randomUUID(),Be=O==="application/pdf"?"pdf":O.split("/")[1].replace("jpeg","jpg"),Z=`${P.
user_id}/wa-${V}.${Be}`;n(await e.storage.from("patient-vault").upload(Z,F,{contentType:O,upsert:!1}));let ae=`${g==="prescription"?"Prescription":g==="report"?"Report":"Document"} from WhatsApp ${new Date().toISOString().slice(0,10)}`;try{n(await e.rpc("wa_add_record",{p_number:i,p_record:V,p_kind:g,p_title:ae,p_path:Z}))}catch(Ue){throw await e.storage.from("patient-vault").remove([Z]),Ue}return o(
"vault_saved",{kind:g}),"saved"},newRequestId(){return crypto.randomUUID()},async saveItems(i,s){let g=n(await e.rpc("wa_save_items",{p_number:i,p_items:s})).data??{};return o("saved_items",{saved:g.ids?.length??0,duplicates:g.duplicates??0}),{ids:g.ids??[],duplicates:g.duplicates??0}},async setItemCategory(i,s,u){return Number(n(await e.rpc("wa_set_saved_category",{p_number:i,p_ids:s,p_category:u})).
data??0)}},p=r?.("SEVA_WA_SECRET")??"",m=p.length>=32,d=async i=>{if(!m)throw new Error("seva_not_ready");let s=await crypto.subtle.importKey("raw",new TextEncoder().encode(p),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),u=await crypto.subtle.sign("HMAC",s,new TextEncoder().encode(`seva-wa:${i}`));return[...new Uint8Array(u)].map(g=>g.toString(16).padStart(2,"0")).join("")},f={ready:m,async state(i){
let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{seva:null,other:!1}:s.data.action==="seva"?{seva:s.data.payload,other:!1}:{seva:null,other:!0}},async setState(i,s){n(await e.from("wa_pending").upsert({wa_number:i,action:"seva",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},
async clearState(i){n(await e.from("wa_pending").delete().eq("wa_number",i).eq("action","seva"))},async catalog(){return n(await e.rpc("seva_catalog")).data??[]},async me(i){if(!m)return null;let s=(n(await e.rpc("seva_wa_me",{p_key:await d(i)})).data??[])[0];return s?{code:s.code,name:s.name,area:s.area??null,free_today:!!s.free_today}:null},async myListings(i){return n(await e.rpc("seva_my_listi\
ngs",{p_key:await d(i)})).data??[]},async join(i,s,u){let g=n(await e.rpc("seva_wa_join",{p_key:await d(i),p_name:s,p_phone:Tt(i),p_area:u}));return o("seva_joined"),String(g.data)},async list(i,s,u,g,$){n(await e.rpc("seva_listing_set",{p_key:await d(i),p_kind:s,p_item:u,p_side:g,p_on:$}))},async addItem(i,s,u,g){return String(n(await e.rpc("seva_add_item",{p_key:await d(i),p_kind:s,p_label:u,p_side:g})).
data)},async people(i,s,u){return n(await e.rpc("seva_wa_people",{p_kind:i,p_item:s,p_side:u,p_limit:5})).data??[]},async freeToday(i,s){n(await e.rpc("seva_free_today",{p_key:await d(i),p_on:s}))}},_=async(i,s)=>{let u=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(i)}`,{headers:{Authorization:`Bearer ${s}`}});if(!u.ok)throw new Error(`media_meta_${u.status}`);let g=await u.json();
if(!g.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(g.url))throw new Error("media_url");return g},y=async(i,s)=>{let u=r?.("GEMINI_API_KEY")||r?.("GEMMA_API_KEY");if(!u)return"unsure";let g="";for(let P=0;P<i.length;P+=32768)g+=String.fromCharCode(...i.subarray(P,P+32768));let $="Look at this product photo from a small shop. Is the product a medicine or pharmaceutica\
l/health product (tablets, capsules, strips, syrup, injection, ointment, medical drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICINE or UNSURE.";for(let P of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((k,E,O)=>!!k&&O.indexOf(k)===E))try{let k=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${P}:generateContent`,{method:"POST",
headers:{"content-type":"application/json","x-goog-api-key":u},signal:AbortSignal.timeout(2e4),body:JSON.stringify({contents:[{role:"user",parts:[{text:$},{inline_data:{mime_type:s,data:btoa(g)}}]}],generationConfig:{maxOutputTokens:10,temperature:0,thinkingConfig:{thinkingLevel:"minimal"}}})});if(!k.ok){o("photo_check_status",{model:P,status:k.status});continue}let E=await k.json(),O=String((E?.candidates?.[0]?.
content?.parts??[]).filter(j=>!j.thought).map(j=>j.text??"").join("")).toUpperCase();return/NOT_MEDICINE|NOT MEDICINE/.test(O)?"ok":/MEDICINE/.test(O)?"medicine":"unsure"}catch{o("photo_check_error",{model:P})}return"unsure"},l={botNumber:(r?.("BS_BOT_NUMBER")??"917842449808").replace(/\D/g,"")||"917842449808",async state(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").
eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{shop:null,other:!1}:s.data.action==="shop"?{shop:s.data.payload,other:!1}:{shop:null,other:!0}},async setState(i,s){n(await e.from("wa_pending").upsert({wa_number:i,action:"shop",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(i){n(await e.from("wa_pending").delete().
eq("wa_number",i).eq("action","shop"))},async me(i){return(n(await e.rpc("bs_wa_me",{p_number:i})).data??[])[0]??null},async create(i,s,u,g,$){let P=n(await e.rpc("bs_wa_create_shop",{p_number:i,p_name:s,p_area:u,p_kind:g,p_word:$}));return o("shop_created"),String(P.data)},async keepPhoto(i,s,u){let g=r?.("WHATSAPP_ACCESS_TOKEN");if(!g||!u)return"not_configured";let $=await _(i,g);if(($.file_size??
0)>5*1024*1024)return"too_big";let P=String($.mime_type??s).toLowerCase().split(";")[0].trim();if(P!=="image/jpeg"&&P!=="image/png")return"bad_type";let k=await fetch($.url,{headers:{Authorization:`Bearer ${g}`}});if(!k.ok)throw new Error(`media_get_${k.status}`);let E=new Uint8Array(await k.arrayBuffer());if(E.length>5*1024*1024)return"too_big";let O=await y(E,P);if(O==="medicine")return o("shop_\
photo_refused"),{media_id:"",expires:"",check:O};let j=new FormData;j.append("messaging_product","whatsapp"),j.append("type",P),j.append("file",new Blob([E],{type:P}),P==="image/png"?"product.png":"product.jpg");let F=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(u)}/media`,{method:"POST",headers:{Authorization:`Bearer ${g}`},body:j});if(!F.ok)throw new Error(`media_upload_${F.
status}`);let V=String((await F.json()).id??"");if(!/^[0-9A-Za-z_-]{1,100}$/.test(V))throw new Error("media_upload_id");return{media_id:V,expires:new Date(Date.now()+29*864e5).toISOString(),check:O}},async addProduct(i,s,u,g,$,P){let k=n(await e.rpc("bs_wa_add_product",{p_number:i,p_section:s,p_name:u,p_price_paise:g,p_media_id:$,p_expires:P}));return o("shop_product_added"),String(k.data)},async myProducts(i){
return n(await e.rpc("bs_wa_my_products",{p_number:i})).data??[]},async hide(i,s){return!!n(await e.rpc("bs_wa_hide_product",{p_number:i,p_product:s})).data},async myRequests(i){return n(await e.rpc("bs_wa_my_requests",{p_number:i})).data??[]},async shopByWord(i){return(n(await e.rpc("bs_wa_shop",{p_word:i})).data??[])[0]??null},async sections(i){return(n(await e.rpc("bs_wa_sections",{p_shop:i})).
data??[]).map(s=>({section:s.section,items:Number(s.items)}))},async products(i,s,u){return n(await e.rpc("bs_wa_products",{p_shop:i,p_section:s,p_offset:u})).data??[]},async request(i,s){let u=(n(await e.rpc("bs_wa_request",{p_customer:i,p_product:s})).data??[])[0];if(!u)throw new Error("not_found");return o("shop_request"),u},photoUrl(i){return`${(r?.("SUPABASE_URL")??"").replace(/\/$/,"")}/stor\
age/v1/object/public/bs-photos/${i.split("/").map(encodeURIComponent).join("/")}`}},h=i=>i&&i.id?{id:i.id,status:String(i.status),destination_name:i.destination_name??null,ride_code:String(i.ride_code??"")}:null,w={async awaiting(i){return h(n(await e.rpc("awaiting_ride_svc",{p_passenger_phone:i})).data)},async open(i){return h(n(await e.rpc("open_ride_svc",{p_passenger_phone:i})).data)},async book(i,s,u){
let g=h(n(await e.rpc("auto_wa_book_svc",{p_phone:i,p_transcript:s,p_destination:u})).data);if(!g)throw new Error("auto_book_failed");return o("auto_booked",{place:u??"?"}),g},async setPlace(i,s){return h(n(await e.rpc("set_destination_svc",{p_ride_id:i,p_destination:s})).data)},async search(i,s,u){let g=n(await e.rpc("start_search_svc",{p_ride_id:i,p_lat:s,p_lng:u})).data??[];return o("auto_searc\
h",{drivers:g.length}),g.length},async fromPlace(i,s){let u=n(await e.rpc("auto_wa_pickup_svc",{p_ride_id:i,p_place:s})).data;return o("auto_pickup_place",{place:s,drivers:u}),u==null?null:Number(u)},async radiusKm(){let i=n(await e.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());return Math.round(Number(i.data?.search_radius_m??3e3)/100)/10},async cancel(i){return!!n(await e.
rpc("cancel_by_phone_svc",{p_passenger_phone:i})).data?.ok},async say(i,s){let u=n(await e.rpc("auto_wa_ride_say_svc",{p_phone:i,p_body:s})).data??{};return o("auto_say",{ok:!!u.ok}),{ok:!!u.ok,reason:u.reason}},async register(i,s){let u=n(await e.rpc("auto_wa_register_svc",{p_phone:i,p_name:s})).data??{};return o("auto_register",{ok:!!u.ok,new:!!u.new}),{ok:!!u.ok,code:u.code,new:!!u.new,reason:u.
reason}},async hear(i){let s=r?.("SARVAM_API_KEY"),u=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!u)return null;try{let g=await _(i,u);if((g.file_size??0)>2e5)return"";let $=await fetch(g.url,{headers:{Authorization:`Bearer ${u}`}});if(!$.ok)return"";let P=new Uint8Array(await $.arrayBuffer());if(P.length>2e5)return"";let k=String(g.mime_type??"audio/ogg").split(";")[0].trim(),E=new FormData;E.append("fil\
e",new Blob([P],{type:k}),"voice.ogg"),E.append("model","saaras:v4"),E.append("language_code","te-IN");let O=await fetch("https://api.sarvam.ai/speech-to-text",{method:"POST",headers:{"api-subscription-key":s},body:E,signal:AbortSignal.timeout(15e3)});return O.ok?String((await O.json()).transcript??"").trim().slice(0,300):(o("auto_voice_status",{status:O.status}),"")}catch{return o("auto_voice_err\
or"),""}}},b=async i=>{let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim(),u=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!u||!i.media)return null;let g=await _(i.media.id,u);if((g.file_size??0)>1e6)return{heard:"",say:""};let $=await fetch(g.url,{headers:{Authorization:`Bearer ${u}`}});if(!$.ok)return null;let P=new Uint8Array(await $.arrayBuffer());if(P.length>1e6)return{heard:"",say:""};let k="";
for(let O=0;O<P.length;O+=32768)k+=String.fromCharCode(...P.subarray(O,O+32768));let E=String(g.mime_type??i.media.mime??"audio/ogg").split(";")[0].trim()||"audio/ogg";for(let O of[r?.("VOICE_AI_MODEL"),"gemini-3-flash-preview","gemini-3.8-flash","gemini-3.5-flash"].filter((j,F,V)=>!!j&&V.indexOf(j)===F))try{let j=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${O}:generateCo\
ntent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(25e3),body:JSON.stringify({contents:[{role:"user",parts:[{text:To(Date.now())},{inline_data:{mime_type:E,data:btoa(k)}}]}],generationConfig:{maxOutputTokens:400,temperature:0,responseMimeType:"application/json"}})});if(!j.ok){o("voice_status",{model:O,status:j.status});continue}let F=await j.
json(),V=String((F?.candidates?.[0]?.content?.parts??[]).filter(ge=>!ge.thought).map(ge=>ge.text??"").join("")).trim(),Be=JSON.parse(V.replace(/^```(?:json)?|```$/g,"").trim()),Z=(ge,Zn)=>String(Be[ge]??"").trim().slice(0,Zn),Oe=Z("heard",500),ae=Z("say",500);o("voice_heard",{model:O,heard_chars:Oe.length,understood:!!ae,later:ae==="LATER"});let Ue={when:Z("when",20),to:Z("to",40),from:Z("from",40),
for:Z("for",40)};return ae==="LATER"?{heard:Oe,say:ae,later:Ue}:{heard:Oe,say:ae}}catch{o("voice_error",{model:O})}return null},S=i=>i&&i.id?{id:String(i.id),for_whom:i.for_whom??null,destination_name:i.destination_name??null,pickup_place:i.pickup_place??null,pickup_lat:i.pickup_lat==null?null:Number(i.pickup_lat),pickup_lng:i.pickup_lng==null?null:Number(i.pickup_lng),at:i.at??null}:null,x={now:()=>Date.
now(),async draft(i){return S(n(await e.rpc("auto_later_get_svc",{p_phone:i})).data)},async set(i,s){let u=S(n(await e.rpc("auto_later_set_svc",{p_phone:i,p_patch:s})).data);if(!u)throw new Error("later_set_failed");return u},async confirm(i){let s=S(n(await e.rpc("auto_later_confirm_svc",{p_phone:i})).data);if(!s)throw new Error("later_confirm_failed");return o("auto_later_booked"),s},async cancel(i){
return Number(n(await e.rpc("auto_later_cancel_svc",{p_phone:i})).data??0)},async drop(i){return Number(n(await e.rpc("auto_later_drop_svc",{p_phone:i})).data??0)},async list(i){return(n(await e.rpc("auto_later_list_svc",{p_phone:i})).data??[]).map(S).filter(s=>!!s)}},I={async page(i){let s=n(await e.rpc("mx_page",{p_word:i})).data;return s?{word:s.word,name:s.name,name_te:s.name_te,area:s.area,open_posts:Number(
s.open_posts)||0}:null},async pages(){return(n(await e.rpc("mx_wa_pages")).data??[]).map(s=>({...s,open_posts:Number(s.open_posts)||0}))}},N=["vault_hold","vault_pick"],J=async i=>(n(await e.rpc("wa_whoami",{p_number:i})).data??[])[0]?.user_id??null,U={async state(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.
data.expires_at).getTime()<Date.now()?{vault:null,other:!1}:N.includes(s.data.action)?{vault:s.data.payload,other:!1}:{vault:null,other:!0}},async setPick(i,s){let u=s.slice(0,10).map(g=>({id:g.id,title:g.title.slice(0,120),mime:g.mime,created_at:g.created_at}));n(await e.from("wa_pending").upsert({wa_number:i,action:"vault_pick",payload:{step:"pick",ids:u.map(g=>g.id),items:u},expires_at:new Date(
Date.now()+15*6e4).toISOString()}))},async clear(i){n(await e.from("wa_pending").delete().eq("wa_number",i).in("action",N))},async account(i,s){if(await J(i))return{created:!1};let u=n(await e.rpc("wa_auto_account_user",{p_number:i})).data??null,g=!1;if(!u){let $=await e.auth.admin.createUser({phone:i,phone_confirm:!0,user_metadata:{source:"whatsapp",...s?{full_name:s}:{}}});if($.error&&o("wa_acco\
unt_create_error",{err:String($.error.message).slice(0,120)}),u=$.data?.user?.id??n(await e.rpc("wa_auto_account_user",{p_number:i})).data??null,!u)throw new Error("wa_account_failed");g=!$.error}return n(await e.rpc("wa_auto_link",{p_number:i,p_user:u})),o("wa_account",{created:g}),{created:g}},async save(i,s,u){let g=r?.("WHATSAPP_ACCESS_TOKEN");if(!g)throw new Error("not_configured");let $=await J(
i);if(!$)throw new Error("not_linked");let P=await _(s.id,g);if((P.file_size??0)>10*1024*1024)return"too_big";let k=String(P.mime_type??s.mime).toLowerCase().split(";")[0].trim();if(!dt.includes(k))return"bad_type";let E=await fetch(P.url,{headers:{Authorization:`Bearer ${g}`}});if(!E.ok)throw new Error(`media_get_${E.status}`);let O=new Uint8Array(await E.arrayBuffer());if(O.length>10*1024*1024)return"\
too_big";if(O.length<1)return"bad_type";let j=k==="application/pdf"?"pdf":k.split("/")[1].replace("jpeg","jpg"),F=`${$}/wa-${crypto.randomUUID()}.${j}`;n(await e.storage.from("customer-vault").upload(F,O,{contentType:k,upsert:!1}));try{n(await e.rpc("wa_add_document",{p_number:i,p_path:F,p_mime:k,p_size:O.length,p_title:u}))}catch(V){if(await e.storage.from("customer-vault").remove([F]),String(V.message).
includes("vault_full"))return"limit";throw V}return o("vault_paper_saved",{pdf:k==="application/pdf"}),"saved"},async papers(i){return n(await e.rpc("wa_my_documents",{p_number:i})).data??[]},async find(i,s){return n(await e.rpc("wa_find_documents",{p_number:i,p_words:s})).data??[]},async remove(i,s){let u=n(await e.rpc("wa_delete_document",{p_number:i,p_doc:s})).data;if(!u)return!1;let g=await e.
storage.from("customer-vault").remove([u]);return g.error&&o("vault_remove_file_error",{err:String(g.error.message).slice(0,120)}),o("vault_paper_removed"),!0},async link(i,s){let u=n(await e.rpc("wa_document_path",{p_number:i,p_doc:s})).data;return u?n(await e.storage.from("customer-vault").createSignedUrl(u,600)).data?.signedUrl??null:null}},q={async me(i){let s=n(await e.rpc("auto_wa_driver_me_\
svc",{p_phone:i})).data??{};return s.ok?{name:String(s.name??""),status:String(s.status),online:!!s.online,offer:s.offer??null,ride:s.ride??null}:null},async loc(i,s,u){let g=n(await e.rpc("auto_wa_driver_loc_svc",{p_phone:i,p_lat:s,p_lng:u})).data??{};return o("auto_driver_loc",{ok:!!g.ok}),{ok:!!g.ok,reason:g.reason,hours:g.hours}},async off(i){let s=n(await e.rpc("auto_wa_driver_off_svc",{p_phone:i})).
data??{};return o("auto_driver_off",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async accept(i,s){let u=n(await e.rpc("auto_wa_driver_accept_svc",{p_phone:i,p_ride:s})).data??{};return o("auto_driver_accept",{ok:!!u.ok,reason:u.reason??""}),{ok:!!u.ok,reason:u.reason,passenger_phone:u.passenger_phone,destination_name:u.destination_name,pickup_place:u.pickup_place,pickup_lat:u.pickup_lat,pickup_lng:u.
pickup_lng}},async skip(i,s){let u=n(await e.rpc("auto_wa_driver_skip_svc",{p_phone:i,p_ride:s})).data??{};return o("auto_driver_skip",{ok:!!u.ok}),{ok:!!u.ok}},async arrived(i){let s=n(await e.rpc("auto_wa_driver_arrived_svc",{p_phone:i})).data??{};return o("auto_driver_arrived",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async start(i,s){let u=n(await e.rpc("auto_wa_driver_start_svc",{p_phone:i,p_code:s})).
data??{};return o("auto_driver_start",{ok:!!u.ok,reason:u.reason??""}),{ok:!!u.ok,reason:u.reason,left:u.left,already:!!u.already}},async done(i){let s=n(await e.rpc("auto_wa_driver_done_svc",{p_phone:i})).data??{};return o("auto_driver_done",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason,online:!!s.online}},async say(i,s){let u=n(await e.rpc("auto_wa_driver_say_svc",{p_phone:i,p_body:s})).data??{};return{
ok:!!u.ok,reason:u.reason}}},de=m?{admins:(r?.("WA_ADMIN_NUMBERS")||r?.("WA_TEST_RECIPIENTS")||"").split(",").map(i=>i.trim()).filter(i=>/^\d{6,15}$/.test(i)),async join(i,s,u,g){let $=await crypto.subtle.importKey("raw",new TextEncoder().encode(p),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),P=await crypto.subtle.sign("HMAC",$,new TextEncoder().encode(`ka-wa:${i}`)),k=[...new Uint8Array(P)].map(O=>O.
toString(16).padStart(2,"0")).join(""),E=String(n(await e.rpc("ka_join",{p_key:k,p_role:s,p_name:u,p_letters:g})).data);return o("ka_join",{role:s}),{code:E,key:k}}}:void 0,X=async(i,s)=>{let u=r?.("WHATSAPP_ACCESS_TOKEN");if(!u)throw new Error("not_configured");let g=await _(i,u);if((g.file_size??0)>10*1024*1024)return"too_big";let $=String(g.mime_type??s).toLowerCase().split(";")[0].trim();if(!rt.
includes($))return"bad_type";let P=await fetch(g.url,{headers:{Authorization:`Bearer ${u}`}});if(!P.ok)throw new Error(`media_get_${P.status}`);let k=new Uint8Array(await P.arrayBuffer());return k.length>10*1024*1024?"too_big":k.length<1?"bad_type":{bytes:k,mime:$}},Pe={appUrl:r?.("HJ_APP_URL")||"https://karimnagar-health-connect.lovable.app",async state(i){let s=n(await e.from("wa_pending").select(
"action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{hj:null,other:!1}:s.data.action==="hj_resume"?{hj:s.data.payload,other:!1}:{hj:null,other:!0}},async set(i,s){n(await e.from("wa_pending").upsert({wa_number:i,action:"hj_resume",payload:s,expires_at:new Date(Date.now()+60*6e4).toISOString()}))},async clear(i){n(await e.from(
"wa_pending").delete().eq("wa_number",i))},async read(i){let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim();if(!s)return null;let u=[{text:zt}];if("text"in i)u.push({text:`Details:
`+i.text.slice(0,4e3)});else{let g=await X(i.media.id,i.media.mime);if(typeof g=="string")return null;let $="";for(let P=0;P<g.bytes.length;P+=32768)$+=String.fromCharCode(...g.bytes.subarray(P,P+32768));u.push({inline_data:{mime_type:g.mime,data:btoa($)}})}for(let g of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter(($,P,k)=>!!$&&k.indexOf($)===P))try{let $=await fetch(`ht\
tps://generativelanguage.googleapis.com/v1beta/models/${g}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(4e4),body:JSON.stringify({contents:[{role:"user",parts:u}],generationConfig:{maxOutputTokens:800,temperature:0,responseMimeType:"application/json"}})});if(!$.ok){o("hj_read_status",{model:g,status:$.status});continue}let P=await $.
json(),k=String((P?.candidates?.[0]?.content?.parts??[]).filter(O=>!O.thought).map(O=>O.text??"").join("")).trim(),E=Zt(JSON.parse(k.replace(/^```(?:json)?|```$/g,"").trim()));return o("hj_read",{model:g,ok:!!E}),E}catch{o("hj_read_error",{model:g})}return null},async finish(i,s,u){let g=await X(u.id,u.mime);if(typeof g=="string")return g;let $=g.mime==="application/pdf"?"pdf":g.mime.split("/")[1].
replace("jpeg","jpg"),P=`${i}/${crypto.randomUUID()}.${$}`;n(await e.storage.from("hj-proofs").upload(P,g.bytes,{contentType:g.mime,upsert:!1}));let E=[...n(await e.from("hj_wa_profiles").select("proof_paths").eq("wa_number",i).maybeSingle()).data?.proof_paths??[],P].slice(-5),O=n(await e.from("hj_wa_profiles").upsert({wa_number:i,profile:s,proof_paths:E,status:"pending",updated_at:new Date().toISOString()},
{onConflict:"wa_number"}).select("code").single());return o("hj_profile_saved",{pdf:g.mime==="application/pdf"}),{code:O.data.code}}},te=i=>({id:String(i.id),code:String(i.code),title:String(i.title),place:String(i.place),pay:String(i.pay??""),note:String(i.note??""),employer:String(i.employer_number),status:String(i.status)}),fe="id, code, title, place, pay, note, employer_number, status",lt=i=>i?
{number:String(i.wa_number),code:String(i.code),p:i.profile,proofs:i.proof_paths??[]}:null,Je={async state(i){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",i).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{st:null,other:!1}:s.data.action==="hj_jobs"?{st:s.data.payload,other:!1}:{st:null,other:!0}},async set(i,s,u=1){n(await e.
from("wa_pending").upsert({wa_number:i,action:"hj_jobs",payload:s,expires_at:new Date(Date.now()+u*36e5).toISOString()}))},async offer(i,s,u){return(await Je.state(i)).other?!1:(await Je.set(i,s,u),!0)},async clear(i){n(await e.from("wa_pending").delete().eq("wa_number",i).eq("action","hj_jobs"))},async open(i){return(n(await e.from("hj_wa_jobs").select(fe).eq("status","open").gt("closes_at",new Date().
toISOString()).order("created_at",{ascending:!1}).limit(i)).data??[]).map(te)},async get(i){let s=n(await e.from("hj_wa_jobs").select(fe+", closes_at").eq("code",i).maybeSingle());if(!s.data)return null;let u=te(s.data);return new Date(String(s.data.closes_at)).getTime()<Date.now()?{...u,status:"closed"}:u},async post(i,s){if((n(await e.from("hj_wa_jobs").select("id",{count:"exact",head:!0}).eq("e\
mployer_number",i).eq("status","open")).count??0)>=10)return"too_many";let g=n(await e.from("hj_wa_jobs").insert({employer_number:i,title:s.title,place:s.place,pay:s.pay,note:s.note}).select("code").single());return o("wajob_posted",{}),{code:String(g.data.code)}},async mine(i){let u=(n(await e.from("hj_wa_jobs").select(fe).eq("employer_number",i).eq("status","open").order("created_at",{ascending:!1}).
limit(10)).data??[]).map(te);if(!u.length)return[];let $=n(await e.from("hj_wa_applications").select("job_id, seeker_number, status").in("job_id",u.map(O=>O.id)).order("created_at")).data??[],P=[...new Set($.map(O=>O.seeker_number))],k=P.length?n(await e.from("hj_wa_profiles").select("wa_number, code").in("wa_number",P)):{data:[]},E=new Map((k.data??[]).map(O=>[O.wa_number,O.code]));return u.map(O=>({
...O,applicants:$.filter(j=>j.job_id===O.id).map(j=>({code:E.get(j.seeker_number)??"HJ-?",status:j.status}))}))},async close(i,s){return(n(await e.from("hj_wa_jobs").update({status:"closed"}).eq("code",s).eq("employer_number",i).eq("status","open").select("id")).data??[]).length>0},async seeker(i){let s=n(await e.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("wa_number",
i).maybeSingle());return lt(s.data)},async apply(i,s){let u=await e.from("hj_wa_applications").insert({job_id:s.id,seeker_number:i});if(u.error){if(u.error.code==="23505")return"again";throw new Error(u.error.message)}return o("wajob_applied",{}),"ok"},async shortlist(i,s,u){let g=n(await e.from("hj_wa_profiles").select("wa_number, code, profile, proof_paths").eq("code",s).maybeSingle()),$=lt(g.data);
if(!$)return null;let P=e.from("hj_wa_applications").select(`id, status, created_at, hj_wa_jobs!inner(${fe})`).eq("seeker_number",$.number).in("status",["applied","shortlisted"]).eq("hj_wa_jobs.employer_number",i).eq("hj_wa_jobs.status","open");u&&(P=P.eq("hj_wa_jobs.code",u));let E=(n(await P.order("created_at",{ascending:!1}).limit(1)).data??[])[0];return E?(n(await e.from("hj_wa_applications").
update({status:"shortlisted",updated_at:new Date().toISOString()}).eq("id",String(E.id))),o("wajob_shortlisted",{}),{job:te(E.hj_wa_jobs),seeker:$}):null},async share(i,s,u){let $=(n(await e.from("hj_wa_applications").select(`id, hj_wa_jobs!inner(${fe})`).eq("seeker_number",i).eq("status","shortlisted").eq("hj_wa_jobs.code",s).limit(1)).data??[])[0];return $?(n(await e.from("hj_wa_applications").update(
{status:u?"shared":"declined",updated_at:new Date().toISOString()}).eq("id",String($.id))),o("wajob_share",{yes:u}),{job:te($.hj_wa_jobs)}):null},async proofLinks(i){let s=[];for(let u of i.slice(-3)){let g=await e.storage.from("hj-proofs").createSignedUrl(u,600);g.data?.signedUrl&&s.push(g.data.signedUrl)}return s}};return{hj:Pe,waJobs:Je,kaJoin:de,jobs:I,vault:U,store:a,ops:c,seva:f,shops:l,autos:w,
voice:b,later:x,drivers:q,background:t,log:o,async specialDue(){let i=n(await e.rpc("special_wa_due_svc")).data??[],s=[];for(let u of i){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",u.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({row:u,phoneNumberId:g.data?.phone_number_id??null})}return s},async driverNews(){let i=n(await e.rpc("au\
to_wa_driver_due_svc")).data??[],s=[];for(let u of i){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",u.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:u,phoneNumberId:g.data?.phone_number_id??null})}return s},async autoMsgs(){let i=n(await e.rpc("auto_wa_msgs_due_svc")).data??[],s=[];for(let u of i){let g=n(await e.from("whatsapp_i\
nbox").select("phone_number_id").eq("from_number",u.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({...u,phoneNumberId:g.data?.phone_number_id??null})}return s},async replyOk(i){return n(await e.rpc("wa_reply_ok",{p_number:i})).data===!0},guard:{async check(i,s){return String(n(await e.rpc("wa_guard_check",{p_number:i,p_signals:s})).data??"ok")},async held(i){return n(await e.
rpc("wa_guard_held",{p_number:i})).data===!0}},async newsKeyOk(i){return n(await e.rpc("auto_wa_key_ok",{p_key:i})).data===!0},async autoNews(){let i=n(await e.rpc("auto_wa_due_svc")).data??[],s=[];for(let u of i){let g=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",u.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:u,phoneNumberId:g.data?.
phone_number_id??null})}return s},async enqueue(i,s){let u=await e.from("whatsapp_webhook_queue").insert({event_key:i,payload:s}).select("id").single();return u.error?.code==="23505"?"duplicate":(n(u),{id:u.data.id})},async claim(i){return n(await e.from("whatsapp_webhook_queue").update({status:"processing"}).eq("id",i).eq("status","pending").lte("available_at",new Date().toISOString()).select("id\
, payload, attempts").maybeSingle()).data??null},async pending(i){return(n(await e.from("whatsapp_webhook_queue").select("id").eq("status","pending").lte("available_at",new Date().toISOString()).order("attempts").order("created_at").limit(i)).data??[]).map(u=>u.id)},async finish(i){n(await e.from("whatsapp_webhook_queue").update({status:"completed",processed_at:new Date().toISOString(),last_error:null}).
eq("id",i))},async fail(i,s,u){let g=Math.min(3600,30*2**s);n(await e.from("whatsapp_webhook_queue").update({status:s>=xo?"failed":"pending",attempts:s,last_error:u,available_at:new Date(Date.now()+g*1e3).toISOString()}).eq("id",i))},async archive(i){let{messages:s,statuses:u}=xe(i),g=(i?.entry??[]).flatMap($=>$?.changes??[]).map($=>$?.value??{});for(let $ of g){let P=$?.metadata?.phone_number_id??
null;for(let k of $?.messages??[]){if(!s.some(O=>O.id===k?.id))continue;let E=Number(k.timestamp);n(await e.from("whatsapp_inbox").upsert({wa_message_id:k.id,phone_number_id:P,from_number:k.from,contact_name:$?.contacts?.[0]?.profile?.name??null,msg_type:k.type??null,text_body:k.text?.body??null,media_id:k.image?.id??k.document?.id??k.audio?.id??k.video?.id??null,sent_at:Number.isFinite(E)&&E>0?new Date(
E*1e3).toISOString():null,raw:k},{onConflict:"wa_message_id",ignoreDuplicates:!0}))}for(let k of $?.statuses??[]){if(!u.some(j=>j.id===k?.id))continue;let E=Number(k.timestamp),O=k.errors?.[0];n(await e.from("whatsapp_status").insert({wa_message_id:k.id,phone_number_id:P,recipient:k.recipient_id??null,status:k.status??null,error_code:O?.code??null,error_title:O?.title??null,error_message:O?.message??
null,error_details:O?.error_data?.details??null,status_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:k}))}}}}}Deno.serve(e=>{let t=o=>Deno.env.get(o),r=Lo(t("SUPABASE_URL"),t("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:!1}});return Gn(e,zn(r,o=>{let a=globalThis.EdgeRuntime;a?.waitUntil?a.waitUntil(o):o.catch(()=>{})},t),t)});
