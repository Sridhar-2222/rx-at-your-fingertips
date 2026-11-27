// Built by scripts/bundle-bot.mjs from whatsapp/smooth-responder-v23 — do not edit; change the source and rebuild.
import{createClient as ur}from"npm:@supabase/supabase-js@2";var Vt={patient:"patient",chemist:"chemist",distributor:"distributor",doctor:"doctor",hospital:"hospital",business:"business",search:"visitor"};function Ke(e,t){if(!t||e.get("hub.mode")!=="subscribe"||!Fe(e.get("hub.verify_token")??"",t))return null;let r=e.get("hub.challenge");return r&&/^[A-Za-z0-9_-]{1,200}$/.test(r)?r:null}function Fe(e,t){if(e.length!==t.length)return!1;let r=0;for(let n=0;n<
e.length;n++)r|=e.charCodeAt(n)^t.charCodeAt(n);return r===0}async function qt(e,t){let r=await crypto.subtle.importKey("raw",new TextEncoder().encode(e),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=typeof t=="string"?new TextEncoder().encode(t):t,i=await crypto.subtle.sign("HMAC",r,n);return[...new Uint8Array(i)].map(a=>a.toString(16).padStart(2,"0")).join("")}async function Be(e,t,r){if(!r||!t)return!1;
let n=/^sha256=([0-9a-fA-F]{64})$/.exec(t.trim())?.[1];if(!n)return!1;let i=await qt(r,e);return Fe(n.toLowerCase(),i)}function de(e){let t=[],r=[],n=e?.entry;if(!Array.isArray(n))return{messages:t,statuses:r};for(let i of n)for(let a of Array.isArray(i?.changes)?i.changes:[]){let u=a?.value??{},m=typeof u.metadata?.phone_number_id=="string"?u.metadata.phone_number_id:null,l=Array.isArray(u.contacts)?
u.contacts:[];for(let c of Array.isArray(u.messages)?u.messages:[]){if(typeof c?.id!="string"||typeof c.from!="string"||!/^\d{6,15}$/.test(c.from))continue;let g=String(c.type??"unknown"),_=g==="text"?String(c.text?.body??""):g==="interactive"?String(c.interactive?.button_reply?.id??c.interactive?.list_reply?.id??""):g==="button"?String(c.button?.payload??""):"",$=g==="image"?c.image:g==="document"?
c.document:g==="audio"?c.audio:null,d=$&&typeof $.id=="string"&&/^[0-9A-Za-z_-]{1,100}$/.test($.id)?{id:$.id,mime:String($.mime_type??"").toLowerCase().split(";")[0].trim(),filename:typeof $.filename=="string"?$.filename.slice(0,120):null,...typeof $.caption=="string"&&$.caption.trim()?{caption:$.caption.slice(0,1e3)}:{}}:void 0,f=c.context?.forwarded===!0||c.context?.frequently_forwarded===!0,h=Number(
c.location?.latitude),b=Number(c.location?.longitude),y=g==="location"&&Number.isFinite(h)&&Number.isFinite(b)&&Math.abs(h)<=90&&Math.abs(b)<=180?{lat:h,lng:b}:void 0,P=l.find(L=>L?.wa_id===c.from)?.profile?.name,E=typeof P=="string"&&P.trim()?P.trim().slice(0,40):void 0;t.push({id:c.id,from:c.from,text:_.slice(0,4e3),kind:g,phoneNumberId:m,...d?{media:d}:{},...f?{forwarded:!0}:{},...y?{loc:y}:{},
...E?{name:E}:{}})}for(let c of Array.isArray(u.statuses)?u.statuses:[]){if(typeof c?.id!="string")continue;let g=Array.isArray(c.errors)?c.errors[0]:null,_=Number(c.timestamp);r.push({id:c.id,status:String(c.status??""),at:Number.isFinite(_)&&_>0?new Date(_*1e3).toISOString():null,error:g?`${g.code??""} ${g.title??""}`.trim():null})}}return{messages:t,statuses:r}}function Jt(e){let t=e.trim().toLowerCase();
if(/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(t))return"stop";if(/^(start|subscribe)$/.test(t))return"start";if(/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(t))return"menu";if(t==="lang_te"||t==="తెలుగు"||t==="telugu")return"lang_te";if(t==="lang_en"||t==="english")return"lang_en";if(t==="1"||/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.
test(t))return"patient";if(t==="2"||/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(t))return"chemist";if(t==="3"||/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(t))return"distributor";if(t==="4"||/^(doctor|clinic|డాక్టర్|క్లినిక్)$/.test(t))return"doctor";if(t==="5"||/^(hospital|ఆసుపత్రి|హాస్పిటల్)$/.
test(t))return"hospital";if(t==="6"||/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(t))return"business";if(t==="7"||/^(search|find|ambulance|108|వెతకండి)$/.test(t))return"search";if(t==="hotel"||t==="హోటల్")return"hotel";if(/^(demo|డెమో|shop demo)$/.test(t))return"demo";let r=/^d\s*([1-4])$/.exec(t);if(r)return`demo_${r[1]}`;if(/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.
test(t))return"hdemo";let n=/^h\s*([1-5])$/.exec(t);return n?`hdemo_${n[1]}`:"unknown"}var Ye="https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site",je={search:"/directory",chemist:"/roles/chemist",distributor:"/roles/distributor",patient:"/roles/patient",doctor:"/roles/doctor",hospital:"/roles/hospital",business:"/business-app"},D={patient:["రోగి / కుటుంబం","Patient \
/ family"],chemist:["మెడికల్ షాప్","Medical shop"],distributor:["డిస్ట్రిబ్యూటర్","Distributor"],doctor:["డాక్టర్ / క్లినిక్","Doctor / clinic"],hospital:["ఆసుపత్రి","Hospital"],business:["ఇతర షాప్ / వ్యాపారం","Other shop / business"],search:["ఆసుపత్రి, అంబులెన్స్ వెతకడం",
"Find hospital / ambulance"]},zt={te:{demo:`🛍\uFE0F లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం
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
Menu: DEMO`}},Gt={te:{hdemo:`🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం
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
Menu: HDEMO`}},Zt=e=>e==="demo"||e.startsWith("demo_")||e==="hdemo"||e.startsWith("hdemo_");function xe(e,t,r){let n=t==="te",i=a=>`${r.replace(/\/$/,"")}${a}`;switch(e){case"stop":return n?"మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి.":"You will not get more messages. Send START to opt back in.";case"start":case"menu":case"\
unknown":return n?`Rx Fingertip కు స్వాగతం 🙏
మీరు ఎవరు? ఒక సంఖ్య పంపండి:
1 – ${D.patient[0]}
2 – ${D.chemist[0]}
3 – ${D.distributor[0]}
4 – ${D.doctor[0]}
5 – ${D.hospital[0]}
6 – ${D.business[0]}
7 – ${D.search[0]}
8 – 🤝 ఫింగర్\u200Cటిప్ సేవ (పని, సేవలు, అద్దె, రవాణా)
🛺 ఆటో కావాలంటే AUTO అని పంపండి లేదా ఎక్కడికి వెళ్ళాలో వాయిస్ మెసేజ్ పంపండి. ముందుగా (రేపు) బుక్ చేయడానికి LATER.
📁 ఫోటో లేదా PDF పంపితే మీ ఉచిత Fingertip Vault లో దాచుకోవచ్చు (చూడడానికి MY PAPERS).
English కోసం ENGLISH. ఆపడానికి STOP.`:`Welcome to Rx Fingertip 🙏
Who are you? Reply one number:
1 – ${D.patient[1]}
2 – ${D.chemist[1]}
3 – ${D.distributor[1]}
4 – ${D.doctor[1]}
5 – ${D.hospital[1]}
6 – ${D.business[1]}
7 – ${D.search[1]}
8 – 🤝 Fingertip Seva (work, services, rent, transport)
🛺 Need an auto? Send AUTO, or a voice note saying where to go. To book for later (e.g. tomorrow), send LATER.
📁 Send a photo or PDF to keep it in your free Fingertip Vault (MY PAPERS to see them).
Send TELUGU for Telugu. Send STOP to opt out.`;case"demo":case"demo_1":case"demo_2":case"demo_3":case"demo_4":return zt[t][e];case"hdemo":case"hdemo_1":case"hdemo_2":case"hdemo_3":case"hdemo_4":case"hdemo_5":return Gt[t][e];case"hotel":return(n?"Fingertip Easy Hotel యాప్ తెరవండి: ":"Open Fingertip Easy Hotel: ")+Ye;case"lang_te":return xe("menu","te",r);case"lang_en":return xe(
"menu","en",r);case"search":case"patient":case"chemist":case"distributor":case"doctor":case"hospital":case"business":{let a=D[e][n?0:1];return n?`✅ ${a}
మీ యాప్ ఇక్కడ తెరవండి (ఉచితం):
${i(je[e])}${e==="business"?`
🛍\uFE0F వాట్సాప్\u200Cలో ఉచిత షాప్ కోసం SHOP పంపండి.`:""}
మెనూ కోసం 0 పంపండి.`:`✅ ${a}
Open your app here (free):
${i(je[e])}${e==="business"?`
🛍\uFE0F For a free shop on WhatsApp, send SHOP.`:""}
Send 0 for the menu.`}}}var Pe={dry_run:0,accepted:1,sent:2,delivered:3,read:4,failed:5};function We(e,t){return t in Pe&&(Pe[t]??0)>(Pe[e]??0)?t:e}function Xt(e,t){let r=t.replace(/\s+/g," ").trim().slice(0,300);return r?e==="te"?`🎤 మీరు చెప్పింది: "${r}"`:`🎤 I heard: "${r}"`:e==="te"?"🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి. మెనూ కోసం 0.":
"🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu."}function Qt(e,t){let r=e.to??t;if(!/^\d{6,15}$/.test(r))return null;let n={messaging_product:"whatsapp",to:r};if(e.image){let i=e.image.id&&/^[0-9A-Za-z_-]{1,100}$/.test(e.image.id)?{id:e.image.id}:e.image.link&&/^https:\/\/[^\s]+$/.test(e.image.link)?{link:e.image.link}:null;return i?{...n,type:"image",image:{
...i,...e.image.caption?{caption:e.image.caption.slice(0,1e3)}:{}}}:null}return e.document?/^https:\/\/[^\s]+$/.test(e.document.link)?{...n,type:"document",document:{link:e.document.link,...e.document.filename?{filename:e.document.filename.slice(0,120)}:{},...e.document.caption?{caption:e.document.caption.slice(0,1e3)}:{}}}:null:e.text?e.askLocation?{...n,type:"interactive",interactive:{type:"loca\
tion_request_message",body:{text:e.text.slice(0,1024)},action:{name:"send_location"}}}:{...n,type:"text",text:{body:e.text.slice(0,4096),preview_url:!1}}:null}async function Ve(e,t,r,n,i,a){let{messages:u,statuses:m}=de(e);for(let l of m)await t.applyStatus(l);for(let l of u){if(!await t.claimEvent(l.id,l.from,l.kind))continue;let c=l;if(a&&c.kind==="audio"&&c.media){let _=await t.getContact(c.from),
$=!_||_.opted_in?await a(c).catch(()=>null):null;if($){let d=_?.lang??"te",f=await r({messaging_product:"whatsapp",to:c.from,type:"text",text:{body:Xt(d,$.say?$.heard||$.say:""),preview_url:!1}},c.phoneNumberId);if(await t.recordOutbound({to:c.from,kind:"reply",reply_to:`${c.id}#heard`,wa_message_id:f.id,status:f.status,error:f.error}),!$.say){await t.upsertContact(c.from,_?{}:{opted_in:!0,lang:d}),
await t.finishEvent(c.id,"voice_unheard",null);continue}let{media:h,...b}=c;c=$.say==="LATER"?{...b,kind:"text",text:"LATER",later:$.later??{}}:{...b,kind:"text",text:$.say.slice(0,4e3)}}}let g=Jt(c.text);try{let _=await t.getContact(c.from),$=_?.lang??"te";if(g==="lang_te"&&($="te"),g==="lang_en"&&($="en"),g==="stop"?await t.upsertContact(c.from,{opted_in:!1,lang:$}):g==="start"||!_?await t.upsertContact(
c.from,{opted_in:!0,lang:$}):await t.upsertContact(c.from,{lang:$}),_&&!_.opted_in&&g!=="start"&&g!=="stop"){await t.finishEvent(c.id,g,null);continue}let f=!(g==="stop"||g==="start"||g==="lang_te"||g==="lang_en"||g==="hotel"||Zt(g))&&i?await i(c,$):void 0,h=Vt[g];if(h&&f===void 0&&await t.upsertContact(c.from,{segment:h,segment_at:new Date().toISOString()}),Array.isArray(f)){let y=0;for(let P of f){
let E=Qt(P,c.from);if(!E)continue;let L=await r(E,c.phoneNumberId),C=String(E.to);await t.recordOutbound({to:C,kind:C===c.from?"reply":"alert",reply_to:y===0?c.id:`${c.id}#${y}`,wa_message_id:L.id,status:L.status,error:L.error}),y++}await t.finishEvent(c.id,g,null);continue}let b=f!==void 0?f:xe(g,$,n);if(b){let y={messaging_product:"whatsapp",to:c.from},P={...y,type:"text",text:{body:b,preview_url:!1}},
E=g==="hotel"?await r({...y,type:"interactive",interactive:{type:"cta_url",body:{text:$==="te"?"Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి.":"Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted."},action:{name:"cta_url",parameters:{display_text:"Open Hotel App",url:Ye}}}},c.phoneNumberId):
await r(P,c.phoneNumberId);g==="hotel"&&E.status==="failed"&&/^4\d\d /.test(E.error??"")&&(E=await r(P,c.phoneNumberId)),await t.recordOutbound({to:c.from,kind:"reply",reply_to:c.id,wa_message_id:E.id,status:E.status,error:E.error})}await t.finishEvent(c.id,g,null)}catch(_){throw await t.finishEvent(c.id,g,String(_.message).slice(0,300)),_}}return{messages:u.length,statuses:m.length}}var le=["Medicine information","Bills & receipts","Warranty","Offers","Recipes","Learning","Family","Travel","Work","Home","Other"];var ze=/https?:\/\/[^\s<>"'`]+/gi;function Ee(e){let t=[];for(let r of e.match(ze)??[]){let n=r.replace(/[).,!?;:*_~]+$/,"");if(n.length<=2e3&&!t.includes(n)&&t.push(n),t.length===10)break}return t}function qe(e){if(!e)return null;let t="";try{t=new URL(e).hostname.replace(/^www\.|^m\./,"").toLowerCase()}catch{return null}let r=[[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)(youtube\.com|youtu\.be)$/,
"YouTube"],[/(^|\.)(facebook\.com|fb\.watch)$/,"Facebook"],[/(^|\.)(wa\.me|whatsapp\.com)$/,"WhatsApp"],[/(^|\.)(x\.com|twitter\.com)$/,"X"],[/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/,"Google Maps"],[/(^|\.)sharechat\.com$/,"ShareChat"],[/(^|\.)linkedin\.com$/,"LinkedIn"],[/(^|\.)amazon\.(in|com)$/,"Amazon"],[/(^|\.)flipkart\.com$/,"Flipkart"]];for(let[n,i]of r)if(n.test(t))return i;return t.
slice(0,40)||null}function Je(e,t){let r=Ee(e),n=e.replace(ze," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim();if(r.length){let i=n.split(`
`)[0].trim().slice(0,200),a=n.length>i.length?n.slice(0,2e3):null;return r.map(u=>({kind:"link",url:u,title:i||qe(u),note:a?`WhatsApp: ${a}`.slice(0,2e3):"WhatsApp",source:qe(u)}))}return t&&n?[{kind:"note",url:null,title:null,note:n.slice(0,2e3),source:"WhatsApp"}]:[]}var en=e=>le.map((t,r)=>`${r+1} – ${t}`).join(`
`)+N(e,`
(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)`,`
(No reply keeps it in Other.)`),Te=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"];function tn(e){let t=e.trim(),r=t.toLowerCase(),n=/^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(t);if(n)return{t:"link",code:n[1]};let i=/^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(t);if(i&&/\d/.test(i[1]+i[2])&&
/[a-z]/i.test(i[1]+i[2]))return{t:"join",code:(i[1]+i[2]).toUpperCase()};if(/^(unlink|అన్\u200Cలింక్)$/i.test(r))return{t:"unlink"};if(/^(yes|y|ok|confirm|అవును|సరే)$/i.test(r))return{t:"yes"};if(/^(no|n|cancel|వద్దు|రద్దు)$/i.test(r))return{t:"no"};if(/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(r))return{t:"shop"};if(/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.
test(r))return{t:"help"};if(/^\d{1,2}$/.test(t))return{t:"pick",n:Number(t)};let a=/^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(t);if(a)return{t:"note",text:a[1].trim()};let u=/^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(t);return u?{t:"order",items:nn(u[1])}:{t:"other"}}function nn(e){let t=[];for(let r of e.
split(/[,;\n]+/)){let n=r.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,"").trim();if(!n)continue;let i=1,a=/^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(n),u=/^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(n);if(a&&(a[2]??a[3]??a[4])?(n=a[1].trim(),i=Number(a[2]??a[3]??a[4])):u&&(i=Number(u[1]),
n=u[2].trim()),!(!n||n.length>120||i<1||i>1e3)&&(t.push({name:n,qty:i}),t.length===20))break}return t}var N=(e,t,r)=>e==="te"?t:r;function ve(e,t){return N(e,`ఇది యాప్\u200Cలో మాత్రమే చేయవచ్చు: ${t}`,`This is done in the app only: ${t}`)}function Oe(e,t){return N(e,`ఫోటోలు, పత్రాలు యాప్\u200Cలో చేర్చండి: ${t}\
/my-records?task=records`,`Please add photos and documents in the app: ${t}/my-records?task=records`)}function rn(e,t){return N(e,`ముందు మీ వాట్సాప్\u200Cను యాప్\u200Cతో లింక్ చేయండి: ${t}/whatsapp-link తెరిచి, చూపిన కోడ్\u200Cను LINK 123456 లా ఇక్కడ పంపండి.`,`First link this What\
sApp to your account: open ${t}/whatsapp-link and send the code shown there here, like LINK 123456.`)}function Ae(e,t){return`${t?N(e,`నమస్తే ${t}.`,`Hi ${t}.`):N(e,"నమస్తే.","Hi.")}
`+N(e,`• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Rx Vault → Saved లో సేవ్
• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి`,`• Forward any link or message here – saved to Rx Vault → Saved
• UNLINK – remove this number's link`)}async function Ge(e,t,r,n){let i=r.replace(/\/$/,""),a=e.media?{t:"other"}:tn(e.text);if(a.t==="link"){let l=await n.claimLink(e.from,a.code);if(l==="linked"){let c=await n.whoami(e.from);return N(t,`లింక్ అయింది ✅
`,`Linked ✅
`)+Ae(t,c.first_name)}return l==="too_many"?N(t,"చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.","Too many wrong tries. Get a new code in the app after an hour."):N(t,"కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.",
"That code is wrong or expired. Get a new code in the app.")}if(a.t==="join"){let l=await n.shopByCode(a.code);return l?N(t,`${l} లో చేరడానికి ఈ లింక్ నొక్కి సైన్ ఇన్ చేయండి:
${i}/join/${a.code}`,`To join ${l}, tap this link and sign in:
${i}/join/${a.code}`):N(t,"ఈ షాప్ కోడ్ కనబడలేదు. షాప్\u200Cను సరైన కోడ్ అడగండి.","That shop code was not found. Ask the shop for the right code.")}let u=await n.whoami(e.from);if(!u.linked)return a.t==="order"?ve(t,i):e.media?Oe(t,i):a.t==="shop"||a.t==="unlink"||a.t==="yes"||a.t==="note"||a.t==="other"&&(e.forwarded||Ee(e.text).
length)?rn(t,i):void 0;if(a.t==="unlink")return await n.unlink(e.from),N(t,"ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే యాప్\u200Cలో లింక్ చేయండి.","This number is no longer linked. You can link it again from the app.");if(!e.media&&(a.t==="note"||a.t==="other"&&(Ee(e.text).length>0||e.forwarded))){let l=a.
t==="note"?Je(a.text,!0):Je(e.text,!!e.forwarded);if(!l.length)return Ae(t,u.first_name);let c;try{c=await n.saveItems(e.from,l)}catch(f){if(String(f.message).includes("saved_limit"))return N(t,`మీ వాల్ట్\u200Cలో 10 000 అంశాలు ఉన్నాయి. పాతవి తీసివేయండి: ${i}/vault/saved`,`Your Vault has 10 000 saved items. Remove old ones: ${i}\
/vault/saved`);throw f}let g=`${i}/vault/saved`;if(!c.ids.length)return N(t,`ఇది ఇప్పటికే మీ Rx Vault లో ఉంది: ${g}`,`Already in your Rx Vault: ${g}`);await n.setPending(e.from,{action:"item_category",ids:c.ids});let _=l.find(f=>f.kind==="note")?N(t,"నోట్","Note"):(l[0].title??l[0].url??"").slice(0,80),$=c.ids.length===1?N(t,`Rx Vault లో సేవ్ అయింది ✅ ${_}`,
`Saved to Rx Vault ✅ ${_}`):N(t,`${c.ids.length} లింకులు Rx Vault లో సేవ్ అయ్యాయి ✅`,`${c.ids.length} links saved to Rx Vault ✅`),d=c.duplicates?N(t,` (${c.duplicates} ఇప్పటికే ఉన్నాయి)`,` (${c.duplicates} already there)`):"";return`${$}${d}
${N(t,"విభాగం? సంఖ్య పంపండి:","Category? Reply a number:")}
${en(t)}
${g}`}if(e.media)return Oe(t,i);let m=await n.getPending(e.from);if(a.t==="no")return m?(await n.clearPending(e.from),N(t,"రద్దు చేశాం.","Cancelled.")):N(t,"రద్దు చేయడానికి ఏమీ లేదు.","Nothing to cancel.");if(a.t==="pick"&&m?.action==="save_media")return await n.clearPending(e.from),Oe(t,i);if(a.t==="pick"&&m?.action==="item_category"){
let l=le[a.n-1];return l?(await n.setItemCategory(e.from,m.ids,l),await n.clearPending(e.from),N(t,`విభాగం: ${l} ✅ ${i}/vault/saved`,`Category: ${l} ✅ ${i}/vault/saved`)):N(t,`1 నుండి ${le.length} వరకు సంఖ్య పంపండి.`,`Reply a number from 1 to ${le.length}.`)}if(a.t==="pick"&&m?.action==="pick_shop"||a.t==="yes"&&m?.action==="order")return await n.
clearPending(e.from),ve(t,i);if(a.t==="yes")return N(t,"నిర్ధారించడానికి ఏమీ లేదు.","Nothing waiting for YES.");if(a.t==="order")return ve(t,i);if(a.t==="shop")return N(t,`మీ షాపులు యాప్\u200Cలో: ${i}/my-shops`,`Your shops are in the app: ${i}/my-shops`);if(a.t!=="pick"&&(a.t==="help"||a.t==="other"))return Ae(t,u.first_name)}var T=(e,t,r)=>e==="te"?t:r,Z=(e,t)=>t==="te"?e.te:e.en,ee=(e,t,r)=>t==="a"?r==="te"?e.a_te:e.a_en:r==="te"?e.b_te:e.b_en,on=e=>e==="a"?"b":"a";function an(e){return/^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(e.trim())}var Ze=e=>/^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(e),sn=e=>/^(busy|not free|బిజీ)$/i.test(e),un=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.
test(e);function cn(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>40||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}function dn(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}var tt=e=>`+${e}`;function Xe(e,t,r){let n=T(e,"🤝 ఫింగర్\u200Cటిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు",
"🤝 Fingertip Seva – work, services, rent, transport, supplies"),i=t?`
${T(e,"మీ కోడ్","Your code")}: ${t.code}${t.free_today?T(e," · 🟢 ఈరోజు ఫ్రీ"," · 🟢 free today"):""}`:"",a=[T(e,"1 – 🔎 ఎవరినైనా వెతకండి","1 – 🔎 Find someone"),T(e,"2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)","2 – ➕ List me (I offer / I need)")];
t&&a.push(T(e,`3 – 🟢 ఈరోజు ఫ్రీ ${t.free_today?"ఆపు":"చేయి"}`,`3 – 🟢 Free today ${t.free_today?"off":"on"}`),T(e,"4 – 👤 నా జాబితాలు","4 – 👤 My listings")),a.push(T(e,"0 – ప్రధాన మెనూ","0 – Main menu"));let u=r?"":`
${T(e,"(వాట్సాప్\u200Cలో చేరడం త్వరలో.)","(Joining on WhatsApp opens soon.)")}`;return`${n}${i}
${a.join(`
`)}${u}`}function pe(e,t,r){return`${r==="find"?T(e,"ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:","What are you looking for? Reply a number:"):T(e,"దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:","Where do you want to be listed? Reply a number:")}
${t.map((i,a)=>`${a+1} – ${i.icon} ${Z(i,e)}`).join(`
`)}
${T(e,"0 – ప్రధాన మెనూ","0 – Main menu")}`}function Qe(e,t){return`${t.icon} ${Z(t,e)} – ${T(e,"మీరు ఎవరు?","Which are you?")}
1 – ${ee(t,"a",e)}
2 – ${ee(t,"b",e)}`}function Ie(e,t,r){let n=r==="list"?`
${T(e,"లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).","Or type a name if it is not in the list (e.g. Wedding cook).")}`:"";return`${t.icon} ${Z(t,e)} – ${T(e,"సంఖ్య పంపండి:","reply a number:")}
${t.items.map((i,a)=>`${a+1} – ${i.icon} ${Z(i,e)}`).join(`
`)}${n}`}var et=e=>T(e,"1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ","1 – Find again · 2 – List me · 0 – Menu");function ln(e,t,r,n,i,a){let u=`${r.icon} ${Z(r,e)} – ${ee(t,n,e)}`;if(!i.length)return`${u}
${T(e,"ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్\u200Cకు SEVA పంపమని చెప్పండి.","Nobody yet. Tell people you know to send SEVA to this number.")}
${et(e)}`;let m=i.map((c,g)=>`${g+1}. ${c.free_today?"🟢 ":""}${c.name}${c.area?` · ${c.area}`:""} · ${c.code}${c.phone?`
   📞 ${c.phone}`:""}`),l=i.some(c=>c.free_today)?`
${T(e,"🟢 = ఈరోజు ఫ్రీ","🟢 = free today")}`:"";return`${u}
${m.join(`
`)}${l}
${T(e,"అందరినీ చూడండి","See everyone")}: ${a}/seva
${et(e)}`}async function nt(e,t,r,n){if(e.media)return;let i=e.text.trim(),a=r.replace(/\/$/,""),{seva:u,other:m}=await n.state(e.from),l=async()=>(await n.setState(e.from,{step:"home"}),Xe(t,n.ready?await n.me(e.from):null,n.ready)),c=()=>T(t,`వాట్సాప్\u200Cలో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${a}/seva`,`Joining on W\
hatsApp opens soon. For now join here: ${a}/seva`);if(an(i)||i==="8"&&!u&&!m)return l();if(n.ready&&(Ze(i)||sn(i)))return _(Ze(i));if(!u)return;if(un(i)||e.forwarded||/https?:\/\//i.test(i)){await n.clearState(e.from);return}let g=/^\d{1,2}$/.test(i)?Number(i):null;async function _(d){if(!await n.me(e.from))return T(t,"ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.",
"Join first: send SEVA and choose 2.");try{await n.freeToday(e.from,d)}catch(h){if(String(h.message).includes("no_listing"))return T(t,"ముందు ఒక జాబితాలో చేరండి (2).","List yourself for something first (2).");throw h}return await n.setState(e.from,{step:"home"}),d?T(t,"🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.",
"🟢 You show as free today until midnight. People searching see you first."):T(t,"సరే, ఈరోజు ఫ్రీ ఆపాం.","OK, free today is off.")}async function $(){return n.ready?await n.me(e.from)?(await n.setState(e.from,{step:"kind",mode:"list"}),pe(t,await n.catalog(),"list")):(await n.setState(e.from,{step:"name"}),T(t,`చేరడం ఉచితం ✅
మీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).
మీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.`,`Joining is free ✅
Send your name (everyone will see it).
People who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.`)):c()}switch(u.step){case"home":{if(g===null){await n.clearState(e.from);return}if(g===1)return await n.setState(e.from,{step:"kind",mode:"find"}),pe(t,await n.catalog(),"find");if(g===2)return $();if(g===3&&n.ready){let d=await n.me(e.from);if(d)return _(!d.free_today)}if(g===4&&n.ready){let d=await n.
me(e.from);if(d){let f=await n.myListings(e.from),h=await n.catalog();if(!f.length)return T(t,`మీ కోడ్ ${d.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`,`Your code ${d.code}. You are not listed anywhere yet. Send 2.`);let b=y=>{let P=h.find(L=>L.id===y.kind),E=P?.items.find(L=>L.id===y.item);return P?`${E?.icon??P.icon} ${E?Z(E,t):y.item} –\
 ${ee(P,y.side,t)}`:y.item};return await n.setState(e.from,{step:"mine",tags:f.map(y=>`${y.kind}:${y.item}:${y.side}`)}),`👤 ${d.name}${d.area?` · ${d.area}`:""} · ${d.code}
${f.map((y,P)=>`${P+1}. ${b(y)}`).join(`
`)}
${T(t,"తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to remove that listing. 0 – Menu")}`}}return l()}case"kind":{let d=await n.catalog(),f=g?d[g-1]:void 0;return f?(await n.setState(e.from,{step:"side",mode:u.mode,kind:f.id}),Qe(t,f)):pe(t,d,u.mode)}case"side":{let d=(await n.catalog()).find(h=>h.id===u.kind);if(!d)return l();
if(g!==1&&g!==2)return Qe(t,d);let f=g===1?"a":"b";return await n.setState(e.from,{step:"item",mode:u.mode,kind:d.id,side:f}),Ie(t,d,u.mode)}case"item":{let d=(await n.catalog()).find(y=>y.id===u.kind);if(!d)return l();let f=g?d.items[g-1]:void 0;if(u.mode==="find"){if(!f)return Ie(t,d,"find");let y=on(u.side);return await n.setState(e.from,{step:"home"}),ln(t,d,f,y,await n.people(d.id,f.id,y),a)}
let h=f?`${f.icon} ${Z(f,t)}`:"";try{if(f)await n.list(e.from,d.id,f.id,u.side,!0);else{if(g!==null||i.length<2)return Ie(t,d,"list");await n.addItem(e.from,d.id,i,u.side),h=`✍\uFE0F ${i.replace(/\s+/g," ").slice(0,40)}`}}catch(y){let P=String(y.message);if(P.includes("not_allowed"))return T(t,"ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.",
"That can't be listed on Seva (no medicines here). Send another name.");if(P.includes("bad_label"))return T(t,"పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.","The name must be 2 to 40 letters.");if(P.includes("too_many"))return await n.setState(e.from,{step:"home"}),T(t,"మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.",
"You have the most listings allowed. Send 4 and remove old ones.");throw y}await n.setState(e.from,{step:"home"});let b=await n.me(e.from);return T(t,`✅ చేర్చాం: ${h} – ${ee(d,u.side,t)}
మీ కోడ్ ${b?.code??""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.
1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,`✅ Listed: ${h} – ${ee(d,u.side,t)}
Your code ${b?.code??""}. People who search see your WhatsApp number.
1 – Find · 2 – List more · 3 – Free today · 0 – Menu`)}case"name":{let d=cn(i);return d?(await n.setState(e.from,{step:"area",name:d}),T(t,`ధన్యవాదాలు ${d} 🙏
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`,`Thanks ${d} 🙏
Send your area / village (e.g. Kothirampur).`)):T(t,"పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a name of 2 to 40 letters. 0 to stop.")}case"area":{let d=dn(i);if(!d)return T(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).","Send your area name (2 to 60 letters).");let f;try{f=
await n.join(e.from,u.name,d)}catch(h){if(String(h.message).includes("busy"))return T(t,"ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.","Many people are joining right now. Send it again in a minute.");throw h}return await n.setState(e.from,{step:"kind",mode:"list"}),T(t,`🎉 మీ సే\
వ కోడ్: ${f}
ఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.
`,`🎉 Your Seva code: ${f}
Now list what you offer or need.
`)+pe(t,await n.catalog(),"list")}case"mine":{let d=g?u.tags[g-1]:void 0;if(!d)return T(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a number to remove, or 0.");let[f,h,b]=d.split(":");return await n.list(e.from,f,h,b,!1),await n.setState(e.from,{step:"home"}),T(t,`తీసివేశాం ✅
`,`Removed ✅
`)+Xe(t,await n.me(e.from),n.ready)}}}var S=(e,t,r)=>e==="te"?t:r,x=(e,t)=>({en:e,te:t}),oe=[{kind:"sarees",icon:"🥻",name:x("Sarees","చీరలు"),sections:[x("Silk","పట్టు"),x("Cotton","కాటన్"),x("Bridal","పెళ్లి"),x("Party wear","పార్టీ వేర్"),x("Kids","పిల్లలు")],welcome:x("Pick a section to see our sarees.","చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.")},
{kind:"kirana",icon:"🛒",name:x("Kirana","కిరాణా"),sections:[x("Rice & atta","బియ్యం, పిండి"),x("Oil","నూనె"),x("Pulses","పప్పులు"),x("Snacks","స్నాక్స్"),x("Household","ఇంటి సామాన్లు")],welcome:x("Daily needs at fair prices.","రోజువారీ సామాన్లు, సరైన ధరలు.")},
{kind:"furniture",icon:"🪑",name:x("Furniture","ఫర్నిచర్"),sections:[x("Beds","మంచాలు"),x("Sofas","సోఫాలు"),x("Tables","టేబుళ్లు"),x("Chairs","కుర్చీలు"),x("Cupboards","బీరువాలు")],welcome:x("Furniture for every home.","ప్రతి ఇంటికి ఫర్నిచర్.")},{kind:"hotel",icon:"🏨",
name:x("Hotel","హోటల్"),sections:[x("Rooms","గదులు"),x("Menu","మెనూ")],welcome:x("Rooms and food, book in one tap.","గదులు, భోజనం — ఒక్క తాకుతో.")},{kind:"tailor",icon:"✂\uFE0F",name:x("Tailor","టైలర్"),sections:[x("Blouses","బ్లౌజులు"),x("Dresses","డ్రెస్\u200Cలు"),x("Alterations","ఆల్టరేషన\
్లు")],welcome:x("Stitching with care.","జాగ్రత్తగా కుట్టు.")},{kind:"matching",icon:"🧵",name:x("Matching centre","మ్యాచింగ్ సెంటర్"),sections:[x("Blouse pieces","బ్లౌజ్ పీసులు"),x("Falls","ఫాల్స్"),x("Linings","లైనింగ్స్"),x("Sarees","చీరలు"),x("Laces & borders","\
లేసులు, బార్డర్లు")],welcome:x("Find the perfect match for your saree.","మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.")},{kind:"other",icon:"🏪",name:x("Other shop","ఇతర షాప్"),sections:[x("Products","వస్తువులు"),x("Services","సేవలు")],welcome:x("Welcome to our shop.","మా షాప్\u200C\
కు స్వాగతం.")}],Re=e=>oe.find(t=>t.kind===e)??oe[oe.length-1],pn=/(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i,Le=e=>pn.test(e),mn=new Set(["MENU","HELLO","HEY","STOP","START","SEVA","JOIN","DEMO","HDEM\
O","HOTEL","SHOP","MYSHOP","SAVE","LINK","ORDER","UNLINK","YES","ENGLISH","TELUGU","HELP","MORE","SUBSCRIBE","UNSUBSCRIBE","NAMASTE","SEARCH","FIND","AMBULANCE","PATIENT","FAMILY","CHEMIST","PHARMACY","DOCTOR","CLINIC","HOSPITAL","BUSINESS","KIRANA","STORE","DISTRIBUTOR","WHOLESALE","FREE","BUSY","CANCEL","BACK","DONE","JOBS","JOB","VAULT","TEST","PAGES"]),ie=e=>e.toUpperCase().replace(/[^A-Z0-9]/g,
"").slice(0,12),he=e=>/^[A-Z0-9]{3,12}$/.test(e)&&!/^\d+$/.test(e)&&!mn.has(e),Ne=e=>he(e.trim().toUpperCase())&&/^[A-Za-z0-9]+$/.test(e.trim());function gn(e){let t=ie(e.split(/\s+/).find(n=>ie(n).length>=3&&!/^(SRI|SHRI|THE|NEW)$/i.test(ie(n)))??"");if(he(t))return t;let r=ie(e);return he(r)?r:""}var fn=e=>/^(shop|my ?shop|నా షాప్|షాప్|🛍\uFE0F?)$/i.test(e.trim()),hn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.
test(e),wn=e=>/^(m|more|ఇంకా|మరిన్ని)$/i.test(e);function me(e,t){let r=e.replace(/\s+/g," ").trim();return r.length<2||r.length>t||/^\d+$/.test(r)||/https?:\/\//i.test(r)?null:r}function rt(e){let t=e.replace(/₹\s*/g," ₹").replace(/\s+/g," ").trim(),r=/₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(
t),n=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)],i=r?r[1]??r[2]??"":n.length?n[n.length-1][0]:"",a=t;if(r)a=a.replace(r[0]," ");else if(i){let l=a.lastIndexOf(i);a=a.slice(0,l)+" "+a.slice(l+i.length)}a=a.replace(/\b(rs\.?|rupees?|price)\b/gi," ").replace(/(రూపాయలు|రూపాయి|ధర)/g," ").replace(/₹/g," ").replace(/\s+/g," ").trim().slice(0,80);let u=i.replace(/,/g,""),m=/^\d{1,9}(\.\d{1,2})?$/.
test(u)?Math.round(Number(u)*100):null;return{name:a,price:m}}function it(e,t){let r=Re(e),n=t.toLowerCase();return(r.sections.find(a=>new RegExp(`\\b${a.en.toLowerCase().replace(/[^a-z ]/g,"").split(" ")[0]}`).test(n)||t.includes(a.te))??r.sections[0]).en}var _n=[["colour",x("Colour","రంగు")],["fabric",x("Fabric","బట్ట")],["size",x("Size","సైజు")],["brand",x("Brand","బ్రాం\
డ్")]],ot=x("Made with Fingertip · BharoSearch","Fingertip · భరోసెర్చ్ తో తయారైంది");function ct(e,t){let r=e.name_te?.trim();return!r||r===e.name.trim()?r||e.name:t==="te"?`${r} (${e.name})`:`${e.name} (${r})`}function yn(e,t,r){let n=t.price_paise!=null?` · ${fe(t.price_paise)}${t.unit?.trim()?` / ${t.unit.trim()}`:""}`:"",i=_n.map(([a,u])=>{let m=String(
t[a]??"").trim();return m?`${r==="te"?u.te:u.en}: ${m}`:""}).filter(Boolean);return t.note?.trim()&&i.push(t.note.trim()),(`${e}. ${ct(t,r)}${n}`+(i.length?`
${i.join(" · ")}`:"")).slice(0,1e3)}var fe=e=>e==null?"":"₹"+(e/100).toLocaleString("en-IN",{maximumFractionDigits:2}),bn=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function ge(e){let t=new Date(new Date(e).getTime()+198e5);return`${t.getUTCDate()} ${bn[t.getUTCMonth()]}`}var $n=864e5;function Sn(e,t=Date.now()){return e.filter(r=>r.active&&r.wa_media_expires&&new Date(
r.wa_media_expires).getTime()-t<5*$n)}function kn(e,t,r){let n=r?`
${S(e,`⚠\uFE0F ${r} ఫోటోల సమయం అయిపోతోంది — 2 పంపి చూడండి, మళ్ళీ పంపండి.`,`⚠\uFE0F ${r} photo(s) end soon — send 2 to see them, then send them again.`)}`:"",i=t.active?"":`
${S(e,"⛔ మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది.","⛔ Your shop is switched off right now.")}`;return`🛍\uFE0F ${t.name} · ${t.word}${i}${n}
${S(e,`1 – 📥 కస్టమర్ అభ్యర్థనలు
2 – 🧾 నా వస్తువులు
3 – 🔗 నా షాప్ లింక్
➕ కొత్త వస్తువు: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800)
0 – మెనూ`,`1 – 📥 Customer requests
2 – 🧾 My products
3 – 🔗 My shop link
➕ New product: send a photo with name and price (e.g. Pochampally silk 4800)
0 – Menu`)}`}var at=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`;function st(e,t,r,n){return S(e,`🔗 కస్టమర్లు ఈ నంబర్\u200Cకు ${t} పంపితే మీ షాప్ చూస్తారు.
ఈ లింక్ పంచండి: ${at(r,t)}
షాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${n}/shop/${t}`,`🔗 Customers send ${t} to this number to see your shop.
Share this link: ${at(r,t)}
Shop page (QR poster there): ${n}/shop/${t}`)+`
— ${e==="te"?ot.te:ot.en}`}function ut(e){return`${S(e,"మీ షాప్ రకం? సంఖ్య పంపండి:","What kind of shop? Reply a number:")}
${oe.map((t,r)=>`${r+1} – ${t.icon} ${e==="te"?t.name.te:t.name.en}`).join(`
`)}`}function Me(e,t){let r=t?S(e,`1 – ${t} వాడండి
`,`1 – Use ${t}
`):"";return S(e,`కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.
${r}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,`Customers send one word to see your shop.
${r}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`)}var re=e=>S(e,"ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్\u200Cలో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.","This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");async function dt(e,t,r,n){
let i=r.replace(/\/$/,"");if(e.media){if(!/^image\/(jpeg|png)$/.test(e.media.mime))return;let d=await n.me(e.from);if(!d)return;if(!d.active)return S(t,"మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది. వస్తువులు చేర్చలేము.","Your shop is switched off, so products can't be added.");let f=(e.media.caption??"").trim();if(Le(f))return re(t);
let h=await n.keepPhoto(e.media.id,e.media.mime,e.phoneNumberId);if(h==="too_big")return S(t,"ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The photo is over 5 MB. Send a smaller photo.");if(h==="bad_type")return S(t,"JPG లేదా PNG ఫోటో మాత్రమే.","Only JPG or PNG photos.");if(h==="not_configured")return S(t,"ఫో\
టోలు చేర్చడం త్వరలో. ఇప్పటికి యాప్\u200Cలో చేర్చండి: ","Adding photos on WhatsApp opens soon. For now add them in the app: ")+`${i}/shop/${d.word}`;if(h.check==="medicine")return re(t);let{name:b,price:y}=rt(f);return me(b,80)?g(d,h.media_id,h.expires,h.check,b,y,it(d.kind,f)):(await n.setState(e.from,{step:"caption",media_id:h.
media_id,expires:h.expires,check:h.check}),S(t,"ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).","Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800)."))}let a=e.text.trim();if(fn(a)){let d=await n.me(e.from);return d?c(d):(await n.setState(e.from,{step:"name"}),
S(t,`🛍\uFE0F మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅
మీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.`,`🛍\uFE0F Let's make your free WhatsApp shop ✅
Send your shop name (e.g. Lakshmi Silks). Send 0 to stop.`))}let{shop:u,other:m}=await n.state(e.from);if(!u){if(m||!Ne(a))return;let d=await n.shopByWord(a);return d?_(d):void 0}if(hn(a)||e.forwarded||/https?:\/\//i.test(a)){await n.clearState(e.from);return}let l=/^\d{1,3}$/.test(a)?Number(a):null;async function c(d){return await n.setState(e.from,{step:"owner"}),kn(t,d,Sn(await n.myProducts(e.from)).
length)}async function g(d,f,h,b,y,P,E){if(Le(y))return await n.clearState(e.from),re(t);if(b==="unsure")return await n.setState(e.from,{step:"confirm",media_id:f,expires:h,name:y,price:P,section:E}),S(t,`"${y}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?
1 – కాదు, చేర్చండి
2 – అవును, చేర్చవద్దు`,`"${y}" — is this a medicine or health product?
1 – No, add it
2 – Yes, don't add it`);try{await n.addProduct(e.from,E,y,P,f,h)}catch(C){let U=String(C.message);if(await n.clearState(e.from),U.includes("medicine_not_allowed"))return re(t);if(U.includes("too_many_products"))return S(t,"300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.","Your shop has 300 products. Rem\
ove old ones: MYSHOP → 2.");if(U.includes("no_shop"))return S(t,"మీ షాప్ ఆఫ్\u200Cలో ఉంది.","Your shop is switched off.");throw C}await n.setState(e.from,{step:"owner"});let L=Re(d.kind).sections.find(C=>C.en===E);return S(t,`✅ చేర్చాం: ${y}${P!=null?` ${fe(P)}`:""} (${L?.te??E})
${ge(h)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.
ఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,`✅ Added: ${y}${P!=null?` ${fe(P)}`:""} (${E})
Shown until ${ge(h)} — send it again before then.
Send another photo, or MYSHOP.`)}async function _(d){let f=(await n.sections(d.id)).map(P=>P.section),h=Re(d.kind),b=`${h.icon} ${ct(d,t)}${d.area?` · ${d.area}`:""}${d.about?.trim()?`
${d.about.trim()}`:""}`;if(!f.length)return await n.clearState(e.from),`${b}
${S(t,"ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.","No products yet. Please check again soon.")}`;if(f.length===1)return $(d.id,d.word,f,f[0],0,[],b);await n.setState(e.from,{step:"browse",shop:d.id,word:d.word,sections:f});let y=P=>{let E=h.sections.find(L=>L.en===P);return t==="te"&&E?E.te:P};return`${b}
${t==="te"?h.welcome.te:h.welcome.en}
${S(t,"సంఖ్య పంపండి:","Reply a number:")}
${f.map((P,E)=>`${E+1} – ${y(P)}`).join(`
`)}
${S(t,"0 – మెనూ","0 – Menu")}`}async function $(d,f,h,b,y,P,E){let L=await n.products(d,b,y);if(!L.length)return y?S(t,`ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${f} – విభాగాలు.`,`That's all. Reply the number you want, or ${f} for sections.`):S(t,"ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.","N\
othing in this section right now.");let C=[...P,...L.map(F=>F.id)];await n.setState(e.from,{step:"items",shop:d,word:f,sections:h,section:b,offset:y+L.length,ids:C});let U=E?[{text:E}]:[];return L.forEach((F,o)=>{let s=yn(P.length+o+1,F,t);F.wa_media_id?U.push({image:{id:F.wa_media_id,caption:s}}):F.photo_path?U.push({image:{link:n.photoUrl(F.photo_path),caption:s}}):U.push({text:s})}),U.push({text:S(
t,`కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${P.length+1}).${L.length===5?`
M – ఇంకా చూడండి`:""}${h.length>1?`
${f} – విభాగాలు`:""}
0 – మెనూ`,`Want one? Reply its number (e.g. ${P.length+1}).${L.length===5?`
M – see more`:""}${h.length>1?`
${f} – sections`:""}
0 – Menu`)}),U}switch(u.step){case"name":{let d=me(a,60);return d?(await n.setState(e.from,{step:"area",name:d}),S(t,`${d} ✅
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`,`${d} ✅
Send your area / town (e.g. Karimnagar).`)):S(t,"షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a shop name of 2 to 60 letters. 0 to stop.")}case"area":{let d=me(a,60);return d?(await n.setState(e.from,{step:"kind",name:u.name,area:d}),ut(t)):S(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).",
"Send your area name (2 to 60 letters).")}case"kind":{let d=l?oe[l-1]:void 0;if(!d)return ut(t);let f=gn(u.name);return await n.setState(e.from,{step:"word",name:u.name,area:u.area,kind:d.kind,suggest:f}),Me(t,f)}case"word":{let d=l===1&&u.suggest?u.suggest:ie(a);if(!he(d)||l!==null&&l!==1)return Me(t,u.suggest);let f;try{f=await n.create(e.from,u.name,u.area,u.kind,d)}catch(h){let b=String(h.message);
if(b.includes("word_taken"))return S(t,`${d} ఇప్పటికే వేరే షాప్\u200Cది. వేరే పదం టైప్ చేయండి.`,`${d} is already another shop's word. Type another word.`);if(b.includes("word_reserved")||b.includes("bad_word"))return Me(t,"");if(b.includes("already_owner")){let y=await n.me(e.from);if(y)return c(y)}throw h}return await n.setState(e.
from,{step:"owner"}),S(t,`🎉 మీ షాప్ ${f} సిద్ధం!
`,`🎉 Your shop ${f} is ready!
`)+st(t,f,n.botNumber,i)+`
`+S(t,`➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).
MYSHOP – మీ మెనూ`,`➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).
MYSHOP – your menu`)}case"owner":{let d=await n.me(e.from);if(!d){await n.clearState(e.from);return}if(l===1){let f=await n.myRequests(e.from);return f.length?`📥 ${S(t,"కస్టమర్ అభ్యర్థనలు","Customer requests")}
${f.map((h,b)=>{let y=h.customer_wa?`+${h.customer_wa}`:h.phone??S(t,"యాప్ కస్టమర్","app customer");return`${b+1}. ${h.product??"—"} · ${y} · ${ge(h.created_at)}${h.customer_wa?`
   💬 https://wa.me/${h.customer_wa}`:""}`}).join(`
`)}
${S(t,"అన్నీ యాప్\u200Cలో","All in the app")}: ${i}/shop/${d.word}?tab=edit
0 – ${S(t,"మెనూ","Menu")}`:S(t,"ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).","No requests yet. Share your shop link (3).")}if(l===2){let f=(await n.myProducts(e.from)).filter(b=>b.active).slice(0,20);if(!f.length)return S(t,"ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.",
"No products yet. Send a photo with name and price.");await n.setState(e.from,{step:"remove",ids:f.map(b=>b.id)});let h=Date.now();return`🧾 ${S(t,"నా వస్తువులు","My products")}
${f.map((b,y)=>{let P=b.wa_media_expires?new Date(b.wa_media_expires).getTime():null,E=P==null?"":P<=h?S(t," · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి"," · ⛔ photo ended – send again"):` · ${S(t,"వరకు","until")} ${ge(b.wa_media_expires)}`;return`${y+1}. ${b.name}${b.price_paise!=null?` ${fe(b.price_paise)}`:""}${E}`}).join(`
`)}
${S(t,"షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to take it off the shop. 0 – Menu")}`}return l===3?st(t,d.word,n.botNumber,i):c(d)}case"remove":{let d=l?u.ids[l-1]:void 0;if(!d)return S(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a numbe\
r to remove, or 0.");await n.hide(e.from,d);let f=await n.me(e.from);return S(t,`తీసివేశాం ✅
`,`Taken off ✅
`)+(f?await c(f):"")}case"caption":{let d=await n.me(e.from);if(!d){await n.clearState(e.from);return}if(Le(a))return await n.clearState(e.from),re(t);let{name:f,price:h}=rt(a);return me(f,80)?g(d,u.media_id,u.expires,u.check,f,h,it(d.kind,a)):S(t,"పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.","Send the name and \
price (e.g. Pochampally silk 4800). 0 to stop.")}case"confirm":{let d=await n.me(e.from);if(!d){await n.clearState(e.from);return}return l===2?(await n.setState(e.from,{step:"owner"}),S(t,"సరే, చేర్చలేదు.","OK, not added.")):l!==1?S(t,"1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు","1 – No, add it · 2 – Yes, don't add \
it"):g(d,u.media_id,u.expires,"ok",u.name,u.price,u.section)}case"browse":{let d=l?u.sections[l-1]:void 0;if(d)return $(u.shop,u.word,u.sections,d,0,[]);if(Ne(a)){let f=await n.shopByWord(a);if(f)return _(f)}return S(t,"విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.","Reply a section number, or 0 for the menu.")}case"items":{if(wn(a))return $(u.shop,u.word,
u.sections,u.section,u.offset,u.ids);let d=/^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(a),f=d?u.ids[Number(d[1])-1]:void 0;if(f){let h;try{h=await n.request(e.from,f)}catch(y){let P=String(y.message);if(P.includes("too_many_requests"))return S(t,"మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.",
"You have many open requests. Please wait for the shop to call.");if(P.includes("not_found"))return S(t,"ఈ వస్తువు ఇప్పుడు లేదు.","This product is no longer available.");throw y}let b=[{text:S(t,`✅ ${h.shop_name} కు పంపాం: ${h.product}
వారు ఈ నంబర్\u200Cకు కాల్ / మెసేజ్ చేస్తారు.
ఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,`✅ Sent to ${h.shop_name}: ${h.product}
They will call or message this number.
Want another? Reply its number. 0 – Menu`)}];return h.owner_wa&&h.owner_wa!==e.from&&b.push({to:h.owner_wa,text:`🛍\uFE0F ${S(t,"కొత్త అభ్యర్థన","New request")} – ${h.product}
${S(t,"కస్టమర్","Customer")}: +${e.from}
💬 https://wa.me/${e.from}
MYSHOP → 1`}),b}if(Ne(a)){let h=await n.shopByWord(a);if(h)return _(h)}return S(t,"కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.","Reply the number you want, M for more, or 0 for the menu.")}}}var B={KOTHIRAMPUR:{te:"కోతిరాంపూర్",en:"Kothirampur",say:["కోతిరాంపూర్","కొత్తిరాంపూర్","కొత్తరాంపూర్","kothirampur","kotirampur"]},ALGUNUR:{te:"అలుగునూరు",en:"Algunur",say:["అలుగునూరు","అలుగునూర్","అల్గునూర్","algunur","alugunur"]},
BUS_STAND:{te:"కరీంనగర్ బస్ స్టాండ్",en:"Karimnagar Bus Stand",say:["బస్ స్టాండ్","బస్టాండ్","బస్సు స్టాండ్","బస్ స్టేషన్","bus stand","busstand","bus station"]},CIVIL_HOSPITAL:{te:"సివిల్ హాస్పిటల్",en:"Civil Hospital",say:["సివిల్ హాస్పిటల్",
"సివిల్ ఆసుపత్రి","ప్రభుత్వ ఆసుపత్రి","పెద్దాసుపత్రి","civil hospital","government hospital","govt hospital"]},KAMAN:{te:"కమాన్",en:"Kaman",say:["కమాన్","కమాను","kaman","kamaan"]},HUSNABAD:{te:"హుస్నాబాద్",en:"Husnabad",say:["హుస్నాబాద్","హుస్న\
ాబాదు","husnabad"]}},be=Object.keys(B),we=be,_e=e=>(e||"").normalize("NFC").toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[^\p{L}\p{M}\p{N}]+/gu,"");function V(e){let t=_e(e);if(!t)return null;let r=null;for(let[n,i]of Object.entries(B))for(let a of i.say){let u=t.lastIndexOf(_e(a));u>=0&&(!r||u>r.pos)&&(r={key:n,pos:u})}return r?.key??null}var Pn=e=>/^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.
test(e.trim()),xn=e=>e.length<=80&&/(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(e),ye=e=>{let t=_e(e);return t.length<=30&&["రద్దు","క్యాన్సిల్","cancel","raddu"].some(r=>t.startsWith(_e(r)))},se=(e,t,r)=>e==="te"?t:r,lt=(e,t)=>{let r=t?B[t]:null;return r?se(e,r.te,r.en):se(e,"మీరు చెప్పిన చోటు","your place")};function ae(e,t=!1){let r=we.
map((n,i)=>`${i+1} – ${B[n].te} · ${B[n].en}`).join(`
`);return se(e,`${t?"క్షమించండి, వినిపించలేదు. ":""}🛺 ఎక్కడికి వెళ్ళాలి? ఒక సంఖ్య పంపండి, లేదా చోటు పేరు టైప్ చేయండి / వాయిస్ మెసేజ్ పంపండి:
${r}
రద్దు చేయడానికి "రద్దు".`,`${t?"Sorry, we could not hear that. ":""}🛺 Where do you want to go? Reply a number, or type the place / send a voice note:
${r}
Send CANCEL to stop.`)}var ft=(e,t)=>{let r=we.map((n,i)=>`${i+1} – ${B[n].te} · ${B[n].en}`).join(`
`);return{askLocation:!0,text:se(e,`🛺 ${lt("te",t)} కి ఆటో వెతుకుతాం.
📍 మీరు ఇప్పుడు ఎక్కడ ఉన్నారు? సంఖ్య పంపండి:
${r}
లేదా క్రింద "Send location" నొక్కండి (సరిగ్గా అదే చోటుకు ఆటో వస్తుంది).
ℹ\uFE0F ఆటో దొరికితే మీ నంబర్ ఆ డ్రైవర్\u200Cకి మాత్రమే ఇస్తాం.`,`🛺 We'll find an auto to ${lt("en",t)}.
📍 Where are you now? Reply a number:
${r}
Or tap "Send location" below (the auto comes to that exact spot).
ℹ\uFE0F Your number goes only to the driver who accepts.`)}},K=(e,t,r)=>[{text:se(e,t,r)}],ht=[["నేను కింద / బయట ఉన్నాను","I'm downstairs / outside"],["5 నిమిషాల్లో వస్తాను","Coming in 5 minutes"],["మీరు ఎక్కడ ఉన్నారు?","Where are you?"],["గేట్ దగ్గర ఉన్నాను","I'm at\
 the gate"],["దయచేసి కాల్ చేయండి","Please call me"]],vn=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking)$/i,On=e=>/^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(e.trim()),
