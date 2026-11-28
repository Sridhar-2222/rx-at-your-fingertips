// Built by scripts/bundle-bot.mjs from whatsapp/smooth-responder-v25 — do not edit; change the source and rebuild.
import{createClient as Yr}from"npm:@supabase/supabase-js@2";var mn={patient:"patient",chemist:"chemist",distributor:"distributor",doctor:"doctor",hospital:"hospital",business:"business",search:"visitor"};function tt(e,t){if(!t||e.get("hub.mode")!=="subscribe"||!nt(e.get("hub.verify_token")??"",t))return null;let r=e.get("hub.challenge");return r&&/^[A-Za-z0-9_-]{1,200}$/.test(r)?r:null}function nt(e,t){if(e.length!==t.length)return!1;let r=0;for(let n=0;n<
e.length;n++)r|=e.charCodeAt(n)^t.charCodeAt(n);return r===0}async function fn(e,t){let r=await crypto.subtle.importKey("raw",new TextEncoder().encode(e),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=typeof t=="string"?new TextEncoder().encode(t):t,i=await crypto.subtle.sign("HMAC",r,n);return[...new Uint8Array(i)].map(a=>a.toString(16).padStart(2,"0")).join("")}async function rt(e,t,r){if(!r||!t)return!1;
let n=/^sha256=([0-9a-fA-F]{64})$/.exec(t.trim())?.[1];if(!n)return!1;let i=await fn(r,e);return nt(n.toLowerCase(),i)}function we(e){let t=[],r=[],n=e?.entry;if(!Array.isArray(n))return{messages:t,statuses:r};for(let i of n)for(let a of Array.isArray(i?.changes)?i.changes:[]){let d=a?.value??{},g=typeof d.metadata?.phone_number_id=="string"?d.metadata.phone_number_id:null,m=Array.isArray(d.contacts)?
d.contacts:[];for(let u of Array.isArray(d.messages)?d.messages:[]){if(typeof u?.id!="string"||typeof u.from!="string"||!/^\d{6,15}$/.test(u.from))continue;let p=String(u.type??"unknown"),b=p==="text"?String(u.text?.body??""):p==="interactive"?String(u.interactive?.button_reply?.id??u.interactive?.list_reply?.id??""):p==="button"?String(u.button?.payload??""):"",$=p==="image"?u.image:p==="document"?
u.document:p==="audio"?u.audio:null,l=$&&typeof $.id=="string"&&/^[0-9A-Za-z_-]{1,100}$/.test($.id)?{id:$.id,mime:String($.mime_type??"").toLowerCase().split(";")[0].trim(),filename:typeof $.filename=="string"?$.filename.slice(0,120):null,...typeof $.caption=="string"&&$.caption.trim()?{caption:$.caption.slice(0,1e3)}:{}}:void 0,h=u.context?.forwarded===!0||u.context?.frequently_forwarded===!0,y=Number(
u.location?.latitude),w=Number(u.location?.longitude),_=p==="location"&&Number.isFinite(y)&&Number.isFinite(w)&&Math.abs(y)<=90&&Math.abs(w)<=180?{lat:y,lng:w}:void 0,P=m.find(R=>R?.wa_id===u.from)?.profile?.name,E=typeof P=="string"&&P.trim()?P.trim().slice(0,40):void 0;t.push({id:u.id,from:u.from,text:b.slice(0,4e3),kind:p,phoneNumberId:g,...l?{media:l}:{},...h?{forwarded:!0}:{},..._?{loc:_}:{},
...E?{name:E}:{}})}for(let u of Array.isArray(d.statuses)?d.statuses:[]){if(typeof u?.id!="string")continue;let p=Array.isArray(u.errors)?u.errors[0]:null,b=Number(u.timestamp);r.push({id:u.id,status:String(u.status??""),at:Number.isFinite(b)&&b>0?new Date(b*1e3).toISOString():null,error:p?`${p.code??""} ${p.title??""}`.trim():null})}}return{messages:t,statuses:r}}function Ie(e){let t=e.trim().toLowerCase();
if(/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(t))return"stop";if(/^(start|subscribe)$/.test(t))return"start";if(/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(t))return"menu";if(t==="lang_te"||t==="తెలుగు"||t==="telugu")return"lang_te";if(t==="lang_en"||t==="english")return"lang_en";if(t==="1"||/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.
test(t))return"patient";if(t==="2"||/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(t))return"chemist";if(t==="3"||/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(t))return"distributor";if(t==="4"||/^(doctor|clinic|డాక్టర్|క్లినిక్)$/.test(t))return"doctor";if(t==="5"||/^(hospital|ఆసుపత్రి|హాస్పిటల్)$/.
test(t))return"hospital";if(t==="6"||/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(t))return"business";if(t==="7"||/^(search|find|ambulance|108|వెతకండి)$/.test(t))return"search";if(t==="hotel"||t==="హోటల్")return"hotel";if(/^(demo|డెమో|shop demo)$/.test(t))return"demo";let r=/^d\s*([1-4])$/.exec(t);if(r)return`demo_${r[1]}`;if(/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.
test(t))return"hdemo";let n=/^h\s*([1-5])$/.exec(t);return n?`hdemo_${n[1]}`:"unknown"}var it="https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site",et={search:"/directory",chemist:"/roles/chemist",distributor:"/roles/distributor",patient:"/roles/patient",doctor:"/roles/doctor",hospital:"/roles/hospital",business:"/business-app"},B={patient:["రోగి / కుటుంబం","Patient \
/ family"],chemist:["మెడికల్ షాప్","Medical shop"],distributor:["డిస్ట్రిబ్యూటర్","Distributor"],doctor:["డాక్టర్ / క్లినిక్","Doctor / clinic"],hospital:["ఆసుపత్రి","Hospital"],business:["ఇతర షాప్ / వ్యాపారం","Other shop / business"],search:["ఆసుపత్రి, అంబులెన్స్ వెతకడం",
"Find hospital / ambulance"]},gn={te:{demo:`🛍\uFE0F లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం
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
Menu: DEMO`}},hn={te:{hdemo:`🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం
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
Menu: HDEMO`}},_n=e=>e==="demo"||e.startsWith("demo_")||e==="hdemo"||e.startsWith("hdemo_");function de(e,t,r){let n=t==="te",i=a=>`${r.replace(/\/$/,"")}${a}`;switch(e){case"stop":return n?"మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి.":"You will not get more messages. Send START to opt back in.";case"start":case"menu":case"\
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
📁 Send a photo or PDF to keep it in your free Fingertip Vault (MY PAPERS to see them).
Send TELUGU for Telugu. Send STOP to opt out.`;case"demo":case"demo_1":case"demo_2":case"demo_3":case"demo_4":return gn[t][e];case"hdemo":case"hdemo_1":case"hdemo_2":case"hdemo_3":case"hdemo_4":case"hdemo_5":return hn[t][e];case"hotel":return(n?"Fingertip Easy Hotel యాప్ తెరవండి: ":"Open Fingertip Easy Hotel: ")+it;case"lang_te":return de("menu","te",r);case"lang_en":return de(
"menu","en",r);case"search":case"patient":case"chemist":case"distributor":case"doctor":case"hospital":case"business":{let a=B[e][n?0:1];return n?`✅ ${a}
మీ యాప్ ఇక్కడ తెరవండి (ఉచితం):
${i(et[e])}${e==="business"?`
🛍\uFE0F వాట్సాప్\u200Cలో ఉచిత షాప్ కోసం SHOP పంపండి.`:""}
మెనూ కోసం 0 పంపండి.`:`✅ ${a}
Open your app here (free):
${i(et[e])}${e==="business"?`
🛍\uFE0F For a free shop on WhatsApp, send SHOP.`:""}
Send 0 for the menu.`}}}var Le={dry_run:0,accepted:1,sent:2,delivered:3,read:4,failed:5};function ot(e,t){return t in Le&&(Le[t]??0)>(Le[e]??0)?t:e}function wn(e,t){let r=t.replace(/\s+/g," ").trim().slice(0,300);return r?e==="te"?`🎤 మీరు చెప్పింది: "${r}"`:`🎤 I heard: "${r}"`:e==="te"?"🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి. మెనూ కోసం 0.":
"🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu."}function Re(e,t){let r=e.to??t;if(!/^\d{6,15}$/.test(r))return null;let n={messaging_product:"whatsapp",to:r};if(e.image){let i=e.image.id&&/^[0-9A-Za-z_-]{1,100}$/.test(e.image.id)?{id:e.image.id}:e.image.link&&/^https:\/\/[^\s]+$/.test(e.image.link)?{link:e.image.link}:null;return i?{...n,type:"image",image:{
...i,...e.image.caption?{caption:e.image.caption.slice(0,1e3)}:{}}}:null}if(e.document)return/^https:\/\/[^\s]+$/.test(e.document.link)?{...n,type:"document",document:{link:e.document.link,...e.document.filename?{filename:e.document.filename.slice(0,120)}:{},...e.document.caption?{caption:e.document.caption.slice(0,1e3)}:{}}}:null;if(e.contact){let i=e.contact.phone.replace(/\D/g,"");if(!/^\d{6,15}$/.
test(i))return null;let a=e.contact.name.slice(0,60)||"Contact";return{...n,type:"contacts",contacts:[{name:{formatted_name:a,first_name:a},phones:[{phone:`+${i}`,wa_id:i,type:"CELL"}]}]}}if(e.location){let{lat:i,lng:a}=e.location;return!Number.isFinite(i)||!Number.isFinite(a)||Math.abs(i)>90||Math.abs(a)>180?null:{...n,type:"location",location:{latitude:i,longitude:a,...e.location.name?{name:e.location.
name.slice(0,100)}:{}}}}return e.text?e.buttons?.length?{...n,type:"interactive",interactive:{type:"button",body:{text:e.text.slice(0,1024)},action:{buttons:e.buttons.slice(0,3).map(i=>({type:"reply",reply:{id:i.id.slice(0,256),title:i.title.slice(0,20)}}))}}}:e.askLocation?{...n,type:"interactive",interactive:{type:"location_request_message",body:{text:e.text.slice(0,1024)},action:{name:"send_loc\
ation"}}}:{...n,type:"text",text:{body:e.text.slice(0,4096),preview_url:!1}}:null}async function at(e,t,r,n,i,a){let{messages:d,statuses:g}=we(e);for(let m of g)await t.applyStatus(m);for(let m of d){if(!await t.claimEvent(m.id,m.from,m.kind))continue;let u=m;if(a&&u.kind==="audio"&&u.media){let b=await t.getContact(u.from),$=!b||b.opted_in?await a(u).catch(()=>null):null;if($){let l=b?.lang??"te",
h=await r({messaging_product:"whatsapp",to:u.from,type:"text",text:{body:wn(l,$.say?$.heard||$.say:""),preview_url:!1}},u.phoneNumberId);if(await t.recordOutbound({to:u.from,kind:"reply",reply_to:`${u.id}#heard`,wa_message_id:h.id,status:h.status,error:h.error}),!$.say){await t.upsertContact(u.from,b?{}:{opted_in:!0,lang:l}),await t.finishEvent(u.id,"voice_unheard",null);continue}let{media:y,...w}=u;
u=$.say==="LATER"?{...w,kind:"text",text:"LATER",later:$.later??{}}:{...w,kind:"text",text:$.say.slice(0,4e3)}}}let p=Ie(u.text);try{let b=await t.getContact(u.from),$=b?.lang??"te";if(p==="lang_te"&&($="te"),p==="lang_en"&&($="en"),p==="stop"?await t.upsertContact(u.from,{opted_in:!1,lang:$}):p==="start"||!b?await t.upsertContact(u.from,{opted_in:!0,lang:$}):await t.upsertContact(u.from,{lang:$}),
b&&!b.opted_in&&p!=="start"&&p!=="stop"){await t.finishEvent(u.id,p,null);continue}let h=!(p==="stop"||p==="start"||p==="lang_te"||p==="lang_en"||p==="hotel"||_n(p))&&i?await i(u,$):void 0,y=mn[p];if(y&&h===void 0&&await t.upsertContact(u.from,{segment:y,segment_at:new Date().toISOString()}),Array.isArray(h)){let _=0;for(let P of h){let E=Re(P,u.from);if(!E)continue;let R=await r(E,u.phoneNumberId),
K=String(E.to);await t.recordOutbound({to:K,kind:K===u.from?"reply":"alert",reply_to:_===0?u.id:`${u.id}#${_}`,wa_message_id:R.id,status:R.status,error:R.error}),_++}await t.finishEvent(u.id,p,null);continue}let w=h!==void 0?h:de(p,$,n);if(w){let _={messaging_product:"whatsapp",to:u.from},P={..._,type:"text",text:{body:w,preview_url:!1}},E=p==="hotel"?await r({..._,type:"interactive",interactive:{
type:"cta_url",body:{text:$==="te"?"Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి.":"Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted."},action:{name:"cta_url",parameters:{display_text:"Open Hotel App",url:it}}}},u.phoneNumberId):await r(P,u.phoneNumberId);p==="hotel"&&E.status===
"failed"&&/^4\d\d /.test(E.error??"")&&(E=await r(P,u.phoneNumberId)),await t.recordOutbound({to:u.from,kind:"reply",reply_to:u.id,wa_message_id:E.id,status:E.status,error:E.error})}await t.finishEvent(u.id,p,null)}catch(b){throw await t.finishEvent(u.id,p,String(b.message).slice(0,300)),b}}return{messages:d.length,statuses:g.length}}var ye=["Medicine information","Bills & receipts","Warranty","Offers","Recipes","Learning","Family","Travel","Work","Home","Other"];var ct=/https?:\/\/[^\s<>"'`]+/gi;function Ce(e){let t=[];for(let r of e.match(ct)??[]){let n=r.replace(/[).,!?;:*_~]+$/,"");if(n.length<=2e3&&!t.includes(n)&&t.push(n),t.length===10)break}return t}function st(e){if(!e)return null;let t="";try{t=new URL(e).hostname.replace(/^www\.|^m\./,"").toLowerCase()}catch{return null}let r=[[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)(youtube\.com|youtu\.be)$/,
"YouTube"],[/(^|\.)(facebook\.com|fb\.watch)$/,"Facebook"],[/(^|\.)(wa\.me|whatsapp\.com)$/,"WhatsApp"],[/(^|\.)(x\.com|twitter\.com)$/,"X"],[/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/,"Google Maps"],[/(^|\.)sharechat\.com$/,"ShareChat"],[/(^|\.)linkedin\.com$/,"LinkedIn"],[/(^|\.)amazon\.(in|com)$/,"Amazon"],[/(^|\.)flipkart\.com$/,"Flipkart"]];for(let[n,i]of r)if(n.test(t))return i;return t.
slice(0,40)||null}function ut(e,t){let r=Ce(e),n=e.replace(ct," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim();if(r.length){let i=n.split(`
`)[0].trim().slice(0,200),a=n.length>i.length?n.slice(0,2e3):null;return r.map(d=>({kind:"link",url:d,title:i||st(d),note:a?`WhatsApp: ${a}`.slice(0,2e3):"WhatsApp",source:st(d)}))}return t&&n?[{kind:"note",url:null,title:null,note:n.slice(0,2e3),source:"WhatsApp"}]:[]}var yn=e=>ye.map((t,r)=>`${r+1} – ${t}`).join(`
`)+M(e,`
(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)`,`
(No reply keeps it in Other.)`),je=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"];function bn(e){let t=e.trim(),r=t.toLowerCase(),n=/^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(t);if(n)return{t:"link",code:n[1]};let i=/^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(t);if(i&&/\d/.test(i[1]+i[2])&&
/[a-z]/i.test(i[1]+i[2]))return{t:"join",code:(i[1]+i[2]).toUpperCase()};if(/^(unlink|అన్\u200Cలింక్)$/i.test(r))return{t:"unlink"};if(/^(yes|y|ok|confirm|అవును|సరే)$/i.test(r))return{t:"yes"};if(/^(no|n|cancel|వద్దు|రద్దు)$/i.test(r))return{t:"no"};if(/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(r))return{t:"shop"};if(/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.
test(r))return{t:"help"};if(/^\d{1,2}$/.test(t))return{t:"pick",n:Number(t)};let a=/^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(t);if(a)return{t:"note",text:a[1].trim()};let d=/^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(t);return d?{t:"order",items:$n(d[1])}:{t:"other"}}function $n(e){let t=[];for(let r of e.
split(/[,;\n]+/)){let n=r.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,"").trim();if(!n)continue;let i=1,a=/^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(n),d=/^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(n);if(a&&(a[2]??a[3]??a[4])?(n=a[1].trim(),i=Number(a[2]??a[3]??a[4])):d&&(i=Number(d[1]),
n=d[2].trim()),!(!n||n.length>120||i<1||i>1e3)&&(t.push({name:n,qty:i}),t.length===20))break}return t}var M=(e,t,r)=>e==="te"?t:r;function Me(e,t){return M(e,`ఇది యాప్\u200Cలో మాత్రమే చేయవచ్చు: ${t}`,`This is done in the app only: ${t}`)}function Ne(e,t){return M(e,`ఫోటోలు, పత్రాలు యాప్\u200Cలో చేర్చండి: ${t}\
/my-records?task=records`,`Please add photos and documents in the app: ${t}/my-records?task=records`)}function kn(e,t){return M(e,`ముందు మీ వాట్సాప్\u200Cను యాప్\u200Cతో లింక్ చేయండి: ${t}/whatsapp-link తెరిచి, చూపిన కోడ్\u200Cను LINK 123456 లా ఇక్కడ పంపండి.`,`First link this What\
sApp to your account: open ${t}/whatsapp-link and send the code shown there here, like LINK 123456.`)}function De(e,t){return`${t?M(e,`నమస్తే ${t}.`,`Hi ${t}.`):M(e,"నమస్తే.","Hi.")}
`+M(e,`• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Rx Vault → Saved లో సేవ్
• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి`,`• Forward any link or message here – saved to Rx Vault → Saved
• UNLINK – remove this number's link`)}async function dt(e,t,r,n){let i=r.replace(/\/$/,""),a=e.media?{t:"other"}:bn(e.text);if(a.t==="link"){let m=await n.claimLink(e.from,a.code);if(m==="linked"){let u=await n.whoami(e.from);return M(t,`లింక్ అయింది ✅
`,`Linked ✅
`)+De(t,u.first_name)}return m==="too_many"?M(t,"చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.","Too many wrong tries. Get a new code in the app after an hour."):M(t,"కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.",
"That code is wrong or expired. Get a new code in the app.")}if(a.t==="join"){let m=await n.shopByCode(a.code);return m?M(t,`${m} లో చేరడానికి ఈ లింక్ నొక్కి సైన్ ఇన్ చేయండి:
${i}/join/${a.code}`,`To join ${m}, tap this link and sign in:
${i}/join/${a.code}`):M(t,"ఈ షాప్ కోడ్ కనబడలేదు. షాప్\u200Cను సరైన కోడ్ అడగండి.","That shop code was not found. Ask the shop for the right code.")}let d=await n.whoami(e.from);if(!d.linked)return a.t==="order"?Me(t,i):e.media?Ne(t,i):a.t==="shop"||a.t==="unlink"||a.t==="yes"||a.t==="note"||a.t==="other"&&(e.forwarded||Ce(e.text).
length)?kn(t,i):void 0;if(a.t==="unlink")return await n.unlink(e.from),M(t,"ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే యాప్\u200Cలో లింక్ చేయండి.","This number is no longer linked. You can link it again from the app.");if(!e.media&&(a.t==="note"||a.t==="other"&&(Ce(e.text).length>0||e.forwarded))){let m=a.
t==="note"?ut(a.text,!0):ut(e.text,!!e.forwarded);if(!m.length)return De(t,d.first_name);let u;try{u=await n.saveItems(e.from,m)}catch(h){if(String(h.message).includes("saved_limit"))return M(t,`మీ వాల్ట్\u200Cలో 10 000 అంశాలు ఉన్నాయి. పాతవి తీసివేయండి: ${i}/vault/saved`,`Your Vault has 10 000 saved items. Remove old ones: ${i}\
/vault/saved`);throw h}let p=`${i}/vault/saved`;if(!u.ids.length)return M(t,`ఇది ఇప్పటికే మీ Rx Vault లో ఉంది: ${p}`,`Already in your Rx Vault: ${p}`);await n.setPending(e.from,{action:"item_category",ids:u.ids});let b=m.find(h=>h.kind==="note")?M(t,"నోట్","Note"):(m[0].title??m[0].url??"").slice(0,80),$=u.ids.length===1?M(t,`Rx Vault లో సేవ్ అయింది ✅ ${b}`,
`Saved to Rx Vault ✅ ${b}`):M(t,`${u.ids.length} లింకులు Rx Vault లో సేవ్ అయ్యాయి ✅`,`${u.ids.length} links saved to Rx Vault ✅`),l=u.duplicates?M(t,` (${u.duplicates} ఇప్పటికే ఉన్నాయి)`,` (${u.duplicates} already there)`):"";return`${$}${l}
${M(t,"విభాగం? సంఖ్య పంపండి:","Category? Reply a number:")}
${yn(t)}
${p}`}if(e.media)return Ne(t,i);let g=await n.getPending(e.from);if(a.t==="no")return g?(await n.clearPending(e.from),M(t,"రద్దు చేశాం.","Cancelled.")):M(t,"రద్దు చేయడానికి ఏమీ లేదు.","Nothing to cancel.");if(a.t==="pick"&&g?.action==="save_media")return await n.clearPending(e.from),Ne(t,i);if(a.t==="pick"&&g?.action==="item_category"){
let m=ye[a.n-1];return m?(await n.setItemCategory(e.from,g.ids,m),await n.clearPending(e.from),M(t,`విభాగం: ${m} ✅ ${i}/vault/saved`,`Category: ${m} ✅ ${i}/vault/saved`)):M(t,`1 నుండి ${ye.length} వరకు సంఖ్య పంపండి.`,`Reply a number from 1 to ${ye.length}.`)}if(a.t==="pick"&&g?.action==="pick_shop"||a.t==="yes"&&g?.action==="order")return await n.
clearPending(e.from),Me(t,i);if(a.t==="yes")return M(t,"నిర్ధారించడానికి ఏమీ లేదు.","Nothing waiting for YES.");if(a.t==="order")return Me(t,i);if(a.t==="shop")return M(t,`మీ షాపులు యాప్\u200Cలో: ${i}/my-shops`,`Your shops are in the app: ${i}/my-shops`);if(a.t!=="pick"&&(a.t==="help"||a.t==="other"))return De(t,d.first_name)}var L=(e,t,r)=>e==="te"?t:r,re=(e,t)=>t==="te"?e.te:e.en,ae=(e,t,r)=>t==="a"?r==="te"?e.a_te:e.a_en:r==="te"?e.b_te:e.b_en,Sn=e=>e==="a"?"b":"a";function vn(e){return/^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(e.trim())}var lt=e=>/^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(e),xn=e=>/^(busy|not free|బిజీ)$/i.test(e),Pn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.
test(e);function On(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>40||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}function An(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}var gt=e=>`+${e}`;function pt(e,t,r){let n=L(e,"🤝 ఫింగర్\u200Cటిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు",
"🤝 Fingertip Seva – work, services, rent, transport, supplies"),i=t?`
${L(e,"మీ కోడ్","Your code")}: ${t.code}${t.free_today?L(e," · 🟢 ఈరోజు ఫ్రీ"," · 🟢 free today"):""}`:"",a=[L(e,"1 – 🔎 ఎవరినైనా వెతకండి","1 – 🔎 Find someone"),L(e,"2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)","2 – ➕ List me (I offer / I need)")];
t&&a.push(L(e,`3 – 🟢 ఈరోజు ఫ్రీ ${t.free_today?"ఆపు":"చేయి"}`,`3 – 🟢 Free today ${t.free_today?"off":"on"}`),L(e,"4 – 👤 నా జాబితాలు","4 – 👤 My listings")),a.push(L(e,"0 – ప్రధాన మెనూ","0 – Main menu"));let d=r?"":`
${L(e,"(వాట్సాప్\u200Cలో చేరడం త్వరలో.)","(Joining on WhatsApp opens soon.)")}`;return`${n}${i}
${a.join(`
`)}${d}`}function be(e,t,r){return`${r==="find"?L(e,"ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:","What are you looking for? Reply a number:"):L(e,"దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:","Where do you want to be listed? Reply a number:")}
${t.map((i,a)=>`${a+1} – ${i.icon} ${re(i,e)}`).join(`
`)}
${L(e,"0 – ప్రధాన మెనూ","0 – Main menu")}`}function mt(e,t){return`${t.icon} ${re(t,e)} – ${L(e,"మీరు ఎవరు?","Which are you?")}
1 – ${ae(t,"a",e)}
2 – ${ae(t,"b",e)}`}function He(e,t,r){let n=r==="list"?`
${L(e,"లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).","Or type a name if it is not in the list (e.g. Wedding cook).")}`:"";return`${t.icon} ${re(t,e)} – ${L(e,"సంఖ్య పంపండి:","reply a number:")}
${t.items.map((i,a)=>`${a+1} – ${i.icon} ${re(i,e)}`).join(`
`)}${n}`}var ft=e=>L(e,"1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ","1 – Find again · 2 – List me · 0 – Menu");function Tn(e,t,r,n,i,a){let d=`${r.icon} ${re(r,e)} – ${ae(t,n,e)}`;if(!i.length)return`${d}
${L(e,"ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్\u200Cకు SEVA పంపమని చెప్పండి.","Nobody yet. Tell people you know to send SEVA to this number.")}
${ft(e)}`;let g=i.map((u,p)=>`${p+1}. ${u.free_today?"🟢 ":""}${u.name}${u.area?` · ${u.area}`:""} · ${u.code}${u.phone?`
   📞 ${u.phone}`:""}`),m=i.some(u=>u.free_today)?`
${L(e,"🟢 = ఈరోజు ఫ్రీ","🟢 = free today")}`:"";return`${d}
${g.join(`
`)}${m}
${L(e,"అందరినీ చూడండి","See everyone")}: ${a}/seva
${ft(e)}`}async function ht(e,t,r,n){if(e.media)return;let i=e.text.trim(),a=r.replace(/\/$/,""),{seva:d,other:g}=await n.state(e.from),m=async()=>(await n.setState(e.from,{step:"home"}),pt(t,n.ready?await n.me(e.from):null,n.ready)),u=()=>L(t,`వాట్సాప్\u200Cలో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${a}/seva`,`Joining on W\
hatsApp opens soon. For now join here: ${a}/seva`);if(vn(i)||i==="8"&&!d&&!g)return m();if(n.ready&&(lt(i)||xn(i)))return b(lt(i));if(!d)return;if(Pn(i)||e.forwarded||/https?:\/\//i.test(i)){await n.clearState(e.from);return}let p=/^\d{1,2}$/.test(i)?Number(i):null;async function b(l){if(!await n.me(e.from))return L(t,"ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.",
"Join first: send SEVA and choose 2.");try{await n.freeToday(e.from,l)}catch(y){if(String(y.message).includes("no_listing"))return L(t,"ముందు ఒక జాబితాలో చేరండి (2).","List yourself for something first (2).");throw y}return await n.setState(e.from,{step:"home"}),l?L(t,"🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.",
"🟢 You show as free today until midnight. People searching see you first."):L(t,"సరే, ఈరోజు ఫ్రీ ఆపాం.","OK, free today is off.")}async function $(){return n.ready?await n.me(e.from)?(await n.setState(e.from,{step:"kind",mode:"list"}),be(t,await n.catalog(),"list")):(await n.setState(e.from,{step:"name"}),L(t,`చేరడం ఉచితం ✅
మీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).
మీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.`,`Joining is free ✅
Send your name (everyone will see it).
People who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.`)):u()}switch(d.step){case"home":{if(p===null){await n.clearState(e.from);return}if(p===1)return await n.setState(e.from,{step:"kind",mode:"find"}),be(t,await n.catalog(),"find");if(p===2)return $();if(p===3&&n.ready){let l=await n.me(e.from);if(l)return b(!l.free_today)}if(p===4&&n.ready){let l=await n.
me(e.from);if(l){let h=await n.myListings(e.from),y=await n.catalog();if(!h.length)return L(t,`మీ కోడ్ ${l.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`,`Your code ${l.code}. You are not listed anywhere yet. Send 2.`);let w=_=>{let P=y.find(R=>R.id===_.kind),E=P?.items.find(R=>R.id===_.item);return P?`${E?.icon??P.icon} ${E?re(E,t):_.item} \
– ${ae(P,_.side,t)}`:_.item};return await n.setState(e.from,{step:"mine",tags:h.map(_=>`${_.kind}:${_.item}:${_.side}`)}),`👤 ${l.name}${l.area?` · ${l.area}`:""} · ${l.code}
${h.map((_,P)=>`${P+1}. ${w(_)}`).join(`
`)}
${L(t,"తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to remove that listing. 0 – Menu")}`}}return m()}case"kind":{let l=await n.catalog(),h=p?l[p-1]:void 0;return h?(await n.setState(e.from,{step:"side",mode:d.mode,kind:h.id}),mt(t,h)):be(t,l,d.mode)}case"side":{let l=(await n.catalog()).find(y=>y.id===d.kind);if(!l)return m();
if(p!==1&&p!==2)return mt(t,l);let h=p===1?"a":"b";return await n.setState(e.from,{step:"item",mode:d.mode,kind:l.id,side:h}),He(t,l,d.mode)}case"item":{let l=(await n.catalog()).find(_=>_.id===d.kind);if(!l)return m();let h=p?l.items[p-1]:void 0;if(d.mode==="find"){if(!h)return He(t,l,"find");let _=Sn(d.side);return await n.setState(e.from,{step:"home"}),Tn(t,l,h,_,await n.people(l.id,h.id,_),a)}
let y=h?`${h.icon} ${re(h,t)}`:"";try{if(h)await n.list(e.from,l.id,h.id,d.side,!0);else{if(p!==null||i.length<2)return He(t,l,"list");await n.addItem(e.from,l.id,i,d.side),y=`✍\uFE0F ${i.replace(/\s+/g," ").slice(0,40)}`}}catch(_){let P=String(_.message);if(P.includes("not_allowed"))return L(t,"ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.",
"That can't be listed on Seva (no medicines here). Send another name.");if(P.includes("bad_label"))return L(t,"పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.","The name must be 2 to 40 letters.");if(P.includes("too_many"))return await n.setState(e.from,{step:"home"}),L(t,"మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.",
"You have the most listings allowed. Send 4 and remove old ones.");throw _}await n.setState(e.from,{step:"home"});let w=await n.me(e.from);return L(t,`✅ చేర్చాం: ${y} – ${ae(l,d.side,t)}
మీ కోడ్ ${w?.code??""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.
1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,`✅ Listed: ${y} – ${ae(l,d.side,t)}
Your code ${w?.code??""}. People who search see your WhatsApp number.
1 – Find · 2 – List more · 3 – Free today · 0 – Menu`)}case"name":{let l=On(i);return l?(await n.setState(e.from,{step:"area",name:l}),L(t,`ధన్యవాదాలు ${l} 🙏
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`,`Thanks ${l} 🙏
Send your area / village (e.g. Kothirampur).`)):L(t,"పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a name of 2 to 40 letters. 0 to stop.")}case"area":{let l=An(i);if(!l)return L(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).","Send your area name (2 to 60 letters).");let h;try{h=
await n.join(e.from,d.name,l)}catch(y){if(String(y.message).includes("busy"))return L(t,"ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.","Many people are joining right now. Send it again in a minute.");throw y}return await n.setState(e.from,{step:"kind",mode:"list"}),L(t,`🎉 మీ సే\
వ కోడ్: ${h}
ఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.
`,`🎉 Your Seva code: ${h}
Now list what you offer or need.
`)+be(t,await n.catalog(),"list")}case"mine":{let l=p?d.tags[p-1]:void 0;if(!l)return L(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a number to remove, or 0.");let[h,y,w]=l.split(":");return await n.list(e.from,h,y,w,!1),await n.setState(e.from,{step:"home"}),L(t,`తీసివేశాం ✅
`,`Removed ✅
`)+pt(t,await n.me(e.from),n.ready)}}}var x=(e,t,r)=>e==="te"?t:r,A=(e,t)=>({en:e,te:t}),me=[{kind:"sarees",icon:"🥻",name:A("Sarees","చీరలు"),sections:[A("Silk","పట్టు"),A("Cotton","కాటన్"),A("Bridal","పెళ్లి"),A("Party wear","పార్టీ వేర్"),A("Kids","పిల్లలు")],welcome:A("Pick a section to see our sarees.","చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.")},
{kind:"kirana",icon:"🛒",name:A("Kirana","కిరాణా"),sections:[A("Rice & atta","బియ్యం, పిండి"),A("Oil","నూనె"),A("Pulses","పప్పులు"),A("Snacks","స్నాక్స్"),A("Household","ఇంటి సామాన్లు")],welcome:A("Daily needs at fair prices.","రోజువారీ సామాన్లు, సరైన ధరలు.")},
{kind:"furniture",icon:"🪑",name:A("Furniture","ఫర్నిచర్"),sections:[A("Beds","మంచాలు"),A("Sofas","సోఫాలు"),A("Tables","టేబుళ్లు"),A("Chairs","కుర్చీలు"),A("Cupboards","బీరువాలు")],welcome:A("Furniture for every home.","ప్రతి ఇంటికి ఫర్నిచర్.")},{kind:"hotel",icon:"🏨",
name:A("Hotel","హోటల్"),sections:[A("Rooms","గదులు"),A("Menu","మెనూ")],welcome:A("Rooms and food, book in one tap.","గదులు, భోజనం — ఒక్క తాకుతో.")},{kind:"tailor",icon:"✂\uFE0F",name:A("Tailor","టైలర్"),sections:[A("Blouses","బ్లౌజులు"),A("Dresses","డ్రెస్\u200Cలు"),A("Alterations","ఆల్టరేషన\
్లు")],welcome:A("Stitching with care.","జాగ్రత్తగా కుట్టు.")},{kind:"matching",icon:"🧵",name:A("Matching centre","మ్యాచింగ్ సెంటర్"),sections:[A("Blouse pieces","బ్లౌజ్ పీసులు"),A("Falls","ఫాల్స్"),A("Linings","లైనింగ్స్"),A("Sarees","చీరలు"),A("Laces & borders","\
లేసులు, బార్డర్లు")],welcome:A("Find the perfect match for your saree.","మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.")},{kind:"other",icon:"🏪",name:A("Other shop","ఇతర షాప్"),sections:[A("Products","వస్తువులు"),A("Services","సేవలు")],welcome:A("Welcome to our shop.","మా షాప్\u200C\
కు స్వాగతం.")}],Fe=e=>me.find(t=>t.kind===e)??me[me.length-1],En=/(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i,Ue=e=>En.test(e),Ln=new Set(["MENU","HELLO","HEY","STOP","START","SEVA","JOIN","DEMO","HDEM\
O","HOTEL","SHOP","MYSHOP","SAVE","LINK","ORDER","UNLINK","YES","ENGLISH","TELUGU","HELP","MORE","SUBSCRIBE","UNSUBSCRIBE","NAMASTE","SEARCH","FIND","AMBULANCE","PATIENT","FAMILY","CHEMIST","PHARMACY","DOCTOR","CLINIC","HOSPITAL","BUSINESS","KIRANA","STORE","DISTRIBUTOR","WHOLESALE","FREE","BUSY","CANCEL","BACK","DONE","JOBS","JOB","VAULT","TEST","PAGES"]),pe=e=>e.toUpperCase().replace(/[^A-Z0-9]/g,
"").slice(0,12),ve=e=>/^[A-Z0-9]{3,12}$/.test(e)&&!/^\d+$/.test(e)&&!Ln.has(e),Ke=e=>ve(e.trim().toUpperCase())&&/^[A-Za-z0-9]+$/.test(e.trim());function In(e){let t=pe(e.split(/\s+/).find(n=>pe(n).length>=3&&!/^(SRI|SHRI|THE|NEW)$/i.test(pe(n)))??"");if(ve(t))return t;let r=pe(e);return ve(r)?r:""}var Rn=e=>/^(shop|my ?shop|నా షాప్|షాప్|🛍\uFE0F?)$/i.test(e.trim()),Mn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.
test(e),Nn=e=>/^(m|more|ఇంకా|మరిన్ని)$/i.test(e);function $e(e,t){let r=e.replace(/\s+/g," ").trim();return r.length<2||r.length>t||/^\d+$/.test(r)||/https?:\/\//i.test(r)?null:r}function _t(e){let t=e.replace(/₹\s*/g," ₹").replace(/\s+/g," ").trim(),r=/₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(
t),n=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)],i=r?r[1]??r[2]??"":n.length?n[n.length-1][0]:"",a=t;if(r)a=a.replace(r[0]," ");else if(i){let m=a.lastIndexOf(i);a=a.slice(0,m)+" "+a.slice(m+i.length)}a=a.replace(/\b(rs\.?|rupees?|price)\b/gi," ").replace(/(రూపాయలు|రూపాయి|ధర)/g," ").replace(/₹/g," ").replace(/\s+/g," ").trim().slice(0,80);let d=i.replace(/,/g,""),g=/^\d{1,9}(\.\d{1,2})?$/.
test(d)?Math.round(Number(d)*100):null;return{name:a,price:g}}function wt(e,t){let r=Fe(e),n=t.toLowerCase();return(r.sections.find(a=>new RegExp(`\\b${a.en.toLowerCase().replace(/[^a-z ]/g,"").split(" ")[0]}`).test(n)||t.includes(a.te))??r.sections[0]).en}var Dn=[["colour",A("Colour","రంగు")],["fabric",A("Fabric","బట్ట")],["size",A("Size","సైజు")],["brand",A("Brand","బ్రాం\
డ్")]],yt=A("Made with Fingertip · BharoSearch","Fingertip · భరోసెర్చ్ తో తయారైంది");function St(e,t){let r=e.name_te?.trim();return!r||r===e.name.trim()?r||e.name:t==="te"?`${r} (${e.name})`:`${e.name} (${r})`}function Cn(e,t,r){let n=t.price_paise!=null?` · ${Se(t.price_paise)}${t.unit?.trim()?` / ${t.unit.trim()}`:""}`:"",i=Dn.map(([a,d])=>{let g=String(
t[a]??"").trim();return g?`${r==="te"?d.te:d.en}: ${g}`:""}).filter(Boolean);return t.note?.trim()&&i.push(t.note.trim()),(`${e}. ${St(t,r)}${n}`+(i.length?`
${i.join(" · ")}`:"")).slice(0,1e3)}var Se=e=>e==null?"":"₹"+(e/100).toLocaleString("en-IN",{maximumFractionDigits:2}),jn=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function ke(e){let t=new Date(new Date(e).getTime()+198e5);return`${t.getUTCDate()} ${jn[t.getUTCMonth()]}`}var Hn=864e5;function Un(e,t=Date.now()){return e.filter(r=>r.active&&r.wa_media_expires&&new Date(
r.wa_media_expires).getTime()-t<5*Hn)}function Kn(e,t,r){let n=r?`
${x(e,`⚠\uFE0F ${r} ఫోటోల సమయం అయిపోతోంది — 2 పంపి చూడండి, మళ్ళీ పంపండి.`,`⚠\uFE0F ${r} photo(s) end soon — send 2 to see them, then send them again.`)}`:"",i=t.active?"":`
${x(e,"⛔ మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది.","⛔ Your shop is switched off right now.")}`;return`🛍\uFE0F ${t.name} · ${t.word}${i}${n}
${x(e,`1 – 📥 కస్టమర్ అభ్యర్థనలు
2 – 🧾 నా వస్తువులు
3 – 🔗 నా షాప్ లింక్
➕ కొత్త వస్తువు: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800)
0 – మెనూ`,`1 – 📥 Customer requests
2 – 🧾 My products
3 – 🔗 My shop link
➕ New product: send a photo with name and price (e.g. Pochampally silk 4800)
0 – Menu`)}`}var bt=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`;function $t(e,t,r,n){return x(e,`🔗 కస్టమర్లు ఈ నంబర్\u200Cకు ${t} పంపితే మీ షాప్ చూస్తారు.
ఈ లింక్ పంచండి: ${bt(r,t)}
షాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${n}/shop/${t}`,`🔗 Customers send ${t} to this number to see your shop.
Share this link: ${bt(r,t)}
Shop page (QR poster there): ${n}/shop/${t}`)+`
— ${e==="te"?yt.te:yt.en}`}function kt(e){return`${x(e,"మీ షాప్ రకం? సంఖ్య పంపండి:","What kind of shop? Reply a number:")}
${me.map((t,r)=>`${r+1} – ${t.icon} ${e==="te"?t.name.te:t.name.en}`).join(`
`)}`}function Be(e,t){let r=t?x(e,`1 – ${t} వాడండి
`,`1 – Use ${t}
`):"";return x(e,`కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.
${r}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,`Customers send one word to see your shop.
${r}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`)}var le=e=>x(e,"ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్\u200Cలో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.","This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");async function vt(e,t,r,n){
let i=r.replace(/\/$/,"");if(e.media){if(!/^image\/(jpeg|png)$/.test(e.media.mime))return;let l=await n.me(e.from);if(!l)return;if(!l.active)return x(t,"మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది. వస్తువులు చేర్చలేము.","Your shop is switched off, so products can't be added.");let h=(e.media.caption??"").trim();if(Ue(h))return le(t);
let y=await n.keepPhoto(e.media.id,e.media.mime,e.phoneNumberId);if(y==="too_big")return x(t,"ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The photo is over 5 MB. Send a smaller photo.");if(y==="bad_type")return x(t,"JPG లేదా PNG ఫోటో మాత్రమే.","Only JPG or PNG photos.");if(y==="not_configured")return x(t,"ఫో\
టోలు చేర్చడం త్వరలో. ఇప్పటికి యాప్\u200Cలో చేర్చండి: ","Adding photos on WhatsApp opens soon. For now add them in the app: ")+`${i}/shop/${l.word}`;if(y.check==="medicine")return le(t);let{name:w,price:_}=_t(h);return $e(w,80)?p(l,y.media_id,y.expires,y.check,w,_,wt(l.kind,h)):(await n.setState(e.from,{step:"caption",media_id:y.
media_id,expires:y.expires,check:y.check}),x(t,"ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).","Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800)."))}let a=e.text.trim();if(Rn(a)){let l=await n.me(e.from);return l?u(l):(await n.setState(e.from,{step:"name"}),
x(t,`🛍\uFE0F మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅
మీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.`,`🛍\uFE0F Let's make your free WhatsApp shop ✅
Send your shop name (e.g. Lakshmi Silks). Send 0 to stop.`))}let{shop:d,other:g}=await n.state(e.from);if(!d){if(g||!Ke(a))return;let l=await n.shopByWord(a);return l?b(l):void 0}if(Mn(a)||e.forwarded||/https?:\/\//i.test(a)){await n.clearState(e.from);return}let m=/^\d{1,3}$/.test(a)?Number(a):null;async function u(l){return await n.setState(e.from,{step:"owner"}),Kn(t,l,Un(await n.myProducts(e.from)).
length)}async function p(l,h,y,w,_,P,E){if(Ue(_))return await n.clearState(e.from),le(t);if(w==="unsure")return await n.setState(e.from,{step:"confirm",media_id:h,expires:y,name:_,price:P,section:E}),x(t,`"${_}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?
1 – కాదు, చేర్చండి
2 – అవును, చేర్చవద్దు`,`"${_}" — is this a medicine or health product?
1 – No, add it
2 – Yes, don't add it`);try{await n.addProduct(e.from,E,_,P,h,y)}catch(K){let F=String(K.message);if(await n.clearState(e.from),F.includes("medicine_not_allowed"))return le(t);if(F.includes("too_many_products"))return x(t,"300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.","Your shop has 300 products. Rem\
ove old ones: MYSHOP → 2.");if(F.includes("no_shop"))return x(t,"మీ షాప్ ఆఫ్\u200Cలో ఉంది.","Your shop is switched off.");throw K}await n.setState(e.from,{step:"owner"});let R=Fe(l.kind).sections.find(K=>K.en===E);return x(t,`✅ చేర్చాం: ${_}${P!=null?` ${Se(P)}`:""} (${R?.te??E})
${ke(y)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.
ఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,`✅ Added: ${_}${P!=null?` ${Se(P)}`:""} (${E})
Shown until ${ke(y)} — send it again before then.
Send another photo, or MYSHOP.`)}async function b(l){let h=(await n.sections(l.id)).map(P=>P.section),y=Fe(l.kind),w=`${y.icon} ${St(l,t)}${l.area?` · ${l.area}`:""}${l.about?.trim()?`
${l.about.trim()}`:""}`;if(!h.length)return await n.clearState(e.from),`${w}
${x(t,"ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.","No products yet. Please check again soon.")}`;if(h.length===1)return $(l.id,l.word,h,h[0],0,[],w);await n.setState(e.from,{step:"browse",shop:l.id,word:l.word,sections:h});let _=P=>{let E=y.sections.find(R=>R.en===P);return t==="te"&&E?E.te:P};return`${w}
${t==="te"?y.welcome.te:y.welcome.en}
${x(t,"సంఖ్య పంపండి:","Reply a number:")}
${h.map((P,E)=>`${E+1} – ${_(P)}`).join(`
`)}
${x(t,"0 – మెనూ","0 – Menu")}`}async function $(l,h,y,w,_,P,E){let R=await n.products(l,w,_);if(!R.length)return _?x(t,`ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${h} – విభాగాలు.`,`That's all. Reply the number you want, or ${h} for sections.`):x(t,"ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.","N\
othing in this section right now.");let K=[...P,...R.map(V=>V.id)];await n.setState(e.from,{step:"items",shop:l,word:h,sections:y,section:w,offset:_+R.length,ids:K});let F=E?[{text:E}]:[];return R.forEach((V,ee)=>{let te=Cn(P.length+ee+1,V,t);V.wa_media_id?F.push({image:{id:V.wa_media_id,caption:te}}):V.photo_path?F.push({image:{link:n.photoUrl(V.photo_path),caption:te}}):F.push({text:te})}),F.push(
{text:x(t,`కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${P.length+1}).${R.length===5?`
M – ఇంకా చూడండి`:""}${y.length>1?`
${h} – విభాగాలు`:""}
0 – మెనూ`,`Want one? Reply its number (e.g. ${P.length+1}).${R.length===5?`
M – see more`:""}${y.length>1?`
${h} – sections`:""}
0 – Menu`)}),F}switch(d.step){case"name":{let l=$e(a,60);return l?(await n.setState(e.from,{step:"area",name:l}),x(t,`${l} ✅
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`,`${l} ✅
Send your area / town (e.g. Karimnagar).`)):x(t,"షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a shop name of 2 to 60 letters. 0 to stop.")}case"area":{let l=$e(a,60);return l?(await n.setState(e.from,{step:"kind",name:d.name,area:l}),kt(t)):x(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).",
"Send your area name (2 to 60 letters).")}case"kind":{let l=m?me[m-1]:void 0;if(!l)return kt(t);let h=In(d.name);return await n.setState(e.from,{step:"word",name:d.name,area:d.area,kind:l.kind,suggest:h}),Be(t,h)}case"word":{let l=m===1&&d.suggest?d.suggest:pe(a);if(!ve(l)||m!==null&&m!==1)return Be(t,d.suggest);let h;try{h=await n.create(e.from,d.name,d.area,d.kind,l)}catch(y){let w=String(y.message);
if(w.includes("word_taken"))return x(t,`${l} ఇప్పటికే వేరే షాప్\u200Cది. వేరే పదం టైప్ చేయండి.`,`${l} is already another shop's word. Type another word.`);if(w.includes("word_reserved")||w.includes("bad_word"))return Be(t,"");if(w.includes("already_owner")){let _=await n.me(e.from);if(_)return u(_)}throw y}return await n.setState(e.
from,{step:"owner"}),x(t,`🎉 మీ షాప్ ${h} సిద్ధం!
`,`🎉 Your shop ${h} is ready!
`)+$t(t,h,n.botNumber,i)+`
`+x(t,`➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).
MYSHOP – మీ మెనూ`,`➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).
MYSHOP – your menu`)}case"owner":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(m===1){let h=await n.myRequests(e.from);return h.length?`📥 ${x(t,"కస్టమర్ అభ్యర్థనలు","Customer requests")}
${h.map((y,w)=>{let _=y.customer_wa?`+${y.customer_wa}`:y.phone??x(t,"యాప్ కస్టమర్","app customer");return`${w+1}. ${y.product??"—"} · ${_} · ${ke(y.created_at)}${y.customer_wa?`
   💬 https://wa.me/${y.customer_wa}`:""}`}).join(`
`)}
${x(t,"అన్నీ యాప్\u200Cలో","All in the app")}: ${i}/shop/${l.word}?tab=edit
0 – ${x(t,"మెనూ","Menu")}`:x(t,"ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).","No requests yet. Share your shop link (3).")}if(m===2){let h=(await n.myProducts(e.from)).filter(w=>w.active).slice(0,20);if(!h.length)return x(t,"ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.",
"No products yet. Send a photo with name and price.");await n.setState(e.from,{step:"remove",ids:h.map(w=>w.id)});let y=Date.now();return`🧾 ${x(t,"నా వస్తువులు","My products")}
${h.map((w,_)=>{let P=w.wa_media_expires?new Date(w.wa_media_expires).getTime():null,E=P==null?"":P<=y?x(t," · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి"," · ⛔ photo ended – send again"):` · ${x(t,"వరకు","until")} ${ke(w.wa_media_expires)}`;return`${_+1}. ${w.name}${w.price_paise!=null?` ${Se(w.price_paise)}`:""}${E}`}).join(`
`)}
${x(t,"షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to take it off the shop. 0 – Menu")}`}return m===3?$t(t,l.word,n.botNumber,i):u(l)}case"remove":{let l=m?d.ids[m-1]:void 0;if(!l)return x(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a numbe\
r to remove, or 0.");await n.hide(e.from,l);let h=await n.me(e.from);return x(t,`తీసివేశాం ✅
`,`Taken off ✅
`)+(h?await u(h):"")}case"caption":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(Ue(a))return await n.clearState(e.from),le(t);let{name:h,price:y}=_t(a);return $e(h,80)?p(l,d.media_id,d.expires,d.check,h,y,wt(l.kind,a)):x(t,"పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.","Send the name and \
price (e.g. Pochampally silk 4800). 0 to stop.")}case"confirm":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}return m===2?(await n.setState(e.from,{step:"owner"}),x(t,"సరే, చేర్చలేదు.","OK, not added.")):m!==1?x(t,"1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు","1 – No, add it · 2 – Yes, don't add \
it"):p(l,d.media_id,d.expires,"ok",d.name,d.price,d.section)}case"browse":{let l=m?d.sections[m-1]:void 0;if(l)return $(d.shop,d.word,d.sections,l,0,[]);if(Ke(a)){let h=await n.shopByWord(a);if(h)return b(h)}return x(t,"విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.","Reply a section number, or 0 for the menu.")}case"items":{if(Nn(a))return $(d.shop,d.word,
d.sections,d.section,d.offset,d.ids);let l=/^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(a),h=l?d.ids[Number(l[1])-1]:void 0;if(h){let y;try{y=await n.request(e.from,h)}catch(_){let P=String(_.message);if(P.includes("too_many_requests"))return x(t,"మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.",
"You have many open requests. Please wait for the shop to call.");if(P.includes("not_found"))return x(t,"ఈ వస్తువు ఇప్పుడు లేదు.","This product is no longer available.");throw _}let w=[{text:x(t,`✅ ${y.shop_name} కు పంపాం: ${y.product}
వారు ఈ నంబర్\u200Cకు కాల్ / మెసేజ్ చేస్తారు.
ఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,`✅ Sent to ${y.shop_name}: ${y.product}
They will call or message this number.
Want another? Reply its number. 0 – Menu`)}];return y.owner_wa&&y.owner_wa!==e.from&&w.push({to:y.owner_wa,text:`🛍\uFE0F ${x(t,"కొత్త అభ్యర్థన","New request")} – ${y.product}
${x(t,"కస్టమర్","Customer")}: +${e.from}
💬 https://wa.me/${e.from}
MYSHOP → 1`}),w}if(Ke(a)){let y=await n.shopByWord(a);if(y)return b(y)}return x(t,"కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.","Reply the number you want, M for more, or 0 for the menu.")}}}var se={KOTHIRAMPUR:{te:"కోతిరాంపూర్",en:"Kothirampur",say:["కోతిరాంపూర్","కొత్తిరాంపూర్","కొత్తరాంపూర్","kothirampur","kotirampur"]},ALGUNUR:{te:"అలుగునూరు",en:"Algunur",say:["అలుగునూరు","అలుగునూర్","అల్గునూర్","algunur","alugunur"]},
BUS_STAND:{te:"కరీంనగర్ బస్ స్టాండ్",en:"Karimnagar Bus Stand",say:["బస్ స్టాండ్","బస్టాండ్","బస్సు స్టాండ్","బస్ స్టేషన్","bus stand","busstand","bus station"]},CIVIL_HOSPITAL:{te:"సివిల్ హాస్పిటల్",en:"Civil Hospital",say:["సివిల్ హాస్పిటల్",
"సివిల్ ఆసుపత్రి","ప్రభుత్వ ఆసుపత్రి","పెద్దాసుపత్రి","civil hospital","government hospital","govt hospital"]},KAMAN:{te:"కమాన్",en:"Kaman",say:["కమాన్","కమాను","kaman","kamaan"]},HUSNABAD:{te:"హుస్నాబాద్",en:"Husnabad",say:["హుస్నాబాద్","హుస్న\
ాబాదు","husnabad"]}},Ye=Object.keys(se),Pe=e=>(e||"").normalize("NFC").toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[^\p{L}\p{M}\p{N}]+/gu,"");function Oe(e){let t=Pe(e);if(!t)return null;let r=null;for(let[n,i]of Object.entries(se))for(let a of i.say){let d=t.lastIndexOf(Pe(a));d>=0&&(!r||d>r.pos)&&(r={key:n,pos:d})}return r?.key??null}var Bn=e=>/^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.
test(e.trim()),We=e=>{let t=Pe(e);return t.length<=30&&["రద్దు","క్యాన్సిల్","cancel","raddu"].some(r=>t.startsWith(Pe(r)))},I=(e,t,r)=>e==="te"?t:r,C=(e,t,r,n)=>({...n?{to:n}:{},text:I(e,t,r)}),q=(e,t,r,n)=>({id:e,title:I(t,r,n)}),N={book:"KA_BOOK",my:"KA_MY",cancel:"KA_CANCEL",on:"KA_ON",off:"KA_OFF",retry:"KA_RETRY",more:"KA_MORE"},Fn=/^KA_(ACC|SKIP|ARR|START|DONE):([0-9a-f-]{36})$/i,
U={book:e=>q(N.book,e,"🛺 ఆటో బుక్","🛺 Book auto"),my:e=>q(N.my,e,"📍 నా రైడ్","📍 My ride"),cancel:e=>q(N.cancel,e,"❌ రైడ్ రద్దు","❌ Cancel ride"),on:e=>q(N.on,e,"🟢 ఆన్\u200Cలైన్","🟢 Go online"),off:e=>q(N.off,e,"🔴 ఆఫ్\u200Cలైన్","🔴 Go offline"),retry:e=>q(N.retry,e,"🔁 మళ్ళీ ప్రయత్నించు",
"🔁 Try again"),acc:(e,t)=>q(`KA_ACC:${t}`,e,"✅ అంగీకరించు","✅ Accept"),skip:(e,t)=>q(`KA_SKIP:${t}`,e,"⏭\uFE0F వద్దు","⏭\uFE0F Skip"),arr:(e,t)=>q(`KA_ARR:${t}`,e,"📍 చేరుకున్నాను","📍 Arrived"),start:(e,t)=>q(`KA_START:${t}`,e,"▶\uFE0F రైడ్ ప్రారంభం","▶\uFE0F Start ride"),done:(e,t)=>q(`KA_DONE:${t}`,e,"🏁 రైడ్ ప\
ూర్తి","🏁 Complete ride")},Ve=e=>({text:I(e,`🛺 కరీంనగర్ ఆటో
ఏం కావాలి? ఒక బటన్ నొక్కండి.
(ఇతర సేవల కోసం MORE పంపండి.)`,`🛺 Karimnagar Auto
What do you need? Tap a button.
(Send MORE for other services.)`),buttons:[U.book(e),U.my(e),U.cancel(e)]}),Je=(e,t)=>{let r=t.status==="AVAILABLE"?I(e,"🟢 ఆన్\u200Cలైన్","🟢 online"):t.status==="BUSY"?I(e,"🛺 రైడ్\u200Cలో ఉన్నారు","🛺 on a ride"):I(e,"🔴 ఆఫ్\u200Cలైన్","🔴 offline");return{text:I(e,`🛺 డ్రైవర్ ${t.name??""}
ఇప్పుడు: ${r}`,`🛺 Driver ${t.name??""}
Now: ${r}`),buttons:[U.on(e),U.off(e),U.my(e)]}},Yn=/^(0|hi|hii|hello|hey|menu|more|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking|jobs?|vault|my papers|health jobs|\d+)$/i,Wn=e=>/^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(
e.trim()),xt="https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk",Vn=e=>Bn(e)||/^(book|book auto|ఆటో బుక్)$/i.test(e),Jn=e=>/^(my ride|నా రైడ్)$/i.test(e),qn=e=>/^(online|go online|ఆన్\u200Cలైన్|ఆన్ లైన్)$/i.test(e),Gn=e=>/^(offline|go offline|ఆఫ్\u200Cలైన్|ఆఫ్ లైన్)$/i.test(
e),Pt=e=>{let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||Yn.test(t)||!/\p{L}/u.test(t)||/https?:|www\./i.test(t)?null:t},Ot=e=>e?`+${e}`:"";function qe(e){return{askLocation:!0,text:I(e,`📍 మీ లొకేషన్ షేర్ చేయండి.
క్రింద "Send location" నొక్కండి.
పని చేయకపోతే: 📎 → Location.
(లేదా మీరు ఉన్న చోటు పేరు టైప్ చేయండి లేదా వాయిస్ మెసేజ్ పంపండి — ఏ ఊరి పేరైనా పర్వాలేదు.)`,`📍 Share your location.
Tap "Send location" below.
If that doesn't work: 📎 → Location.
(Or type where you are, or send a voice note — any place name works.)`)}}async function xe(e,t,r){if(!r)return[Ve(e)];if(!r.has_pin&&!r.village)return[qe(e)];let n=await t.search(r.id);if(!n.length){let a=await t.radiusKm();return[{text:I(e,`😔 ఇప్పుడు ${a} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు.`,`😔 No free autos within ${a} km right now.`),buttons:[
U.retry(e),U.my(e)]}]}let i=[{text:I(e,"🔎 దగ్గరలో ఆటో కోసం వెతుకుతున్నాం… (3 నిమిషాల వరకు)","🔎 Finding nearby auto… (up to 3 minutes)"),buttons:[U.cancel(e)]}];for(let a of n)i.push(zn(a,r));return i}function zn(e,t){let r=e.km!=null?`
↔\uFE0F ~${Math.round(e.km*10)/10} km`:"";return{to:e.phone,text:`🛺 కొత్త రైడ్ / New ride
🏘\uFE0F ${t.village??"-"}${r}
ముందు నొక్కినవారికే / First to accept gets it.`,buttons:[{id:`KA_ACC:${t.id}`,title:"✅ Accept"},{id:`KA_SKIP:${t.id}`,title:"⏭\uFE0F Skip"}]}}var Zn=(e,t,r)=>({to:e,contact:{name:t,phone:r}});function ge(e,t){let r=t.status==="AWAITING_LOCATION"?I(e,"వివరాలు కావాలి","waiting for your details"):t.status==="SEARCHING"?I(e,"🔎 ఆటో కోసం వె\
తుకుతున్నాం","🔎 finding an auto"):t.started?I(e,"▶\uFE0F రైడ్ జరుగుతోంది","▶\uFE0F ride started"):t.arrived?I(e,"📍 ఆటో వచ్చింది","📍 auto has arrived"):I(e,"🛺 డ్రైవర్ వస్తున్నారు","🛺 driver coming"),n=t.driver_phone?I(e,`
డ్రైవర్: ${t.driver_name??""}${t.auto_number?` · ${t.auto_number}`:""}${t.started?"":`
💬 డ్రైవర్\u200Cకి చెప్పాలంటే ఇక్కడే టైప్ చేయండి.`}`,`
Driver: ${t.driver_name??""}${t.auto_number?` · ${t.auto_number}`:""}${t.started?"":`
💬 Type here to tell the driver something.`}`):"";return{text:I(e,`📍 మీ రైడ్: ${r}${t.village?`
🏘\uFE0F ${t.village}`:""}${n}`,`📍 Your ride: ${r}${t.village?`
🏘\uFE0F ${t.village}`:""}${n}`),...t.started?{}:{buttons:[U.cancel(e)]}}}function fe(e,t){return t.started?{text:I(e,"▶\uFE0F రైడ్ జరుగుతోంది. దిగగానే నొక్కండి.","▶\uFE0F Ride on. Tap when the passenger gets off."),buttons:[U.done(e,t.id)]}:t.arrived?{text:I(e,"📍 చేరుకున్నారు. ప్రయాణికుడు ఎక్కగానే నొక్కండి.",
"📍 Arrived. Tap when the passenger is in."),buttons:[U.start(e,t.id)]}:{text:I(e,`🛺 ప్రయాణికుడి దగ్గరికి వెళ్ళండి${t.village?` (${t.village})`:""}.`,`🛺 Go to the passenger${t.village?` (${t.village})`:""}.`),buttons:[U.arr(e,t.id),U.start(e,t.id)]}}async function Tt(e,t,r){let n=await r.driver(e);return[n?Je(t,n):Ve(t)]}async function Et(e,t){
let r=await t.myRide(e).catch(()=>null);return!!r&&r.status==="AWAITING_LOCATION"&&!r.village}async function Lt(e,t,r){let n=e.from,i=e.text.trim(),a=Fn.exec(i);if(a)return tr(n,t,r,a[1].toUpperCase(),a[2].toLowerCase());if(i===N.book||Vn(i))return It(n,t,r);if(i===N.my||Jn(i))return Xn(n,t,r);if(i===N.cancel||We(i))return Qn(n,t,r,i===N.cancel);if(i===N.retry)return er(n,t,r);if(i===N.on||qn(i))return At(
n,t,r,!0);if(i===N.off||Gn(i))return At(n,t,r,!1);if(e.kind==="location"&&e.loc){let m=await r.myRide(n);if(m?.status==="AWAITING_LOCATION")return xe(t,r,await r.pickup(m.id,e.loc.lat,e.loc.lng,null));let u=await r.driver(n);return u?(await r.driverLoc(n,e.loc.lat,e.loc.lng),u.status==="OFFLINE"?[{...C(t,"📍 చోటు సేవ్ అయింది. రైడ్\u200Cలు రావాలంటే ఆన్\u200Cలైన్ నొక్కండి.",
"📍 Location saved. Tap Go online to get rides."),buttons:[U.on(t)]}]:[C(t,"🟢 చోటు సేవ్ అయింది. మీరు ఆన్\u200Cలైన్\u200Cలో ఉన్నారు, దగ్గరి రైడ్\u200Cలు ఇక్కడికి వస్తాయి.","🟢 Location saved. You're online; nearby rides will come here.")]):m?[ge(t,m)]:[Ve(t)]}if(e.kind==="audio"&&
e.media){let m=await r.myRide(n);if(m?.status!=="AWAITING_LOCATION")return;let u=await r.hear(e.media.id,e.phoneNumberId);if(u===null)return[C(t,"🏘\uFE0F మీ ఊరి పేరు టైప్ చేయండి.","🏘\uFE0F Please type your village name.")];let p=u?Pt(u):null;return p?[C(t,`🎤 ఊరు: ${p}`,`🎤 Village: ${p}`),...await xe(t,r,await r.pickup(m.id,null,null,p))]:[C(t,"🎤 వ\
ినిపించలేదు. మీ ఊరి పేరు మళ్ళీ చెప్పండి లేదా టైప్ చేయండి.","🎤 Could not hear that. Say or type your village name again.")]}if(!i)return;let d=Wn(i);if(d)return nr(n,t,r,d[2]?.trim()||e.name||null);let g=await r.myRide(n);if(g?.status==="AWAITING_LOCATION"){let m=Pt(i);if(m)return xe(t,r,await r.pickup(
g.id,null,null,m))}if(g?.status==="CONFIRMED"&&!g.started){let m=await r.say(n,i);return m.ok?[C(t,`✅ డ్రైవర్\u200Cకి పంపాం: "${i.slice(0,120)}"`,`✅ Sent to your driver: "${i.slice(0,120)}"`)]:m.reason==="too_many"?[C(t,"చాలా మెసేజ్\u200Cలు పంపారు. డ్రైవర్\u200Cకి కాల్ వచ్చే వరకు వేచి ఉండండి.",
"Too many messages sent. Please wait for your driver.")]:void 0}}async function It(e,t,r){let{ride:n,existing:i}=await r.book(e);return i?[{...ge(t,n),text:I(t,`మీకు ఇప్పటికే ఒక రైడ్ ఉంది (ఒకేసారి ఒకటే).
`,`You already have a ride (one at a time).
`)+ge(t,n).text}]:[qe(t)]}async function Xn(e,t,r){let n=await r.driver(e);if(n?.ride){let a=n.ride;return[{text:I(t,`🛺 మీ రైడ్: 🏘\uFE0F ${a.village??"-"}
📞 ప్రయాణికుడు ${Ot(a.passenger_phone)}`,`🛺 Your ride: 🏘\uFE0F ${a.village??"-"}
📞 Passenger ${Ot(a.passenger_phone)}`)},...a.lat!=null&&a.lng!=null?[{location:{lat:a.lat,lng:a.lng,name:a.village??"Pickup"}}]:[],fe(t,a)]}let i=await r.myRide(e);return i?[ge(t,i)]:n?[C(t,"ఇప్పుడు మీకు రైడ్ లేదు.","You have no ride right now."),Je(t,n)]:[{text:I(t,"మీకు ఇప్పుడు రైడ్ లేదు.","You have no ride right now."),
buttons:[U.book(t)]}]}async function Qn(e,t,r,n){let i=await r.cancel(e);if(!i.ok&&i.reason==="started")return[C(t,"▶\uFE0F రైడ్ ఇప్పటికే ప్రారంభమైంది, ఇప్పుడు రద్దు కుదరదు.","▶\uFE0F The ride has started; it can't be cancelled now.")];if(!i.ok)return n?[{text:I(t,"రద్దు చేయడానికి రైడ్ ఏదీ లేదు.",
"You have no ride to cancel."),buttons:[U.book(t)]}]:void 0;let a=[{text:I(t,"❌ మీ రైడ్ రద్దు చేశాము.","❌ Your ride is cancelled."),buttons:[U.book(t)]}];return i.driver_phone&&a.push({to:i.driver_phone,text:"❌ ప్రయాణికుడు రైడ్ రద్దు చేశారు. మీరు మళ్ళీ ఆన్\u200Cలైన్\u200Cలో ఉన్నారు. / The passenger cancelled. You're online again.",
buttons:[{id:N.off,title:"🔴 Go offline"},{id:N.my,title:"📍 My ride"}]}),a}async function er(e,t,r){let n=await r.myRide(e);if(n)return n.status==="AWAITING_LOCATION"?[qe(t)]:[ge(t,n)];let i=await r.retry(e);return i?xe(t,r,i):It(e,t,r)}async function At(e,t,r,n){let i=await r.driver(e);return i?await r.duty(e,n)==="BUSY"?[C(t,"🛺 మీరు రైడ్\u200Cలో ఉన్నారు. ముందు రైడ్ పూర్తి చేయండి.",
"🛺 You're on a ride. Finish it first."),...i.ride?[fe(t,i.ride)]:[]]:n?[{askLocation:!0,text:I(t,'🟢 మీరు ఆన్\u200Cలైన్! దగ్గరి రైడ్\u200Cల కోసం క్రింద "Send location" నొక్కి మీ చోటు పంపండి.',`🟢 You're online! Tap "Send location" below so nearby rides find you.`)}]:[{text:I(t,"🔴 మీరు ఆఫ్\u200Cలైన్. రై\
డ్\u200Cలు రావు.","🔴 You're offline. No rides will come."),buttons:[U.on(t)]}]:[C(t,"ఈ నంబర్ డ్రైవర్\u200Cగా నమోదు కాలేదు. ఆటో యజమానిని అడగండి.","This number is not registered as a driver. Please ask the Karimnagar Auto team.")]}async function tr(e,t,r,n,i){if(n==="ACC"){let u=await r.accept(e,i);if(!u.
ok||!u.ride)return u.reason==="taken"?[C(t,"🙏 ఈ రైడ్ వేరే డ్రైవర్ తీసుకున్నారు.","🙏 Ride taken by another driver.")]:u.reason==="driver_not_available"?[C(t,"ముందు ఆన్\u200Cలైన్\u200Cలో ఉండాలి, మరియు ఒకేసారి ఒక రైడ్ మాత్రమే.","You must be online, and only\
 one ride at a time.")]:[C(t,"ఈ రైడ్ ఇప్పుడు అందుబాటులో లేదు.","This ride is no longer available.")];let p=u.ride,b=[];b.push({to:p.passenger_phone,text:`✅ ఆటో దొరికింది! / Auto found!
👤 ${p.driver_name??""}${p.auto_number?`
🛺 ${p.auto_number}`:""}
🛺 డ్రైవర్ వస్తున్నారు. / Driver coming.
💬 డ్రైవర్\u200Cకి చెప్పాలంటే ఇక్కడే టైప్ చేయండి. / Type here to message the driver.`,buttons:[{id:N.my,title:"📍 My ride"},{id:N.cancel,title:"❌ Cancel ride"}]}),b.push(C(t,`✅ రైడ్ మీదే! 🏘\uFE0F ${p.village??"-"}`,`✅ The ride is yours! 🏘\uFE0F ${p.village??"-"}`)),p.lat!=null&&p.lng!=null&&b.push({location:{
lat:p.lat,lng:p.lng,name:p.village??"Pickup"}}),b.push(Zn(e,I(t,"ప్రయాణికుడు","Passenger"),p.passenger_phone)),b.push(fe(t,p));for(let $ of u.others??[])$!==e&&b.push({to:$,text:"🙏 రైడ్ వేరే డ్రైవర్ తీసుకున్నారు. / Ride taken."});return b}if(n==="SKIP")return await r.skip(e,i),[C(t,"⏭\uFE0F సరే, వదిలేశాం.",
"⏭\uFE0F Skipped.")];let a=n==="ARR"?"arrived":n==="START"?"start":"done",d=await r.step(e,i,a);if(!d.ok||!d.ride)return d.reason==="started"?[C(t,"▶\uFE0F రైడ్ ఇప్పటికే ప్రారంభమైంది.","▶\uFE0F The ride has already started.")]:d.reason==="not_started"?[C(t,"ముందు రైడ్ ప్రారంభం నొక్కండి.","Tap Start ride \
first.")]:[C(t,"ఈ రైడ్ ఇప్పుడు మీది కాదు (రద్దయి ఉండవచ్చు).","This ride is not yours now (it may have been cancelled).")];let g=d.ride;if(a==="arrived")return[{to:g.passenger_phone,text:"📍 మీ ఆటో వచ్చింది! / Your auto has arrived!"},fe(t,g)];if(a==="start")return[{to:g.passenger_phone,text:"▶\uFE0F రైడ్ ప్ర\
ారంభమైంది. సురక్షిత ప్రయాణం! / Ride started. Have a safe ride!"},fe(t,g)];let m=await r.driver(e);return[{to:g.passenger_phone,text:"🏁 రైడ్ పూర్తయింది. ధన్యవాదాలు! / Ride completed. Thank you!",buttons:[{id:N.book,title:"🛺 Book auto"}]},C(t,"🏁 రైడ్ పూర్తి. మీరు మళ్ళీ ఆన్\u200Cలైన్\u200Cలో ఉన్నారు.",
"🏁 Ride complete. You're back online."),...m?[Je(t,m)]:[]]}async function nr(e,t,r,n){let i=await r.register(e,n);if(!i.ok)return[C(t,"ఈ నంబర్\u200Cతో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).","This number can't be registered (an Indian mobile number is needed).")];let a=e.replace(/^91/,"");return[C(t,`✅ ${i.new?"నమో\
దు అయింది":"మీ కోడ్"}! Fingertip ఆటో యాప్ (ఐచ్ఛికం):
1. యాప్: ${xt}
2. "🧍 ప్రయాణికుడు"
3. ఫోన్: *${a}* · కోడ్: *${i.code}*
(వాట్సాప్\u200Cలోనే బుక్ చేయవచ్చు: AUTO పంపండి.)`,`✅ ${i.new?"Registered":"Your code"}! Fingertip Auto app (optional):
1. App: ${xt}
2. Choose "🧍 Passenger"
3. Phone: *${a}* · Code: *${i.code}*
(You can book right here: send AUTO.)`)]}function Rt(e,t){return`🛺 ${e||"డ్రైవర్ / Driver"}: ${t}`.slice(0,1e3)}function Mt(e){let t=e.phone;switch(e.event){case"CONFIRMED":{let r=e.ride_code.split("").join(" ");return[{to:t,text:["✅ ఆటో దొరికింది! / Auto found!",`👤 ${e.driver_name_te||e.driver_name||""}`,e.auto_number?`🛺 ${e.auto_number}`:"","🛺 డ్\
రైవర్ వస్తున్నారు. / Driver coming.","",`🔐 PIN: *${r}* (ఆటో ఎక్కినప్పుడు చెప్పండి / tell the driver when you get in)`,"","💬 డ్రైవర్\u200Cకి చెప్పాలంటే ఇక్కడే టైప్ చేయండి. / Type here to message the driver."].filter(Boolean).join(`
`),buttons:[{id:N.my,title:"📍 My ride"},{id:N.cancel,title:"❌ Cancel ride"}]}]}case"ARRIVED":return[{to:t,text:"📍 మీ ఆటో వచ్చింది! / Your auto has arrived!"}];case"STARTED":return[{to:t,text:"▶\uFE0F రైడ్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Ride started. Have a safe ride!"}];case"COMPLETED":return[{to:t,text:"\
🏁 రైడ్ పూర్తయింది. ధన్యవాదాలు! / Ride completed. Thank you!",buttons:[{id:N.book,title:"🛺 Book auto"}]}];case"NO_AUTO":return[{to:t,text:"😔 3 నిమిషాల్లో ఏ ఆటో అంగీకరించలేదు. / No auto accepted in 3 minutes.",buttons:[{id:N.retry,title:"🔁 Try again"},{id:N.cancel,title:"❌ Cancel ride"}]}];case"\
CANCELLED":return[{to:t,text:"❌ మీ రైడ్ రద్దయింది. / Your ride was cancelled.",buttons:[{id:N.book,title:"🛺 Book auto"}]}]}return[]}var z=(e,t,r)=>e==="te"?t:r,Z=(e,t,r)=>[{text:z(e,t,r)}],ue=330*6e4,rr=e=>/^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(e.trim()),ir=e=>/^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(e.trim()),or=e=>/^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.
test(e.trim()),ar=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(e.trim());function ie(e,t,r,n){let i=new Date(e+ue),a=Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()+t,r,n)-ue;return new Date(a).toISOString()}function sr(e,t){let r=e.toLowerCase(),n=/(\d{1,2})(?:[:.](\d{2}))?/.exec(r.replace(/\d{1,2}\/\d{1,2}/,""));if(!n)return null;let i=Number(n[1]),a=Number(n[2]??
0);if(i>23||a>59)return null;let d=/pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(r),g=/am|ఉదయం|పొద్దున|morning/.test(r);d&&i<12&&(i+=12),g&&i===12&&(i=0);let m=/(\d{1,2})\/(\d{1,2})/.exec(r);if(m){let p=new Date(t+ue),b=Date.UTC(p.getUTCFullYear(),Number(m[2])-1,Number(m[1])),$=Date.UTC(p.getUTCFullYear(),p.getUTCMonth(),
p.getUTCDate()),l=Math.round((b-$)/864e5);return l>=0&&l<=7?ie(t,l,i,a):null}if(/రేపు|tomorrow/.test(r))return ie(t,1,i,a);let u=ie(t,0,i,a);return Date.parse(u)>t+5*6e4?u:ie(t,1,i,a)}function ur(e){let t=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e??"");return t?new Date(Date.UTC(+t[1],+t[2]-1,+t[3],+t[4],+t[5])-ue).toISOString():null}function oe(e,t,r){let n=new Date(Date.parse(t)+ue),
i=new Date(r+ue),a=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()))/864e5),d=n.getUTCHours(),g=String(n.getUTCMinutes()).padStart(2,"0"),m=(d+11)%12+1,u=a===0?"ఈ రోజు":a===1?"రేపు":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,p=a===0?"Today":a===1?"Tomorrow":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,b=d<
12?"ఉదయం":d<16?"మధ్యాహ్నం":d<19?"సాయంత్రం":"రాత్రి";return z(e,`${u} ${b} ${m}:${g}`,`${p} ${m}:${g} ${d<12?"am":"pm"}`)}var Ge=[[6,0],[7,0],[8,0],[9,0],[18,0]],he=(e,t)=>{let r=t?se[t]:null;return r?z(e,r.te,r.en):"—"},Ae=()=>Ye.map((e,t)=>`${t+1} – ${se[e].te} · ${se[e].en}`).join(`
`),cr=e=>(/^[1-9]$/.test(e)?Ye[Number(e)-1]??null:null)??Oe(e),Nt=e=>e.at?e.destination_name?!e.pickup_place&&e.pickup_lat==null?"from":"confirm":"to":"when";function X(e,t,r,n=""){let i=n?`${n}
`:"",a=t.for_whom?z(e,` (${t.for_whom} కోసం)`,` (for ${t.for_whom})`):"";switch(Nt(t)){case"when":return[{text:i+z(e,`🕒 ఆటో ఎప్పుడు కావాలి${a}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):
${Ge.map(([d],g)=>`${g+1} – ${oe("te",ie(r,1,d,0),r)}`).join(`
`)}
ఆపడానికి "రద్దు".`,`🕒 When do you need the auto${a}? Reply a number or type a time (e.g. tomorrow 7:30):
${Ge.map(([d],g)=>`${g+1} – ${oe("en",ie(r,1,d,0),r)}`).join(`
`)}
Send CANCEL to stop.`)}];case"to":return[{text:i+z(e,`🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:
${Ae()}`,`🛺 Where to? Reply a number:
${Ae()}`)}];case"from":return[{askLocation:!0,text:i+z(e,`📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:
${Ae()}
లేదా "Send location" నొక్కండి.`,`📍 Where should the auto pick up? Reply a number:
${Ae()}
Or tap "Send location".`)}];case"confirm":{let d=t.pickup_place?he(e,t.pickup_place):z(e,"మీరు పంపిన లొకేషన్","your shared location");return[{text:i+z(e,`✅ సరిచూడండి${a}:
🕒 ${oe("te",t.at,r)}
📍 ${d} → ${he("te",t.destination_name)}
1 – బుక్ చేయండి · 2 – రద్దు`,`✅ Please check${a}:
🕒 ${oe("en",t.at,r)}
📍 ${d} → ${he("en",t.destination_name)}
1 – Book it · 2 – Cancel`)}]}}}async function Dt(e,t,r){let n=e.from,i=e.text.trim(),a=r.now();if(ir(i)){let u=await r.list(n);if(!u.length)return Z(t,"మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.","You have no booked autos. Send LATER to book one.");let p=u.map((b,$)=>`${$+1}. \
🕒 ${oe(t,b.at,a)} · ${b.pickup_place?he(t,b.pickup_place):"📍"} → ${he(t,b.destination_name)}${b.for_whom?` · ${b.for_whom}`:""}`);return Z(t,`📅 మీ బుకింగ్స్:
${p.join(`
`)}
అన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`,`📅 Your bookings:
${p.join(`
`)}
To cancel them all, send CANCEL BOOKING.`)}if(or(i)){let u=await r.cancel(n);return Z(t,u?"❌ మీ ముందు బుకింగ్ రద్దు చేశాం.":"రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.",u?"❌ Your booking is cancelled.":"You have no booking to cancel.")}let d=rr(i)||!!e.later,g=await r.draft(n);if(!g&&!d)return;if(d){
let u=e.later??{},p={},b=ur(u.when);b&&(p.at=b);let $=u.to?Oe(u.to):null;$&&(p.destination=$);let l=u.from?Oe(u.from):null;l&&(p.pickup_place=l),u.for&&(p.for_whom=u.for);try{g=await r.set(n,p)}catch{delete p.at,g=await r.set(n,p)}return X(t,g,a)}if(g=g,We(i))return await r.drop(n),Z(t,"❌ ముందు బుకింగ్ ఆపాం.","❌ Booking stopped.");if(ar(i)){await r.drop(n);return}
let m=Nt(g);if(e.kind==="location"&&e.loc&&m==="from")return X(t,await r.set(n,{pickup_lat:e.loc.lat,pickup_lng:e.loc.lng}),a);if(m==="when"){let u=/^[1-5]$/.test(i)?Ge[Number(i)-1]:null,p=u?ie(a,1,u[0],u[1]):sr(i,a);if(!p)return X(t,g,a);try{return X(t,await r.set(n,{at:p}),a)}catch{return X(t,g,a,z(t,"⚠\uFE0F సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.",
"⚠\uFE0F The time must be at least 5 minutes ahead and within 7 days."))}}if(m==="to"||m==="from"){let u=cr(i);return u?X(t,await r.set(n,m==="to"?{destination:u}:{pickup_place:u}),a):X(t,g,a)}if(i==="2")return await r.drop(n),Z(t,"❌ సరే, బుక్ చేయలేదు.","❌ OK, not booked.");if(i==="1"||/^(yes|ok|అవును|సరే)$/i.test(i)){try{g=await r.confirm(n)}catch(u){
let p=String(u.message);if(p.includes("too_many"))return Z(t,'మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. "నా బుకింగ్స్" పంపి చూడండి.',"You already have 3 bookings. Send MY BOOKINGS to see them.");if(p.includes("bad_time"))return await r.drop(n),Z(t,"⚠\uFE0F ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోండి\
.","⚠\uFE0F That time has passed. Send LATER again and pick a new time.");throw u}return Z(t,`✅ బుక్ అయింది: ${oe("te",g.at,a)}${g.for_whom?` (${g.for_whom} కోసం)`:""}.
ఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.
చూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,`✅ Booked for ${oe("en",g.at,a)}${g.for_whom?` (for ${g.for_whom})`:""}.
At that time we alert nearby autos. The driver's name, phone and PIN come here.
Send MY BOOKINGS to see it · CANCEL BOOKING to cancel.`)}return X(t,g,a)}var dr="https://karimnagar-auto.lovable.app",lr=[[/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i,"driver"],[/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i,"traveler"],[/^(patient|pa|రోగి)$/i,"patient"]],Ct=(e,t,r)=>e==="te"?t:r;function pr(e){let t=e.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);if(!t)return null;
let r=lr.find(([n])=>n.test(t[2]));return r?{role:r[1],name:t[3].trim()}:null}async function jt(e,t,r){if(e.kind!=="text")return;let n=pr(e.text||"");if(!n)return;let i=(n.name||e.name||"").replace(/\s+/g," ").slice(0,40),a=i.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),d=n.role==="driver"?"DRIVER":n.role==="patient"?"PATIENT":"AUTO";if(i.length<2||a.length<2)return[{text:Ct(t,`మీ పేరు ఇంగ్లీ\
ష్ అక్షరాలలో పంపండి, ఇలా:
JOIN ${d} Raju`,`Please send your name in English letters, like:
JOIN ${d} Raju`)}];let g=await r.join(e.from,n.role,i,a),m=`${dr}/${n.role==="driver"?"d":""}#k=${g.key}`,u=n.role==="driver"?"డ్రైవర్":n.role==="patient"?"రోగి":"ప్రయాణికుడు",p=n.role==="driver"?"Driver":n.role==="patient"?"Patient":"Traveler",b="━━━━━━━━━━━━━━";return[...r.admins.filter(l=>l!==e.from).map(l=>({to:l,text:`📖 \
*Karimnagar Auto – new member*
${b}
📤 Sender: Rx Fingertip bot
📥 Receiver: ${i} · +${e.from}
👤 Role: ${p}
🔑 Code: *${g.code}*
🔓 Sign-in: WhatsApp link (sent to member only)
🧾 Needs: internet, location on
${b}`})),{text:Ct(t,`📖 *కరీంనగర్ ఆటో*
${b}
📤 పంపినవారు: Rx Fingertip బాట్
📥 అందుకునేవారు: ${i}
👤 పాత్ర: ${u}
🔑 కోడ్: *${g.code}*
📱 వాట్సాప్: +${e.from}
🔓 సైన్ ఇన్: అవసరం లేదు – లింక్ నొక్కండి
🔗 లింక్: ${m}
🧾 కావాల్సినవి: ఫోన్ ఇంటర్నెట్, లొకేషన్ ఆన్
${b}
⚠\uFE0F ఈ లింక్ మీ ఫోన్ కోసం మాత్రమే, ఎవరికీ పంపకండి.`,`📖 *Karimnagar Auto*
${b}
📤 From: Rx Fingertip bot
📥 To: ${i}
👤 Role: ${p}
🔑 Code: *${g.code}*
📱 WhatsApp: +${e.from}
🔓 Sign-in: not needed – just tap the link
🔗 Link: ${m}
🧾 Needs: internet, location on
${b}
⚠\uFE0F This link is for your phone only – don't forward it.`)}]}var Q=(e,t,r)=>e==="te"?t:r,mr=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i,fr=/^(vault|వాల్ట్|my vault)$/i,gr=e=>/^[A-Za-z0-9]{3,12}$/.test(e.trim())&&!/^\d+$/.test(e.trim()),Ht=(e,t)=>t==="te"&&e.name_te||e.name;function Ut(e,t,r){let n=`${r.replace(/\/$/,"")}/p/${e.word}`;return[`💼 *${Ht(e,t)}\
*${e.area?` · ${e.area}`:""}`,Q(t,`తెరిచిన ఉద్యోగాలు: ${e.open_posts}`,`Open jobs: ${e.open_posts}`),"",Q(t,`🙋 ఉద్యోగం కావాలి: ${n}?tab=me&side=b`,`🙋 I want a job: ${n}?tab=me&side=b`),Q(t,`🏢 ఉద్యోగం ఇస్తాను: ${n}?tab=me&side=a`,`🏢 I am hiring: ${n}?tab=me&side=a`),"",Q(t,"🔐 చేరగానే మీకు ఉచిత *Finge\
rtip Vault* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.","🔐 Joining also gives you a free *Fingertip Vault* — your resume, certificates and papers in one place."),Q(t,"ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.",
"Forward this message to friends.")].join(`
`)}function hr(e,t,r){if(e.length===0)return Q(t,"ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.","No jobs pages yet. Coming soon.");if(e.length===1)return Ut(e[0],t,r);let n=e.map(i=>`• *${i.word}* — ${Ht(i,t)}${i.area?` · ${i.area}`:""} (${i.open_posts})`);return[Q(t,"💼 ఉద్యోగ పేజీలు — పదం పంపండి:",
"💼 Jobs pages — send the word:"),...n].join(`
`)}function _r(e,t){let r=`${t.replace(/\/$/,"")}/vault`;return Q(e,`🔐 *Fingertip Vault* — మీ పత్రాలు, బిల్లులు, లింకులు, రెజ్యూమ్ ఒకే చోట, మీకు మాత్రమే.
ఉచితం. ఈమెయిల్\u200Cతో లాగిన్ అవ్వండి:
${r}
ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,`🔐 *Fingertip Vault* — your papers, bills, links and resume in one place, private to you.
Free. Sign in with your email:
${r}
Forward this message to friends.`)}async function Kt(e,t,r,n){if(e.kind!=="text")return;let i=(e.text||"").trim();if(mr.test(i))return hr(await n.pages(),t,r);if(fr.test(i))return _r(t,r);if(!gr(i))return;let a=await n.page(i.toUpperCase());return a?Ut(a,t,r):void 0}var Ze=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],H=(e,t,r)=>e==="te"?t:r,wr=/(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i,
yr=/(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i,br=/(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i,
Bt=e=>!!e&&wr.test(e)&&!(yr.test(e)&&!br.test(e)),$r=/^(my papers|my files|papers|files|vault papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i,kr=/^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i,Ft=/^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i,
Yt=/^(2|no|n|cancel|వద్దు|రద్దు)$/i,Vt=/^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;function Sr(e){return!e.media||e.kind!=="image"&&e.kind!=="document"?null:{id:e.media.id,mime:e.media.mime,name:e.media.filename,caption:e.media.caption?.trim()||null}}function ze(e,t){let r=new Date(t+198e5),n=`${r.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][r.getUTCMonth()]} ${r.getUTCFullYear()}`;return(e.caption??e.name??"").replace(/\s+/g," ").trim().
slice(0,100)||`${e.mime==="application/pdf"?"PDF":"Photo"} · ${n}`}function vr(e){let t=e.replace(/\s+/g," ").trim();if(!t||t.length>40||Vt.test(t)||/^\d+$/.test(t)||/https?:\/\/|www\./i.test(t))return null;let r=t.split(" ");return r.length>3||r.some(n=>n.length<2||n.length>30||!/^[\p{L}\p{M}\p{N}.\-]+$/u.test(n))?null:r}function xr(e,t){if(e.mime==="image/jpeg"||e.mime==="image/png")return{image:{
link:t,caption:e.title}};let r=e.mime==="application/pdf"?"pdf":e.mime.split("/")[1]??"file",n=e.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().slice(0,60)||"paper";return{document:{link:t,filename:n.toLowerCase().endsWith(`.${r}`)?n:`${n}.${r}`,caption:e.title}}}var Pr=e=>H(e,"🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్\u200Cలో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ \
పదం లేకుండా మళ్ళీ పంపండి.","🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");function Jt(e,t,r){let n=t.map((i,a)=>`${a+1}. ${i.mime==="application/pdf"?"📄":"🖼\uFE0F"} ${i.title}`);return[r,...n,H(e,"కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.",
"Reply a number and the file comes right here.")].join(`
`)}async function qt(e,t,r,n){let i=await n.link(e,t.id);return i?[xr(t,i)]:H(r,"ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.","That paper was not found. Send MY PAPERS.")}async function Wt(e,t,r,n){let i=e.from,a=await r.account(i,e.name??null),d=Date.now(),g=(await r.papers(i)).filter(w=>d-new Date(w.created_at).getTime()<45e3).length,m=0,u=0,p=0,b=!1;for(let w of n){
let _=await r.save(i,w,ze(w,Date.now()));if(_==="saved")m++;else if(_==="too_big")u++;else if(_==="bad_type")p++;else{b=!0;break}}let $=[];if(u&&$.push(H(t,"⚠\uFE0F ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.","⚠\uFE0F That file is over 10 MB — send a smaller one.")),p&&$.push(H(t,"⚠\uFE0F ఇది ఫోటో/PDF కాదు.","⚠\uFE0F That was\
 not a photo or PDF.")),b&&$.push(H(t,"⚠\uFE0F Vault నిండింది (500 పత్రాలు).","⚠\uFE0F Your Vault is full (500 papers).")),!m)return $.join(`
`)||null;let l=Date.now();if(g>0&&!a.created&&!$.length){let w=g+m;return w%5===0?H(t,`✅ ${w} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${w} papers saved.`):null}let h=n[0],y=!!(h.caption||h.name);return a.created&&$.unshift(H(t,"🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్\u200Cవర్డ్ అవసరం లేదు.",
"🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account, no password needed.")),$.push(n.length===1?H(t,`✅ సేవ్ అయింది: ${ze(h,l)}`,`✅ Saved: ${ze(h,l)}`):H(t,`✅ ${m} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${m} papers saved.`)),$.push(y||n.length>1?H(t,"తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. త\
ప్పు ఫైల్ అయితే UNDO.","To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO."):H(t,"చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
"Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO.")),$.join(`
`)}async function Gt(e,t,r){let n=e.from,i=Sr(e);if(i){if(!Ze.includes(i.mime))return H(t,"ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.","Only photos (JPG, PNG) and PDFs can be saved.");if(Bt(i.caption)||Bt(i.name))return Pr(t);let{vault:g,other:m}=await r.state(n);if(m)return;let u=g?.step==="hold"?[...g.files.filter(p=>p.id!==i.id),i]:[i];return g&&
await r.clear(n),Wt(e,t,r,u)}if(e.kind!=="text")return;let a=e.text.trim();if($r.test(a)){let{other:g}=await r.state(n);g&&await r.clear(n);let m=await r.papers(n);return m.length?(await r.setPick(n,m),Jt(t,m,H(t,"📁 మీ పత్రాలు (తాజా 10):","📁 Your papers (latest 10):"))):(await r.clear(n),H(t,"📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ\
్ చేయండి.","📁 No papers in your Vault yet. Send or forward a photo or PDF here."))}if(kr.test(a)){let g=(await r.papers(n))[0];return g&&await r.remove(n,g.id)?(await r.clear(n),H(t,`🗑\uFE0F తీసేశాం: ${g.title}`,`🗑\uFE0F Removed: ${g.title}`)):H(t,"గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి యాప్\u200Cలోని Vault లో తీసేయవచ్చు.",
"Nothing saved here in the last hour to remove. Older papers can be removed in the Vault in the app.")}let{vault:d}=await r.state(n);if(d){if(Vt.test(a)&&!Ft.test(a)&&!Yt.test(a)||e.forwarded||/https?:\/\//i.test(a)){await r.clear(n);return}if(d.step==="pick"){let g=/^\d{1,2}$/.test(a)?Number(a):0,m=g?d.ids[g-1]:void 0;if(!m){await r.clear(n);return}let u=d.items?.find(p=>p.id===m)??(await r.papers(
n)).find(p=>p.id===m);return u?qt(n,u,t,r):H(t,"ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.","That paper was not found. Send MY PAPERS again.")}if(Yt.test(a))return await r.clear(n),H(t,"సరే, సేవ్ చేయలేదు.","OK, nothing saved.");if(!Ft.test(a)){await r.clear(n);return}return await r.clear(n),Wt(e,t,r,d.files)}}async function zt(e,t,r){
if(e.kind!=="text"||e.media||e.forwarded)return;let n=vr(e.text);if(!n)return;let{other:i}=await r.state(e.from);if(i)return;let a=await r.find(e.from,n);if(a.length)return a.length===1?qt(e.from,a[0],t,r):(await r.setPick(e.from,a),Jt(t,a,H(t,`📁 "${n.join(" ")}" ఉన్న పత్రాలు:`,`📁 Papers with "${n.join(" ")}":`)))}var j=(e,t,r)=>e==="te"?t:r,Or=/^(health\s*jobs?|hospital\s*jobs?|resume|హెల్త్ జాబ్స్|ఆసుపత్రి ఉద్యోగం|ఆసుపత్రి ఉద్యోగాలు|రెజ్యూమ్)$/i,Ar=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,Xe=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],Tr=/(ward|aaya|ayah|housekeep|security|attendant|cleaner|helper|sweeper|catering|cook|వార్డ్|ఆయా|సెక్యూరిటీ)/i,
Er=/(driver|డ్రైవర్)/i;function Lr(e){return Er.test(e)?"licence":Tr.test(e)?"id":"certificate"}function Zt(e){return j(e,`👩\u200D⚕\uFE0F *BharoSearch Health Jobs*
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
Google AI reads them. Send 0 to stop.`)}var W=e=>e&&e.trim()?e.trim():"—";function Xt(e,t){let r=e.experience_years===null?"—":`${e.experience_years}`;return[j(t,"📋 *మీ వివరాలు*","📋 *Your details*"),`👤 ${W(e.name)}`,`💼 ${W(e.title)}`,`🎓 ${W(e.qualification)}`,j(t,`⏳ అనుభవం: ${r} సం.`,`⏳ Experience: ${r} yrs`),`🏥 ${W(e.past_work)}`,`🛠 ${W(
e.skills)}`,`📍 ${W(e.town)}`,`💰 ${W(e.expected_salary)}`,`🕐 ${W(e.shift)}`,`🗣 ${W(e.languages)}`,"",j(t,`సరైనవేనా?
1 – అవును ✅
2 – మళ్ళీ పంపుతాను ✏\uFE0F`,`Is this correct?
1 – Yes ✅
2 – Send again ✏\uFE0F`)].join(`
`)}function Qt(e,t){let r=Lr(e.title),n=r==="licence"?j(t,"డ్రైవింగ్ లైసెన్స్","driving licence"):r==="id"?j(t,"ఆధార్ లేదా ఏదైనా ID","Aadhaar or any ID"):j(t,"చదువు సర్టిఫికెట్ (కౌన్సిల్ రిజిస్ట్రేషన్ ఉంటే అది కూడా)","qualification certificat\
e (and council registration, if you have one)");return j(t,`🪪 ప్రూఫ్ తప్పనిసరి. మీ ${n} ఫోటో లేదా PDF పంపండి.
ఇది మా వద్ద ప్రైవేట్\u200Cగా ఉంటుంది; ఉద్యోగ ఇచ్చేవారికి మీరు ఒప్పుకున్నాకే.`,`🪪 Proof is a must. Send a photo or PDF of your ${n}.
It stays private with us; employers see it only after you agree.`)}function Ir(e,t,r,n,i){let a=i.replace(/\/$/,"");return["━━━━━━━━━━━━━━",j(n,"📖 *మొదటి పేజీ*","📖 *Opening page*"),j(n,"నుండి: BharoSearch Health Jobs","From: BharoSearch Health Jobs"),j(n,`కు: ${W(e.name)} · ఉద్యోగం కోరేవారు · ${W(e.title)}`,
`To: ${W(e.name)} · Job seeker · ${W(e.title)}`),j(n,`కోడ్: *${t}*`,`Code: *${t}*`),`📱 +${r}`,j(n,"లాగిన్: ఈ వాట్సాప్ నంబర్ (పాస్\u200Cవర్డ్ లేదు)","Sign-in: this WhatsApp number (no password)"),`🔗 ${a}`,j(n,"కావాల్సింది: ✅ వివరాలు · 🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది",
"Needed: ✅ details · 🪪 proof received — ✅ Verified after our check"),"━━━━━━━━━━━━━━",j(n,'యాప్\u200Cలో "వాట్సాప్\u200Cతో లాగిన్" నొక్కితే ఈ వివరాలు అక్కడ వస్తాయి.','Tap "Login with WhatsApp" in the app and these details appear there.')].join(`
`)}var Rr=e=>(e.kind==="image"||e.kind==="document")&&e.media&&Xe.includes(String(e.media.mime).toLowerCase().split(";")[0].trim())?{id:e.media.id,mime:String(e.media.mime).toLowerCase().split(";")[0].trim()}:null;async function Qe(e,t,r){let n=(e.kind==="text"&&e.text||"").trim();if(e.kind==="text"&&/^jobs\s+login\s+[A-Z0-9]{10}$/i.test(n))return j(t,"✅ లాగిన్ అయింది. ఇప్పుడు యాప్\u200Cకి తిరిగి వెళ్ళ\
ండి.","✅ Logged in. Go back to the app now.");if(e.kind==="text"&&Or.test(n)){let g=await r.state(e.from);return g.other&&!g.hj&&await r.clear(e.from).catch(()=>{}),await r.set(e.from,{step:"details"}),Zt(t)}let{hj:i}=await r.state(e.from);if(!i)return;if(e.kind==="text"&&Ar.test(n))return await r.clear(e.from),j(t,"సరే, ఆపాం. మళ్ళీ మొదలు పెట్టడానికి HEALTH JOBS పంపండి.",
"OK, stopped. Send HEALTH JOBS to start again.");let a=Rr(e);if(i.step==="details"){if(!a&&!n)return j(t,"వివరాలు టైప్ చేయండి, వాయిస్ నోట్ లేదా రెజ్యూమ్ ఫోటో / PDF పంపండి.","Type your details, or send a voice note or resume photo / PDF.");let g=await r.read(a?{media:a}:{text:n});return g?g.title.trim()?
(await r.set(e.from,{step:"confirm",p:g}),Xt(g,t)):j(t,"ఏ ఉద్యోగం కావాలి? (ఉదా: స్టాఫ్ నర్స్, ఫార్మసిస్ట్, OT అసిస్టెంట్) — ఉద్యోగం పేరుతో మళ్ళీ వివరాలు పంపండి.","Which job do you want? (e.g. staff nurse, pharmacist, OT assistant) — send \
your details again with the job."):j(t,"😔 చదవలేకపోయాం. స్పష్టమైన ఫోటో పంపండి లేదా టైప్ చేయండి.","😔 Could not read that. Send a clearer photo, or type it.")}if(i.step==="confirm")return n==="1"?(await r.set(e.from,{step:"proof",p:i.p}),Qt(i.p,t)):n==="2"?(await r.set(e.from,{step:"details"}),Zt(t)):a||n&&n.
length>15?(await r.set(e.from,{step:"details"}),Qe(e,t,r)):Xt(i.p,t);if(!a)return Qt(i.p,t);let d=await r.finish(e.from,i.p,a);return d==="too_big"?j(t,"ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The file is over 10 MB. Send a smaller photo."):d==="bad_type"?j(t,"ఫోటో (JPG/PNG) లేదా PDF మాత్రమే.","Only a p\
hoto (JPG/PNG) or PDF."):(await r.clear(e.from),Ir(i.p,d.code,e.from,t,r.appUrl))}var en=["You read a job seeker's details for a healthcare job board in Karimnagar, Telangana, India.","The input is a resume, a photo of handwritten notes, or words typed or spoken in Telugu, English or a mix.",'Reply with JSON only: {"name":"","title":"","qualification":"","experience_years":null,"past_work":"","ski\
lls":"","town":"","expected_salary":"","shift":"","languages":""}.',"title = the job wanted, in English (e.g. Staff nurse, Pharmacist, OT assistant, Lab technician, Doctor, Ward boy, Ambulance driver).","experience_years = a number or null. past_work = hospitals/places and years, short. expected_salary = as said, e.g. ₹18,000/month.",'Write values in English letters except names and towns, which\
 keep the spelling given. Use only what is in the input; never invent. Unknown = "".',`If the input is not a person's job details at all, reply {"name":"","title":"","not_details":true}.`].join(`
`);function tn(e){if(!e||typeof e!="object")return null;let t=e;if(t.not_details===!0)return null;let r=(a,d=120)=>typeof t[a]=="string"?String(t[a]).replace(/\s+/g," ").trim().slice(0,d):"",n=Number(t.experience_years),i={name:r("name",60),title:r("title",60),qualification:r("qualification"),past_work:r("past_work",300),experience_years:t.experience_years===null||t.experience_years===void 0||t.experience_years===
""||!Number.isFinite(n)||n<0||n>60?null:Math.round(n*10)/10,skills:r("skills",200),town:r("town",60),expected_salary:r("expected_salary",60),shift:r("shift",40),languages:r("languages",80)};return i.name||i.title||i.qualification?i:null}var Mr=/https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i,Nr=/\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i,Dr=/\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i,
Cr=/bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;function nn(e){let t=String(e??"").slice(0,5e3),r=[];return Mr.test(t)&&r.push("link"),Nr.test(t)&&r.push("otp"),Dr.test(t)&&r.push("money"),Cr.test(
t)&&r.push("bank"),r}var rn=e=>e==="flagged"||e==="blocked";var on=1e6,jr=8,Hr="https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";function Ur(e){let t=new Date(e+198e5),r=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][t.getUTCDay()];return["You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",`Now in India: ${`${t.toISOString().slice(0,16).
replace("T"," ")} (${r})`}.`,'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',"Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
"Rules for say:",'- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. "2".','- Wants an auto / ride now: "ఆటో" plus the destination if named, e.g. "బస్ స్టాండ్ ఆటో".','- Only names one of the places (e.g. telling where they are now): just that place name, e.g. "కమాన్".','- Wants an auto for a later time (tomor\
row, evening, at 7 ...): "LATER", and fill when = "YYYY-MM-DDTHH:MM" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. "అమ్మ"). Leave a field "" when not said.','- Cancel / stop this ride or step: "రద్దు".','- Hello / menu\
 / help: "0". English: "ENGLISH". Telugu: "TELUGU". Stop all messages: "STOP".','- Workers, services, house rent, transport, join Seva: "SEVA". Make my shop: "SHOP". My shop: "MYSHOP". Demo shop: "DEMO". Hospital demo: "HDEMO". Hotel: "HOTEL". My bookings: "MY BOOKINGS". Register for the app: "REGISTER".','- Medicines, tablets, prescriptions, medical bills or payments: "order medicine".','- Anythi\
ng else (a name, an area, a product with price, a message for the driver like "నేను కింద ఉన్నాను"): the heard words as they are.','- If nothing clear was said: heard "" and say "".'].join(`
`)}async function Kr(e){let t=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e));return[...new Uint8Array(t)].map(r=>r.toString(16).padStart(2,"0")).join("")}var an=e=>e.length>4?"…"+e.slice(-4):"…";function cn(e,t,r,n){return async(i,a)=>{let d=String(i.to??"");if(n&&await n(d).catch(()=>(t("guard_held_failed"),!1)))return t("reply_held"),{id:null,status:"held",error:null};let g=(e(
"WA_TEST_RECIPIENTS")??"").split(",").map(l=>l.trim()).filter(Boolean),m=e("WHATSAPP_ACCESS_TOKEN"),u=g.includes(d)||e("WA_LIVE_SEND")==="true"&&/^\d{6,15}$/.test(d)&&!!r&&await r(d).catch(()=>!1);if(e("WA_LIVE_SEND")!=="true"||!u)return t("reply_dry_run",{to:an(d)}),{id:null,status:"dry_run",error:null};if(!m||!a)return{id:null,status:"failed",error:"not_configured"};let p=await fetch(`https://gr\
aph.facebook.com/v21.0/${encodeURIComponent(a)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${m}`,"Content-Type":"application/json"},body:JSON.stringify(i)}),b=await p.text();if(!p.ok)return t("reply_failed",{status:p.status}),{id:null,status:"failed",error:`${p.status} ${b.slice(0,200)}`};let $=JSON.parse(b).messages?.[0]?.id??null;return t("reply_accepted",{to:an(d)}),{id:$,status:"a\
ccepted",error:null}}}async function Br(e,t,r){let n=new Set;if(!t.guard)return n;let i=(r("WA_TEST_RECIPIENTS")??"").split(",").map(a=>a.trim()).filter(Boolean);for(let a of we(e).messages){if(i.includes(a.from)||n.has(a.from))continue;let d=await t.guard.check(a.from,nn(`${a.text}
${a.media?.caption??""}`)).catch(()=>(t.log("guard_check_failed"),"ok"));rn(d)&&(n.add(a.from),t.log("guard_held",{status:d}))}return n}async function sn(e,t,r){let n=await t.claim(e);if(n)try{await t.archive(n.payload);let i=r("APP_PUBLIC_URL")||Hr,a=t.ops,d=t.seva,g=t.shops,m=t.autos,u=t.later,p=await Br(n.payload,t,r),b=t.voice&&p.size?w=>p.has(w.from)?Promise.resolve(null):t.voice(w):t.voice,$=b&&
t.hj?async w=>{let _=await b(w);return!_||!_.heard?_:(await t.hj.state(w.from).catch(()=>null))?.hj?.step==="details"?{heard:_.heard,say:_.heard}:_}:b,l=$&&t.autos?async w=>{let _=await $(w);return!_||!_.heard?_:await Et(w.from,t.autos)?{heard:_.heard,say:_.heard}:_}:$,h=t.hj||t.vault||t.jobs||t.kaJoin||a||d||g||m||u||t.guard?async(w,_)=>{if(p.has(w.from))return null;let P=t.hj?await Qe(w,_,t.hj):
void 0;if(P!==void 0)return P;let E=t.kaJoin?await jt(w,_,t.kaJoin):void 0;if(E!==void 0)return E;let R=t.jobs?await Kt(w,_,i,t.jobs):void 0;if(R!==void 0)return R;let K=u?await Dt(w,_,u):void 0;if(K!==void 0)return K;let F=m?await Lt(w,_,m):void 0;if(F!==void 0)return F;let V=g?await vt(w,_,i,g):void 0;if(V!==void 0)return V;let ee=t.vault?await Gt(w,_,t.vault):void 0;if(ee!==void 0)return ee;let te=d?
await ht(w,_,i,d):void 0;if(te!==void 0)return te;let o=t.vault?await zt(w,_,t.vault):void 0;if(o!==void 0)return o;let s=a?await dt(w,_,i,a):void 0;if(s!==void 0)return s;if(!m||w.kind!=="text"&&w.kind!=="interactive"&&w.kind!=="button")return;let c=w.text.trim();if(c==="0"||c===N.more||/^more$/i.test(c))return de("menu",_,i)??void 0;let f=Ie(c);return f==="menu"||f==="unknown"?Tt(w.from,_,m):void 0}:
void 0,y=await at(n.payload,t.store,cn(r,t.log,t.replyOk,t.guard?.held),i,h,l);await t.finish(e),t.log("processed",{id:e,...y})}catch(i){await t.fail(e,n.attempts+1,String(i.message).slice(0,300)),t.log("process_error",{id:e,attempt:n.attempts+1})}}async function Fr(e,t){if(!e.autoNews)return;let r=cn(t,e.log,e.replyOk,e.guard?.held);for(let{news:n,phoneNumberId:i}of await e.autoNews()){if(!/^\d{6,15}$/.
test(n.phone))continue;let a=0;for(let d of Mt(n)){let g=Re(d,n.phone);if(!g)continue;let m=await r(g,i);await e.store.recordOutbound({to:String(g.to),kind:"alert",reply_to:`auto:${n.ride_id}:${n.event}${a?`#${a}`:""}`,wa_message_id:m.id,status:m.status,error:m.error}),e.log("auto_news",{event:n.event,status:m.status}),a++}}if(e.autoMsgs)for(let n of await e.autoMsgs()){if(!/^\d{6,15}$/.test(n.phone))
continue;let i=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:Rt(n.driver_name,n.body),preview_url:!1}},n.phoneNumberId);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`automsg:${crypto.randomUUID()}`,wa_message_id:i.id,status:i.status,error:i.error}),e.log("auto_msg",{status:i.status})}}async function un(e,t,r){r!==void 0&&await sn(r,e,t);for(let n of await e.
pending(5))n!==r&&await sn(n,e,t)}async function dn(e,t,r){let n=new URL(e.url);if(e.method==="GET"){let b=tt(n.searchParams,r("WHATSAPP_VERIFY_TOKEN"));return t.log(b?"challenge_ok":"challenge_rejected",{token_configured:!!r("WHATSAPP_VERIFY_TOKEN")}),b?new Response(b,{status:200,headers:{"content-type":"text/plain"}}):new Response("forbidden",{status:403})}if(e.method!=="POST")return new Response(
"method not allowed",{status:405});let i=e.headers.get("x-auto-notify");if(i!==null)return i.length>=32&&i.length<=200&&!!t.newsKeyOk&&await t.newsKeyOk(i).catch(()=>!1)?(t.background(Fr(t,r)),new Response("ok")):(t.log("auto_news_rejected"),new Response("forbidden",{status:403}));let a=r("WHATSAPP_APP_SECRET");if(!a)return t.log("rejected_no_app_secret"),new Response("not configured",{status:503});
if(Number(e.headers.get("content-length")??"0")>on)return new Response("too large",{status:413});let g=new Uint8Array(await e.arrayBuffer());if(g.length>on)return new Response("too large",{status:413});if(!await rt(g,e.headers.get("x-hub-signature-256"),a))return t.log("rejected_bad_signature"),new Response("bad signature",{status:401});let m;try{m=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).
decode(g)}catch{return t.log("rejected_bad_utf8"),new Response("bad body",{status:400})}let u;try{u=JSON.parse(m)}catch{return t.log("rejected_bad_json"),new Response("bad json",{status:400})}let p;try{p=await t.enqueue(await Kr(m),u)}catch(b){return t.log("enqueue_failed",{err:String(b.message).slice(0,120)}),new Response("retry",{status:500})}return p==="duplicate"?(t.log("duplicate_delivery"),t.
background(un(t,r)),new Response("ok")):(t.log("queued",{id:p.id}),t.background(un(t,r,p.id)),new Response("ok"))}function ln(e,t,r){let n=o=>{if(o.error)throw new Error(String(o.error.message??o.error));return o},i=(o,s={})=>console.log(JSON.stringify({fn:"smooth-responder",event:o,...s})),a={async claimEvent(o,s,c){let f=await e.from("wa_events").insert({wa_message_id:o,from_number:s,kind:c});if(!f.
error)return!0;if(f.error.code!=="23505")throw new Error(f.error.message);let S=n(await e.from("wa_events").select("processed_at, processing_error").eq("wa_message_id",o).single());return!S.data.processed_at||!!S.data.processing_error},async finishEvent(o,s,c){n(await e.from("wa_events").update({intent:s,processed_at:new Date().toISOString(),processing_error:c}).eq("wa_message_id",o))},async getContact(o){
let s=n(await e.from("wa_contacts").select("opted_in, lang").eq("wa_number",o).maybeSingle());return s.data?{opted_in:s.data.opted_in,lang:s.data.lang==="en"?"en":"te"}:null},async upsertContact(o,s){let c=new Date().toISOString();n(await e.from("wa_contacts").upsert({wa_number:o,...s,...s.opted_in===!1?{opted_out_at:c}:{},last_inbound_at:c,updated_at:c}))},async recordOutbound(o){n(await e.from("\
wa_outbound").upsert({to_number:o.to,kind:o.kind,reply_to:o.reply_to,wa_message_id:o.wa_message_id,status:o.status,error:o.error,status_at:new Date().toISOString()},{onConflict:"reply_to"}))},async applyStatus(o){let s=n(await e.from("wa_outbound").select("status").eq("wa_message_id",o.id).maybeSingle());if(!s.data)return;let c=ot(s.data.status,o.status);(c!==s.data.status||o.error)&&n(await e.from(
"wa_outbound").update({status:c,status_at:o.at??new Date().toISOString(),error:o.error}).eq("wa_message_id",o.id))}},d={async whoami(o){let c=(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0];return{linked:!!c?.linked,first_name:c?.first_name??""}},async claimLink(o,s){return n(await e.rpc("wa_claim_link",{p_number:o,p_code:s})).data},async shopByCode(o){return(n(await e.rpc("preview_join_cod\
e",{p_code:o})).data??[])[0]?.shop_name??null},async unlink(o){return!!n(await e.rpc("wa_unlink_number",{p_number:o})).data},async myShops(o){return n(await e.rpc("wa_my_shops",{p_number:o})).data??[]},async submitPreorder(o,s,c,f){n(await e.rpc("wa_submit_preorder",{p_number:o,p_business:s,p_request:c,p_items:f}))},async getPending(o){let s=n(await e.from("wa_pending").select("action, payload, ex\
pires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?null:{action:s.data.action,...s.data.payload}},async setPending(o,s){let{action:c,...f}=s;n(await e.from("wa_pending").upsert({wa_number:o,action:c,payload:f,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearPending(o){n(await e.from("wa_pending").delete().eq("wa_number",o))},
async saveMedia(o,s,c,f){let S=r?.("WHATSAPP_ACCESS_TOKEN");if(!S)return"not_configured";if(!je.includes(c))return"bad_type";let v=n(await e.rpc("wa_whoami",{p_number:o})).data?.[0];if(!v?.linked||!v.user_id)throw new Error("not_linked");let k=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(s)}`,{headers:{Authorization:`Bearer ${S}`}});if(!k.ok)throw new Error(`media_meta_${k.status}`);
let T=await k.json();if(!T.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(T.url))throw new Error("media_url");if((T.file_size??0)>10*1024*1024)return"too_big";let O=String(T.mime_type??c).toLowerCase().split(";")[0].trim();if(!je.includes(O))return"bad_type";let D=await fetch(T.url,{headers:{Authorization:`Bearer ${S}`}});if(!D.ok)throw new Error(`media_get_${D.status}`);
let Y=new Uint8Array(await D.arrayBuffer());if(Y.length>10*1024*1024)return"too_big";let J=crypto.randomUUID(),Te=O==="application/pdf"?"pdf":O.split("/")[1].replace("jpeg","jpg"),G=`${v.user_id}/wa-${J}.${Te}`;n(await e.storage.from("patient-vault").upload(G,Y,{contentType:O,upsert:!1}));let ne=`${f==="prescription"?"Prescription":f==="report"?"Report":"Document"} from WhatsApp ${new Date().toISOString().
slice(0,10)}`;try{n(await e.rpc("wa_add_record",{p_number:o,p_record:J,p_kind:f,p_title:ne,p_path:G}))}catch(Ee){throw await e.storage.from("patient-vault").remove([G]),Ee}return i("vault_saved",{kind:f}),"saved"},newRequestId(){return crypto.randomUUID()},async saveItems(o,s){let f=n(await e.rpc("wa_save_items",{p_number:o,p_items:s})).data??{};return i("saved_items",{saved:f.ids?.length??0,duplicates:f.
duplicates??0}),{ids:f.ids??[],duplicates:f.duplicates??0}},async setItemCategory(o,s,c){return Number(n(await e.rpc("wa_set_saved_category",{p_number:o,p_ids:s,p_category:c})).data??0)}},g=r?.("SEVA_WA_SECRET")??"",m=g.length>=32,u=async o=>{if(!m)throw new Error("seva_not_ready");let s=await crypto.subtle.importKey("raw",new TextEncoder().encode(g),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),c=await crypto.
subtle.sign("HMAC",s,new TextEncoder().encode(`seva-wa:${o}`));return[...new Uint8Array(c)].map(f=>f.toString(16).padStart(2,"0")).join("")},p={ready:m,async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{seva:null,other:!1}:s.data.action==="seva"?{seva:s.data.payload,
other:!1}:{seva:null,other:!0}},async setState(o,s){n(await e.from("wa_pending").upsert({wa_number:o,action:"seva",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","seva"))},async catalog(){return n(await e.rpc("seva_catalog")).data??[]},async me(o){if(!m)return null;let s=(n(await e.rpc("seva\
_wa_me",{p_key:await u(o)})).data??[])[0];return s?{code:s.code,name:s.name,area:s.area??null,free_today:!!s.free_today}:null},async myListings(o){return n(await e.rpc("seva_my_listings",{p_key:await u(o)})).data??[]},async join(o,s,c){let f=n(await e.rpc("seva_wa_join",{p_key:await u(o),p_name:s,p_phone:gt(o),p_area:c}));return i("seva_joined"),String(f.data)},async list(o,s,c,f,S){n(await e.rpc(
"seva_listing_set",{p_key:await u(o),p_kind:s,p_item:c,p_side:f,p_on:S}))},async addItem(o,s,c,f){return String(n(await e.rpc("seva_add_item",{p_key:await u(o),p_kind:s,p_label:c,p_side:f})).data)},async people(o,s,c){return n(await e.rpc("seva_wa_people",{p_kind:o,p_item:s,p_side:c,p_limit:5})).data??[]},async freeToday(o,s){n(await e.rpc("seva_free_today",{p_key:await u(o),p_on:s}))}},b=async(o,s)=>{
let c=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(o)}`,{headers:{Authorization:`Bearer ${s}`}});if(!c.ok)throw new Error(`media_meta_${c.status}`);let f=await c.json();if(!f.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(f.url))throw new Error("media_url");return f},$=async(o,s)=>{let c=r?.("GEMINI_API_KEY")||r?.("GEMMA_API_KEY");if(!c)return"un\
sure";let f="";for(let v=0;v<o.length;v+=32768)f+=String.fromCharCode(...o.subarray(v,v+32768));let S="Look at this product photo from a small shop. Is the product a medicine or pharmaceutical/health product (tablets, capsules, strips, syrup, injection, ointment, medical drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICINE or UNSURE.";for(let v of[r?.("FREE_AI_MODEL"),"gemini\
-3.8-flash","gemini-3.5-flash-lite"].filter((k,T,O)=>!!k&&O.indexOf(k)===T))try{let k=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${v}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":c},signal:AbortSignal.timeout(2e4),body:JSON.stringify({contents:[{role:"user",parts:[{text:S},{inline_data:{mime_type:s,data:btoa(f)}}]}],generationConfig:{
maxOutputTokens:10,temperature:0,thinkingConfig:{thinkingLevel:"minimal"}}})});if(!k.ok){i("photo_check_status",{model:v,status:k.status});continue}let T=await k.json(),O=String((T?.candidates?.[0]?.content?.parts??[]).filter(D=>!D.thought).map(D=>D.text??"").join("")).toUpperCase();return/NOT_MEDICINE|NOT MEDICINE/.test(O)?"ok":/MEDICINE/.test(O)?"medicine":"unsure"}catch{i("photo_check_error",{model:v})}
return"unsure"},l={botNumber:(r?.("BS_BOT_NUMBER")??"917842449808").replace(/\D/g,"")||"917842449808",async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{shop:null,other:!1}:s.data.action==="shop"?{shop:s.data.payload,other:!1}:{shop:null,other:!0}},async setState(o,s){
n(await e.from("wa_pending").upsert({wa_number:o,action:"shop",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","shop"))},async me(o){return(n(await e.rpc("bs_wa_me",{p_number:o})).data??[])[0]??null},async create(o,s,c,f,S){let v=n(await e.rpc("bs_wa_create_shop",{p_number:o,p_name:s,p_area:c,
p_kind:f,p_word:S}));return i("shop_created"),String(v.data)},async keepPhoto(o,s,c){let f=r?.("WHATSAPP_ACCESS_TOKEN");if(!f||!c)return"not_configured";let S=await b(o,f);if((S.file_size??0)>5*1024*1024)return"too_big";let v=String(S.mime_type??s).toLowerCase().split(";")[0].trim();if(v!=="image/jpeg"&&v!=="image/png")return"bad_type";let k=await fetch(S.url,{headers:{Authorization:`Bearer ${f}`}});
if(!k.ok)throw new Error(`media_get_${k.status}`);let T=new Uint8Array(await k.arrayBuffer());if(T.length>5*1024*1024)return"too_big";let O=await $(T,v);if(O==="medicine")return i("shop_photo_refused"),{media_id:"",expires:"",check:O};let D=new FormData;D.append("messaging_product","whatsapp"),D.append("type",v),D.append("file",new Blob([T],{type:v}),v==="image/png"?"product.png":"product.jpg");let Y=await fetch(
`https://graph.facebook.com/v21.0/${encodeURIComponent(c)}/media`,{method:"POST",headers:{Authorization:`Bearer ${f}`},body:D});if(!Y.ok)throw new Error(`media_upload_${Y.status}`);let J=String((await Y.json()).id??"");if(!/^[0-9A-Za-z_-]{1,100}$/.test(J))throw new Error("media_upload_id");return{media_id:J,expires:new Date(Date.now()+29*864e5).toISOString(),check:O}},async addProduct(o,s,c,f,S,v){
let k=n(await e.rpc("bs_wa_add_product",{p_number:o,p_section:s,p_name:c,p_price_paise:f,p_media_id:S,p_expires:v}));return i("shop_product_added"),String(k.data)},async myProducts(o){return n(await e.rpc("bs_wa_my_products",{p_number:o})).data??[]},async hide(o,s){return!!n(await e.rpc("bs_wa_hide_product",{p_number:o,p_product:s})).data},async myRequests(o){return n(await e.rpc("bs_wa_my_request\
s",{p_number:o})).data??[]},async shopByWord(o){return(n(await e.rpc("bs_wa_shop",{p_word:o})).data??[])[0]??null},async sections(o){return(n(await e.rpc("bs_wa_sections",{p_shop:o})).data??[]).map(s=>({section:s.section,items:Number(s.items)}))},async products(o,s,c){return n(await e.rpc("bs_wa_products",{p_shop:o,p_section:s,p_offset:c})).data??[]},async request(o,s){let c=(n(await e.rpc("bs_wa_\
request",{p_customer:o,p_product:s})).data??[])[0];if(!c)throw new Error("not_found");return i("shop_request"),c},photoUrl(o){return`${(r?.("SUPABASE_URL")??"").replace(/\/$/,"")}/storage/v1/object/public/bs-photos/${o.split("/").map(encodeURIComponent).join("/")}`}},h=o=>o&&o.id?{id:String(o.id),status:String(o.status),passenger_phone:String(o.passenger_phone??""),village:o.village??null,has_pin:!!o.
has_pin,lat:o.lat==null?null:Number(o.lat),lng:o.lng==null?null:Number(o.lng),arrived:!!o.arrived,started:!!o.started,driver_phone:o.driver_phone??null,driver_name:o.driver_name??null,auto_number:o.auto_number??null}:null,y={async driver(o){let s=n(await e.rpc("ka_wa_driver_svc",{p_phone:o})).data;return s&&s.id?{id:String(s.id),name:s.name??null,status:String(s.status),has_loc:!!s.has_loc,ride:h(
s.ride)}:null},async duty(o,s){let c=String(n(await e.rpc("ka_wa_duty_svc",{p_phone:o,p_on:s})).data??"");return i("ka_duty",{on:s,st:c}),c},async driverLoc(o,s,c){return n(await e.rpc("ka_wa_driver_loc_svc",{p_phone:o,p_lat:s,p_lng:c})).data===!0},async myRide(o){return h(n(await e.rpc("ka_wa_my_ride_svc",{p_phone:o})).data)},async book(o){let s=n(await e.rpc("ka_wa_book_svc",{p_phone:o})).data??
{},c=h(s.ride);if(!c)throw new Error("auto_book_failed");return i("ka_book",{existing:!!s.existing}),{ride:c,existing:!!s.existing}},async pickup(o,s,c,f){return h(n(await e.rpc("ka_wa_pickup_svc",{p_ride_id:o,p_lat:s,p_lng:c,p_village:f})).data)},async search(o){let s=n(await e.rpc("ka_wa_search_svc",{p_ride_id:o})).data??[];return i("ka_search",{drivers:s.length}),s.filter(c=>!!c.driver_phone).map(
c=>({phone:c.driver_phone,name:c.driver_name,km:c.distance_km==null?null:Number(c.distance_km)}))},async retry(o){return h(n(await e.rpc("ka_wa_retry_svc",{p_phone:o})).data)},async accept(o,s){let c=n(await e.rpc("ka_wa_accept_svc",{p_phone:o,p_ride_id:s})).data??{};return i("ka_accept",{ok:!!c.ok,reason:c.reason??null}),{ok:!!c.ok,reason:c.reason,ride:h(c.ride)??void 0,others:Array.isArray(c.others)?
c.others.map(String):[]}},async skip(o,s){let c=n(await e.rpc("ka_wa_skip_svc",{p_phone:o,p_ride_id:s})).data??{};return{ok:!!c.ok,all_declined:!!c.all_declined}},async step(o,s,c){let f=n(await e.rpc("ka_wa_step_svc",{p_phone:o,p_ride_id:s,p_step:c})).data??{};return i("ka_step",{step:c,ok:!!f.ok,reason:f.reason??null}),{ok:!!f.ok,reason:f.reason,ride:h(f.ride)??void 0}},async cancel(o){let s=n(await e.
rpc("ka_wa_cancel_svc",{p_phone:o})).data??{};return{ok:!!s.ok,reason:s.reason,driver_phone:s.driver_phone??null}},async say(o,s){let c=n(await e.rpc("auto_wa_ride_say_svc",{p_phone:o,p_body:s})).data??{};return i("ka_say",{ok:!!c.ok,reason:c.reason??null}),{ok:!!c.ok,reason:c.reason}},async radiusKm(){let o=n(await e.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());return Math.
round(Number(o.data?.search_radius_m??3e3)/100)/10},async register(o,s){let c=n(await e.rpc("auto_wa_register_svc",{p_phone:o,p_name:s})).data??{};return i("auto_register",{ok:!!c.ok,new:!!c.new}),{ok:!!c.ok,code:c.code,new:!!c.new,reason:c.reason}},async hear(o){let s=r?.("SARVAM_API_KEY"),c=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!c)return null;try{let f=await b(o,c);if((f.file_size??0)>2e5)return"";
let S=await fetch(f.url,{headers:{Authorization:`Bearer ${c}`}});if(!S.ok)return"";let v=new Uint8Array(await S.arrayBuffer());if(v.length>2e5)return"";let k=String(f.mime_type??"audio/ogg").split(";")[0].trim(),T=new FormData;T.append("file",new Blob([v],{type:k}),"voice.ogg"),T.append("model","saaras:v4"),T.append("language_code","te-IN");let O=await fetch("https://api.sarvam.ai/speech-to-text",
{method:"POST",headers:{"api-subscription-key":s},body:T,signal:AbortSignal.timeout(15e3)});return O.ok?String((await O.json()).transcript??"").trim().slice(0,300):(i("auto_voice_status",{status:O.status}),"")}catch{return i("auto_voice_error"),""}}},w=async o=>{let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim(),c=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!c||!o.media)return null;let f=await b(
o.media.id,c);if((f.file_size??0)>1e6)return{heard:"",say:""};let S=await fetch(f.url,{headers:{Authorization:`Bearer ${c}`}});if(!S.ok)return null;let v=new Uint8Array(await S.arrayBuffer());if(v.length>1e6)return{heard:"",say:""};let k="";for(let O=0;O<v.length;O+=32768)k+=String.fromCharCode(...v.subarray(O,O+32768));let T=String(f.mime_type??o.media.mime??"audio/ogg").split(";")[0].trim()||"au\
dio/ogg";for(let O of[r?.("VOICE_AI_MODEL"),"gemini-3-flash-preview","gemini-3.8-flash","gemini-3.5-flash"].filter((D,Y,J)=>!!D&&J.indexOf(D)===Y))try{let D=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${O}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(25e3),body:JSON.stringify({contents:[{role:"use\
r",parts:[{text:Ur(Date.now())},{inline_data:{mime_type:T,data:btoa(k)}}]}],generationConfig:{maxOutputTokens:400,temperature:0,responseMimeType:"application/json"}})});if(!D.ok){i("voice_status",{model:O,status:D.status});continue}let Y=await D.json(),J=String((Y?.candidates?.[0]?.content?.parts??[]).filter(ce=>!ce.thought).map(ce=>ce.text??"").join("")).trim(),Te=JSON.parse(J.replace(/^```(?:json)?|```$/g,
"").trim()),G=(ce,pn)=>String(Te[ce]??"").trim().slice(0,pn),_e=G("heard",500),ne=G("say",500);i("voice_heard",{model:O,heard_chars:_e.length,understood:!!ne,later:ne==="LATER"});let Ee={when:G("when",20),to:G("to",40),from:G("from",40),for:G("for",40)};return ne==="LATER"?{heard:_e,say:ne,later:Ee}:{heard:_e,say:ne}}catch{i("voice_error",{model:O})}return null},_=o=>o&&o.id?{id:String(o.id),for_whom:o.
for_whom??null,destination_name:o.destination_name??null,pickup_place:o.pickup_place??null,pickup_lat:o.pickup_lat==null?null:Number(o.pickup_lat),pickup_lng:o.pickup_lng==null?null:Number(o.pickup_lng),at:o.at??null}:null,P={now:()=>Date.now(),async draft(o){return _(n(await e.rpc("auto_later_get_svc",{p_phone:o})).data)},async set(o,s){let c=_(n(await e.rpc("auto_later_set_svc",{p_phone:o,p_patch:s})).
data);if(!c)throw new Error("later_set_failed");return c},async confirm(o){let s=_(n(await e.rpc("auto_later_confirm_svc",{p_phone:o})).data);if(!s)throw new Error("later_confirm_failed");return i("auto_later_booked"),s},async cancel(o){return Number(n(await e.rpc("auto_later_cancel_svc",{p_phone:o})).data??0)},async drop(o){return Number(n(await e.rpc("auto_later_drop_svc",{p_phone:o})).data??0)},
async list(o){return(n(await e.rpc("auto_later_list_svc",{p_phone:o})).data??[]).map(_).filter(s=>!!s)}},E={async page(o){let s=n(await e.rpc("mx_page",{p_word:o})).data;return s?{word:s.word,name:s.name,name_te:s.name_te,area:s.area,open_posts:Number(s.open_posts)||0}:null},async pages(){return(n(await e.rpc("mx_wa_pages")).data??[]).map(s=>({...s,open_posts:Number(s.open_posts)||0}))}},R=["vault\
_hold","vault_pick"],K=async o=>(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0]?.user_id??null,F={async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{vault:null,other:!1}:R.includes(s.data.action)?{vault:s.data.payload,other:!1}:{vault:null,other:!0}},async setPick(o,s){
let c=s.slice(0,10).map(f=>({id:f.id,title:f.title.slice(0,120),mime:f.mime,created_at:f.created_at}));n(await e.from("wa_pending").upsert({wa_number:o,action:"vault_pick",payload:{step:"pick",ids:c.map(f=>f.id),items:c},expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clear(o){n(await e.from("wa_pending").delete().eq("wa_number",o).in("action",R))},async account(o,s){if(await K(o))return{
created:!1};let c=n(await e.rpc("wa_auto_account_user",{p_number:o})).data??null,f=!1;if(!c){let S=await e.auth.admin.createUser({phone:o,phone_confirm:!0,user_metadata:{source:"whatsapp",...s?{full_name:s}:{}}});if(S.error&&i("wa_account_create_error",{err:String(S.error.message).slice(0,120)}),c=S.data?.user?.id??n(await e.rpc("wa_auto_account_user",{p_number:o})).data??null,!c)throw new Error("\
wa_account_failed");f=!S.error}return n(await e.rpc("wa_auto_link",{p_number:o,p_user:c})),i("wa_account",{created:f}),{created:f}},async save(o,s,c){let f=r?.("WHATSAPP_ACCESS_TOKEN");if(!f)throw new Error("not_configured");let S=await K(o);if(!S)throw new Error("not_linked");let v=await b(s.id,f);if((v.file_size??0)>10*1024*1024)return"too_big";let k=String(v.mime_type??s.mime).toLowerCase().split(
";")[0].trim();if(!Ze.includes(k))return"bad_type";let T=await fetch(v.url,{headers:{Authorization:`Bearer ${f}`}});if(!T.ok)throw new Error(`media_get_${T.status}`);let O=new Uint8Array(await T.arrayBuffer());if(O.length>10*1024*1024)return"too_big";if(O.length<1)return"bad_type";let D=k==="application/pdf"?"pdf":k.split("/")[1].replace("jpeg","jpg"),Y=`${S}/wa-${crypto.randomUUID()}.${D}`;n(await e.
storage.from("customer-vault").upload(Y,O,{contentType:k,upsert:!1}));try{n(await e.rpc("wa_add_document",{p_number:o,p_path:Y,p_mime:k,p_size:O.length,p_title:c}))}catch(J){if(await e.storage.from("customer-vault").remove([Y]),String(J.message).includes("vault_full"))return"limit";throw J}return i("vault_paper_saved",{pdf:k==="application/pdf"}),"saved"},async papers(o){return n(await e.rpc("wa_m\
y_documents",{p_number:o})).data??[]},async find(o,s){return n(await e.rpc("wa_find_documents",{p_number:o,p_words:s})).data??[]},async remove(o,s){let c=n(await e.rpc("wa_delete_document",{p_number:o,p_doc:s})).data;if(!c)return!1;let f=await e.storage.from("customer-vault").remove([c]);return f.error&&i("vault_remove_file_error",{err:String(f.error.message).slice(0,120)}),i("vault_paper_removed"),
!0},async link(o,s){let c=n(await e.rpc("wa_document_path",{p_number:o,p_doc:s})).data;return c?n(await e.storage.from("customer-vault").createSignedUrl(c,600)).data?.signedUrl??null:null}},V=m?{admins:(r?.("WA_ADMIN_NUMBERS")||r?.("WA_TEST_RECIPIENTS")||"").split(",").map(o=>o.trim()).filter(o=>/^\d{6,15}$/.test(o)),async join(o,s,c,f){let S=await crypto.subtle.importKey("raw",new TextEncoder().encode(
g),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),v=await crypto.subtle.sign("HMAC",S,new TextEncoder().encode(`ka-wa:${o}`)),k=[...new Uint8Array(v)].map(O=>O.toString(16).padStart(2,"0")).join(""),T=String(n(await e.rpc("ka_join",{p_key:k,p_role:s,p_name:c,p_letters:f})).data);return i("ka_join",{role:s}),{code:T,key:k}}}:void 0,ee=async(o,s)=>{let c=r?.("WHATSAPP_ACCESS_TOKEN");if(!c)throw new Error(
"not_configured");let f=await b(o,c);if((f.file_size??0)>10*1024*1024)return"too_big";let S=String(f.mime_type??s).toLowerCase().split(";")[0].trim();if(!Xe.includes(S))return"bad_type";let v=await fetch(f.url,{headers:{Authorization:`Bearer ${c}`}});if(!v.ok)throw new Error(`media_get_${v.status}`);let k=new Uint8Array(await v.arrayBuffer());return k.length>10*1024*1024?"too_big":k.length<1?"bad_\
type":{bytes:k,mime:S}};return{hj:{appUrl:r?.("HJ_APP_URL")||"https://karimnagar-health-connect.lovable.app",async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{hj:null,other:!1}:s.data.action==="hj_resume"?{hj:s.data.payload,other:!1}:{hj:null,other:!0}},async set(o,s){
n(await e.from("wa_pending").upsert({wa_number:o,action:"hj_resume",payload:s,expires_at:new Date(Date.now()+60*6e4).toISOString()}))},async clear(o){n(await e.from("wa_pending").delete().eq("wa_number",o))},async read(o){let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim();if(!s)return null;let c=[{text:en}];if("text"in o)c.push({text:`Details:
`+o.text.slice(0,4e3)});else{let f=await ee(o.media.id,o.media.mime);if(typeof f=="string")return null;let S="";for(let v=0;v<f.bytes.length;v+=32768)S+=String.fromCharCode(...f.bytes.subarray(v,v+32768));c.push({inline_data:{mime_type:f.mime,data:btoa(S)}})}for(let f of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((S,v,k)=>!!S&&k.indexOf(S)===v))try{let S=await fetch(`h\
ttps://generativelanguage.googleapis.com/v1beta/models/${f}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(4e4),body:JSON.stringify({contents:[{role:"user",parts:c}],generationConfig:{maxOutputTokens:800,temperature:0,responseMimeType:"application/json"}})});if(!S.ok){i("hj_read_status",{model:f,status:S.status});continue}let v=await S.
json(),k=String((v?.candidates?.[0]?.content?.parts??[]).filter(O=>!O.thought).map(O=>O.text??"").join("")).trim(),T=tn(JSON.parse(k.replace(/^```(?:json)?|```$/g,"").trim()));return i("hj_read",{model:f,ok:!!T}),T}catch{i("hj_read_error",{model:f})}return null},async finish(o,s,c){let f=await ee(c.id,c.mime);if(typeof f=="string")return f;let S=f.mime==="application/pdf"?"pdf":f.mime.split("/")[1].
replace("jpeg","jpg"),v=`${o}/${crypto.randomUUID()}.${S}`;n(await e.storage.from("hj-proofs").upload(v,f.bytes,{contentType:f.mime,upsert:!1}));let T=[...n(await e.from("hj_wa_profiles").select("proof_paths").eq("wa_number",o).maybeSingle()).data?.proof_paths??[],v].slice(-5),O=n(await e.from("hj_wa_profiles").upsert({wa_number:o,profile:s,proof_paths:T,status:"pending",updated_at:new Date().toISOString()},
{onConflict:"wa_number"}).select("code").single());return i("hj_profile_saved",{pdf:f.mime==="application/pdf"}),{code:O.data.code}}},kaJoin:V,jobs:E,vault:F,store:a,ops:d,seva:p,shops:l,autos:y,voice:w,later:P,background:t,log:i,async autoMsgs(){let o=n(await e.rpc("auto_wa_msgs_due_svc")).data??[],s=[];for(let c of o){let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_numb\
er",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({...c,phoneNumberId:f.data?.phone_number_id??null})}return s},async replyOk(o){return n(await e.rpc("wa_reply_ok",{p_number:o})).data===!0},guard:{async check(o,s){return String(n(await e.rpc("wa_guard_check",{p_number:o,p_signals:s})).data??"ok")},async held(o){return n(await e.rpc("wa_guard_held",{p_number:o})).data===
!0}},async newsKeyOk(o){return n(await e.rpc("auto_wa_key_ok",{p_key:o})).data===!0},async autoNews(){let o=n(await e.rpc("auto_wa_due_svc")).data??[],s=[];for(let c of o){let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",c.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:c,phoneNumberId:f.data?.phone_number_id??null})}return s},async enqueue(o,s){
let c=await e.from("whatsapp_webhook_queue").insert({event_key:o,payload:s}).select("id").single();return c.error?.code==="23505"?"duplicate":(n(c),{id:c.data.id})},async claim(o){return n(await e.from("whatsapp_webhook_queue").update({status:"processing"}).eq("id",o).eq("status","pending").lte("available_at",new Date().toISOString()).select("id, payload, attempts").maybeSingle()).data??null},async pending(o){
return(n(await e.from("whatsapp_webhook_queue").select("id").eq("status","pending").lte("available_at",new Date().toISOString()).order("attempts").order("created_at").limit(o)).data??[]).map(c=>c.id)},async finish(o){n(await e.from("whatsapp_webhook_queue").update({status:"completed",processed_at:new Date().toISOString(),last_error:null}).eq("id",o))},async fail(o,s,c){let f=Math.min(3600,30*2**s);
n(await e.from("whatsapp_webhook_queue").update({status:s>=jr?"failed":"pending",attempts:s,last_error:c,available_at:new Date(Date.now()+f*1e3).toISOString()}).eq("id",o))},async archive(o){let{messages:s,statuses:c}=we(o),f=(o?.entry??[]).flatMap(S=>S?.changes??[]).map(S=>S?.value??{});for(let S of f){let v=S?.metadata?.phone_number_id??null;for(let k of S?.messages??[]){if(!s.some(O=>O.id===k?.
id))continue;let T=Number(k.timestamp);n(await e.from("whatsapp_inbox").upsert({wa_message_id:k.id,phone_number_id:v,from_number:k.from,contact_name:S?.contacts?.[0]?.profile?.name??null,msg_type:k.type??null,text_body:k.text?.body??null,media_id:k.image?.id??k.document?.id??k.audio?.id??k.video?.id??null,sent_at:Number.isFinite(T)&&T>0?new Date(T*1e3).toISOString():null,raw:k},{onConflict:"wa_mes\
sage_id",ignoreDuplicates:!0}))}for(let k of S?.statuses??[]){if(!c.some(D=>D.id===k?.id))continue;let T=Number(k.timestamp),O=k.errors?.[0];n(await e.from("whatsapp_status").insert({wa_message_id:k.id,phone_number_id:v,recipient:k.recipient_id??null,status:k.status??null,error_code:O?.code??null,error_title:O?.title??null,error_message:O?.message??null,error_details:O?.error_data?.details??null,status_at:Number.
isFinite(T)&&T>0?new Date(T*1e3).toISOString():null,raw:k}))}}}}}Deno.serve(e=>{let t=i=>Deno.env.get(i),r=Yr(t("SUPABASE_URL"),t("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:!1}});return dn(e,ln(r,i=>{let a=globalThis.EdgeRuntime;a?.waitUntil?a.waitUntil(i):i.catch(()=>{})},t),t)});