pt="https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";async function wt(e,t,r){let n=e.from,i=e.text.trim();if(e.kind==="location"&&e.loc){let m=await r.awaiting(n);if(!m){let l=await r.open(n);return l?.status==="SEARCHING"?K(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.",
"Still looking for your auto, please wait a few seconds."):l?.status==="CONFIRMED"?K(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):[{text:ae(t)}]}return m.destination_name?mt(t,r,await r.search(m.id,e.loc.lat,e.loc.lng)):[{text:ae(
t)}]}if(e.kind==="audio"&&e.media){let m=await r.hear(e.media.id,e.phoneNumberId);return m===null?K(t,"🛺 ఆటో కోసం AUTO అని టైప్ చేయండి, తర్వాత చోటు సంఖ్య పంపండి.","🛺 For an auto, type AUTO, then reply with the place number."):ye(m)?gt(n,t,r):Ce(n,t,r,m,V(m),!0)}if(!i)return;let a=On(i);if(a){let m=await r.register(
n,a[2]?.trim()||e.name||null);if(!m.ok)return K(t,"ఈ నంబర్\u200Cతో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).","This number can't be registered (an Indian mobile number is needed).");let l=n.replace(/^91/,"");return K(t,`✅ ${m.new?"నమోదు అయింది":"మీ కోడ్"}! Fingertip ఆటో యాప్\u200Cలో ప్రయాణికు\
డిగా చేరండి:
1. యాప్: ${pt}
2. "🧍 ప్రయాణికుడు" ఎంచుకోండి
3. ఫోన్: *${l}* · కోడ్: *${m.code}*
(వాట్సాప్\u200Cలో బుక్ చేయడానికి యాప్ అవసరం లేదు: AUTO పంపండి.)`,`✅ ${m.new?"Registered":"Your code"}! Join the Fingertip Auto app as a passenger:
1. App: ${pt}
2. Choose "🧍 Passenger"
3. Phone: *${l}* · Code: *${m.code}*
(No app needed to book on WhatsApp: send AUTO.)`)}if(Pn(i)){let m=await r.open(n);return m?.status==="CONFIRMED"?K(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):m?.status==="SEARCHING"?K(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన\
్లు ఆగండి.","Still looking for your auto, please wait a few seconds."):(await r.book(n,null,null),[{text:ae(t)}])}let u=await r.awaiting(n);if(ye(i))return u||await r.open(n)?gt(n,t,r):void 0;if(!u&&!vn.test(i)&&i.length<=200&&!(/^\d+$/.test(i)&&!/^[1-5]$/.test(i))&&(await r.open(n))?.status==="CONFIRMED"){let l=/^[1-5]$/.test(i)?ht[Number(i)-1]:null,c=l?`${l[0]} · ${l[1]}`:i,g=await r.
say(n,c);if(g.ok)return K(t,`✅ డ్రైవర్\u200Cకి పంపాం: "${l?l[0]:i}"`,`✅ Sent to your driver: "${l?l[1]:i}"`);if(g.reason==="too_many")return K(t,"చాలా మెసేజ్\u200Cలు పంపారు. డ్రైవర్\u200Cకి కాల్ చేయండి.","Too many messages. Please call the driver.")}if(u&&!u.destination_name){let l=(/^[1-9]$/.test(i)?we[Number(
i)-1]??null:null)??V(i);return l?Ce(n,t,r,i,l,!1,u):[{text:ae(t)}]}if(u&&u.destination_name){let l=(/^[1-9]$/.test(i)?we[Number(i)-1]??null:null)??V(i);if(l){let c=await r.fromPlace(u.id,l);if(c!==null)return mt(t,r,c)}if(/^\d{1,2}$/.test(i))return[ft(t,u.destination_name)]}if(xn(i)){let m=V(i);if(m&&!await r.open(n))return Ce(n,t,r,i,m,!1)}}async function Ce(e,t,r,n,i,a,u){if(!i)return n&&await r.
book(e,n,null),[{text:ae(t,a&&!n)}];let m=u===void 0?await r.awaiting(e):u,l=m&&!m.destination_name?await r.setPlace(m.id,i):await r.book(e,n||null,i);return[ft(t,l?.destination_name??i)]}async function mt(e,t,r){if(!r){let n=await t.radiusKm();return K(e,`😔 క్షమించండి, ఇప్పుడు ${n} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి.`,
`😔 Sorry, no free autos within ${n} km right now. Send AUTO again in a few minutes.`)}return K(e,`🔔 దగ్గరలో ఉన్న ${r} ఆటోలకు చెప్పాము. 30 సెకన్లలో తెలియజేస్తాం.`,`🔔 We alerted ${r} nearby auto${r===1?"":"s"}. We'll tell you within 30 seconds.`)}async function gt(e,t,r){let n=await r.cancel(e);return K(
t,n?"❌ మీ రైడ్ రద్దు చేశాము.":"రద్దు చేయడానికి రైడ్ ఏదీ లేదు.",n?"❌ Your ride is cancelled.":"You have no ride to cancel.")}function _t(e,t){return`🛺 ${e||"డ్రైవర్ / Driver"}: ${t}`.slice(0,1e3)}function yt(e){let t=e.ride_code.split("").join(" ");switch(e.event){case"CONFIRMED":return["✅ ఆటో వ\
స్తోంది! / Auto is coming!",`డ్రైవర్ / Driver: ${e.driver_name_te||e.driver_name||""}`,`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,`📞 +${e.driver_phone??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఆటో ఎక్కినప్పుడు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver when you get in.",
"","💬 డ్రైవర్\u200Cకి చెప్పడానికి సంఖ్య పంపండి / Reply a number to tell the driver:",...ht.map(([r,n],i)=>`${i+1} – ${r} · ${n}`),"",'రద్దు చేయడానికి "రద్దు" పంపండి. / Send CANCEL to cancel.'].join(`
`);case"STARTED":return"▶\uFE0F ట్రిప్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Trip started. Have a safe ride!";case"COMPLETED":return"🙏 ప్రయాణం పూర్తయింది. ధన్యవాదాలు! మళ్ళీ కావాలంటే AUTO పంపండి. / Trip done. Thank you! Send AUTO for another.";case"\
NO_AUTO":return"😔 ఏ ఆటో అంగీకరించలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి. / No auto accepted. Please send AUTO again in a few minutes.";case"CANCELLED":return"❌ మీ రైడ్ రద్దయింది. మళ్ళీ కావాలంటే AUTO పంపండి. / Your ride was cancelled. Send AUTO to book again."}
return null}var W=(e,t,r)=>e==="te"?t:r,q=(e,t,r)=>[{text:W(e,t,r)}],te=330*6e4,An=e=>/^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(e.trim()),En=e=>/^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(e.trim()),Tn=e=>/^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.
test(e.trim()),In=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(e.trim());function X(e,t,r,n){let i=new Date(e+te),a=Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()+t,r,n)-te;return new Date(a).toISOString()}function Ln(e,t){let r=e.toLowerCase(),n=/(\d{1,2})(?:[:.](\d{2}))?/.exec(r.replace(/\d{1,2}\/\d{1,2}/,""));if(!n)return null;let i=Number(n[1]),a=Number(n[2]??
0);if(i>23||a>59)return null;let u=/pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(r),m=/am|ఉదయం|పొద్దున|morning/.test(r);u&&i<12&&(i+=12),m&&i===12&&(i=0);let l=/(\d{1,2})\/(\d{1,2})/.exec(r);if(l){let g=new Date(t+te),_=Date.UTC(g.getUTCFullYear(),Number(l[2])-1,Number(l[1])),$=Date.UTC(g.getUTCFullYear(),g.getUTCMonth(),
g.getUTCDate()),d=Math.round((_-$)/864e5);return d>=0&&d<=7?X(t,d,i,a):null}if(/రేపు|tomorrow/.test(r))return X(t,1,i,a);let c=X(t,0,i,a);return Date.parse(c)>t+5*6e4?c:X(t,1,i,a)}function Nn(e){let t=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e??"");return t?new Date(Date.UTC(+t[1],+t[2]-1,+t[3],+t[4],+t[5])-te).toISOString():null}function Q(e,t,r){let n=new Date(Date.parse(t)+te),i=new Date(
r+te),a=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()))/864e5),u=n.getUTCHours(),m=String(n.getUTCMinutes()).padStart(2,"0"),l=(u+11)%12+1,c=a===0?"ఈ రోజు":a===1?"రేపు":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,g=a===0?"Today":a===1?"Tomorrow":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,_=u<12?"ఉదయం":
u<16?"మధ్యాహ్నం":u<19?"సాయంత్రం":"రాత్రి";return W(e,`${c} ${_} ${l}:${m}`,`${g} ${l}:${m} ${u<12?"am":"pm"}`)}var De=[[6,0],[7,0],[8,0],[9,0],[18,0]],ue=(e,t)=>{let r=t?B[t]:null;return r?W(e,r.te,r.en):"—"},$e=()=>be.map((e,t)=>`${t+1} – ${B[e].te} · ${B[e].en}`).join(`
`),Mn=e=>(/^[1-9]$/.test(e)?be[Number(e)-1]??null:null)??V(e),bt=e=>e.at?e.destination_name?!e.pickup_place&&e.pickup_lat==null?"from":"confirm":"to":"when";function J(e,t,r,n=""){let i=n?`${n}
`:"",a=t.for_whom?W(e,` (${t.for_whom} కోసం)`,` (for ${t.for_whom})`):"";switch(bt(t)){case"when":return[{text:i+W(e,`🕒 ఆటో ఎప్పుడు కావాలి${a}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):
${De.map(([u],m)=>`${m+1} – ${Q("te",X(r,1,u,0),r)}`).join(`
`)}
ఆపడానికి "రద్దు".`,`🕒 When do you need the auto${a}? Reply a number or type a time (e.g. tomorrow 7:30):
${De.map(([u],m)=>`${m+1} – ${Q("en",X(r,1,u,0),r)}`).join(`
`)}
Send CANCEL to stop.`)}];case"to":return[{text:i+W(e,`🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:
${$e()}`,`🛺 Where to? Reply a number:
${$e()}`)}];case"from":return[{askLocation:!0,text:i+W(e,`📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:
${$e()}
లేదా "Send location" నొక్కండి.`,`📍 Where should the auto pick up? Reply a number:
${$e()}
Or tap "Send location".`)}];case"confirm":{let u=t.pickup_place?ue(e,t.pickup_place):W(e,"మీరు పంపిన లొకేషన్","your shared location");return[{text:i+W(e,`✅ సరిచూడండి${a}:
🕒 ${Q("te",t.at,r)}
📍 ${u} → ${ue("te",t.destination_name)}
1 – బుక్ చేయండి · 2 – రద్దు`,`✅ Please check${a}:
🕒 ${Q("en",t.at,r)}
📍 ${u} → ${ue("en",t.destination_name)}
1 – Book it · 2 – Cancel`)}]}}}async function $t(e,t,r){let n=e.from,i=e.text.trim(),a=r.now();if(En(i)){let c=await r.list(n);if(!c.length)return q(t,"మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.","You have no booked autos. Send LATER to book one.");let g=c.map((_,$)=>`${$+1}. \
🕒 ${Q(t,_.at,a)} · ${_.pickup_place?ue(t,_.pickup_place):"📍"} → ${ue(t,_.destination_name)}${_.for_whom?` · ${_.for_whom}`:""}`);return q(t,`📅 మీ బుకింగ్స్:
${g.join(`
`)}
అన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`,`📅 Your bookings:
${g.join(`
`)}
To cancel them all, send CANCEL BOOKING.`)}if(Tn(i)){let c=await r.cancel(n);return q(t,c?"❌ మీ ముందు బుకింగ్ రద్దు చేశాం.":"రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.",c?"❌ Your booking is cancelled.":"You have no booking to cancel.")}let u=An(i)||!!e.later,m=await r.draft(n);if(!m&&!u)return;if(u){
let c=e.later??{},g={},_=Nn(c.when);_&&(g.at=_);let $=c.to?V(c.to):null;$&&(g.destination=$);let d=c.from?V(c.from):null;d&&(g.pickup_place=d),c.for&&(g.for_whom=c.for);try{m=await r.set(n,g)}catch{delete g.at,m=await r.set(n,g)}return J(t,m,a)}if(m=m,ye(i))return await r.drop(n),q(t,"❌ ముందు బుకింగ్ ఆపాం.","❌ Booking stopped.");if(In(i)){await r.drop(n);return}
let l=bt(m);if(e.kind==="location"&&e.loc&&l==="from")return J(t,await r.set(n,{pickup_lat:e.loc.lat,pickup_lng:e.loc.lng}),a);if(l==="when"){let c=/^[1-5]$/.test(i)?De[Number(i)-1]:null,g=c?X(a,1,c[0],c[1]):Ln(i,a);if(!g)return J(t,m,a);try{return J(t,await r.set(n,{at:g}),a)}catch{return J(t,m,a,W(t,"⚠\uFE0F సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.",
"⚠\uFE0F The time must be at least 5 minutes ahead and within 7 days."))}}if(l==="to"||l==="from"){let c=Mn(i);return c?J(t,await r.set(n,l==="to"?{destination:c}:{pickup_place:c}),a):J(t,m,a)}if(i==="2")return await r.drop(n),q(t,"❌ సరే, బుక్ చేయలేదు.","❌ OK, not booked.");if(i==="1"||/^(yes|ok|అవును|సరే)$/i.test(i)){try{m=await r.confirm(n)}catch(c){
let g=String(c.message);if(g.includes("too_many"))return q(t,'మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. "నా బుకింగ్స్" పంపి చూడండి.',"You already have 3 bookings. Send MY BOOKINGS to see them.");if(g.includes("bad_time"))return await r.drop(n),q(t,"⚠\uFE0F ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోండి\
.","⚠\uFE0F That time has passed. Send LATER again and pick a new time.");throw c}return q(t,`✅ బుక్ అయింది: ${Q("te",m.at,a)}${m.for_whom?` (${m.for_whom} కోసం)`:""}.
ఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.
చూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,`✅ Booked for ${Q("en",m.at,a)}${m.for_whom?` (for ${m.for_whom})`:""}.
At that time we alert nearby autos. The driver's name, phone and PIN come here.
Send MY BOOKINGS to see it · CANCEL BOOKING to cancel.`)}return J(t,m,a)}var Rn="https://karimnagar-auto.lovable.app",Cn=[[/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i,"driver"],[/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i,"traveler"],[/^(patient|pa|రోగి)$/i,"patient"]],St=(e,t,r)=>e==="te"?t:r;function Dn(e){let t=e.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);if(!t)return null;
let r=Cn.find(([n])=>n.test(t[2]));return r?{role:r[1],name:t[3].trim()}:null}async function kt(e,t,r){if(e.kind!=="text")return;let n=Dn(e.text||"");if(!n)return;let i=(n.name||e.name||"").replace(/\s+/g," ").slice(0,40),a=i.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),u=n.role==="driver"?"DRIVER":n.role==="patient"?"PATIENT":"AUTO";if(i.length<2||a.length<2)return[{text:St(t,`మీ పేరు ఇంగ్లీ\
ష్ అక్షరాలలో పంపండి, ఇలా:
JOIN ${u} Raju`,`Please send your name in English letters, like:
JOIN ${u} Raju`)}];let m=await r.join(e.from,n.role,i,a),l=`${Rn}/${n.role==="driver"?"d":""}#k=${m.key}`,c=n.role==="driver"?"డ్రైవర్":n.role==="patient"?"రోగి":"ప్రయాణికుడు",g=n.role==="driver"?"Driver":n.role==="patient"?"Patient":"Traveler",_="━━━━━━━━━━━━━━";return[...r.admins.filter(d=>d!==e.from).map(d=>({to:d,text:`📖 \
*Karimnagar Auto – new member*
${_}
📤 Sender: Rx Fingertip bot
📥 Receiver: ${i} · +${e.from}
👤 Role: ${g}
🔑 Code: *${m.code}*
🔓 Sign-in: WhatsApp link (sent to member only)
🧾 Needs: internet, location on
${_}`})),{text:St(t,`📖 *కరీంనగర్ ఆటో*
${_}
📤 పంపినవారు: Rx Fingertip బాట్
📥 అందుకునేవారు: ${i}
👤 పాత్ర: ${c}
🔑 కోడ్: *${m.code}*
📱 వాట్సాప్: +${e.from}
🔓 సైన్ ఇన్: అవసరం లేదు – లింక్ నొక్కండి
🔗 లింక్: ${l}
🧾 కావాల్సినవి: ఫోన్ ఇంటర్నెట్, లొకేషన్ ఆన్
${_}
⚠\uFE0F ఈ లింక్ మీ ఫోన్ కోసం మాత్రమే, ఎవరికీ పంపకండి.`,`📖 *Karimnagar Auto*
${_}
📤 From: Rx Fingertip bot
📥 To: ${i}
👤 Role: ${g}
🔑 Code: *${m.code}*
📱 WhatsApp: +${e.from}
🔓 Sign-in: not needed – just tap the link
🔗 Link: ${l}
🧾 Needs: internet, location on
${_}
⚠\uFE0F This link is for your phone only – don't forward it.`)}]}var z=(e,t,r)=>e==="te"?t:r,Un=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i,Hn=/^(vault|వాల్ట్|my vault)$/i,jn=e=>/^[A-Za-z0-9]{3,12}$/.test(e.trim())&&!/^\d+$/.test(e.trim()),Pt=(e,t)=>t==="te"&&e.name_te||e.name;function xt(e,t,r){let n=`${r.replace(/\/$/,"")}/p/${e.word}`;return[`💼 *${Pt(e,t)}\
*${e.area?` · ${e.area}`:""}`,z(t,`తెరిచిన ఉద్యోగాలు: ${e.open_posts}`,`Open jobs: ${e.open_posts}`),"",z(t,`🙋 ఉద్యోగం కావాలి: ${n}?tab=me&side=b`,`🙋 I want a job: ${n}?tab=me&side=b`),z(t,`🏢 ఉద్యోగం ఇస్తాను: ${n}?tab=me&side=a`,`🏢 I am hiring: ${n}?tab=me&side=a`),"",z(t,"🔐 చేరగానే మీకు ఉచిత *Finge\
rtip Vault* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.","🔐 Joining also gives you a free *Fingertip Vault* — your resume, certificates and papers in one place."),z(t,"ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.",
"Forward this message to friends.")].join(`
`)}function Kn(e,t,r){if(e.length===0)return z(t,"ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.","No jobs pages yet. Coming soon.");if(e.length===1)return xt(e[0],t,r);let n=e.map(i=>`• *${i.word}* — ${Pt(i,t)}${i.area?` · ${i.area}`:""} (${i.open_posts})`);return[z(t,"💼 ఉద్యోగ పేజీలు — పదం పంపండి:",
"💼 Jobs pages — send the word:"),...n].join(`
`)}function Fn(e,t){let r=`${t.replace(/\/$/,"")}/vault`;return z(e,`🔐 *Fingertip Vault* — మీ పత్రాలు, బిల్లులు, లింకులు, రెజ్యూమ్ ఒకే చోట, మీకు మాత్రమే.
ఉచితం. ఈమెయిల్\u200Cతో లాగిన్ అవ్వండి:
${r}
ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,`🔐 *Fingertip Vault* — your papers, bills, links and resume in one place, private to you.
Free. Sign in with your email:
${r}
Forward this message to friends.`)}async function vt(e,t,r,n){if(e.kind!=="text")return;let i=(e.text||"").trim();if(Un.test(i))return Kn(await n.pages(),t,r);if(Hn.test(i))return Fn(t,r);if(!jn(i))return;let a=await n.page(i.toUpperCase());return a?xt(a,t,r):void 0}var He=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],R=(e,t,r)=>e==="te"?t:r,Bn=/(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i,
Yn=/(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i,Wn=/(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i,
Ot=e=>!!e&&Bn.test(e)&&!(Yn.test(e)&&!Wn.test(e)),Vn=/^(my papers|my files|papers|files|vault papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i,qn=/^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i,At=/^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i,
Et=/^(2|no|n|cancel|వద్దు|రద్దు)$/i,It=/^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;function Jn(e){return!e.media||e.kind!=="image"&&e.kind!=="document"?null:{id:e.media.id,mime:e.media.mime,name:e.media.filename,caption:e.media.caption?.trim()||null}}function Ue(e,t){let r=new Date(t+198e5),n=`${r.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][r.getUTCMonth()]} ${r.getUTCFullYear()}`;return(e.caption??e.name??"").replace(/\s+/g," ").trim().
slice(0,100)||`${e.mime==="application/pdf"?"PDF":"Photo"} · ${n}`}function zn(e){let t=e.replace(/\s+/g," ").trim();if(!t||t.length>40||It.test(t)||/^\d+$/.test(t)||/https?:\/\/|www\./i.test(t))return null;let r=t.split(" ");return r.length>3||r.some(n=>n.length<2||n.length>30||!/^[\p{L}\p{M}\p{N}.\-]+$/u.test(n))?null:r}function Gn(e,t){if(e.mime==="image/jpeg"||e.mime==="image/png")return{image:{
link:t,caption:e.title}};let r=e.mime==="application/pdf"?"pdf":e.mime.split("/")[1]??"file",n=e.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().slice(0,60)||"paper";return{document:{link:t,filename:n.toLowerCase().endsWith(`.${r}`)?n:`${n}.${r}`,caption:e.title}}}var Zn=e=>R(e,"🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్\u200Cలో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ \
పదం లేకుండా మళ్ళీ పంపండి.","🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");function Lt(e,t,r){let n=t.map((i,a)=>`${a+1}. ${i.mime==="application/pdf"?"📄":"🖼\uFE0F"} ${i.title}`);return[r,...n,R(e,"కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.",
"Reply a number and the file comes right here.")].join(`
`)}async function Nt(e,t,r,n){let i=await n.link(e,t.id);return i?[Gn(t,i)]:R(r,"ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.","That paper was not found. Send MY PAPERS.")}async function Tt(e,t,r,n){let i=e.from,a=await r.account(i,e.name??null),u=Date.now(),m=(await r.papers(i)).filter(b=>u-new Date(b.created_at).getTime()<45e3).length,l=0,c=0,g=0,_=!1;for(let b of n){
let y=await r.save(i,b,Ue(b,Date.now()));if(y==="saved")l++;else if(y==="too_big")c++;else if(y==="bad_type")g++;else{_=!0;break}}let $=[];if(c&&$.push(R(t,"⚠\uFE0F ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.","⚠\uFE0F That file is over 10 MB — send a smaller one.")),g&&$.push(R(t,"⚠\uFE0F ఇది ఫోటో/PDF కాదు.","⚠\uFE0F That was\
 not a photo or PDF.")),_&&$.push(R(t,"⚠\uFE0F Vault నిండింది (500 పత్రాలు).","⚠\uFE0F Your Vault is full (500 papers).")),!l)return $.join(`
`)||null;let d=Date.now();if(m>0&&!a.created&&!$.length){let b=m+l;return b%5===0?R(t,`✅ ${b} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${b} papers saved.`):null}let f=n[0],h=!!(f.caption||f.name);return a.created&&$.unshift(R(t,"🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్\u200Cవర్డ్ అవసరం లేదు.",
"🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account, no password needed.")),$.push(n.length===1?R(t,`✅ సేవ్ అయింది: ${Ue(f,d)}`,`✅ Saved: ${Ue(f,d)}`):R(t,`✅ ${l} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${l} papers saved.`)),$.push(h||n.length>1?R(t,"తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. త\
ప్పు ఫైల్ అయితే UNDO.","To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO."):R(t,"చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
"Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO.")),$.join(`
`)}async function Mt(e,t,r){let n=e.from,i=Jn(e);if(i){if(!He.includes(i.mime))return R(t,"ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.","Only photos (JPG, PNG) and PDFs can be saved.");if(Ot(i.caption)||Ot(i.name))return Zn(t);let{vault:m,other:l}=await r.state(n);if(l)return;let c=m?.step==="hold"?[...m.files.filter(g=>g.id!==i.id),i]:[i];return m&&
await r.clear(n),Tt(e,t,r,c)}if(e.kind!=="text")return;let a=e.text.trim();if(Vn.test(a)){let{other:m}=await r.state(n);m&&await r.clear(n);let l=await r.papers(n);return l.length?(await r.setPick(n,l),Lt(t,l,R(t,"📁 మీ పత్రాలు (తాజా 10):","📁 Your papers (latest 10):"))):(await r.clear(n),R(t,"📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ\
్ చేయండి.","📁 No papers in your Vault yet. Send or forward a photo or PDF here."))}if(qn.test(a)){let m=(await r.papers(n))[0];return m&&await r.remove(n,m.id)?(await r.clear(n),R(t,`🗑\uFE0F తీసేశాం: ${m.title}`,`🗑\uFE0F Removed: ${m.title}`)):R(t,"గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి యాప్\u200Cలోని Vault లో తీసేయవచ్చు.",
"Nothing saved here in the last hour to remove. Older papers can be removed in the Vault in the app.")}let{vault:u}=await r.state(n);if(u){if(It.test(a)&&!At.test(a)&&!Et.test(a)||e.forwarded||/https?:\/\//i.test(a)){await r.clear(n);return}if(u.step==="pick"){let m=/^\d{1,2}$/.test(a)?Number(a):0,l=m?u.ids[m-1]:void 0;if(!l){await r.clear(n);return}let c=u.items?.find(g=>g.id===l)??(await r.papers(
n)).find(g=>g.id===l);return c?Nt(n,c,t,r):R(t,"ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.","That paper was not found. Send MY PAPERS again.")}if(Et.test(a))return await r.clear(n),R(t,"సరే, సేవ్ చేయలేదు.","OK, nothing saved.");if(!At.test(a)){await r.clear(n);return}return await r.clear(n),Tt(e,t,r,u.files)}}async function Rt(e,t,r){
if(e.kind!=="text"||e.media||e.forwarded)return;let n=zn(e.text);if(!n)return;let{other:i}=await r.state(e.from);if(i)return;let a=await r.find(e.from,n);if(a.length)return a.length===1?Nt(e.from,a[0],t,r):(await r.setPick(e.from,a),Lt(t,a,R(t,`📁 "${n.join(" ")}" ఉన్న పత్రాలు:`,`📁 Papers with "${n.join(" ")}":`)))}var Xn=/https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i,Qn=/\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i,er=/\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i,
tr=/bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;function Ct(e){let t=String(e??"").slice(0,5e3),r=[];return Xn.test(t)&&r.push("link"),Qn.test(t)&&r.push("otp"),er.test(t)&&r.push("money"),tr.test(
t)&&r.push("bank"),r}var Dt=e=>e==="flagged"||e==="blocked";var Ut=1e6,nr=8,rr="https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";function ir(e){let t=new Date(e+198e5),r=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][t.getUTCDay()];return["You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",`Now in India: ${`${t.toISOString().slice(0,16).
replace("T"," ")} (${r})`}.`,'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',"Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
"Rules for say:",'- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. "2".','- Wants an auto / ride now: "ఆటో" plus the destination if named, e.g. "బస్ స్టాండ్ ఆటో".','- Only names one of the places (e.g. telling where they are now): just that place name, e.g. "కమాన్".','- Wants an auto for a later time (tomor\
row, evening, at 7 ...): "LATER", and fill when = "YYYY-MM-DDTHH:MM" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. "అమ్మ"). Leave a field "" when not said.','- Cancel / stop this ride or step: "రద్దు".','- Hello / menu\
 / help: "0". English: "ENGLISH". Telugu: "TELUGU". Stop all messages: "STOP".','- Workers, services, house rent, transport, join Seva: "SEVA". Make my shop: "SHOP". My shop: "MYSHOP". Demo shop: "DEMO". Hospital demo: "HDEMO". Hotel: "HOTEL". My bookings: "MY BOOKINGS". Register for the app: "REGISTER".','- Medicines, tablets, prescriptions, medical bills or payments: "order medicine".','- Anythi\
ng else (a name, an area, a product with price, a message for the driver like "నేను కింద ఉన్నాను"): the heard words as they are.','- If nothing clear was said: heard "" and say "".'].join(`
`)}async function or(e){let t=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e));return[...new Uint8Array(t)].map(r=>r.toString(16).padStart(2,"0")).join("")}var Ht=e=>e.length>4?"…"+e.slice(-4):"…";function Ft(e,t,r,n){return async(i,a)=>{let u=String(i.to??"");if(n&&await n(u).catch(()=>(t("guard_held_failed"),!1)))return t("reply_held"),{id:null,status:"held",error:null};let m=(e(
"WA_TEST_RECIPIENTS")??"").split(",").map(d=>d.trim()).filter(Boolean),l=e("WHATSAPP_ACCESS_TOKEN"),c=m.includes(u)||e("WA_LIVE_SEND")==="true"&&/^\d{6,15}$/.test(u)&&!!r&&await r(u).catch(()=>!1);if(e("WA_LIVE_SEND")!=="true"||!c)return t("reply_dry_run",{to:Ht(u)}),{id:null,status:"dry_run",error:null};if(!l||!a)return{id:null,status:"failed",error:"not_configured"};let g=await fetch(`https://gr\
aph.facebook.com/v21.0/${encodeURIComponent(a)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${l}`,"Content-Type":"application/json"},body:JSON.stringify(i)}),_=await g.text();if(!g.ok)return t("reply_failed",{status:g.status}),{id:null,status:"failed",error:`${g.status} ${_.slice(0,200)}`};let $=JSON.parse(_).messages?.[0]?.id??null;return t("reply_accepted",{to:Ht(u)}),{id:$,status:"a\
ccepted",error:null}}}async function ar(e,t,r){let n=new Set;if(!t.guard)return n;let i=(r("WA_TEST_RECIPIENTS")??"").split(",").map(a=>a.trim()).filter(Boolean);for(let a of de(e).messages){if(i.includes(a.from)||n.has(a.from))continue;let u=await t.guard.check(a.from,Ct(`${a.text}
${a.media?.caption??""}`)).catch(()=>(t.log("guard_check_failed"),"ok"));Dt(u)&&(n.add(a.from),t.log("guard_held",{status:u}))}return n}async function jt(e,t,r){let n=await t.claim(e);if(n)try{await t.archive(n.payload);let i=r("APP_PUBLIC_URL")||rr,a=t.ops,u=t.seva,m=t.shops,l=t.autos,c=t.later,g=await ar(n.payload,t,r),_=t.voice&&g.size?f=>g.has(f.from)?Promise.resolve(null):t.voice(f):t.voice,$=t.
vault||t.jobs||t.kaJoin||a||u||m||l||c||t.guard?async(f,h)=>{if(g.has(f.from))return null;let b=t.kaJoin?await kt(f,h,t.kaJoin):void 0;if(b!==void 0)return b;let y=t.jobs?await vt(f,h,i,t.jobs):void 0;if(y!==void 0)return y;let P=c?await $t(f,h,c):void 0;if(P!==void 0)return P;let E=l?await wt(f,h,l):void 0;if(E!==void 0)return E;let L=m?await dt(f,h,i,m):void 0;if(L!==void 0)return L;let C=t.vault?
await Mt(f,h,t.vault):void 0;if(C!==void 0)return C;let U=u?await nt(f,h,i,u):void 0;if(U!==void 0)return U;let F=t.vault?await Rt(f,h,t.vault):void 0;return F!==void 0?F:a?Ge(f,h,i,a):void 0}:void 0,d=await Ve(n.payload,t.store,Ft(r,t.log,t.replyOk,t.guard?.held),i,$,_);await t.finish(e),t.log("processed",{id:e,...d})}catch(i){await t.fail(e,n.attempts+1,String(i.message).slice(0,300)),t.log("pro\
cess_error",{id:e,attempt:n.attempts+1})}}async function sr(e,t){if(!e.autoNews)return;let r=Ft(t,e.log,e.replyOk,e.guard?.held);for(let{news:n,phoneNumberId:i}of await e.autoNews()){let a=yt(n);if(!a||!/^\d{6,15}$/.test(n.phone))continue;let u=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:a,preview_url:!1}},i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`\
auto:${n.ride_id}:${n.event}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("auto_news",{event:n.event,status:u.status})}if(e.autoMsgs)for(let n of await e.autoMsgs()){if(!/^\d{6,15}$/.test(n.phone))continue;let i=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:_t(n.driver_name,n.body),preview_url:!1}},n.phoneNumberId);await e.store.recordOutbound({to:n.phone,kind:"\
alert",reply_to:`automsg:${crypto.randomUUID()}`,wa_message_id:i.id,status:i.status,error:i.error}),e.log("auto_msg",{status:i.status})}}async function Kt(e,t,r){r!==void 0&&await jt(r,e,t);for(let n of await e.pending(5))n!==r&&await jt(n,e,t)}async function Bt(e,t,r){let n=new URL(e.url);if(e.method==="GET"){let _=Ke(n.searchParams,r("WHATSAPP_VERIFY_TOKEN"));return t.log(_?"challenge_ok":"chall\
enge_rejected",{token_configured:!!r("WHATSAPP_VERIFY_TOKEN")}),_?new Response(_,{status:200,headers:{"content-type":"text/plain"}}):new Response("forbidden",{status:403})}if(e.method!=="POST")return new Response("method not allowed",{status:405});let i=e.headers.get("x-auto-notify");if(i!==null)return i.length>=32&&i.length<=200&&!!t.newsKeyOk&&await t.newsKeyOk(i).catch(()=>!1)?(t.background(sr(
t,r)),new Response("ok")):(t.log("auto_news_rejected"),new Response("forbidden",{status:403}));let a=r("WHATSAPP_APP_SECRET");if(!a)return t.log("rejected_no_app_secret"),new Response("not configured",{status:503});if(Number(e.headers.get("content-length")??"0")>Ut)return new Response("too large",{status:413});let m=new Uint8Array(await e.arrayBuffer());if(m.length>Ut)return new Response("too larg\
e",{status:413});if(!await Be(m,e.headers.get("x-hub-signature-256"),a))return t.log("rejected_bad_signature"),new Response("bad signature",{status:401});let l;try{l=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).decode(m)}catch{return t.log("rejected_bad_utf8"),new Response("bad body",{status:400})}let c;try{c=JSON.parse(l)}catch{return t.log("rejected_bad_json"),new Response("bad json",{status:400})}
let g;try{g=await t.enqueue(await or(l),c)}catch(_){return t.log("enqueue_failed",{err:String(_.message).slice(0,120)}),new Response("retry",{status:500})}return g==="duplicate"?(t.log("duplicate_delivery"),t.background(Kt(t,r)),new Response("ok")):(t.log("queued",{id:g.id}),t.background(Kt(t,r,g.id)),new Response("ok"))}function Yt(e,t,r){let n=o=>{if(o.error)throw new Error(String(o.error.message??
o.error));return o},i=(o,s={})=>console.log(JSON.stringify({fn:"smooth-responder",event:o,...s})),a={async claimEvent(o,s,p){let w=await e.from("wa_events").insert({wa_message_id:o,from_number:s,kind:p});if(!w.error)return!0;if(w.error.code!=="23505")throw new Error(w.error.message);let v=n(await e.from("wa_events").select("processed_at, processing_error").eq("wa_message_id",o).single());return!v.
data.processed_at||!!v.data.processing_error},async finishEvent(o,s,p){n(await e.from("wa_events").update({intent:s,processed_at:new Date().toISOString(),processing_error:p}).eq("wa_message_id",o))},async getContact(o){let s=n(await e.from("wa_contacts").select("opted_in, lang").eq("wa_number",o).maybeSingle());return s.data?{opted_in:s.data.opted_in,lang:s.data.lang==="en"?"en":"te"}:null},async upsertContact(o,s){
let p=new Date().toISOString();n(await e.from("wa_contacts").upsert({wa_number:o,...s,...s.opted_in===!1?{opted_out_at:p}:{},last_inbound_at:p,updated_at:p}))},async recordOutbound(o){n(await e.from("wa_outbound").upsert({to_number:o.to,kind:o.kind,reply_to:o.reply_to,wa_message_id:o.wa_message_id,status:o.status,error:o.error,status_at:new Date().toISOString()},{onConflict:"reply_to"}))},async applyStatus(o){
let s=n(await e.from("wa_outbound").select("status").eq("wa_message_id",o.id).maybeSingle());if(!s.data)return;let p=We(s.data.status,o.status);(p!==s.data.status||o.error)&&n(await e.from("wa_outbound").update({status:p,status_at:o.at??new Date().toISOString(),error:o.error}).eq("wa_message_id",o.id))}},u={async whoami(o){let p=(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0];return{linked:!!p?.
linked,first_name:p?.first_name??""}},async claimLink(o,s){return n(await e.rpc("wa_claim_link",{p_number:o,p_code:s})).data},async shopByCode(o){return(n(await e.rpc("preview_join_code",{p_code:o})).data??[])[0]?.shop_name??null},async unlink(o){return!!n(await e.rpc("wa_unlink_number",{p_number:o})).data},async myShops(o){return n(await e.rpc("wa_my_shops",{p_number:o})).data??[]},async submitPreorder(o,s,p,w){
n(await e.rpc("wa_submit_preorder",{p_number:o,p_business:s,p_request:p,p_items:w}))},async getPending(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?null:{action:s.data.action,...s.data.payload}},async setPending(o,s){let{action:p,...w}=s;n(await e.from("wa_pending").upsert(
{wa_number:o,action:p,payload:w,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearPending(o){n(await e.from("wa_pending").delete().eq("wa_number",o))},async saveMedia(o,s,p,w){let v=r?.("WHATSAPP_ACCESS_TOKEN");if(!v)return"not_configured";if(!Te.includes(p))return"bad_type";let A=n(await e.rpc("wa_whoami",{p_number:o})).data?.[0];if(!A?.linked||!A.user_id)throw new Error("not_li\
nked");let k=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(s)}`,{headers:{Authorization:`Bearer ${v}`}});if(!k.ok)throw new Error(`media_meta_${k.status}`);let I=await k.json();if(!I.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(I.url))throw new Error("media_url");if((I.file_size??0)>10*1024*1024)return"too_big";let O=String(I.mime_type??p).toLowerCase().
split(";")[0].trim();if(!Te.includes(O))return"bad_type";let M=await fetch(I.url,{headers:{Authorization:`Bearer ${v}`}});if(!M.ok)throw new Error(`media_get_${M.status}`);let H=new Uint8Array(await M.arrayBuffer());if(H.length>10*1024*1024)return"too_big";let j=crypto.randomUUID(),Se=O==="application/pdf"?"pdf":O.split("/")[1].replace("jpeg","jpg"),Y=`${A.user_id}/wa-${j}.${Se}`;n(await e.storage.
from("patient-vault").upload(Y,H,{contentType:O,upsert:!1}));let G=`${w==="prescription"?"Prescription":w==="report"?"Report":"Document"} from WhatsApp ${new Date().toISOString().slice(0,10)}`;try{n(await e.rpc("wa_add_record",{p_number:o,p_record:j,p_kind:w,p_title:G,p_path:Y}))}catch(ke){throw await e.storage.from("patient-vault").remove([Y]),ke}return i("vault_saved",{kind:w}),"saved"},newRequestId(){
return crypto.randomUUID()},async saveItems(o,s){let w=n(await e.rpc("wa_save_items",{p_number:o,p_items:s})).data??{};return i("saved_items",{saved:w.ids?.length??0,duplicates:w.duplicates??0}),{ids:w.ids??[],duplicates:w.duplicates??0}},async setItemCategory(o,s,p){return Number(n(await e.rpc("wa_set_saved_category",{p_number:o,p_ids:s,p_category:p})).data??0)}},m=r?.("SEVA_WA_SECRET")??"",l=m.length>=
32,c=async o=>{if(!l)throw new Error("seva_not_ready");let s=await crypto.subtle.importKey("raw",new TextEncoder().encode(m),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),p=await crypto.subtle.sign("HMAC",s,new TextEncoder().encode(`seva-wa:${o}`));return[...new Uint8Array(p)].map(w=>w.toString(16).padStart(2,"0")).join("")},g={ready:l,async state(o){let s=n(await e.from("wa_pending").select("action, \
payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{seva:null,other:!1}:s.data.action==="seva"?{seva:s.data.payload,other:!1}:{seva:null,other:!0}},async setState(o,s){n(await e.from("wa_pending").upsert({wa_number:o,action:"seva",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from(
"wa_pending").delete().eq("wa_number",o).eq("action","seva"))},async catalog(){return n(await e.rpc("seva_catalog")).data??[]},async me(o){if(!l)return null;let s=(n(await e.rpc("seva_wa_me",{p_key:await c(o)})).data??[])[0];return s?{code:s.code,name:s.name,area:s.area??null,free_today:!!s.free_today}:null},async myListings(o){return n(await e.rpc("seva_my_listings",{p_key:await c(o)})).data??[]},
async join(o,s,p){let w=n(await e.rpc("seva_wa_join",{p_key:await c(o),p_name:s,p_phone:tt(o),p_area:p}));return i("seva_joined"),String(w.data)},async list(o,s,p,w,v){n(await e.rpc("seva_listing_set",{p_key:await c(o),p_kind:s,p_item:p,p_side:w,p_on:v}))},async addItem(o,s,p,w){return String(n(await e.rpc("seva_add_item",{p_key:await c(o),p_kind:s,p_label:p,p_side:w})).data)},async people(o,s,p){
return n(await e.rpc("seva_wa_people",{p_kind:o,p_item:s,p_side:p,p_limit:5})).data??[]},async freeToday(o,s){n(await e.rpc("seva_free_today",{p_key:await c(o),p_on:s}))}},_=async(o,s)=>{let p=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(o)}`,{headers:{Authorization:`Bearer ${s}`}});if(!p.ok)throw new Error(`media_meta_${p.status}`);let w=await p.json();if(!w.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.
test(w.url))throw new Error("media_url");return w},$=async(o,s)=>{let p=r?.("GEMINI_API_KEY")||r?.("GEMMA_API_KEY");if(!p)return"unsure";let w="";for(let A=0;A<o.length;A+=32768)w+=String.fromCharCode(...o.subarray(A,A+32768));let v="Look at this product photo from a small shop. Is the product a medicine or pharmaceutical/health product (tablets, capsules, strips, syrup, injection, ointment, medic\
al drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICINE or UNSURE.";for(let A of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((k,I,O)=>!!k&&O.indexOf(k)===I))try{let k=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${A}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":p},signal:AbortSignal.
timeout(2e4),body:JSON.stringify({contents:[{role:"user",parts:[{text:v},{inline_data:{mime_type:s,data:btoa(w)}}]}],generationConfig:{maxOutputTokens:10,temperature:0,thinkingConfig:{thinkingLevel:"minimal"}}})});if(!k.ok){i("photo_check_status",{model:A,status:k.status});continue}let I=await k.json(),O=String((I?.candidates?.[0]?.content?.parts??[]).filter(M=>!M.thought).map(M=>M.text??"").join(
"")).toUpperCase();return/NOT_MEDICINE|NOT MEDICINE/.test(O)?"ok":/MEDICINE/.test(O)?"medicine":"unsure"}catch{i("photo_check_error",{model:A})}return"unsure"},d={botNumber:(r?.("BS_BOT_NUMBER")??"917842449808").replace(/\D/g,"")||"917842449808",async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).
getTime()<Date.now()?{shop:null,other:!1}:s.data.action==="shop"?{shop:s.data.payload,other:!1}:{shop:null,other:!0}},async setState(o,s){n(await e.from("wa_pending").upsert({wa_number:o,action:"shop",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","shop"))},async me(o){return(n(await e.rpc("\
bs_wa_me",{p_number:o})).data??[])[0]??null},async create(o,s,p,w,v){let A=n(await e.rpc("bs_wa_create_shop",{p_number:o,p_name:s,p_area:p,p_kind:w,p_word:v}));return i("shop_created"),String(A.data)},async keepPhoto(o,s,p){let w=r?.("WHATSAPP_ACCESS_TOKEN");if(!w||!p)return"not_configured";let v=await _(o,w);if((v.file_size??0)>5*1024*1024)return"too_big";let A=String(v.mime_type??s).toLowerCase().
split(";")[0].trim();if(A!=="image/jpeg"&&A!=="image/png")return"bad_type";let k=await fetch(v.url,{headers:{Authorization:`Bearer ${w}`}});if(!k.ok)throw new Error(`media_get_${k.status}`);let I=new Uint8Array(await k.arrayBuffer());if(I.length>5*1024*1024)return"too_big";let O=await $(I,A);if(O==="medicine")return i("shop_photo_refused"),{media_id:"",expires:"",check:O};let M=new FormData;M.append(
"messaging_product","whatsapp"),M.append("type",A),M.append("file",new Blob([I],{type:A}),A==="image/png"?"product.png":"product.jpg");let H=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(p)}/media`,{method:"POST",headers:{Authorization:`Bearer ${w}`},body:M});if(!H.ok)throw new Error(`media_upload_${H.status}`);let j=String((await H.json()).id??"");if(!/^[0-9A-Za-z_-]{1,100}$/.
test(j))throw new Error("media_upload_id");return{media_id:j,expires:new Date(Date.now()+29*864e5).toISOString(),check:O}},async addProduct(o,s,p,w,v,A){let k=n(await e.rpc("bs_wa_add_product",{p_number:o,p_section:s,p_name:p,p_price_paise:w,p_media_id:v,p_expires:A}));return i("shop_product_added"),String(k.data)},async myProducts(o){return n(await e.rpc("bs_wa_my_products",{p_number:o})).data??[]},
async hide(o,s){return!!n(await e.rpc("bs_wa_hide_product",{p_number:o,p_product:s})).data},async myRequests(o){return n(await e.rpc("bs_wa_my_requests",{p_number:o})).data??[]},async shopByWord(o){return(n(await e.rpc("bs_wa_shop",{p_word:o})).data??[])[0]??null},async sections(o){return(n(await e.rpc("bs_wa_sections",{p_shop:o})).data??[]).map(s=>({section:s.section,items:Number(s.items)}))},async products(o,s,p){
return n(await e.rpc("bs_wa_products",{p_shop:o,p_section:s,p_offset:p})).data??[]},async request(o,s){let p=(n(await e.rpc("bs_wa_request",{p_customer:o,p_product:s})).data??[])[0];if(!p)throw new Error("not_found");return i("shop_request"),p},photoUrl(o){return`${(r?.("SUPABASE_URL")??"").replace(/\/$/,"")}/storage/v1/object/public/bs-photos/${o.split("/").map(encodeURIComponent).join("/")}`}},f=o=>o&&
o.id?{id:o.id,status:String(o.status),destination_name:o.destination_name??null,ride_code:String(o.ride_code??"")}:null,h={async awaiting(o){return f(n(await e.rpc("awaiting_ride_svc",{p_passenger_phone:o})).data)},async open(o){return f(n(await e.rpc("open_ride_svc",{p_passenger_phone:o})).data)},async book(o,s,p){let w=f(n(await e.rpc("auto_wa_book_svc",{p_phone:o,p_transcript:s,p_destination:p})).
data);if(!w)throw new Error("auto_book_failed");return i("auto_booked",{place:p??"?"}),w},async setPlace(o,s){return f(n(await e.rpc("set_destination_svc",{p_ride_id:o,p_destination:s})).data)},async search(o,s,p){let w=n(await e.rpc("start_search_svc",{p_ride_id:o,p_lat:s,p_lng:p})).data??[];return i("auto_search",{drivers:w.length}),w.length},async fromPlace(o,s){let p=n(await e.rpc("auto_wa_pic\
kup_svc",{p_ride_id:o,p_place:s})).data;return i("auto_pickup_place",{place:s,drivers:p}),p==null?null:Number(p)},async radiusKm(){let o=n(await e.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());return Math.round(Number(o.data?.search_radius_m??3e3)/100)/10},async cancel(o){return!!n(await e.rpc("cancel_by_phone_svc",{p_passenger_phone:o})).data?.ok},async say(o,s){let p=n(
await e.rpc("auto_wa_ride_say_svc",{p_phone:o,p_body:s})).data??{};return i("auto_say",{ok:!!p.ok}),{ok:!!p.ok,reason:p.reason}},async register(o,s){let p=n(await e.rpc("auto_wa_register_svc",{p_phone:o,p_name:s})).data??{};return i("auto_register",{ok:!!p.ok,new:!!p.new}),{ok:!!p.ok,code:p.code,new:!!p.new,reason:p.reason}},async hear(o){let s=r?.("SARVAM_API_KEY"),p=r?.("WHATSAPP_ACCESS_TOKEN");
if(!s||!p)return null;try{let w=await _(o,p);if((w.file_size??0)>2e5)return"";let v=await fetch(w.url,{headers:{Authorization:`Bearer ${p}`}});if(!v.ok)return"";let A=new Uint8Array(await v.arrayBuffer());if(A.length>2e5)return"";let k=String(w.mime_type??"audio/ogg").split(";")[0].trim(),I=new FormData;I.append("file",new Blob([A],{type:k}),"voice.ogg"),I.append("model","saaras:v4"),I.append("lan\
guage_code","te-IN");let O=await fetch("https://api.sarvam.ai/speech-to-text",{method:"POST",headers:{"api-subscription-key":s},body:I,signal:AbortSignal.timeout(15e3)});return O.ok?String((await O.json()).transcript??"").trim().slice(0,300):(i("auto_voice_status",{status:O.status}),"")}catch{return i("auto_voice_error"),""}}},b=async o=>{let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim(),
p=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!p||!o.media)return null;let w=await _(o.media.id,p);if((w.file_size??0)>1e6)return{heard:"",say:""};let v=await fetch(w.url,{headers:{Authorization:`Bearer ${p}`}});if(!v.ok)return null;let A=new Uint8Array(await v.arrayBuffer());if(A.length>1e6)return{heard:"",say:""};let k="";for(let O=0;O<A.length;O+=32768)k+=String.fromCharCode(...A.subarray(O,O+32768));let I=String(
w.mime_type??o.media.mime??"audio/ogg").split(";")[0].trim()||"audio/ogg";for(let O of[r?.("VOICE_AI_MODEL"),"gemini-3-flash-preview","gemini-3.8-flash","gemini-3.5-flash"].filter((M,H,j)=>!!M&&j.indexOf(M)===H))try{let M=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${O}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.
timeout(25e3),body:JSON.stringify({contents:[{role:"user",parts:[{text:ir(Date.now())},{inline_data:{mime_type:I,data:btoa(k)}}]}],generationConfig:{maxOutputTokens:400,temperature:0,responseMimeType:"application/json"}})});if(!M.ok){i("voice_status",{model:O,status:M.status});continue}let H=await M.json(),j=String((H?.candidates?.[0]?.content?.parts??[]).filter(ne=>!ne.thought).map(ne=>ne.text??"").
join("")).trim(),Se=JSON.parse(j.replace(/^```(?:json)?|```$/g,"").trim()),Y=(ne,Wt)=>String(Se[ne]??"").trim().slice(0,Wt),ce=Y("heard",500),G=Y("say",500);i("voice_heard",{model:O,heard_chars:ce.length,understood:!!G,later:G==="LATER"});let ke={when:Y("when",20),to:Y("to",40),from:Y("from",40),for:Y("for",40)};return G==="LATER"?{heard:ce,say:G,later:ke}:{heard:ce,say:G}}catch{i("voice_error",{model:O})}
return null},y=o=>o&&o.id?{id:String(o.id),for_whom:o.for_whom??null,destination_name:o.destination_name??null,pickup_place:o.pickup_place??null,pickup_lat:o.pickup_lat==null?null:Number(o.pickup_lat),pickup_lng:o.pickup_lng==null?null:Number(o.pickup_lng),at:o.at??null}:null,P={now:()=>Date.now(),async draft(o){return y(n(await e.rpc("auto_later_get_svc",{p_phone:o})).data)},async set(o,s){let p=y(
n(await e.rpc("auto_later_set_svc",{p_phone:o,p_patch:s})).data);if(!p)throw new Error("later_set_failed");return p},async confirm(o){let s=y(n(await e.rpc("auto_later_confirm_svc",{p_phone:o})).data);if(!s)throw new Error("later_confirm_failed");return i("auto_later_booked"),s},async cancel(o){return Number(n(await e.rpc("auto_later_cancel_svc",{p_phone:o})).data??0)},async drop(o){return Number(
n(await e.rpc("auto_later_drop_svc",{p_phone:o})).data??0)},async list(o){return(n(await e.rpc("auto_later_list_svc",{p_phone:o})).data??[]).map(y).filter(s=>!!s)}},E={async page(o){let s=n(await e.rpc("mx_page",{p_word:o})).data;return s?{word:s.word,name:s.name,name_te:s.name_te,area:s.area,open_posts:Number(s.open_posts)||0}:null},async pages(){return(n(await e.rpc("mx_wa_pages")).data??[]).map(
s=>({...s,open_posts:Number(s.open_posts)||0}))}},L=["vault_hold","vault_pick"],C=async o=>(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0]?.user_id??null,U={async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{vault:null,other:!1}:L.includes(s.data.action)?{vault:s.
data.payload,other:!1}:{vault:null,other:!0}},async setPick(o,s){let p=s.slice(0,10).map(w=>({id:w.id,title:w.title.slice(0,120),mime:w.mime,created_at:w.created_at}));n(await e.from("wa_pending").upsert({wa_number:o,action:"vault_pick",payload:{step:"pick",ids:p.map(w=>w.id),items:p},expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clear(o){n(await e.from("wa_pending").delete().eq("\
wa_number",o).in("action",L))},async account(o,s){if(await C(o))return{created:!1};let p=n(await e.rpc("wa_auto_account_user",{p_number:o})).data??null,w=!1;if(!p){let v=await e.auth.admin.createUser({phone:o,phone_confirm:!0,user_metadata:{source:"whatsapp",...s?{full_name:s}:{}}});if(v.error&&i("wa_account_create_error",{err:String(v.error.message).slice(0,120)}),p=v.data?.user?.id??n(await e.rpc(
"wa_auto_account_user",{p_number:o})).data??null,!p)throw new Error("wa_account_failed");w=!v.error}return n(await e.rpc("wa_auto_link",{p_number:o,p_user:p})),i("wa_account",{created:w}),{created:w}},async save(o,s,p){let w=r?.("WHATSAPP_ACCESS_TOKEN");if(!w)throw new Error("not_configured");let v=await C(o);if(!v)throw new Error("not_linked");let A=await _(s.id,w);if((A.file_size??0)>10*1024*1024)
return"too_big";let k=String(A.mime_type??s.mime).toLowerCase().split(";")[0].trim();if(!He.includes(k))return"bad_type";let I=await fetch(A.url,{headers:{Authorization:`Bearer ${w}`}});if(!I.ok)throw new Error(`media_get_${I.status}`);let O=new Uint8Array(await I.arrayBuffer());if(O.length>10*1024*1024)return"too_big";if(O.length<1)return"bad_type";let M=k==="application/pdf"?"pdf":k.split("/")[1].
replace("jpeg","jpg"),H=`${v}/wa-${crypto.randomUUID()}.${M}`;n(await e.storage.from("customer-vault").upload(H,O,{contentType:k,upsert:!1}));try{n(await e.rpc("wa_add_document",{p_number:o,p_path:H,p_mime:k,p_size:O.length,p_title:p}))}catch(j){if(await e.storage.from("customer-vault").remove([H]),String(j.message).includes("vault_full"))return"limit";throw j}return i("vault_paper_saved",{pdf:k===
"application/pdf"}),"saved"},async papers(o){return n(await e.rpc("wa_my_documents",{p_number:o})).data??[]},async find(o,s){return n(await e.rpc("wa_find_documents",{p_number:o,p_words:s})).data??[]},async remove(o,s){let p=n(await e.rpc("wa_delete_document",{p_number:o,p_doc:s})).data;if(!p)return!1;let w=await e.storage.from("customer-vault").remove([p]);return w.error&&i("vault_remove_file_err\
or",{err:String(w.error.message).slice(0,120)}),i("vault_paper_removed"),!0},async link(o,s){let p=n(await e.rpc("wa_document_path",{p_number:o,p_doc:s})).data;return p?n(await e.storage.from("customer-vault").createSignedUrl(p,600)).data?.signedUrl??null:null}};return{kaJoin:l?{admins:(r?.("WA_ADMIN_NUMBERS")||r?.("WA_TEST_RECIPIENTS")||"").split(",").map(o=>o.trim()).filter(o=>/^\d{6,15}$/.test(
o)),async join(o,s,p,w){let v=await crypto.subtle.importKey("raw",new TextEncoder().encode(m),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),A=await crypto.subtle.sign("HMAC",v,new TextEncoder().encode(`ka-wa:${o}`)),k=[...new Uint8Array(A)].map(O=>O.toString(16).padStart(2,"0")).join(""),I=String(n(await e.rpc("ka_join",{p_key:k,p_role:s,p_name:p,p_letters:w})).data);return i("ka_join",{role:s}),{code:I,
key:k}}}:void 0,jobs:E,vault:U,store:a,ops:u,seva:g,shops:d,autos:h,voice:b,later:P,background:t,log:i,async autoMsgs(){let o=n(await e.rpc("auto_wa_msgs_due_svc")).data??[],s=[];for(let p of o){let w=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",p.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({...p,phoneNumberId:w.data?.phone_number_id??null})}
return s},async replyOk(o){return n(await e.rpc("wa_reply_ok",{p_number:o})).data===!0},guard:{async check(o,s){return String(n(await e.rpc("wa_guard_check",{p_number:o,p_signals:s})).data??"ok")},async held(o){return n(await e.rpc("wa_guard_held",{p_number:o})).data===!0}},async newsKeyOk(o){return n(await e.rpc("auto_wa_key_ok",{p_key:o})).data===!0},async autoNews(){let o=n(await e.rpc("auto_wa\
_due_svc")).data??[],s=[];for(let p of o){let w=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",p.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:p,phoneNumberId:w.data?.phone_number_id??null})}return s},async enqueue(o,s){let p=await e.from("whatsapp_webhook_queue").insert({event_key:o,payload:s}).select("id").single();return p.error?.code===
"23505"?"duplicate":(n(p),{id:p.data.id})},async claim(o){return n(await e.from("whatsapp_webhook_queue").update({status:"processing"}).eq("id",o).eq("status","pending").lte("available_at",new Date().toISOString()).select("id, payload, attempts").maybeSingle()).data??null},async pending(o){return(n(await e.from("whatsapp_webhook_queue").select("id").eq("status","pending").lte("available_at",new Date().
toISOString()).order("attempts").order("created_at").limit(o)).data??[]).map(p=>p.id)},async finish(o){n(await e.from("whatsapp_webhook_queue").update({status:"completed",processed_at:new Date().toISOString(),last_error:null}).eq("id",o))},async fail(o,s,p){let w=Math.min(3600,30*2**s);n(await e.from("whatsapp_webhook_queue").update({status:s>=nr?"failed":"pending",attempts:s,last_error:p,available_at:new Date(
Date.now()+w*1e3).toISOString()}).eq("id",o))},async archive(o){let{messages:s,statuses:p}=de(o),w=(o?.entry??[]).flatMap(v=>v?.changes??[]).map(v=>v?.value??{});for(let v of w){let A=v?.metadata?.phone_number_id??null;for(let k of v?.messages??[]){if(!s.some(O=>O.id===k?.id))continue;let I=Number(k.timestamp);n(await e.from("whatsapp_inbox").upsert({wa_message_id:k.id,phone_number_id:A,from_number:k.
from,contact_name:v?.contacts?.[0]?.profile?.name??null,msg_type:k.type??null,text_body:k.text?.body??null,media_id:k.image?.id??k.document?.id??k.audio?.id??k.video?.id??null,sent_at:Number.isFinite(I)&&I>0?new Date(I*1e3).toISOString():null,raw:k},{onConflict:"wa_message_id",ignoreDuplicates:!0}))}for(let k of v?.statuses??[]){if(!p.some(M=>M.id===k?.id))continue;let I=Number(k.timestamp),O=k.errors?.[0];
n(await e.from("whatsapp_status").insert({wa_message_id:k.id,phone_number_id:A,recipient:k.recipient_id??null,status:k.status??null,error_code:O?.code??null,error_title:O?.title??null,error_message:O?.message??null,error_details:O?.error_data?.details??null,status_at:Number.isFinite(I)&&I>0?new Date(I*1e3).toISOString():null,raw:k}))}}}}}Deno.serve(e=>{let t=i=>Deno.env.get(i),r=ur(t("SUPABASE_URL"),t("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:!1}});return Bt(e,Yt(r,i=>{let a=globalThis.EdgeRuntime;a?.waitUntil?a.waitUntil(i):i.catch(()=>{})},t),t)});
