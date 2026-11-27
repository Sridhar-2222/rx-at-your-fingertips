// Built by scripts/bundle-bot.mjs from whatsapp/smooth-responder-v25 — do not edit; change the source and rebuild.
import{createClient as Br}from"npm:@supabase/supabase-js@2";var cn={patient:"patient",chemist:"chemist",distributor:"distributor",doctor:"doctor",hospital:"hospital",business:"business",search:"visitor"};function Je(e,t){if(!t||e.get("hub.mode")!=="subscribe"||!Ge(e.get("hub.verify_token")??"",t))return null;let r=e.get("hub.challenge");return r&&/^[A-Za-z0-9_-]{1,200}$/.test(r)?r:null}function Ge(e,t){if(e.length!==t.length)return!1;let r=0;for(let n=0;n<
e.length;n++)r|=e.charCodeAt(n)^t.charCodeAt(n);return r===0}async function dn(e,t){let r=await crypto.subtle.importKey("raw",new TextEncoder().encode(e),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=typeof t=="string"?new TextEncoder().encode(t):t,i=await crypto.subtle.sign("HMAC",r,n);return[...new Uint8Array(i)].map(o=>o.toString(16).padStart(2,"0")).join("")}async function ze(e,t,r){if(!r||!t)return!1;
let n=/^sha256=([0-9a-fA-F]{64})$/.exec(t.trim())?.[1];if(!n)return!1;let i=await dn(r,e);return Ge(n.toLowerCase(),i)}function fe(e){let t=[],r=[],n=e?.entry;if(!Array.isArray(n))return{messages:t,statuses:r};for(let i of n)for(let o of Array.isArray(i?.changes)?i.changes:[]){let u=o?.value??{},l=typeof u.metadata?.phone_number_id=="string"?u.metadata.phone_number_id:null,m=Array.isArray(u.contacts)?
u.contacts:[];for(let c of Array.isArray(u.messages)?u.messages:[]){if(typeof c?.id!="string"||typeof c.from!="string"||!/^\d{6,15}$/.test(c.from))continue;let g=String(c.type??"unknown"),y=g==="text"?String(c.text?.body??""):g==="interactive"?String(c.interactive?.button_reply?.id??c.interactive?.list_reply?.id??""):g==="button"?String(c.button?.payload??""):"",S=g==="image"?c.image:g==="document"?
c.document:g==="audio"?c.audio:null,d=S&&typeof S.id=="string"&&/^[0-9A-Za-z_-]{1,100}$/.test(S.id)?{id:S.id,mime:String(S.mime_type??"").toLowerCase().split(";")[0].trim(),filename:typeof S.filename=="string"?S.filename.slice(0,120):null,...typeof S.caption=="string"&&S.caption.trim()?{caption:S.caption.slice(0,1e3)}:{}}:void 0,h=c.context?.forwarded===!0||c.context?.frequently_forwarded===!0,w=Number(
c.location?.latitude),_=Number(c.location?.longitude),$=g==="location"&&Number.isFinite(w)&&Number.isFinite(_)&&Math.abs(w)<=90&&Math.abs(_)<=180?{lat:w,lng:_}:void 0,O=m.find(I=>I?.wa_id===c.from)?.profile?.name,L=typeof O=="string"&&O.trim()?O.trim().slice(0,40):void 0;t.push({id:c.id,from:c.from,text:y.slice(0,4e3),kind:g,phoneNumberId:l,...d?{media:d}:{},...h?{forwarded:!0}:{},...$?{loc:$}:{},
...L?{name:L}:{}})}for(let c of Array.isArray(u.statuses)?u.statuses:[]){if(typeof c?.id!="string")continue;let g=Array.isArray(c.errors)?c.errors[0]:null,y=Number(c.timestamp);r.push({id:c.id,status:String(c.status??""),at:Number.isFinite(y)&&y>0?new Date(y*1e3).toISOString():null,error:g?`${g.code??""} ${g.title??""}`.trim():null})}}return{messages:t,statuses:r}}function ln(e){let t=e.trim();if(!t||
t.length>40||/https?:\/\/|www\./i.test(t))return e;let r=t.replace(/^[\s.!?,;:'"“”‘’।…]+/u,"").replace(/[\s.!?,;:'"“”‘’।…🙏]+$/u,"");if(!r)return t.includes("🙏")?"hi":t;let n=r.toLowerCase();return/^(avunu|avnu|aunu|sare|sari|haan|ha|👍)$/.test(n)?"yes":/^(vaddu|vadhu|vaddhu|ledu|nahi|nahin|వద్దు)$/.test(n)?"no":/^(hi+|hai|helo|hello+|namaskaram|namaskar|namasthe|నమస్కారం)$/.
test(n)?"hi":r}function pn(e){let t=e.trim().toLowerCase();if(/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(t))return"stop";if(/^(start|subscribe)$/.test(t))return"start";if(/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(t))return"menu";if(t==="lang_te"||t==="తెలుగు"||t==="telugu")return"lang_te";if(t==="lang_en"||t==="english")return"lang_en";if(t==="1")
return"auto";if(t==="2"||/^(search|find|ambulance|108|వెతకండి)$/.test(t))return"search";if(t==="3")return"seva";if(t==="4")return"papers";if(t==="5"||/^(more|ఇంకా)$/.test(t))return"more";if(/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.test(t))return"patient";if(/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.
test(t))return"chemist";if(/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(t))return"distributor";if(/^(doctor|డాక్టర్)$/.test(t))return"doctor";if(/^(hospital app|hospital staff|ఆసుపత్రి యాప్)$/.test(t))return"hospital";if(/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(t))return"business";if(t==="ho\
tel"||t==="హోటల్")return"hotel";if(/^(demo|డెమో|shop demo)$/.test(t))return"demo";let r=/^d\s*([1-4])$/.exec(t);if(r)return`demo_${r[1]}`;if(/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.test(t))return"hdemo";let n=/^h\s*([1-5])$/.exec(t);return n?`hdemo_${n[1]}`:"unknown"}var Ze="https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site",qe={search:"/directo\
ry",chemist:"/roles/chemist",distributor:"/roles/distributor",patient:"/roles/patient",doctor:"/roles/doctor",hospital:"/roles/hospital",business:"/business-app"},mn={patient:["రోగి / కుటుంబం","Patient / family"],chemist:["మెడికల్ షాప్","Medical shop"],distributor:["డిస్ట్రిబ్యూటర్","Distributor"],doctor:["డాక్టర్ / క్లినిక్",
"Doctor / clinic"],hospital:["ఆసుపత్రి","Hospital"],business:["ఇతర షాప్ / వ్యాపారం","Other shop / business"],search:["ఆసుపత్రి, అంబులెన్స్ వెతకడం","Find hospital / ambulance"]},gn={te:{demo:`🛍\uFE0F లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం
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
Menu: DEMO`}},fn={te:{hdemo:`🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం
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
Menu: HDEMO`}},hn={auto:"AUTO",search:"FIND",seva:"SEVA",papers:"MY PAPERS"},wn=e=>e==="demo"||e.startsWith("demo_")||e==="hdemo"||e.startsWith("hdemo_");function Te(e,t,r){let n=t==="te",i=o=>`${r.replace(/\/$/,"")}${o}`;switch(e){case"stop":return n?"మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి.":"You will not get mo\
re messages. Send START to opt back in.";case"start":case"menu":case"unknown":return n?`Rx Fingertip కు స్వాగతం 🙏
ఒక సంఖ్య పంపండి:
1 – 🛺 ఆటో బుక్ చేయండి
2 – 🏥 ఆసుపత్రి / ల్యాబ్ / అంబులెన్స్ వెతకండి
3 – 🤝 ఫింగర్\u200Cటిప్ సేవ (పని, సేవలు, అద్దె)
4 – 📁 నా పత్రాలు (ఉచిత Vault)
5 – ➕ ఇంకా (షాప్, ఉద్యోగాలు, యాప్)
🚨 ఎమర్జెన్సీ: 108 కి కాల్ చేయండి.
🎤 వాయిస్ మెసేజ్ కూడా పంపవచ్చు.
English కోసం ENGLISH · ఆపడానికి STOP`:`Welcome to Rx Fingertip 🙏
Reply one number:
1 – 🛺 Book an auto
2 – 🏥 Find a hospital / lab / ambulance
3 – 🤝 Fingertip Seva (work, services, rent)
4 – 📁 My papers (free Vault)
5 – ➕ More (shop, jobs, apps)
🚨 Emergency: call 108.
🎤 You can also send a voice note.
Send TELUGU for Telugu · STOP to opt out`;case"more":return n?`➕ ఇంకా:
• LATER – ఆటో ముందుగా బుక్ (ఉదా: రేపు ఉదయం 7)
• SHOP – మీ వ్యాపారానికి ఉచిత వాట్సాప్ షాప్
• JOBS – ఉద్యోగాలు
• HEALTH JOBS – రెజ్యూమ్ పంపండి (ఆసుపత్రి ఉద్యోగాలు)
• 📁 ఫోటో లేదా PDF పంపితే మీ Vault లో దాచుకోవచ్చు
మీ ఉచిత యాప్ – ఒక పదం పంపండి:
PATIENT · CHEMIST · DISTRIBUTOR · DOCTOR · HOSPITAL APP · BUSINESS
0 – మెనూ`:`➕ More:
• LATER – book an auto ahead (e.g. tomorrow 7 am)
• SHOP – a free WhatsApp shop for your business
• JOBS – jobs pages
• HEALTH JOBS – send your resume (hospital jobs)
• 📁 Send a photo or PDF to keep it in your Vault
Your free app – send one word:
PATIENT · CHEMIST · DISTRIBUTOR · DOCTOR · HOSPITAL APP · BUSINESS
0 – Menu`;case"auto":return n?"🛺 ఆటో కోసం AUTO అని పంపండి. మెనూ కోసం 0.":"🛺 For an auto, send AUTO. Send 0 for the menu.";case"seva":return n?"🤝 సేవ కోసం SEVA అని పంపండి. మెనూ కోసం 0.":"🤝 For Seva, send SEVA. Send 0 for the menu.";case"papers":return n?"📁 మీ పత్రాల కోసం MY PAPERS పంపండి. \
మెనూ కోసం 0.":"📁 For your papers, send MY PAPERS. Send 0 for the menu.";case"demo":case"demo_1":case"demo_2":case"demo_3":case"demo_4":return gn[t][e];case"hdemo":case"hdemo_1":case"hdemo_2":case"hdemo_3":case"hdemo_4":case"hdemo_5":return fn[t][e];case"hotel":return(n?"Fingertip Easy Hotel యాప్ తెరవండి: ":"Open Fingertip Easy Hotel: ")+Ze;case"lang_te":return Te(
"menu","te",r);case"lang_en":return Te("menu","en",r);case"search":case"patient":case"chemist":case"distributor":case"doctor":case"hospital":case"business":{let o=mn[e][n?0:1];return n?`✅ ${o}
మీ యాప్ ఇక్కడ తెరవండి (ఉచితం):
${i(qe[e])}${e==="business"?`
🛍\uFE0F వాట్సాప్\u200Cలో ఉచిత షాప్ కోసం SHOP పంపండి.`:""}
మెనూ కోసం 0 పంపండి.`:`✅ ${o}
Open your app here (free):
${i(qe[e])}${e==="business"?`
🛍\uFE0F For a free shop on WhatsApp, send SHOP.`:""}
Send 0 for the menu.`}}}var Ee={dry_run:0,accepted:1,sent:2,delivered:3,read:4,failed:5};function Xe(e,t){return t in Ee&&(Ee[t]??0)>(Ee[e]??0)?t:e}function _n(e,t){let r=t.replace(/\s+/g," ").trim().slice(0,300);return r?e==="te"?`🎤 మీరు చెప్పింది: "${r}"`:`🎤 I heard: "${r}"`:e==="te"?"🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి. మెనూ కోసం 0.":
"🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu."}function yn(e,t){let r=e.to??t;if(!/^\d{6,15}$/.test(r))return null;let n={messaging_product:"whatsapp",to:r};if(e.image){let i=e.image.id&&/^[0-9A-Za-z_-]{1,100}$/.test(e.image.id)?{id:e.image.id}:e.image.link&&/^https:\/\/[^\s]+$/.test(e.image.link)?{link:e.image.link}:null;return i?{...n,type:"image",image:{
...i,...e.image.caption?{caption:e.image.caption.slice(0,1e3)}:{}}}:null}return e.document?/^https:\/\/[^\s]+$/.test(e.document.link)?{...n,type:"document",document:{link:e.document.link,...e.document.filename?{filename:e.document.filename.slice(0,120)}:{},...e.document.caption?{caption:e.document.caption.slice(0,1e3)}:{}}}:null:e.text?e.askLocation?{...n,type:"interactive",interactive:{type:"loca\
tion_request_message",body:{text:e.text.slice(0,1024)},action:{name:"send_location"}}}:{...n,type:"text",text:{body:e.text.slice(0,4096),preview_url:!1}}:null}async function Qe(e,t,r,n,i,o){let{messages:u,statuses:l}=fe(e);for(let m of l)await t.applyStatus(m);for(let m of u){if(!await t.claimEvent(m.id,m.from,m.kind))continue;let c=m;if(o&&c.kind==="audio"&&c.media){let y=await t.getContact(c.from),
S=!y||y.opted_in?await o(c).catch(()=>null):null;if(S){let d=y?.lang??"te",h=await r({messaging_product:"whatsapp",to:c.from,type:"text",text:{body:_n(d,S.say?S.heard||S.say:""),preview_url:!1}},c.phoneNumberId);if(await t.recordOutbound({to:c.from,kind:"reply",reply_to:`${c.id}#heard`,wa_message_id:h.id,status:h.status,error:h.error}),!S.say){await t.upsertContact(c.from,y?{}:{opted_in:!0,lang:d}),
await t.finishEvent(c.id,"voice_unheard",null);continue}let{media:w,..._}=c;c=S.say==="LATER"?{..._,kind:"text",text:"LATER",later:S.later??{}}:{..._,kind:"text",text:S.say.slice(0,4e3)}}}if(!c.forwarded&&!c.media&&c.text){let y=ln(c.text);y!==c.text&&(c={...c,text:y})}let g=pn(c.text);try{let y=await t.getContact(c.from),S=y?.lang??"te";if(g==="lang_te"&&(S="te"),g==="lang_en"&&(S="en"),g==="stop"?
await t.upsertContact(c.from,{opted_in:!1,lang:S}):g==="start"||!y?await t.upsertContact(c.from,{opted_in:!0,lang:S}):await t.upsertContact(c.from,{lang:S}),y&&!y.opted_in&&g!=="start"&&g!=="stop"){await t.finishEvent(c.id,g,null);continue}let h=!(g==="stop"||g==="start"||g==="lang_te"||g==="lang_en"||g==="hotel"||wn(g))&&i?await i(c,S):void 0,w=cn[g];w&&h===void 0&&await t.upsertContact(c.from,{segment:w,
segment_at:new Date().toISOString()});let _=hn[g];if(h===void 0&&_&&i&&c.text.trim()!==_&&(h=await i({...c,text:_},S)),Array.isArray(h)){let O=0;for(let L of h){let I=yn(L,c.from);if(!I)continue;let j=await r(I,c.phoneNumberId),D=String(I.to);await t.recordOutbound({to:D,kind:D===c.from?"reply":"alert",reply_to:O===0?c.id:`${c.id}#${O}`,wa_message_id:j.id,status:j.status,error:j.error}),O++}await t.
finishEvent(c.id,g,null);continue}let $=h!==void 0?h:Te(g,S,n);if($){let O={messaging_product:"whatsapp",to:c.from},L={...O,type:"text",text:{body:$,preview_url:!1}},I=g==="hotel"?await r({...O,type:"interactive",interactive:{type:"cta_url",body:{text:S==="te"?"Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి.":
"Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted."},action:{name:"cta_url",parameters:{display_text:"Open Hotel App",url:Ze}}}},c.phoneNumberId):await r(L,c.phoneNumberId);g==="hotel"&&I.status==="failed"&&/^4\d\d /.test(I.error??"")&&(I=await r(L,c.phoneNumberId)),await t.recordOutbound({to:c.from,kind:"reply",reply_to:c.id,wa_message_id:I.id,status:I.status,error:I.error})}
await t.finishEvent(c.id,g,null)}catch(y){throw await t.finishEvent(c.id,g,String(y.message).slice(0,300)),y}}return{messages:u.length,statuses:l.length}}var he=["Medicine information","Bills & receipts","Warranty","Offers","Recipes","Learning","Family","Travel","Work","Home","Other"];var nt=/https?:\/\/[^\s<>"'`]+/gi;function Me(e){let t=[];for(let r of e.match(nt)??[]){let n=r.replace(/[).,!?;:*_~]+$/,"");if(n.length<=2e3&&!t.includes(n)&&t.push(n),t.length===10)break}return t}function et(e){if(!e)return null;let t="";try{t=new URL(e).hostname.replace(/^www\.|^m\./,"").toLowerCase()}catch{return null}let r=[[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)(youtube\.com|youtu\.be)$/,
"YouTube"],[/(^|\.)(facebook\.com|fb\.watch)$/,"Facebook"],[/(^|\.)(wa\.me|whatsapp\.com)$/,"WhatsApp"],[/(^|\.)(x\.com|twitter\.com)$/,"X"],[/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/,"Google Maps"],[/(^|\.)sharechat\.com$/,"ShareChat"],[/(^|\.)linkedin\.com$/,"LinkedIn"],[/(^|\.)amazon\.(in|com)$/,"Amazon"],[/(^|\.)flipkart\.com$/,"Flipkart"]];for(let[n,i]of r)if(n.test(t))return i;return t.
slice(0,40)||null}function tt(e,t){let r=Me(e),n=e.replace(nt," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim();if(r.length){let i=n.split(`
`)[0].trim().slice(0,200),o=n.length>i.length?n.slice(0,2e3):null;return r.map(u=>({kind:"link",url:u,title:i||et(u),note:o?`WhatsApp: ${o}`.slice(0,2e3):"WhatsApp",source:et(u)}))}return t&&n?[{kind:"note",url:null,title:null,note:n.slice(0,2e3),source:"WhatsApp"}]:[]}var bn=e=>he.map((t,r)=>`${r+1} – ${t}`).join(`
`)+N(e,`
(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)`,`
(No reply keeps it in Other.)`),Re=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"];function Sn(e){let t=e.trim(),r=t.toLowerCase(),n=/^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(t);if(n)return{t:"link",code:n[1]};let i=/^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(t);if(i&&/\d/.test(i[1]+i[2])&&
/[a-z]/i.test(i[1]+i[2]))return{t:"join",code:(i[1]+i[2]).toUpperCase()};if(/^(unlink|అన్\u200Cలింక్)$/i.test(r))return{t:"unlink"};if(/^(yes|y|ok|confirm|అవును|సరే)$/i.test(r))return{t:"yes"};if(/^(no|n|cancel|వద్దు|రద్దు)$/i.test(r))return{t:"no"};if(/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(r))return{t:"shop"};if(/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.
test(r))return{t:"help"};if(/^\d{1,2}$/.test(t))return{t:"pick",n:Number(t)};let o=/^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(t);if(o)return{t:"note",text:o[1].trim()};let u=/^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(t);return u?{t:"order",items:$n(u[1])}:{t:"other"}}function $n(e){let t=[];for(let r of e.
split(/[,;\n]+/)){let n=r.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,"").trim();if(!n)continue;let i=1,o=/^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(n),u=/^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(n);if(o&&(o[2]??o[3]??o[4])?(n=o[1].trim(),i=Number(o[2]??o[3]??o[4])):u&&(i=Number(u[1]),
n=u[2].trim()),!(!n||n.length>120||i<1||i>1e3)&&(t.push({name:n,qty:i}),t.length===20))break}return t}var N=(e,t,r)=>e==="te"?t:r;function Ie(e,t){return N(e,`ఇది యాప్\u200Cలో మాత్రమే చేయవచ్చు: ${t}`,`This is done in the app only: ${t}`)}function Le(e,t){return N(e,`ఫోటోలు, పత్రాలు యాప్\u200Cలో చేర్చండి: ${t}\
/my-records?task=records`,`Please add photos and documents in the app: ${t}/my-records?task=records`)}function kn(e,t){return N(e,`ముందు మీ వాట్సాప్\u200Cను యాప్\u200Cతో లింక్ చేయండి: ${t}/whatsapp-link తెరిచి, చూపిన కోడ్\u200Cను LINK 123456 లా ఇక్కడ పంపండి.`,`First link this What\
sApp to your account: open ${t}/whatsapp-link and send the code shown there here, like LINK 123456.`)}function Ne(e,t){return`${t?N(e,`నమస్తే ${t}.`,`Hi ${t}.`):N(e,"నమస్తే.","Hi.")}
`+N(e,`• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Rx Vault → Saved లో సేవ్
• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి`,`• Forward any link or message here – saved to Rx Vault → Saved
• UNLINK – remove this number's link`)}async function rt(e,t,r,n){let i=r.replace(/\/$/,""),o=e.media?{t:"other"}:Sn(e.text);if(o.t==="link"){let m=await n.claimLink(e.from,o.code);if(m==="linked"){let c=await n.whoami(e.from);return N(t,`లింక్ అయింది ✅
`,`Linked ✅
`)+Ne(t,c.first_name)}return m==="too_many"?N(t,"చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.","Too many wrong tries. Get a new code in the app after an hour."):N(t,"కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.",
"That code is wrong or expired. Get a new code in the app.")}if(o.t==="join"){let m=await n.shopByCode(o.code);return m?N(t,`${m} లో చేరడానికి ఈ లింక్ నొక్కి సైన్ ఇన్ చేయండి:
${i}/join/${o.code}`,`To join ${m}, tap this link and sign in:
${i}/join/${o.code}`):N(t,"ఈ షాప్ కోడ్ కనబడలేదు. షాప్\u200Cను సరైన కోడ్ అడగండి.","That shop code was not found. Ask the shop for the right code.")}let u=await n.whoami(e.from);if(!u.linked)return o.t==="order"?Ie(t,i):e.media?Le(t,i):o.t==="shop"||o.t==="unlink"||o.t==="yes"||o.t==="note"||o.t==="other"&&(e.forwarded||Me(e.text).
length)?kn(t,i):void 0;if(o.t==="unlink")return await n.unlink(e.from),N(t,"ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే యాప్\u200Cలో లింక్ చేయండి.","This number is no longer linked. You can link it again from the app.");if(!e.media&&(o.t==="note"||o.t==="other"&&(Me(e.text).length>0||e.forwarded))){let m=o.
t==="note"?tt(o.text,!0):tt(e.text,!!e.forwarded);if(!m.length)return Ne(t,u.first_name);let c;try{c=await n.saveItems(e.from,m)}catch(h){if(String(h.message).includes("saved_limit"))return N(t,`మీ వాల్ట్\u200Cలో 10 000 అంశాలు ఉన్నాయి. పాతవి తీసివేయండి: ${i}/vault/saved`,`Your Vault has 10 000 saved items. Remove old ones: ${i}\
/vault/saved`);throw h}let g=`${i}/vault/saved`;if(!c.ids.length)return N(t,`ఇది ఇప్పటికే మీ Rx Vault లో ఉంది: ${g}`,`Already in your Rx Vault: ${g}`);await n.setPending(e.from,{action:"item_category",ids:c.ids});let y=m.find(h=>h.kind==="note")?N(t,"నోట్","Note"):(m[0].title??m[0].url??"").slice(0,80),S=c.ids.length===1?N(t,`Rx Vault లో సేవ్ అయింది ✅ ${y}`,
`Saved to Rx Vault ✅ ${y}`):N(t,`${c.ids.length} లింకులు Rx Vault లో సేవ్ అయ్యాయి ✅`,`${c.ids.length} links saved to Rx Vault ✅`),d=c.duplicates?N(t,` (${c.duplicates} ఇప్పటికే ఉన్నాయి)`,` (${c.duplicates} already there)`):"";return`${S}${d}
${N(t,"విభాగం? సంఖ్య పంపండి:","Category? Reply a number:")}
${bn(t)}
${g}`}if(e.media)return Le(t,i);let l=await n.getPending(e.from);if(o.t==="no")return l?(await n.clearPending(e.from),N(t,"రద్దు చేశాం.","Cancelled.")):N(t,"రద్దు చేయడానికి ఏమీ లేదు.","Nothing to cancel.");if(o.t==="pick"&&l?.action==="save_media")return await n.clearPending(e.from),Le(t,i);if(o.t==="pick"&&l?.action==="item_category"){
let m=he[o.n-1];return m?(await n.setItemCategory(e.from,l.ids,m),await n.clearPending(e.from),N(t,`విభాగం: ${m} ✅ ${i}/vault/saved`,`Category: ${m} ✅ ${i}/vault/saved`)):N(t,`1 నుండి ${he.length} వరకు సంఖ్య పంపండి.`,`Reply a number from 1 to ${he.length}.`)}if(o.t==="pick"&&l?.action==="pick_shop"||o.t==="yes"&&l?.action==="order")return await n.
clearPending(e.from),Ie(t,i);if(o.t==="yes")return N(t,"నిర్ధారించడానికి ఏమీ లేదు.","Nothing waiting for YES.");if(o.t==="order")return Ie(t,i);if(o.t==="shop")return N(t,`మీ షాపులు యాప్\u200Cలో: ${i}/my-shops`,`Your shops are in the app: ${i}/my-shops`);if(o.t!=="pick"&&(o.t==="help"||o.t==="other"))return Ne(t,u.first_name)}var T=(e,t,r)=>e==="te"?t:r,ee=(e,t)=>t==="te"?e.te:e.en,ie=(e,t,r)=>t==="a"?r==="te"?e.a_te:e.a_en:r==="te"?e.b_te:e.b_en,Pn=e=>e==="a"?"b":"a";function xn(e){return/^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(e.trim())}var it=e=>/^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(e),On=e=>/^(busy|not free|బిజీ)$/i.test(e),vn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.
test(e);function An(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>40||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}function En(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}var ut=e=>`+${e}`;function at(e,t,r){let n=T(e,"🤝 ఫింగర్\u200Cటిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు",
"🤝 Fingertip Seva – work, services, rent, transport, supplies"),i=t?`
${T(e,"మీ కోడ్","Your code")}: ${t.code}${t.free_today?T(e," · 🟢 ఈరోజు ఫ్రీ"," · 🟢 free today"):""}`:"",o=[T(e,"1 – 🔎 ఎవరినైనా వెతకండి","1 – 🔎 Find someone"),T(e,"2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)","2 – ➕ List me (I offer / I need)")];
t&&o.push(T(e,`3 – 🟢 ఈరోజు ఫ్రీ ${t.free_today?"ఆపు":"చేయి"}`,`3 – 🟢 Free today ${t.free_today?"off":"on"}`),T(e,"4 – 👤 నా జాబితాలు","4 – 👤 My listings")),o.push(T(e,"0 – ప్రధాన మెనూ","0 – Main menu"));let u=r?"":`
${T(e,"(వాట్సాప్\u200Cలో చేరడం త్వరలో.)","(Joining on WhatsApp opens soon.)")}`;return`${n}${i}
${o.join(`
`)}${u}`}function we(e,t,r){return`${r==="find"?T(e,"ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:","What are you looking for? Reply a number:"):T(e,"దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:","Where do you want to be listed? Reply a number:")}
${t.map((i,o)=>`${o+1} – ${i.icon} ${ee(i,e)}`).join(`
`)}
${T(e,"0 – ప్రధాన మెనూ","0 – Main menu")}`}function ot(e,t){return`${t.icon} ${ee(t,e)} – ${T(e,"మీరు ఎవరు?","Which are you?")}
1 – ${ie(t,"a",e)}
2 – ${ie(t,"b",e)}`}function Ce(e,t,r){let n=r==="list"?`
${T(e,"లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).","Or type a name if it is not in the list (e.g. Wedding cook).")}`:"";return`${t.icon} ${ee(t,e)} – ${T(e,"సంఖ్య పంపండి:","reply a number:")}
${t.items.map((i,o)=>`${o+1} – ${i.icon} ${ee(i,e)}`).join(`
`)}${n}`}var st=e=>T(e,"1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ","1 – Find again · 2 – List me · 0 – Menu");function Tn(e,t,r,n,i,o){let u=`${r.icon} ${ee(r,e)} – ${ie(t,n,e)}`;if(!i.length)return`${u}
${T(e,"ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్\u200Cకు SEVA పంపమని చెప్పండి.","Nobody yet. Tell people you know to send SEVA to this number.")}
${st(e)}`;let l=i.map((c,g)=>`${g+1}. ${c.free_today?"🟢 ":""}${c.name}${c.area?` · ${c.area}`:""} · ${c.code}${c.phone?`
   📞 ${c.phone}`:""}`),m=i.some(c=>c.free_today)?`
${T(e,"🟢 = ఈరోజు ఫ్రీ","🟢 = free today")}`:"";return`${u}
${l.join(`
`)}${m}
${T(e,"అందరినీ చూడండి","See everyone")}: ${o}/seva
${st(e)}`}async function ct(e,t,r,n){if(e.media)return;let i=e.text.trim(),o=r.replace(/\/$/,""),{seva:u,other:l}=await n.state(e.from),m=async()=>(await n.setState(e.from,{step:"home"}),at(t,n.ready?await n.me(e.from):null,n.ready)),c=()=>T(t,`వాట్సాప్\u200Cలో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${o}/seva`,`Joining on W\
hatsApp opens soon. For now join here: ${o}/seva`);if(xn(i)||i==="8"&&!u&&!l)return m();if(n.ready&&(it(i)||On(i)))return y(it(i));if(!u)return;if(vn(i)||e.forwarded||/https?:\/\//i.test(i)){await n.clearState(e.from);return}let g=/^\d{1,2}$/.test(i)?Number(i):null;async function y(d){if(!await n.me(e.from))return T(t,"ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.",
"Join first: send SEVA and choose 2.");try{await n.freeToday(e.from,d)}catch(w){if(String(w.message).includes("no_listing"))return T(t,"ముందు ఒక జాబితాలో చేరండి (2).","List yourself for something first (2).");throw w}return await n.setState(e.from,{step:"home"}),d?T(t,"🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.",
"🟢 You show as free today until midnight. People searching see you first."):T(t,"సరే, ఈరోజు ఫ్రీ ఆపాం.","OK, free today is off.")}async function S(){return n.ready?await n.me(e.from)?(await n.setState(e.from,{step:"kind",mode:"list"}),we(t,await n.catalog(),"list")):(await n.setState(e.from,{step:"name"}),T(t,`చేరడం ఉచితం ✅
మీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).
మీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.`,`Joining is free ✅
Send your name (everyone will see it).
People who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.`)):c()}switch(u.step){case"home":{if(g===null){await n.clearState(e.from);return}if(g===1)return await n.setState(e.from,{step:"kind",mode:"find"}),we(t,await n.catalog(),"find");if(g===2)return S();if(g===3&&n.ready){let d=await n.me(e.from);if(d)return y(!d.free_today)}if(g===4&&n.ready){let d=await n.
me(e.from);if(d){let h=await n.myListings(e.from),w=await n.catalog();if(!h.length)return T(t,`మీ కోడ్ ${d.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`,`Your code ${d.code}. You are not listed anywhere yet. Send 2.`);let _=$=>{let O=w.find(I=>I.id===$.kind),L=O?.items.find(I=>I.id===$.item);return O?`${L?.icon??O.icon} ${L?ee(L,t):$.item} \
– ${ie(O,$.side,t)}`:$.item};return await n.setState(e.from,{step:"mine",tags:h.map($=>`${$.kind}:${$.item}:${$.side}`)}),`👤 ${d.name}${d.area?` · ${d.area}`:""} · ${d.code}
${h.map(($,O)=>`${O+1}. ${_($)}`).join(`
`)}
${T(t,"తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to remove that listing. 0 – Menu")}`}}return m()}case"kind":{let d=await n.catalog(),h=g?d[g-1]:void 0;return h?(await n.setState(e.from,{step:"side",mode:u.mode,kind:h.id}),ot(t,h)):we(t,d,u.mode)}case"side":{let d=(await n.catalog()).find(w=>w.id===u.kind);if(!d)return m();
if(g!==1&&g!==2)return ot(t,d);let h=g===1?"a":"b";return await n.setState(e.from,{step:"item",mode:u.mode,kind:d.id,side:h}),Ce(t,d,u.mode)}case"item":{let d=(await n.catalog()).find($=>$.id===u.kind);if(!d)return m();let h=g?d.items[g-1]:void 0;if(u.mode==="find"){if(!h)return Ce(t,d,"find");let $=Pn(u.side);return await n.setState(e.from,{step:"home"}),Tn(t,d,h,$,await n.people(d.id,h.id,$),o)}
let w=h?`${h.icon} ${ee(h,t)}`:"";try{if(h)await n.list(e.from,d.id,h.id,u.side,!0);else{if(g!==null||i.length<2)return Ce(t,d,"list");await n.addItem(e.from,d.id,i,u.side),w=`✍\uFE0F ${i.replace(/\s+/g," ").slice(0,40)}`}}catch($){let O=String($.message);if(O.includes("not_allowed"))return T(t,"ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.",
"That can't be listed on Seva (no medicines here). Send another name.");if(O.includes("bad_label"))return T(t,"పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.","The name must be 2 to 40 letters.");if(O.includes("too_many"))return await n.setState(e.from,{step:"home"}),T(t,"మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.",
"You have the most listings allowed. Send 4 and remove old ones.");throw $}await n.setState(e.from,{step:"home"});let _=await n.me(e.from);return T(t,`✅ చేర్చాం: ${w} – ${ie(d,u.side,t)}
మీ కోడ్ ${_?.code??""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.
1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,`✅ Listed: ${w} – ${ie(d,u.side,t)}
Your code ${_?.code??""}. People who search see your WhatsApp number.
1 – Find · 2 – List more · 3 – Free today · 0 – Menu`)}case"name":{let d=An(i);return d?(await n.setState(e.from,{step:"area",name:d}),T(t,`ధన్యవాదాలు ${d} 🙏
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`,`Thanks ${d} 🙏
Send your area / village (e.g. Kothirampur).`)):T(t,"పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a name of 2 to 40 letters. 0 to stop.")}case"area":{let d=En(i);if(!d)return T(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).","Send your area name (2 to 60 letters).");let h;try{h=
await n.join(e.from,u.name,d)}catch(w){if(String(w.message).includes("busy"))return T(t,"ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.","Many people are joining right now. Send it again in a minute.");throw w}return await n.setState(e.from,{step:"kind",mode:"list"}),T(t,`🎉 మీ సే\
వ కోడ్: ${h}
ఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.
`,`🎉 Your Seva code: ${h}
Now list what you offer or need.
`)+we(t,await n.catalog(),"list")}case"mine":{let d=g?u.tags[g-1]:void 0;if(!d)return T(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a number to remove, or 0.");let[h,w,_]=d.split(":");return await n.list(e.from,h,w,_,!1),await n.setState(e.from,{step:"home"}),T(t,`తీసివేశాం ✅
`,`Removed ✅
`)+at(t,await n.me(e.from),n.ready)}}}var x=(e,t,r)=>e==="te"?t:r,A=(e,t)=>({en:e,te:t}),de=[{kind:"sarees",icon:"🥻",name:A("Sarees","చీరలు"),sections:[A("Silk","పట్టు"),A("Cotton","కాటన్"),A("Bridal","పెళ్లి"),A("Party wear","పార్టీ వేర్"),A("Kids","పిల్లలు")],welcome:A("Pick a section to see our sarees.","చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.")},
{kind:"kirana",icon:"🛒",name:A("Kirana","కిరాణా"),sections:[A("Rice & atta","బియ్యం, పిండి"),A("Oil","నూనె"),A("Pulses","పప్పులు"),A("Snacks","స్నాక్స్"),A("Household","ఇంటి సామాన్లు")],welcome:A("Daily needs at fair prices.","రోజువారీ సామాన్లు, సరైన ధరలు.")},
{kind:"furniture",icon:"🪑",name:A("Furniture","ఫర్నిచర్"),sections:[A("Beds","మంచాలు"),A("Sofas","సోఫాలు"),A("Tables","టేబుళ్లు"),A("Chairs","కుర్చీలు"),A("Cupboards","బీరువాలు")],welcome:A("Furniture for every home.","ప్రతి ఇంటికి ఫర్నిచర్.")},{kind:"hotel",icon:"🏨",
name:A("Hotel","హోటల్"),sections:[A("Rooms","గదులు"),A("Menu","మెనూ")],welcome:A("Rooms and food, book in one tap.","గదులు, భోజనం — ఒక్క తాకుతో.")},{kind:"tailor",icon:"✂\uFE0F",name:A("Tailor","టైలర్"),sections:[A("Blouses","బ్లౌజులు"),A("Dresses","డ్రెస్\u200Cలు"),A("Alterations","ఆల్టరేషన\
్లు")],welcome:A("Stitching with care.","జాగ్రత్తగా కుట్టు.")},{kind:"matching",icon:"🧵",name:A("Matching centre","మ్యాచింగ్ సెంటర్"),sections:[A("Blouse pieces","బ్లౌజ్ పీసులు"),A("Falls","ఫాల్స్"),A("Linings","లైనింగ్స్"),A("Sarees","చీరలు"),A("Laces & borders","\
లేసులు, బార్డర్లు")],welcome:A("Find the perfect match for your saree.","మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.")},{kind:"other",icon:"🏪",name:A("Other shop","ఇతర షాప్"),sections:[A("Products","వస్తువులు"),A("Services","సేవలు")],welcome:A("Welcome to our shop.","మా షాప్\u200C\
కు స్వాగతం.")}],Ue=e=>de.find(t=>t.kind===e)??de[de.length-1],In=/(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i,De=e=>In.test(e),Ln=new Set(["MENU","HELLO","HEY","STOP","START","SEVA","JOIN","DEMO","HDEM\
O","HOTEL","SHOP","MYSHOP","SAVE","LINK","ORDER","UNLINK","YES","ENGLISH","TELUGU","HELP","MORE","SUBSCRIBE","UNSUBSCRIBE","NAMASTE","SEARCH","FIND","AMBULANCE","PATIENT","FAMILY","CHEMIST","PHARMACY","DOCTOR","CLINIC","HOSPITAL","BUSINESS","KIRANA","STORE","DISTRIBUTOR","WHOLESALE","FREE","BUSY","CANCEL","BACK","DONE","JOBS","JOB","VAULT","TEST","PAGES"]),ce=e=>e.toUpperCase().replace(/[^A-Z0-9]/g,
"").slice(0,12),Se=e=>/^[A-Z0-9]{3,12}$/.test(e)&&!/^\d+$/.test(e)&&!Ln.has(e),je=e=>Se(e.trim().toUpperCase())&&/^[A-Za-z0-9]+$/.test(e.trim());function Nn(e){let t=ce(e.split(/\s+/).find(n=>ce(n).length>=3&&!/^(SRI|SHRI|THE|NEW)$/i.test(ce(n)))??"");if(Se(t))return t;let r=ce(e);return Se(r)?r:""}var Mn=e=>/^(shop|my ?shop|నా షాప్|షాప్|🛍\uFE0F?)$/i.test(e.trim()),Rn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.
test(e),Cn=e=>/^(m|more|ఇంకా|మరిన్ని)$/i.test(e);function _e(e,t){let r=e.replace(/\s+/g," ").trim();return r.length<2||r.length>t||/^\d+$/.test(r)||/https?:\/\//i.test(r)?null:r}function dt(e){let t=e.replace(/₹\s*/g," ₹").replace(/\s+/g," ").trim(),r=/₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(
t),n=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)],i=r?r[1]??r[2]??"":n.length?n[n.length-1][0]:"",o=t;if(r)o=o.replace(r[0]," ");else if(i){let m=o.lastIndexOf(i);o=o.slice(0,m)+" "+o.slice(m+i.length)}o=o.replace(/\b(rs\.?|rupees?|price)\b/gi," ").replace(/(రూపాయలు|రూపాయి|ధర)/g," ").replace(/₹/g," ").replace(/\s+/g," ").trim().slice(0,80);let u=i.replace(/,/g,""),l=/^\d{1,9}(\.\d{1,2})?$/.
test(u)?Math.round(Number(u)*100):null;return{name:o,price:l}}function lt(e,t){let r=Ue(e),n=t.toLowerCase();return(r.sections.find(o=>new RegExp(`\\b${o.en.toLowerCase().replace(/[^a-z ]/g,"").split(" ")[0]}`).test(n)||t.includes(o.te))??r.sections[0]).en}var Dn=[["colour",A("Colour","రంగు")],["fabric",A("Fabric","బట్ట")],["size",A("Size","సైజు")],["brand",A("Brand","బ్రాం\
డ్")]],pt=A("Made with Fingertip · BharoSearch","Fingertip · భరోసెర్చ్ తో తయారైంది");function ht(e,t){let r=e.name_te?.trim();return!r||r===e.name.trim()?r||e.name:t==="te"?`${r} (${e.name})`:`${e.name} (${r})`}function jn(e,t,r){let n=t.price_paise!=null?` · ${be(t.price_paise)}${t.unit?.trim()?` / ${t.unit.trim()}`:""}`:"",i=Dn.map(([o,u])=>{let l=String(
t[o]??"").trim();return l?`${r==="te"?u.te:u.en}: ${l}`:""}).filter(Boolean);return t.note?.trim()&&i.push(t.note.trim()),(`${e}. ${ht(t,r)}${n}`+(i.length?`
${i.join(" · ")}`:"")).slice(0,1e3)}var be=e=>e==null?"":"₹"+(e/100).toLocaleString("en-IN",{maximumFractionDigits:2}),Hn=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function ye(e){let t=new Date(new Date(e).getTime()+198e5);return`${t.getUTCDate()} ${Hn[t.getUTCMonth()]}`}var Un=864e5;function Fn(e,t=Date.now()){return e.filter(r=>r.active&&r.wa_media_expires&&new Date(
r.wa_media_expires).getTime()-t<5*Un)}function Kn(e,t,r){let n=r?`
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
0 – Menu`)}`}var mt=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`;function gt(e,t,r,n){return x(e,`🔗 కస్టమర్లు ఈ నంబర్\u200Cకు ${t} పంపితే మీ షాప్ చూస్తారు.
ఈ లింక్ పంచండి: ${mt(r,t)}
షాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${n}/shop/${t}`,`🔗 Customers send ${t} to this number to see your shop.
Share this link: ${mt(r,t)}
Shop page (QR poster there): ${n}/shop/${t}`)+`
— ${e==="te"?pt.te:pt.en}`}function ft(e){return`${x(e,"మీ షాప్ రకం? సంఖ్య పంపండి:","What kind of shop? Reply a number:")}
${de.map((t,r)=>`${r+1} – ${t.icon} ${e==="te"?t.name.te:t.name.en}`).join(`
`)}`}function He(e,t){let r=t?x(e,`1 – ${t} వాడండి
`,`1 – Use ${t}
`):"";return x(e,`కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.
${r}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,`Customers send one word to see your shop.
${r}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`)}var ue=e=>x(e,"ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్\u200Cలో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.","This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");async function wt(e,t,r,n){
let i=r.replace(/\/$/,"");if(e.media){if(!/^image\/(jpeg|png)$/.test(e.media.mime))return;let d=await n.me(e.from);if(!d)return;if(!d.active)return x(t,"మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది. వస్తువులు చేర్చలేము.","Your shop is switched off, so products can't be added.");let h=(e.media.caption??"").trim();if(De(h))return ue(t);
let w=await n.keepPhoto(e.media.id,e.media.mime,e.phoneNumberId);if(w==="too_big")return x(t,"ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The photo is over 5 MB. Send a smaller photo.");if(w==="bad_type")return x(t,"JPG లేదా PNG ఫోటో మాత్రమే.","Only JPG or PNG photos.");if(w==="not_configured")return x(t,"ఫో\
టోలు చేర్చడం త్వరలో. ఇప్పటికి యాప్\u200Cలో చేర్చండి: ","Adding photos on WhatsApp opens soon. For now add them in the app: ")+`${i}/shop/${d.word}`;if(w.check==="medicine")return ue(t);let{name:_,price:$}=dt(h);return _e(_,80)?g(d,w.media_id,w.expires,w.check,_,$,lt(d.kind,h)):(await n.setState(e.from,{step:"caption",media_id:w.
media_id,expires:w.expires,check:w.check}),x(t,"ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).","Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800)."))}let o=e.text.trim();if(Mn(o)){let d=await n.me(e.from);return d?c(d):(await n.setState(e.from,{step:"name"}),
x(t,`🛍\uFE0F మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅
మీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.`,`🛍\uFE0F Let's make your free WhatsApp shop ✅
Send your shop name (e.g. Lakshmi Silks). Send 0 to stop.`))}let{shop:u,other:l}=await n.state(e.from);if(!u){if(l||!je(o))return;let d=await n.shopByWord(o);return d?y(d):void 0}if(Rn(o)||e.forwarded||/https?:\/\//i.test(o)){await n.clearState(e.from);return}let m=/^\d{1,3}$/.test(o)?Number(o):null;async function c(d){return await n.setState(e.from,{step:"owner"}),Kn(t,d,Fn(await n.myProducts(e.from)).
length)}async function g(d,h,w,_,$,O,L){if(De($))return await n.clearState(e.from),ue(t);if(_==="unsure")return await n.setState(e.from,{step:"confirm",media_id:h,expires:w,name:$,price:O,section:L}),x(t,`"${$}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?
1 – కాదు, చేర్చండి
2 – అవును, చేర్చవద్దు`,`"${$}" — is this a medicine or health product?
1 – No, add it
2 – Yes, don't add it`);try{await n.addProduct(e.from,L,$,O,h,w)}catch(j){let D=String(j.message);if(await n.clearState(e.from),D.includes("medicine_not_allowed"))return ue(t);if(D.includes("too_many_products"))return x(t,"300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.","Your shop has 300 products. Rem\
ove old ones: MYSHOP → 2.");if(D.includes("no_shop"))return x(t,"మీ షాప్ ఆఫ్\u200Cలో ఉంది.","Your shop is switched off.");throw j}await n.setState(e.from,{step:"owner"});let I=Ue(d.kind).sections.find(j=>j.en===L);return x(t,`✅ చేర్చాం: ${$}${O!=null?` ${be(O)}`:""} (${I?.te??L})
${ye(w)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.
ఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,`✅ Added: ${$}${O!=null?` ${be(O)}`:""} (${L})
Shown until ${ye(w)} — send it again before then.
Send another photo, or MYSHOP.`)}async function y(d){let h=(await n.sections(d.id)).map(O=>O.section),w=Ue(d.kind),_=`${w.icon} ${ht(d,t)}${d.area?` · ${d.area}`:""}${d.about?.trim()?`
${d.about.trim()}`:""}`;if(!h.length)return await n.clearState(e.from),`${_}
${x(t,"ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.","No products yet. Please check again soon.")}`;if(h.length===1)return S(d.id,d.word,h,h[0],0,[],_);await n.setState(e.from,{step:"browse",shop:d.id,word:d.word,sections:h});let $=O=>{let L=w.sections.find(I=>I.en===O);return t==="te"&&L?L.te:O};return`${_}
${t==="te"?w.welcome.te:w.welcome.en}
${x(t,"సంఖ్య పంపండి:","Reply a number:")}
${h.map((O,L)=>`${L+1} – ${$(O)}`).join(`
`)}
${x(t,"0 – మెనూ","0 – Menu")}`}async function S(d,h,w,_,$,O,L){let I=await n.products(d,_,$);if(!I.length)return $?x(t,`ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${h} – విభాగాలు.`,`That's all. Reply the number you want, or ${h} for sections.`):x(t,"ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.","N\
othing in this section right now.");let j=[...O,...I.map(U=>U.id)];await n.setState(e.from,{step:"items",shop:d,word:h,sections:w,section:_,offset:$+I.length,ids:j});let D=L?[{text:L}]:[];return I.forEach((U,re)=>{let q=jn(O.length+re+1,U,t);U.wa_media_id?D.push({image:{id:U.wa_media_id,caption:q}}):U.photo_path?D.push({image:{link:n.photoUrl(U.photo_path),caption:q}}):D.push({text:q})}),D.push({text:x(
t,`కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${O.length+1}).${I.length===5?`
M – ఇంకా చూడండి`:""}${w.length>1?`
${h} – విభాగాలు`:""}
0 – మెనూ`,`Want one? Reply its number (e.g. ${O.length+1}).${I.length===5?`
M – see more`:""}${w.length>1?`
${h} – sections`:""}
0 – Menu`)}),D}switch(u.step){case"name":{let d=_e(o,60);return d?(await n.setState(e.from,{step:"area",name:d}),x(t,`${d} ✅
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`,`${d} ✅
Send your area / town (e.g. Karimnagar).`)):x(t,"షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a shop name of 2 to 60 letters. 0 to stop.")}case"area":{let d=_e(o,60);return d?(await n.setState(e.from,{step:"kind",name:u.name,area:d}),ft(t)):x(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).",
"Send your area name (2 to 60 letters).")}case"kind":{let d=m?de[m-1]:void 0;if(!d)return ft(t);let h=Nn(u.name);return await n.setState(e.from,{step:"word",name:u.name,area:u.area,kind:d.kind,suggest:h}),He(t,h)}case"word":{let d=m===1&&u.suggest?u.suggest:ce(o);if(!Se(d)||m!==null&&m!==1)return He(t,u.suggest);let h;try{h=await n.create(e.from,u.name,u.area,u.kind,d)}catch(w){let _=String(w.message);
if(_.includes("word_taken"))return x(t,`${d} ఇప్పటికే వేరే షాప్\u200Cది. వేరే పదం టైప్ చేయండి.`,`${d} is already another shop's word. Type another word.`);if(_.includes("word_reserved")||_.includes("bad_word"))return He(t,"");if(_.includes("already_owner")){let $=await n.me(e.from);if($)return c($)}throw w}return await n.setState(e.
from,{step:"owner"}),x(t,`🎉 మీ షాప్ ${h} సిద్ధం!
`,`🎉 Your shop ${h} is ready!
`)+gt(t,h,n.botNumber,i)+`
`+x(t,`➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).
MYSHOP – మీ మెనూ`,`➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).
MYSHOP – your menu`)}case"owner":{let d=await n.me(e.from);if(!d){await n.clearState(e.from);return}if(m===1){let h=await n.myRequests(e.from);return h.length?`📥 ${x(t,"కస్టమర్ అభ్యర్థనలు","Customer requests")}
${h.map((w,_)=>{let $=w.customer_wa?`+${w.customer_wa}`:w.phone??x(t,"యాప్ కస్టమర్","app customer");return`${_+1}. ${w.product??"—"} · ${$} · ${ye(w.created_at)}${w.customer_wa?`
   💬 https://wa.me/${w.customer_wa}`:""}`}).join(`
`)}
${x(t,"అన్నీ యాప్\u200Cలో","All in the app")}: ${i}/shop/${d.word}?tab=edit
0 – ${x(t,"మెనూ","Menu")}`:x(t,"ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).","No requests yet. Share your shop link (3).")}if(m===2){let h=(await n.myProducts(e.from)).filter(_=>_.active).slice(0,20);if(!h.length)return x(t,"ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.",
"No products yet. Send a photo with name and price.");await n.setState(e.from,{step:"remove",ids:h.map(_=>_.id)});let w=Date.now();return`🧾 ${x(t,"నా వస్తువులు","My products")}
${h.map((_,$)=>{let O=_.wa_media_expires?new Date(_.wa_media_expires).getTime():null,L=O==null?"":O<=w?x(t," · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి"," · ⛔ photo ended – send again"):` · ${x(t,"వరకు","until")} ${ye(_.wa_media_expires)}`;return`${$+1}. ${_.name}${_.price_paise!=null?` ${be(_.price_paise)}`:""}${L}`}).join(`
`)}
${x(t,"షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to take it off the shop. 0 – Menu")}`}return m===3?gt(t,d.word,n.botNumber,i):c(d)}case"remove":{let d=m?u.ids[m-1]:void 0;if(!d)return x(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a numbe\
r to remove, or 0.");await n.hide(e.from,d);let h=await n.me(e.from);return x(t,`తీసివేశాం ✅
`,`Taken off ✅
`)+(h?await c(h):"")}case"caption":{let d=await n.me(e.from);if(!d){await n.clearState(e.from);return}if(De(o))return await n.clearState(e.from),ue(t);let{name:h,price:w}=dt(o);return _e(h,80)?g(d,u.media_id,u.expires,u.check,h,w,lt(d.kind,o)):x(t,"పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.","Send the name and \
price (e.g. Pochampally silk 4800). 0 to stop.")}case"confirm":{let d=await n.me(e.from);if(!d){await n.clearState(e.from);return}return m===2?(await n.setState(e.from,{step:"owner"}),x(t,"సరే, చేర్చలేదు.","OK, not added.")):m!==1?x(t,"1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు","1 – No, add it · 2 – Yes, don't add \
it"):g(d,u.media_id,u.expires,"ok",u.name,u.price,u.section)}case"browse":{let d=m?u.sections[m-1]:void 0;if(d)return S(u.shop,u.word,u.sections,d,0,[]);if(je(o)){let h=await n.shopByWord(o);if(h)return y(h)}return x(t,"విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.","Reply a section number, or 0 for the menu.")}case"items":{if(Cn(o))return S(u.shop,u.word,
u.sections,u.section,u.offset,u.ids);let d=/^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(o),h=d?u.ids[Number(d[1])-1]:void 0;if(h){let w;try{w=await n.request(e.from,h)}catch($){let O=String($.message);if(O.includes("too_many_requests"))return x(t,"మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.",
"You have many open requests. Please wait for the shop to call.");if(O.includes("not_found"))return x(t,"ఈ వస్తువు ఇప్పుడు లేదు.","This product is no longer available.");throw $}let _=[{text:x(t,`✅ ${w.shop_name} కు పంపాం: ${w.product}
వారు ఈ నంబర్\u200Cకు కాల్ / మెసేజ్ చేస్తారు.
ఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,`✅ Sent to ${w.shop_name}: ${w.product}
They will call or message this number.
Want another? Reply its number. 0 – Menu`)}];return w.owner_wa&&w.owner_wa!==e.from&&_.push({to:w.owner_wa,text:`🛍\uFE0F ${x(t,"కొత్త అభ్యర్థన","New request")} – ${w.product}
${x(t,"కస్టమర్","Customer")}: +${e.from}
💬 https://wa.me/${e.from}
MYSHOP → 1`}),_}if(je(o)){let w=await n.shopByWord(o);if(w)return y(w)}return x(t,"కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.","Reply the number you want, M for more, or 0 for the menu.")}}}var Y={KOTHIRAMPUR:{te:"కోతిరాంపూర్",en:"Kothirampur",say:["కోతిరాంపూర్","కొత్తిరాంపూర్","కొత్తరాంపూర్","kothirampur","kotirampur"]},ALGUNUR:{te:"అలుగునూరు",en:"Algunur",say:["అలుగునూరు","అలుగునూర్","అల్గునూర్","algunur","alugunur"]},
BUS_STAND:{te:"కరీంనగర్ బస్ స్టాండ్",en:"Karimnagar Bus Stand",say:["బస్ స్టాండ్","బస్టాండ్","బస్సు స్టాండ్","బస్ స్టేషన్","bus stand","busstand","bus station"]},CIVIL_HOSPITAL:{te:"సివిల్ హాస్పిటల్",en:"Civil Hospital",say:["సివిల్ హాస్పిటల్",
"సివిల్ ఆసుపత్రి","ప్రభుత్వ ఆసుపత్రి","పెద్దాసుపత్రి","civil hospital","government hospital","govt hospital"]},KAMAN:{te:"కమాన్",en:"Kaman",say:["కమాన్","కమాను","kaman","kamaan"]},HUSNABAD:{te:"హుస్నాబాద్",en:"Husnabad",say:["హుస్నాబాద్","హుస్న\
ాబాదు","husnabad"]}},xe=Object.keys(Y),$e=xe,ke=e=>(e||"").normalize("NFC").toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[^\p{L}\p{M}\p{N}]+/gu,"");function J(e){let t=ke(e);if(!t)return null;let r=null;for(let[n,i]of Object.entries(Y))for(let o of i.say){let u=t.lastIndexOf(ke(o));u>=0&&(!r||u>r.pos)&&(r={key:n,pos:u})}return r?.key??null}var Bn=e=>/^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.
test(e.trim()),Yn=e=>e.length<=80&&/(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(e),Pe=e=>{let t=ke(e);return t.length<=30&&["రద్దు","క్యాన్సిల్","cancel","raddu"].some(r=>t.startsWith(ke(r)))},pe=(e,t,r)=>e==="te"?t:r,_t=(e,t)=>{let r=t?Y[t]:null;return r?pe(e,r.te,r.en):pe(e,"మీరు చెప్పిన చోటు","your place")};function le(e,t=!1){let r=$e.
map((n,i)=>`${i+1} – ${Y[n].te} · ${Y[n].en}`).join(`
`);return pe(e,`${t?"క్షమించండి, వినిపించలేదు. ":""}🛺 ఎక్కడికి వెళ్ళాలి? ఒక సంఖ్య పంపండి, లేదా చోటు పేరు టైప్ చేయండి / వాయిస్ మెసేజ్ పంపండి:
${r}
రద్దు చేయడానికి "రద్దు".`,`${t?"Sorry, we could not hear that. ":""}🛺 Where do you want to go? Reply a number, or type the place / send a voice note:
${r}
Send CANCEL to stop.`)}var $t=(e,t)=>{let r=$e.map((n,i)=>`${i+1} – ${Y[n].te} · ${Y[n].en}`).join(`
`);return{askLocation:!0,text:pe(e,`🛺 ${_t("te",t)} కి ఆటో వెతుకుతాం.
📍 మీరు ఇప్పుడు ఎక్కడ ఉన్నారు? సంఖ్య పంపండి:
${r}
లేదా క్రింద "Send location" నొక్కండి (సరిగ్గా అదే చోటుకు ఆటో వస్తుంది).
ℹ\uFE0F ఆటో దొరికితే మీ నంబర్ ఆ డ్రైవర్\u200Cకి మాత్రమే ఇస్తాం.`,`🛺 We'll find an auto to ${_t("en",t)}.
📍 Where are you now? Reply a number:
${r}
Or tap "Send location" below (the auto comes to that exact spot).
ℹ\uFE0F Your number goes only to the driver who accepts.`)}},B=(e,t,r)=>[{text:pe(e,t,r)}],kt=[["నేను కింద / బయట ఉన్నాను","I'm downstairs / outside"],["5 నిమిషాల్లో వస్తాను","Coming in 5 minutes"],["మీరు ఎక్కడ ఉన్నారు?","Where are you?"],["గేట్ దగ్గర ఉన్నాను","I'm at\
 the gate"],["దయచేసి కాల్ చేయండి","Please call me"]],Wn=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking)$/i,Vn=e=>/^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(e.trim()),
yt="https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";async function Pt(e,t,r){let n=e.from,i=e.text.trim();if(e.kind==="location"&&e.loc){let l=await r.awaiting(n);if(!l){let m=await r.open(n);return m?.status==="SEARCHING"?B(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.",
"Still looking for your auto, please wait a few seconds."):m?.status==="CONFIRMED"?B(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):[{text:le(t)}]}return l.destination_name?bt(t,r,await r.search(l.id,e.loc.lat,e.loc.lng)):[{text:le(
t)}]}if(e.kind==="audio"&&e.media){let l=await r.hear(e.media.id,e.phoneNumberId);return l===null?B(t,"🛺 ఆటో కోసం AUTO అని టైప్ చేయండి, తర్వాత చోటు సంఖ్య పంపండి.","🛺 For an auto, type AUTO, then reply with the place number."):Pe(l)?St(n,t,r):Fe(n,t,r,l,J(l),!0)}if(!i)return;let o=Vn(i);if(o){let l=await r.register(
n,o[2]?.trim()||e.name||null);if(!l.ok)return B(t,"ఈ నంబర్\u200Cతో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).","This number can't be registered (an Indian mobile number is needed).");let m=n.replace(/^91/,"");return B(t,`✅ ${l.new?"నమోదు అయింది":"మీ కోడ్"}! Fingertip ఆటో యాప్\u200Cలో ప్రయాణికు\
డిగా చేరండి:
1. యాప్: ${yt}
2. "🧍 ప్రయాణికుడు" ఎంచుకోండి
3. ఫోన్: *${m}* · కోడ్: *${l.code}*
(వాట్సాప్\u200Cలో బుక్ చేయడానికి యాప్ అవసరం లేదు: AUTO పంపండి.)`,`✅ ${l.new?"Registered":"Your code"}! Join the Fingertip Auto app as a passenger:
1. App: ${yt}
2. Choose "🧍 Passenger"
3. Phone: *${m}* · Code: *${l.code}*
(No app needed to book on WhatsApp: send AUTO.)`)}if(Bn(i)){let l=await r.open(n);return l?.status==="CONFIRMED"?B(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):l?.status==="SEARCHING"?B(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన\
్లు ఆగండి.","Still looking for your auto, please wait a few seconds."):(await r.book(n,null,null),[{text:le(t)}])}let u=await r.awaiting(n);if(Pe(i))return u||await r.open(n)?St(n,t,r):void 0;if(!u&&!Wn.test(i)&&i.length<=200&&!(/^\d+$/.test(i)&&!/^[1-5]$/.test(i))&&(await r.open(n))?.status==="CONFIRMED"){let m=/^[1-5]$/.test(i)?kt[Number(i)-1]:null,c=m?`${m[0]} · ${m[1]}`:i,g=await r.
say(n,c);if(g.ok)return B(t,`✅ డ్రైవర్\u200Cకి పంపాం: "${m?m[0]:i}"`,`✅ Sent to your driver: "${m?m[1]:i}"`);if(g.reason==="too_many")return B(t,"చాలా మెసేజ్\u200Cలు పంపారు. డ్రైవర్\u200Cకి కాల్ చేయండి.","Too many messages. Please call the driver.")}if(u&&!u.destination_name){let m=(/^[1-9]$/.test(i)?$e[Number(
i)-1]??null:null)??J(i);return m?Fe(n,t,r,i,m,!1,u):[{text:le(t)}]}if(u&&u.destination_name){let m=(/^[1-9]$/.test(i)?$e[Number(i)-1]??null:null)??J(i);if(m){let c=await r.fromPlace(u.id,m);if(c!==null)return bt(t,r,c)}if(/^\d{1,2}$/.test(i))return[$t(t,u.destination_name)]}if(Yn(i)){let l=J(i);if(l&&!await r.open(n))return Fe(n,t,r,i,l,!1)}}async function Fe(e,t,r,n,i,o,u){if(!i)return n&&await r.
book(e,n,null),[{text:le(t,o&&!n)}];let l=u===void 0?await r.awaiting(e):u,m=l&&!l.destination_name?await r.setPlace(l.id,i):await r.book(e,n||null,i);return[$t(t,m?.destination_name??i)]}async function bt(e,t,r){if(!r){let n=await t.radiusKm();return B(e,`😔 క్షమించండి, ఇప్పుడు ${n} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి.`,
`😔 Sorry, no free autos within ${n} km right now. Send AUTO again in a few minutes.`)}return B(e,`🔔 దగ్గరలో ఉన్న ${r} ఆటోలకు చెప్పాము. 30 సెకన్లలో తెలియజేస్తాం.`,`🔔 We alerted ${r} nearby auto${r===1?"":"s"}. We'll tell you within 30 seconds.`)}async function St(e,t,r){let n=await r.cancel(e);return B(
t,n?"❌ మీ రైడ్ రద్దు చేశాము.":"రద్దు చేయడానికి రైడ్ ఏదీ లేదు.",n?"❌ Your ride is cancelled.":"You have no ride to cancel.")}function xt(e,t){return`🛺 ${e||"డ్రైవర్ / Driver"}: ${t}`.slice(0,1e3)}function Ot(e){let t=e.ride_code.split("").join(" ");switch(e.event){case"CONFIRMED":return["✅ ఆటో వ\
స్తోంది! / Auto is coming!",`డ్రైవర్ / Driver: ${e.driver_name_te||e.driver_name||""}`,`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,`📞 +${e.driver_phone??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఆటో ఎక్కినప్పుడు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver when you get in.",
"","💬 డ్రైవర్\u200Cకి చెప్పడానికి సంఖ్య పంపండి / Reply a number to tell the driver:",...kt.map(([r,n],i)=>`${i+1} – ${r} · ${n}`),"",'రద్దు చేయడానికి "రద్దు" పంపండి. / Send CANCEL to cancel.'].join(`
`);case"STARTED":return"▶\uFE0F ట్రిప్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Trip started. Have a safe ride!";case"COMPLETED":return"🙏 ప్రయాణం పూర్తయింది. ధన్యవాదాలు! మళ్ళీ కావాలంటే AUTO పంపండి. / Trip done. Thank you! Send AUTO for another.";case"\
NO_AUTO":return"😔 ఏ ఆటో అంగీకరించలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి. / No auto accepted. Please send AUTO again in a few minutes.";case"CANCELLED":return"❌ మీ రైడ్ రద్దయింది. మళ్ళీ కావాలంటే AUTO పంపండి. / Your ride was cancelled. Send AUTO to book again."}
return null}var V=(e,t,r)=>e==="te"?t:r,G=(e,t,r)=>[{text:V(e,t,r)}],ae=330*6e4,qn=e=>/^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(e.trim()),Jn=e=>/^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(e.trim()),Gn=e=>/^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.
test(e.trim()),zn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(e.trim());function te(e,t,r,n){let i=new Date(e+ae),o=Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()+t,r,n)-ae;return new Date(o).toISOString()}function Zn(e,t){let r=e.toLowerCase(),n=/(\d{1,2})(?:[:.](\d{2}))?/.exec(r.replace(/\d{1,2}\/\d{1,2}/,""));if(!n)return null;let i=Number(n[1]),o=Number(n[2]??
0);if(i>23||o>59)return null;let u=/pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(r),l=/am|ఉదయం|పొద్దున|morning/.test(r);u&&i<12&&(i+=12),l&&i===12&&(i=0);let m=/(\d{1,2})\/(\d{1,2})/.exec(r);if(m){let g=new Date(t+ae),y=Date.UTC(g.getUTCFullYear(),Number(m[2])-1,Number(m[1])),S=Date.UTC(g.getUTCFullYear(),g.getUTCMonth(),
g.getUTCDate()),d=Math.round((y-S)/864e5);return d>=0&&d<=7?te(t,d,i,o):null}if(/రేపు|tomorrow/.test(r))return te(t,1,i,o);let c=te(t,0,i,o);return Date.parse(c)>t+5*6e4?c:te(t,1,i,o)}function Xn(e){let t=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e??"");return t?new Date(Date.UTC(+t[1],+t[2]-1,+t[3],+t[4],+t[5])-ae).toISOString():null}function ne(e,t,r){let n=new Date(Date.parse(t)+ae),
i=new Date(r+ae),o=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()))/864e5),u=n.getUTCHours(),l=String(n.getUTCMinutes()).padStart(2,"0"),m=(u+11)%12+1,c=o===0?"ఈ రోజు":o===1?"రేపు":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,g=o===0?"Today":o===1?"Tomorrow":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,y=u<
12?"ఉదయం":u<16?"మధ్యాహ్నం":u<19?"సాయంత్రం":"రాత్రి";return V(e,`${c} ${y} ${m}:${l}`,`${g} ${m}:${l} ${u<12?"am":"pm"}`)}var Ke=[[6,0],[7,0],[8,0],[9,0],[18,0]],me=(e,t)=>{let r=t?Y[t]:null;return r?V(e,r.te,r.en):"—"},Oe=()=>xe.map((e,t)=>`${t+1} – ${Y[e].te} · ${Y[e].en}`).join(`
`),Qn=e=>(/^[1-9]$/.test(e)?xe[Number(e)-1]??null:null)??J(e),vt=e=>e.at?e.destination_name?!e.pickup_place&&e.pickup_lat==null?"from":"confirm":"to":"when";function z(e,t,r,n=""){let i=n?`${n}
`:"",o=t.for_whom?V(e,` (${t.for_whom} కోసం)`,` (for ${t.for_whom})`):"";switch(vt(t)){case"when":return[{text:i+V(e,`🕒 ఆటో ఎప్పుడు కావాలి${o}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):
${Ke.map(([u],l)=>`${l+1} – ${ne("te",te(r,1,u,0),r)}`).join(`
`)}
ఆపడానికి "రద్దు".`,`🕒 When do you need the auto${o}? Reply a number or type a time (e.g. tomorrow 7:30):
${Ke.map(([u],l)=>`${l+1} – ${ne("en",te(r,1,u,0),r)}`).join(`
`)}
Send CANCEL to stop.`)}];case"to":return[{text:i+V(e,`🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:
${Oe()}`,`🛺 Where to? Reply a number:
${Oe()}`)}];case"from":return[{askLocation:!0,text:i+V(e,`📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:
${Oe()}
లేదా "Send location" నొక్కండి.`,`📍 Where should the auto pick up? Reply a number:
${Oe()}
Or tap "Send location".`)}];case"confirm":{let u=t.pickup_place?me(e,t.pickup_place):V(e,"మీరు పంపిన లొకేషన్","your shared location");return[{text:i+V(e,`✅ సరిచూడండి${o}:
🕒 ${ne("te",t.at,r)}
📍 ${u} → ${me("te",t.destination_name)}
1 – బుక్ చేయండి · 2 – రద్దు`,`✅ Please check${o}:
🕒 ${ne("en",t.at,r)}
📍 ${u} → ${me("en",t.destination_name)}
1 – Book it · 2 – Cancel`)}]}}}async function At(e,t,r){let n=e.from,i=e.text.trim(),o=r.now();if(Jn(i)){let c=await r.list(n);if(!c.length)return G(t,"మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.","You have no booked autos. Send LATER to book one.");let g=c.map((y,S)=>`${S+1}. \
🕒 ${ne(t,y.at,o)} · ${y.pickup_place?me(t,y.pickup_place):"📍"} → ${me(t,y.destination_name)}${y.for_whom?` · ${y.for_whom}`:""}`);return G(t,`📅 మీ బుకింగ్స్:
${g.join(`
`)}
అన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`,`📅 Your bookings:
${g.join(`
`)}
To cancel them all, send CANCEL BOOKING.`)}if(Gn(i)){let c=await r.cancel(n);return G(t,c?"❌ మీ ముందు బుకింగ్ రద్దు చేశాం.":"రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.",c?"❌ Your booking is cancelled.":"You have no booking to cancel.")}let u=qn(i)||!!e.later,l=await r.draft(n);if(!l&&!u)return;if(u){
let c=e.later??{},g={},y=Xn(c.when);y&&(g.at=y);let S=c.to?J(c.to):null;S&&(g.destination=S);let d=c.from?J(c.from):null;d&&(g.pickup_place=d),c.for&&(g.for_whom=c.for);try{l=await r.set(n,g)}catch{delete g.at,l=await r.set(n,g)}return z(t,l,o)}if(l=l,Pe(i))return await r.drop(n),G(t,"❌ ముందు బుకింగ్ ఆపాం.","❌ Booking stopped.");if(zn(i)){await r.drop(n);return}
let m=vt(l);if(e.kind==="location"&&e.loc&&m==="from")return z(t,await r.set(n,{pickup_lat:e.loc.lat,pickup_lng:e.loc.lng}),o);if(m==="when"){let c=/^[1-5]$/.test(i)?Ke[Number(i)-1]:null,g=c?te(o,1,c[0],c[1]):Zn(i,o);if(!g)return z(t,l,o);try{return z(t,await r.set(n,{at:g}),o)}catch{return z(t,l,o,V(t,"⚠\uFE0F సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.",
"⚠\uFE0F The time must be at least 5 minutes ahead and within 7 days."))}}if(m==="to"||m==="from"){let c=Qn(i);return c?z(t,await r.set(n,m==="to"?{destination:c}:{pickup_place:c}),o):z(t,l,o)}if(i==="2")return await r.drop(n),G(t,"❌ సరే, బుక్ చేయలేదు.","❌ OK, not booked.");if(i==="1"||/^(yes|ok|అవును|సరే)$/i.test(i)){try{l=await r.confirm(n)}catch(c){
let g=String(c.message);if(g.includes("too_many"))return G(t,'మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. "నా బుకింగ్స్" పంపి చూడండి.',"You already have 3 bookings. Send MY BOOKINGS to see them.");if(g.includes("bad_time"))return await r.drop(n),G(t,"⚠\uFE0F ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోండి\
.","⚠\uFE0F That time has passed. Send LATER again and pick a new time.");throw c}return G(t,`✅ బుక్ అయింది: ${ne("te",l.at,o)}${l.for_whom?` (${l.for_whom} కోసం)`:""}.
ఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.
చూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,`✅ Booked for ${ne("en",l.at,o)}${l.for_whom?` (for ${l.for_whom})`:""}.
At that time we alert nearby autos. The driver's name, phone and PIN come here.
Send MY BOOKINGS to see it · CANCEL BOOKING to cancel.`)}return z(t,l,o)}var er="https://karimnagar-auto.lovable.app",tr=[[/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i,"driver"],[/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i,"traveler"],[/^(patient|pa|రోగి)$/i,"patient"]],Et=(e,t,r)=>e==="te"?t:r;function nr(e){let t=e.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);if(!t)return null;
let r=tr.find(([n])=>n.test(t[2]));return r?{role:r[1],name:t[3].trim()}:null}async function Tt(e,t,r){if(e.kind!=="text")return;let n=nr(e.text||"");if(!n)return;let i=(n.name||e.name||"").replace(/\s+/g," ").slice(0,40),o=i.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),u=n.role==="driver"?"DRIVER":n.role==="patient"?"PATIENT":"AUTO";if(i.length<2||o.length<2)return[{text:Et(t,`మీ పేరు ఇంగ్లీ\
ష్ అక్షరాలలో పంపండి, ఇలా:
JOIN ${u} Raju`,`Please send your name in English letters, like:
JOIN ${u} Raju`)}];let l=await r.join(e.from,n.role,i,o),m=`${er}/${n.role==="driver"?"d":""}#k=${l.key}`,c=n.role==="driver"?"డ్రైవర్":n.role==="patient"?"రోగి":"ప్రయాణికుడు",g=n.role==="driver"?"Driver":n.role==="patient"?"Patient":"Traveler",y="━━━━━━━━━━━━━━";return[...r.admins.filter(d=>d!==e.from).map(d=>({to:d,text:`📖 \
*Karimnagar Auto – new member*
${y}
📤 Sender: Rx Fingertip bot
📥 Receiver: ${i} · +${e.from}
👤 Role: ${g}
🔑 Code: *${l.code}*
🔓 Sign-in: WhatsApp link (sent to member only)
🧾 Needs: internet, location on
${y}`})),{text:Et(t,`📖 *కరీంనగర్ ఆటో*
${y}
📤 పంపినవారు: Rx Fingertip బాట్
📥 అందుకునేవారు: ${i}
👤 పాత్ర: ${c}
🔑 కోడ్: *${l.code}*
📱 వాట్సాప్: +${e.from}
🔓 సైన్ ఇన్: అవసరం లేదు – లింక్ నొక్కండి
🔗 లింక్: ${m}
🧾 కావాల్సినవి: ఫోన్ ఇంటర్నెట్, లొకేషన్ ఆన్
${y}
⚠\uFE0F ఈ లింక్ మీ ఫోన్ కోసం మాత్రమే, ఎవరికీ పంపకండి.`,`📖 *Karimnagar Auto*
${y}
📤 From: Rx Fingertip bot
📥 To: ${i}
👤 Role: ${g}
🔑 Code: *${l.code}*
📱 WhatsApp: +${e.from}
🔓 Sign-in: not needed – just tap the link
🔗 Link: ${m}
🧾 Needs: internet, location on
${y}
⚠\uFE0F This link is for your phone only – don't forward it.`)}]}var Z=(e,t,r)=>e==="te"?t:r,rr=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i,ir=/^(vault|వాల్ట్|my vault)$/i,ar=e=>/^[A-Za-z0-9]{3,12}$/.test(e.trim())&&!/^\d+$/.test(e.trim()),It=(e,t)=>t==="te"&&e.name_te||e.name;function Lt(e,t,r){let n=`${r.replace(/\/$/,"")}/p/${e.word}`;return[`💼 *${It(e,t)}\
*${e.area?` · ${e.area}`:""}`,Z(t,`తెరిచిన ఉద్యోగాలు: ${e.open_posts}`,`Open jobs: ${e.open_posts}`),"",Z(t,`🙋 ఉద్యోగం కావాలి: ${n}?tab=me&side=b`,`🙋 I want a job: ${n}?tab=me&side=b`),Z(t,`🏢 ఉద్యోగం ఇస్తాను: ${n}?tab=me&side=a`,`🏢 I am hiring: ${n}?tab=me&side=a`),"",Z(t,"🔐 చేరగానే మీకు ఉచిత *Finge\
rtip Vault* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.","🔐 Joining also gives you a free *Fingertip Vault* — your resume, certificates and papers in one place."),Z(t,"ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.",
"Forward this message to friends.")].join(`
`)}function or(e,t,r){if(e.length===0)return Z(t,"ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.","No jobs pages yet. Coming soon.");if(e.length===1)return Lt(e[0],t,r);let n=e.map(i=>`• *${i.word}* — ${It(i,t)}${i.area?` · ${i.area}`:""} (${i.open_posts})`);return[Z(t,"💼 ఉద్యోగ పేజీలు — పదం పంపండి:",
"💼 Jobs pages — send the word:"),...n].join(`
`)}function sr(e,t){let r=`${t.replace(/\/$/,"")}/vault`;return Z(e,`🔐 *Fingertip Vault* — మీ పత్రాలు, బిల్లులు, లింకులు, రెజ్యూమ్ ఒకే చోట, మీకు మాత్రమే.
ఉచితం. ఈమెయిల్\u200Cతో లాగిన్ అవ్వండి:
${r}
ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,`🔐 *Fingertip Vault* — your papers, bills, links and resume in one place, private to you.
Free. Sign in with your email:
${r}
Forward this message to friends.`)}async function Nt(e,t,r,n){if(e.kind!=="text")return;let i=(e.text||"").trim();if(rr.test(i))return or(await n.pages(),t,r);if(ir.test(i))return sr(t,r);if(!ar(i))return;let o=await n.page(i.toUpperCase());return o?Lt(o,t,r):void 0}var Ye=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],C=(e,t,r)=>e==="te"?t:r,ur=/(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i,
cr=/(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i,dr=/(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i,
Mt=e=>!!e&&ur.test(e)&&!(cr.test(e)&&!dr.test(e)),lr=/^(my papers|my files|papers|files|vault papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i,pr=/^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i,Rt=/^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i,
Ct=/^(2|no|n|cancel|వద్దు|రద్దు)$/i,jt=/^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;function mr(e){return!e.media||e.kind!=="image"&&e.kind!=="document"?null:{id:e.media.id,mime:e.media.mime,name:e.media.filename,caption:e.media.caption?.trim()||null}}function Be(e,t){let r=new Date(t+198e5),n=`${r.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][r.getUTCMonth()]} ${r.getUTCFullYear()}`;return(e.caption??e.name??"").replace(/\s+/g," ").trim().
slice(0,100)||`${e.mime==="application/pdf"?"PDF":"Photo"} · ${n}`}function gr(e){let t=e.replace(/\s+/g," ").trim();if(!t||t.length>40||jt.test(t)||/^\d+$/.test(t)||/https?:\/\/|www\./i.test(t))return null;let r=t.split(" ");return r.length>3||r.some(n=>n.length<2||n.length>30||!/^[\p{L}\p{M}\p{N}.\-]+$/u.test(n))?null:r}function fr(e,t){if(e.mime==="image/jpeg"||e.mime==="image/png")return{image:{
link:t,caption:e.title}};let r=e.mime==="application/pdf"?"pdf":e.mime.split("/")[1]??"file",n=e.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().slice(0,60)||"paper";return{document:{link:t,filename:n.toLowerCase().endsWith(`.${r}`)?n:`${n}.${r}`,caption:e.title}}}var hr=e=>C(e,"🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్\u200Cలో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ \
పదం లేకుండా మళ్ళీ పంపండి.","🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");function Ht(e,t,r){let n=t.map((i,o)=>`${o+1}. ${i.mime==="application/pdf"?"📄":"🖼\uFE0F"} ${i.title}`);return[r,...n,C(e,"కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.",
"Reply a number and the file comes right here.")].join(`
`)}async function Ut(e,t,r,n){let i=await n.link(e,t.id);return i?[fr(t,i)]:C(r,"ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.","That paper was not found. Send MY PAPERS.")}async function Dt(e,t,r,n){let i=e.from,o=await r.account(i,e.name??null),u=Date.now(),l=(await r.papers(i)).filter(_=>u-new Date(_.created_at).getTime()<45e3).length,m=0,c=0,g=0,y=!1;for(let _ of n){
let $=await r.save(i,_,Be(_,Date.now()));if($==="saved")m++;else if($==="too_big")c++;else if($==="bad_type")g++;else{y=!0;break}}let S=[];if(c&&S.push(C(t,"⚠\uFE0F ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.","⚠\uFE0F That file is over 10 MB — send a smaller one.")),g&&S.push(C(t,"⚠\uFE0F ఇది ఫోటో/PDF కాదు.","⚠\uFE0F That was\
 not a photo or PDF.")),y&&S.push(C(t,"⚠\uFE0F Vault నిండింది (500 పత్రాలు).","⚠\uFE0F Your Vault is full (500 papers).")),!m)return S.join(`
`)||null;let d=Date.now();if(l>0&&!o.created&&!S.length){let _=l+m;return _%5===0?C(t,`✅ ${_} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${_} papers saved.`):null}let h=n[0],w=!!(h.caption||h.name);return o.created&&S.unshift(C(t,"🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్\u200Cవర్డ్ అవసరం లేదు.",
"🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account, no password needed.")),S.push(n.length===1?C(t,`✅ సేవ్ అయింది: ${Be(h,d)}`,`✅ Saved: ${Be(h,d)}`):C(t,`✅ ${m} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${m} papers saved.`)),S.push(w||n.length>1?C(t,"తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. త\
ప్పు ఫైల్ అయితే UNDO.","To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO."):C(t,"చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
"Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO.")),S.join(`
`)}async function Ft(e,t,r){let n=e.from,i=mr(e);if(i){if(!Ye.includes(i.mime))return C(t,"ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.","Only photos (JPG, PNG) and PDFs can be saved.");if(Mt(i.caption)||Mt(i.name))return hr(t);let{vault:l,other:m}=await r.state(n);if(m)return;let c=l?.step==="hold"?[...l.files.filter(g=>g.id!==i.id),i]:[i];return l&&
await r.clear(n),Dt(e,t,r,c)}if(e.kind!=="text")return;let o=e.text.trim();if(lr.test(o)){let{other:l}=await r.state(n);l&&await r.clear(n);let m=await r.papers(n);return m.length?(await r.setPick(n,m),Ht(t,m,C(t,"📁 మీ పత్రాలు (తాజా 10):","📁 Your papers (latest 10):"))):(await r.clear(n),C(t,"📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ\
్ చేయండి.","📁 No papers in your Vault yet. Send or forward a photo or PDF here."))}if(pr.test(o)){let l=(await r.papers(n))[0];return l&&await r.remove(n,l.id)?(await r.clear(n),C(t,`🗑\uFE0F తీసేశాం: ${l.title}`,`🗑\uFE0F Removed: ${l.title}`)):C(t,"గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి యాప్\u200Cలోని Vault లో తీసేయవచ్చు.",
"Nothing saved here in the last hour to remove. Older papers can be removed in the Vault in the app.")}let{vault:u}=await r.state(n);if(u){if(jt.test(o)&&!Rt.test(o)&&!Ct.test(o)||e.forwarded||/https?:\/\//i.test(o)){await r.clear(n);return}if(u.step==="pick"){let l=/^\d{1,2}$/.test(o)?Number(o):0,m=l?u.ids[l-1]:void 0;if(!m){await r.clear(n);return}let c=u.items?.find(g=>g.id===m)??(await r.papers(
n)).find(g=>g.id===m);return c?Ut(n,c,t,r):C(t,"ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.","That paper was not found. Send MY PAPERS again.")}if(Ct.test(o))return await r.clear(n),C(t,"సరే, సేవ్ చేయలేదు.","OK, nothing saved.");if(!Rt.test(o)){await r.clear(n);return}return await r.clear(n),Dt(e,t,r,u.files)}}async function Kt(e,t,r){
if(e.kind!=="text"||e.media||e.forwarded)return;let n=gr(e.text);if(!n)return;let{other:i}=await r.state(e.from);if(i)return;let o=await r.find(e.from,n);if(o.length)return o.length===1?Ut(e.from,o[0],t,r):(await r.setPick(e.from,o),Ht(t,o,C(t,`📁 "${n.join(" ")}" ఉన్న పత్రాలు:`,`📁 Papers with "${n.join(" ")}":`)))}var R=(e,t,r)=>e==="te"?t:r,wr=/^(health\s*jobs?|hospital\s*jobs?|resume|హెల్త్ జాబ్స్|ఆసుపత్రి ఉద్యోగం|ఆసుపత్రి ఉద్యోగాలు|రెజ్యూమ్)$/i,_r=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,We=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],yr=/(ward|aaya|ayah|housekeep|security|attendant|cleaner|helper|sweeper|catering|cook|వార్డ్|ఆయా|సెక్యూరిటీ)/i,
br=/(driver|డ్రైవర్)/i;function Sr(e){return br.test(e)?"licence":yr.test(e)?"id":"certificate"}function Bt(e){return R(e,`👩\u200D⚕\uFE0F *BharoSearch Health Jobs*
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
Google AI reads them. Send 0 to stop.`)}var F=e=>e&&e.trim()?e.trim():"—";function Yt(e,t){let r=e.experience_years===null?"—":`${e.experience_years}`;return[R(t,"📋 *మీ వివరాలు*","📋 *Your details*"),`👤 ${F(e.name)}`,`💼 ${F(e.title)}`,`🎓 ${F(e.qualification)}`,R(t,`⏳ అనుభవం: ${r} సం.`,`⏳ Experience: ${r} yrs`),`🏥 ${F(e.past_work)}`,`🛠 ${F(
e.skills)}`,`📍 ${F(e.town)}`,`💰 ${F(e.expected_salary)}`,`🕐 ${F(e.shift)}`,`🗣 ${F(e.languages)}`,"",R(t,`సరైనవేనా?
1 – అవును ✅
2 – మళ్ళీ పంపుతాను ✏\uFE0F`,`Is this correct?
1 – Yes ✅
2 – Send again ✏\uFE0F`)].join(`
`)}function Wt(e,t){let r=Sr(e.title),n=r==="licence"?R(t,"డ్రైవింగ్ లైసెన్స్","driving licence"):r==="id"?R(t,"ఆధార్ లేదా ఏదైనా ID","Aadhaar or any ID"):R(t,"చదువు సర్టిఫికెట్ (కౌన్సిల్ రిజిస్ట్రేషన్ ఉంటే అది కూడా)","qualification certificat\
e (and council registration, if you have one)");return R(t,`🪪 ప్రూఫ్ తప్పనిసరి. మీ ${n} ఫోటో లేదా PDF పంపండి.
ఇది మా వద్ద ప్రైవేట్\u200Cగా ఉంటుంది; ఉద్యోగ ఇచ్చేవారికి మీరు ఒప్పుకున్నాకే.`,`🪪 Proof is a must. Send a photo or PDF of your ${n}.
It stays private with us; employers see it only after you agree.`)}function $r(e,t,r,n,i){let o=i.replace(/\/$/,"");return["━━━━━━━━━━━━━━",R(n,"📖 *మొదటి పేజీ*","📖 *Opening page*"),R(n,"నుండి: BharoSearch Health Jobs","From: BharoSearch Health Jobs"),R(n,`కు: ${F(e.name)} · ఉద్యోగం కోరేవారు · ${F(e.title)}`,
`To: ${F(e.name)} · Job seeker · ${F(e.title)}`),R(n,`కోడ్: *${t}*`,`Code: *${t}*`),`📱 +${r}`,R(n,"లాగిన్: ఈ వాట్సాప్ నంబర్ (పాస్\u200Cవర్డ్ లేదు)","Sign-in: this WhatsApp number (no password)"),`🔗 ${o}`,R(n,"కావాల్సింది: ✅ వివరాలు · 🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది",
"Needed: ✅ details · 🪪 proof received — ✅ Verified after our check"),"━━━━━━━━━━━━━━",R(n,'యాప్\u200Cలో "వాట్సాప్\u200Cతో లాగిన్" నొక్కితే ఈ వివరాలు అక్కడ వస్తాయి.','Tap "Login with WhatsApp" in the app and these details appear there.')].join(`
`)}var kr=e=>(e.kind==="image"||e.kind==="document")&&e.media&&We.includes(String(e.media.mime).toLowerCase().split(";")[0].trim())?{id:e.media.id,mime:String(e.media.mime).toLowerCase().split(";")[0].trim()}:null;async function Ve(e,t,r){let n=(e.kind==="text"&&e.text||"").trim();if(e.kind==="text"&&/^jobs\s+login\s+[A-Z0-9]{10}$/i.test(n))return R(t,"✅ లాగిన్ అయింది. ఇప్పుడు యాప్\u200Cకి తిరిగి వెళ్ళ\
ండి.","✅ Logged in. Go back to the app now.");if(e.kind==="text"&&wr.test(n)){let l=await r.state(e.from);return l.other&&!l.hj&&await r.clear(e.from).catch(()=>{}),await r.set(e.from,{step:"details"}),Bt(t)}let{hj:i}=await r.state(e.from);if(!i)return;if(e.kind==="text"&&_r.test(n))return await r.clear(e.from),R(t,"సరే, ఆపాం. మళ్ళీ మొదలు పెట్టడానికి HEALTH JOBS పంపండి.",
"OK, stopped. Send HEALTH JOBS to start again.");let o=kr(e);if(i.step==="details"){if(!o&&!n)return R(t,"వివరాలు టైప్ చేయండి, వాయిస్ నోట్ లేదా రెజ్యూమ్ ఫోటో / PDF పంపండి.","Type your details, or send a voice note or resume photo / PDF.");let l=await r.read(o?{media:o}:{text:n});return l?l.title.trim()?
(await r.set(e.from,{step:"confirm",p:l}),Yt(l,t)):R(t,"ఏ ఉద్యోగం కావాలి? (ఉదా: స్టాఫ్ నర్స్, ఫార్మసిస్ట్, OT అసిస్టెంట్) — ఉద్యోగం పేరుతో మళ్ళీ వివరాలు పంపండి.","Which job do you want? (e.g. staff nurse, pharmacist, OT assistant) — send \
your details again with the job."):R(t,"😔 చదవలేకపోయాం. స్పష్టమైన ఫోటో పంపండి లేదా టైప్ చేయండి.","😔 Could not read that. Send a clearer photo, or type it.")}if(i.step==="confirm")return n==="1"?(await r.set(e.from,{step:"proof",p:i.p}),Wt(i.p,t)):n==="2"?(await r.set(e.from,{step:"details"}),Bt(t)):o||n&&n.
length>15?(await r.set(e.from,{step:"details"}),Ve(e,t,r)):Yt(i.p,t);if(!o)return Wt(i.p,t);let u=await r.finish(e.from,i.p,o);return u==="too_big"?R(t,"ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The file is over 10 MB. Send a smaller photo."):u==="bad_type"?R(t,"ఫోటో (JPG/PNG) లేదా PDF మాత్రమే.","Only a p\
hoto (JPG/PNG) or PDF."):(await r.clear(e.from),$r(i.p,u.code,e.from,t,r.appUrl))}var Vt=["You read a job seeker's details for a healthcare job board in Karimnagar, Telangana, India.","The input is a resume, a photo of handwritten notes, or words typed or spoken in Telugu, English or a mix.",'Reply with JSON only: {"name":"","title":"","qualification":"","experience_years":null,"past_work":"","ski\
lls":"","town":"","expected_salary":"","shift":"","languages":""}.',"title = the job wanted, in English (e.g. Staff nurse, Pharmacist, OT assistant, Lab technician, Doctor, Ward boy, Ambulance driver).","experience_years = a number or null. past_work = hospitals/places and years, short. expected_salary = as said, e.g. ₹18,000/month.",'Write values in English letters except names and towns, which\
 keep the spelling given. Use only what is in the input; never invent. Unknown = "".',`If the input is not a person's job details at all, reply {"name":"","title":"","not_details":true}.`].join(`
`);function qt(e){if(!e||typeof e!="object")return null;let t=e;if(t.not_details===!0)return null;let r=(o,u=120)=>typeof t[o]=="string"?String(t[o]).replace(/\s+/g," ").trim().slice(0,u):"",n=Number(t.experience_years),i={name:r("name",60),title:r("title",60),qualification:r("qualification"),past_work:r("past_work",300),experience_years:t.experience_years===null||t.experience_years===void 0||t.experience_years===
""||!Number.isFinite(n)||n<0||n>60?null:Math.round(n*10)/10,skills:r("skills",200),town:r("town",60),expected_salary:r("expected_salary",60),shift:r("shift",40),languages:r("languages",80)};return i.name||i.title||i.qualification?i:null}var Pr=/https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i,xr=/\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i,Or=/\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i,
vr=/bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;function Jt(e){let t=String(e??"").slice(0,5e3),r=[];return Pr.test(t)&&r.push("link"),xr.test(t)&&r.push("otp"),Or.test(t)&&r.push("money"),vr.test(
t)&&r.push("bank"),r}var Gt=e=>e==="flagged"||e==="blocked";var X=(e,t,r)=>e==="te"?t:r,Ar=/^(find|search|hospital|hospitals|lab|labs|clinic|ambulance|108|వెతకండి|వెతుకు|ఆసుపత్రి|హాస్పిటల్|ల్యాబ్|అంబులెన్స్|క్లినిక్)(?:\s+([\s\S]{2,100}))?$/i,Er=/^(\d{1,2}|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel|రద్దు|auto|ఆటో|🛺|later|seva|సేవ|🤝|shop|my ?shop|jobs?|vault|my papers|papers|demo|hdemo|hotel|register|more|undo|తీసేయి|resume|health jobs)$/i,
Tr=/(medicine|medical shop|medical store|pharma|chemist|drug|tablet|capsule|syrup|injection|మందు|మాత్ర|మెడికల్ షాప్|ఫార్మసీ)/i,Ir=/pharmacy|drugstore|store/i;function Zt(e){return/ambulance|108|అంబులెన్స్/i.test(e)?"ambulance":/\blab\b|labs|test|scan|x-?ray|diagnos|ల్యాబ్|పరీక్ష|స్కాన్/i.test(
e)?"lab":/clinic|doctor|క్లినిక్|డాక్టర్/i.test(e)?"clinic":"hospital"}function Lr(e){let t=e.replace(/\s+/g," ").trim().slice(0,100),r=Zt(t),n=r==="ambulance"?/ambulance|అంబులెన్స్/i:r==="lab"?/\blab\b|labs|diagnos|ల్యాబ్/i:r==="clinic"?/clinic|క్లినిక్/i:/hospital|ఆసుపత్రి|హాస్పిటల్/i,
i={hospital:"hospital",lab:"diagnostic lab",clinic:"clinic",ambulance:"ambulance service"}[r];return(n.test(t)?t:`${t} ${i}`).slice(0,120)}var Nr=e=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e)}`,Mr=e=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`hospital near ${e.lat.toFixed(4)},${e.lng.toFixed(4)}`)}`,Xt=e=>X(e,"🚨 ఎమర్జెన్సీ అయితే వెంటనే 108\
 కి కాల్ చేయండి (అంబులెన్స్ ఉచితం).","🚨 Emergency? Call 108 now (free ambulance).");function Rr(e){return`${Xt(e)}

`+X(e,`🏥 ఏమి, ఎక్కడ కావాలి? ఒక లైన్ పంపండి, ఉదా:
• కంటి ఆసుపత్రి కరీంనగర్
• బ్లడ్ టెస్ట్ ల్యాబ్ హుజూరాబాద్
• పిల్లల డాక్టర్ జగిత్యాల
లేదా 📍 మీ లొకేషన్ పంపండి (దగ్గరలోని ఆసుపత్రులు).
0 – మెనూ`,`🏥 What do you need, and where? Send one line, e.g.:
• eye hospital Karimnagar
• blood test lab Huzurabad
• child doctor Jagtial
Or send your 📍 location (hospitals nearby).
0 – Menu`)}function Cr(e,t,r){return[`${t}. ${e.name.slice(0,80)}`+(e.rating!=null?` ⭐${e.rating.toFixed(1)}${e.ratingCount?` (${e.ratingCount})`:""}`:"")+(e.openNow===!0?X(r," · 🟢 ఇప్పుడు తెరిచి ఉంది"," · 🟢 open now"):e.openNow===!1?X(r," · 🔴 ఇప్పుడు మూసి ఉంది"," · 🔴 closed now"):""),e.phone?`📞 ${e.phone}`:"",e.
address?`📍 ${e.address.slice(0,90)}`:"",e.mapsUrl?`🗺\uFE0F ${e.mapsUrl}`:""].filter(Boolean).join(`
`)}function zt(e,t,r,n){let i=(t??[]).filter(u=>u.name&&!Ir.test(u.type??"")).slice(0,3),o=X(e,`

ఇంకా చూడండి: ${r}
మళ్ళీ వెతకడానికి 2 · మెనూ 0`,`

See more: ${r}
Search again: 2 · Menu: 0`);return t===null?X(e,`🗺\uFE0F Google Maps లో చూడండి: ${r}
యాప్\u200Cలో: ${n}/directory
మళ్ళీ వెతకడానికి 2 · మెనూ 0`,`🗺\uFE0F See them on Google Maps: ${r}
In the app: ${n}/directory
Search again: 2 · Menu: 0`):i.length?i.map((u,l)=>Cr(u,l+1,e)).join(`

`)+o:X(e,`ఏమీ దొరకలేదు. ఊరి పేరుతో మళ్ళీ ప్రయత్నించండి (2).
🗺\uFE0F ${r}`,`Nothing found. Try again with the town name (2).
🗺\uFE0F ${r}`)}async function Qt(e,t,r,n){let i=e.from,o=r.replace(/\/$/,""),u=e.text.trim(),l=e.media?null:Ar.exec(u),{asked:m,other:c}=await n.state(i);if(l&&/^(app|staff|యాప్)$/i.test(l[2]?.trim()??"")||!m&&!l)return;if(m&&!l){if(e.kind==="location"&&e.loc){await n.clear(i);let S=await n.places({text:"hospital",near:e.loc,lang:t}).catch(()=>null);return[{text:zt(t,S,Mr(e.loc),o)}]}if(e.
media||!u)return;if(Er.test(u)||e.forwarded||/https?:\/\//i.test(u)){await n.clear(i);return}return y(u)}let g=l[2]?.trim();if(!g)return c||await n.ask(i),[{text:Rr(t)}];return y(`${l[1]} ${g}`);async function y(S){if(await n.clear(i),Tr.test(S))return[{text:X(t,`మందుల షాపులు యాప్\u200Cలో చూడండి: ${o}/directory`,`Medical shops are in the app: ${o}/directo\
ry`)}];let d=Lr(S),h=await n.places({text:d,lang:t}).catch(()=>null);return[{text:(Zt(S)==="ambulance"?`${Xt(t)}

`:"")+zt(t,h,Nr(d),o)}]}}var en=1e6,Dr=8,jr="https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";function Hr(e){let t=new Date(e+198e5),r=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][t.getUTCDay()];return["You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",`Now in India: ${`${t.toISOString().slice(0,16).
replace("T"," ")} (${r})`}.`,'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',"Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
"Rules for say:",'- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. "2".','- Wants an auto / ride now: "ఆటో" plus the destination if named, e.g. "బస్ స్టాండ్ ఆటో".','- Only names one of the places (e.g. telling where they are now): just that place name, e.g. "కమాన్".','- Wants an auto for a later time (tomor\
row, evening, at 7 ...): "LATER", and fill when = "YYYY-MM-DDTHH:MM" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. "అమ్మ"). Leave a field "" when not said.','- Cancel / stop this ride or step: "రద్దు".','- Hello / menu\
 / help: "0". English: "ENGLISH". Telugu: "TELUGU". Stop all messages: "STOP".','- Workers, services, house rent, transport, join Seva: "SEVA". Make my shop: "SHOP". My shop: "MYSHOP". Demo shop: "DEMO". Hospital demo: "HDEMO". Hotel: "HOTEL". My bookings: "MY BOOKINGS". Register for the app: "REGISTER".','- Wants a hospital, clinic, lab, test centre or ambulance: "FIND" plus what and where, e.g. \
"FIND eye hospital Karimnagar".','- Medicines, tablets, prescriptions, medical bills or payments: "order medicine".','- Anything else (a name, an area, a product with price, a message for the driver like "నేను కింద ఉన్నాను"): the heard words as they are.','- If nothing clear was said: heard "" and say "".'].join(`
`)}async function Ur(e){let t=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e));return[...new Uint8Array(t)].map(r=>r.toString(16).padStart(2,"0")).join("")}var tn=e=>e.length>4?"…"+e.slice(-4):"…";function an(e,t,r,n){return async(i,o)=>{let u=String(i.to??"");if(n&&await n(u).catch(()=>(t("guard_held_failed"),!1)))return t("reply_held"),{id:null,status:"held",error:null};let l=(e(
"WA_TEST_RECIPIENTS")??"").split(",").map(d=>d.trim()).filter(Boolean),m=e("WHATSAPP_ACCESS_TOKEN"),c=l.includes(u)||e("WA_LIVE_SEND")==="true"&&/^\d{6,15}$/.test(u)&&!!r&&await r(u).catch(()=>!1);if(e("WA_LIVE_SEND")!=="true"||!c)return t("reply_dry_run",{to:tn(u)}),{id:null,status:"dry_run",error:null};if(!m||!o)return{id:null,status:"failed",error:"not_configured"};let g=await fetch(`https://gr\
aph.facebook.com/v21.0/${encodeURIComponent(o)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${m}`,"Content-Type":"application/json"},body:JSON.stringify(i)}),y=await g.text();if(!g.ok)return t("reply_failed",{status:g.status}),{id:null,status:"failed",error:`${g.status} ${y.slice(0,200)}`};let S=JSON.parse(y).messages?.[0]?.id??null;return t("reply_accepted",{to:tn(u)}),{id:S,status:"a\
ccepted",error:null}}}async function Fr(e,t,r){let n=new Set;if(!t.guard)return n;let i=(r("WA_TEST_RECIPIENTS")??"").split(",").map(o=>o.trim()).filter(Boolean);for(let o of fe(e).messages){if(i.includes(o.from)||n.has(o.from))continue;let u=await t.guard.check(o.from,Jt(`${o.text}
${o.media?.caption??""}`)).catch(()=>(t.log("guard_check_failed"),"ok"));Gt(u)&&(n.add(o.from),t.log("guard_held",{status:u}))}return n}async function nn(e,t,r){let n=await t.claim(e);if(n)try{await t.archive(n.payload);let i=r("APP_PUBLIC_URL")||jr,o=t.ops,u=t.seva,l=t.shops,m=t.autos,c=t.later,g=await Fr(n.payload,t,r),y=t.voice&&g.size?w=>g.has(w.from)?Promise.resolve(null):t.voice(w):t.voice,S=y&&
t.hj?async w=>{let _=await y(w);return!_||!_.heard?_:(await t.hj.state(w.from).catch(()=>null))?.hj?.step==="details"?{heard:_.heard,say:_.heard}:_}:y,d=t.find||t.hj||t.vault||t.jobs||t.kaJoin||o||u||l||m||c||t.guard?async(w,_)=>{if(g.has(w.from))return null;let $=t.hj?await Ve(w,_,t.hj):void 0;if($!==void 0)return $;let O=t.find?await Qt(w,_,i,t.find):void 0;if(O!==void 0)return O;let L=t.kaJoin?
await Tt(w,_,t.kaJoin):void 0;if(L!==void 0)return L;let I=t.jobs?await Nt(w,_,i,t.jobs):void 0;if(I!==void 0)return I;let j=c?await At(w,_,c):void 0;if(j!==void 0)return j;let D=m?await Pt(w,_,m):void 0;if(D!==void 0)return D;let U=l?await wt(w,_,i,l):void 0;if(U!==void 0)return U;let re=t.vault?await Ft(w,_,t.vault):void 0;if(re!==void 0)return re;let q=u?await ct(w,_,i,u):void 0;if(q!==void 0)return q;
let oe=t.vault?await Kt(w,_,t.vault):void 0;return oe!==void 0?oe:o?rt(w,_,i,o):void 0}:void 0,h=await Qe(n.payload,t.store,an(r,t.log,t.replyOk,t.guard?.held),i,d,S);await t.finish(e),t.log("processed",{id:e,...h})}catch(i){await t.fail(e,n.attempts+1,String(i.message).slice(0,300)),t.log("process_error",{id:e,attempt:n.attempts+1})}}async function Kr(e,t){if(!e.autoNews)return;let r=an(t,e.log,e.
replyOk,e.guard?.held);for(let{news:n,phoneNumberId:i}of await e.autoNews()){let o=Ot(n);if(!o||!/^\d{6,15}$/.test(n.phone))continue;let u=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:o,preview_url:!1}},i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`auto:${n.ride_id}:${n.event}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("auto_news",{event:n.
event,status:u.status})}if(e.autoMsgs)for(let n of await e.autoMsgs()){if(!/^\d{6,15}$/.test(n.phone))continue;let i=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:xt(n.driver_name,n.body),preview_url:!1}},n.phoneNumberId);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`automsg:${crypto.randomUUID()}`,wa_message_id:i.id,status:i.status,error:i.error}),e.log(
"auto_msg",{status:i.status})}}async function rn(e,t,r){r!==void 0&&await nn(r,e,t);for(let n of await e.pending(5))n!==r&&await nn(n,e,t)}async function on(e,t,r){let n=new URL(e.url);if(e.method==="GET"){let y=Je(n.searchParams,r("WHATSAPP_VERIFY_TOKEN"));return t.log(y?"challenge_ok":"challenge_rejected",{token_configured:!!r("WHATSAPP_VERIFY_TOKEN")}),y?new Response(y,{status:200,headers:{"con\
tent-type":"text/plain"}}):new Response("forbidden",{status:403})}if(e.method!=="POST")return new Response("method not allowed",{status:405});let i=e.headers.get("x-auto-notify");if(i!==null)return i.length>=32&&i.length<=200&&!!t.newsKeyOk&&await t.newsKeyOk(i).catch(()=>!1)?(t.background(Kr(t,r)),new Response("ok")):(t.log("auto_news_rejected"),new Response("forbidden",{status:403}));let o=r("WH\
ATSAPP_APP_SECRET");if(!o)return t.log("rejected_no_app_secret"),new Response("not configured",{status:503});if(Number(e.headers.get("content-length")??"0")>en)return new Response("too large",{status:413});let l=new Uint8Array(await e.arrayBuffer());if(l.length>en)return new Response("too large",{status:413});if(!await ze(l,e.headers.get("x-hub-signature-256"),o))return t.log("rejected_bad_signatu\
re"),new Response("bad signature",{status:401});let m;try{m=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).decode(l)}catch{return t.log("rejected_bad_utf8"),new Response("bad body",{status:400})}let c;try{c=JSON.parse(m)}catch{return t.log("rejected_bad_json"),new Response("bad json",{status:400})}let g;try{g=await t.enqueue(await Ur(m),c)}catch(y){return t.log("enqueue_failed",{err:String(y.message).
slice(0,120)}),new Response("retry",{status:500})}return g==="duplicate"?(t.log("duplicate_delivery"),t.background(rn(t,r)),new Response("ok")):(t.log("queued",{id:g.id}),t.background(rn(t,r,g.id)),new Response("ok"))}function sn(e,t,r){let n=a=>{if(a.error)throw new Error(String(a.error.message??a.error));return a},i=(a,s={})=>console.log(JSON.stringify({fn:"smooth-responder",event:a,...s})),o={async claimEvent(a,s,p){
let f=await e.from("wa_events").insert({wa_message_id:a,from_number:s,kind:p});if(!f.error)return!0;if(f.error.code!=="23505")throw new Error(f.error.message);let k=n(await e.from("wa_events").select("processed_at, processing_error").eq("wa_message_id",a).single());return!k.data.processed_at||!!k.data.processing_error},async finishEvent(a,s,p){n(await e.from("wa_events").update({intent:s,processed_at:new Date().
toISOString(),processing_error:p}).eq("wa_message_id",a))},async getContact(a){let s=n(await e.from("wa_contacts").select("opted_in, lang").eq("wa_number",a).maybeSingle());return s.data?{opted_in:s.data.opted_in,lang:s.data.lang==="en"?"en":"te"}:null},async upsertContact(a,s){let p=new Date().toISOString();n(await e.from("wa_contacts").upsert({wa_number:a,...s,...s.opted_in===!1?{opted_out_at:p}:
{},last_inbound_at:p,updated_at:p}))},async recordOutbound(a){n(await e.from("wa_outbound").upsert({to_number:a.to,kind:a.kind,reply_to:a.reply_to,wa_message_id:a.wa_message_id,status:a.status,error:a.error,status_at:new Date().toISOString()},{onConflict:"reply_to"}))},async applyStatus(a){let s=n(await e.from("wa_outbound").select("status").eq("wa_message_id",a.id).maybeSingle());if(!s.data)return;
let p=Xe(s.data.status,a.status);(p!==s.data.status||a.error)&&n(await e.from("wa_outbound").update({status:p,status_at:a.at??new Date().toISOString(),error:a.error}).eq("wa_message_id",a.id))}},u={async whoami(a){let p=(n(await e.rpc("wa_whoami",{p_number:a})).data??[])[0];return{linked:!!p?.linked,first_name:p?.first_name??""}},async claimLink(a,s){return n(await e.rpc("wa_claim_link",{p_number:a,
p_code:s})).data},async shopByCode(a){return(n(await e.rpc("preview_join_code",{p_code:a})).data??[])[0]?.shop_name??null},async unlink(a){return!!n(await e.rpc("wa_unlink_number",{p_number:a})).data},async myShops(a){return n(await e.rpc("wa_my_shops",{p_number:a})).data??[]},async submitPreorder(a,s,p,f){n(await e.rpc("wa_submit_preorder",{p_number:a,p_business:s,p_request:p,p_items:f}))},async getPending(a){
let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",a).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?null:{action:s.data.action,...s.data.payload}},async setPending(a,s){let{action:p,...f}=s;n(await e.from("wa_pending").upsert({wa_number:a,action:p,payload:f,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearPending(a){
n(await e.from("wa_pending").delete().eq("wa_number",a))},async saveMedia(a,s,p,f){let k=r?.("WHATSAPP_ACCESS_TOKEN");if(!k)return"not_configured";if(!Re.includes(p))return"bad_type";let P=n(await e.rpc("wa_whoami",{p_number:a})).data?.[0];if(!P?.linked||!P.user_id)throw new Error("not_linked");let b=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(s)}`,{headers:{Authorization:`B\
earer ${k}`}});if(!b.ok)throw new Error(`media_meta_${b.status}`);let E=await b.json();if(!E.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(E.url))throw new Error("media_url");if((E.file_size??0)>10*1024*1024)return"too_big";let v=String(E.mime_type??p).toLowerCase().split(";")[0].trim();if(!Re.includes(v))return"bad_type";let M=await fetch(E.url,{headers:{Authorization:`\
Bearer ${k}`}});if(!M.ok)throw new Error(`media_get_${M.status}`);let H=new Uint8Array(await M.arrayBuffer());if(H.length>10*1024*1024)return"too_big";let K=crypto.randomUUID(),ve=v==="application/pdf"?"pdf":v.split("/")[1].replace("jpeg","jpg"),W=`${P.user_id}/wa-${K}.${ve}`;n(await e.storage.from("patient-vault").upload(W,H,{contentType:v,upsert:!1}));let Q=`${f==="prescription"?"Prescription":f===
"report"?"Report":"Document"} from WhatsApp ${new Date().toISOString().slice(0,10)}`;try{n(await e.rpc("wa_add_record",{p_number:a,p_record:K,p_kind:f,p_title:Q,p_path:W}))}catch(Ae){throw await e.storage.from("patient-vault").remove([W]),Ae}return i("vault_saved",{kind:f}),"saved"},newRequestId(){return crypto.randomUUID()},async saveItems(a,s){let f=n(await e.rpc("wa_save_items",{p_number:a,p_items:s})).
data??{};return i("saved_items",{saved:f.ids?.length??0,duplicates:f.duplicates??0}),{ids:f.ids??[],duplicates:f.duplicates??0}},async setItemCategory(a,s,p){return Number(n(await e.rpc("wa_set_saved_category",{p_number:a,p_ids:s,p_category:p})).data??0)}},l=r?.("SEVA_WA_SECRET")??"",m=l.length>=32,c=async a=>{if(!m)throw new Error("seva_not_ready");let s=await crypto.subtle.importKey("raw",new TextEncoder().
encode(l),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),p=await crypto.subtle.sign("HMAC",s,new TextEncoder().encode(`seva-wa:${a}`));return[...new Uint8Array(p)].map(f=>f.toString(16).padStart(2,"0")).join("")},g={ready:m,async state(a){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",a).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?
{seva:null,other:!1}:s.data.action==="seva"?{seva:s.data.payload,other:!1}:{seva:null,other:!0}},async setState(a,s){n(await e.from("wa_pending").upsert({wa_number:a,action:"seva",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(a){n(await e.from("wa_pending").delete().eq("wa_number",a).eq("action","seva"))},async catalog(){return n(await e.rpc("seva_catalog")).data??
[]},async me(a){if(!m)return null;let s=(n(await e.rpc("seva_wa_me",{p_key:await c(a)})).data??[])[0];return s?{code:s.code,name:s.name,area:s.area??null,free_today:!!s.free_today}:null},async myListings(a){return n(await e.rpc("seva_my_listings",{p_key:await c(a)})).data??[]},async join(a,s,p){let f=n(await e.rpc("seva_wa_join",{p_key:await c(a),p_name:s,p_phone:ut(a),p_area:p}));return i("seva_j\
oined"),String(f.data)},async list(a,s,p,f,k){n(await e.rpc("seva_listing_set",{p_key:await c(a),p_kind:s,p_item:p,p_side:f,p_on:k}))},async addItem(a,s,p,f){return String(n(await e.rpc("seva_add_item",{p_key:await c(a),p_kind:s,p_label:p,p_side:f})).data)},async people(a,s,p){return n(await e.rpc("seva_wa_people",{p_kind:a,p_item:s,p_side:p,p_limit:5})).data??[]},async freeToday(a,s){n(await e.rpc(
"seva_free_today",{p_key:await c(a),p_on:s}))}},y=async(a,s)=>{let p=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(a)}`,{headers:{Authorization:`Bearer ${s}`}});if(!p.ok)throw new Error(`media_meta_${p.status}`);let f=await p.json();if(!f.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(f.url))throw new Error("media_url");return f},S=async(a,s)=>{let p=r?.(
"GEMINI_API_KEY")||r?.("GEMMA_API_KEY");if(!p)return"unsure";let f="";for(let P=0;P<a.length;P+=32768)f+=String.fromCharCode(...a.subarray(P,P+32768));let k="Look at this product photo from a small shop. Is the product a medicine or pharmaceutical/health product (tablets, capsules, strips, syrup, injection, ointment, medical drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICIN\
E or UNSURE.";for(let P of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((b,E,v)=>!!b&&v.indexOf(b)===E))try{let b=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${P}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":p},signal:AbortSignal.timeout(2e4),body:JSON.stringify({contents:[{role:"user",parts:[{text:k},
{inline_data:{mime_type:s,data:btoa(f)}}]}],generationConfig:{maxOutputTokens:10,temperature:0,thinkingConfig:{thinkingLevel:"minimal"}}})});if(!b.ok){i("photo_check_status",{model:P,status:b.status});continue}let E=await b.json(),v=String((E?.candidates?.[0]?.content?.parts??[]).filter(M=>!M.thought).map(M=>M.text??"").join("")).toUpperCase();return/NOT_MEDICINE|NOT MEDICINE/.test(v)?"ok":/MEDICINE/.
test(v)?"medicine":"unsure"}catch{i("photo_check_error",{model:P})}return"unsure"},d={botNumber:(r?.("BS_BOT_NUMBER")??"917842449808").replace(/\D/g,"")||"917842449808",async state(a){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",a).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{shop:null,other:!1}:s.data.action==="shop"?{shop:s.
data.payload,other:!1}:{shop:null,other:!0}},async setState(a,s){n(await e.from("wa_pending").upsert({wa_number:a,action:"shop",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(a){n(await e.from("wa_pending").delete().eq("wa_number",a).eq("action","shop"))},async me(a){return(n(await e.rpc("bs_wa_me",{p_number:a})).data??[])[0]??null},async create(a,s,p,f,k){let P=n(
await e.rpc("bs_wa_create_shop",{p_number:a,p_name:s,p_area:p,p_kind:f,p_word:k}));return i("shop_created"),String(P.data)},async keepPhoto(a,s,p){let f=r?.("WHATSAPP_ACCESS_TOKEN");if(!f||!p)return"not_configured";let k=await y(a,f);if((k.file_size??0)>5*1024*1024)return"too_big";let P=String(k.mime_type??s).toLowerCase().split(";")[0].trim();if(P!=="image/jpeg"&&P!=="image/png")return"bad_type";
let b=await fetch(k.url,{headers:{Authorization:`Bearer ${f}`}});if(!b.ok)throw new Error(`media_get_${b.status}`);let E=new Uint8Array(await b.arrayBuffer());if(E.length>5*1024*1024)return"too_big";let v=await S(E,P);if(v==="medicine")return i("shop_photo_refused"),{media_id:"",expires:"",check:v};let M=new FormData;M.append("messaging_product","whatsapp"),M.append("type",P),M.append("file",new Blob(
[E],{type:P}),P==="image/png"?"product.png":"product.jpg");let H=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(p)}/media`,{method:"POST",headers:{Authorization:`Bearer ${f}`},body:M});if(!H.ok)throw new Error(`media_upload_${H.status}`);let K=String((await H.json()).id??"");if(!/^[0-9A-Za-z_-]{1,100}$/.test(K))throw new Error("media_upload_id");return{media_id:K,expires:new Date(
Date.now()+29*864e5).toISOString(),check:v}},async addProduct(a,s,p,f,k,P){let b=n(await e.rpc("bs_wa_add_product",{p_number:a,p_section:s,p_name:p,p_price_paise:f,p_media_id:k,p_expires:P}));return i("shop_product_added"),String(b.data)},async myProducts(a){return n(await e.rpc("bs_wa_my_products",{p_number:a})).data??[]},async hide(a,s){return!!n(await e.rpc("bs_wa_hide_product",{p_number:a,p_product:s})).
data},async myRequests(a){return n(await e.rpc("bs_wa_my_requests",{p_number:a})).data??[]},async shopByWord(a){return(n(await e.rpc("bs_wa_shop",{p_word:a})).data??[])[0]??null},async sections(a){return(n(await e.rpc("bs_wa_sections",{p_shop:a})).data??[]).map(s=>({section:s.section,items:Number(s.items)}))},async products(a,s,p){return n(await e.rpc("bs_wa_products",{p_shop:a,p_section:s,p_offset:p})).
data??[]},async request(a,s){let p=(n(await e.rpc("bs_wa_request",{p_customer:a,p_product:s})).data??[])[0];if(!p)throw new Error("not_found");return i("shop_request"),p},photoUrl(a){return`${(r?.("SUPABASE_URL")??"").replace(/\/$/,"")}/storage/v1/object/public/bs-photos/${a.split("/").map(encodeURIComponent).join("/")}`}},h=a=>a&&a.id?{id:a.id,status:String(a.status),destination_name:a.destination_name??
null,ride_code:String(a.ride_code??"")}:null,w={async awaiting(a){return h(n(await e.rpc("awaiting_ride_svc",{p_passenger_phone:a})).data)},async open(a){return h(n(await e.rpc("open_ride_svc",{p_passenger_phone:a})).data)},async book(a,s,p){let f=h(n(await e.rpc("auto_wa_book_svc",{p_phone:a,p_transcript:s,p_destination:p})).data);if(!f)throw new Error("auto_book_failed");return i("auto_booked",{
place:p??"?"}),f},async setPlace(a,s){return h(n(await e.rpc("set_destination_svc",{p_ride_id:a,p_destination:s})).data)},async search(a,s,p){let f=n(await e.rpc("start_search_svc",{p_ride_id:a,p_lat:s,p_lng:p})).data??[];return i("auto_search",{drivers:f.length}),f.length},async fromPlace(a,s){let p=n(await e.rpc("auto_wa_pickup_svc",{p_ride_id:a,p_place:s})).data;return i("auto_pickup_place",{place:s,
drivers:p}),p==null?null:Number(p)},async radiusKm(){let a=n(await e.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());return Math.round(Number(a.data?.search_radius_m??3e3)/100)/10},async cancel(a){return!!n(await e.rpc("cancel_by_phone_svc",{p_passenger_phone:a})).data?.ok},async say(a,s){let p=n(await e.rpc("auto_wa_ride_say_svc",{p_phone:a,p_body:s})).data??{};return i(
"auto_say",{ok:!!p.ok}),{ok:!!p.ok,reason:p.reason}},async register(a,s){let p=n(await e.rpc("auto_wa_register_svc",{p_phone:a,p_name:s})).data??{};return i("auto_register",{ok:!!p.ok,new:!!p.new}),{ok:!!p.ok,code:p.code,new:!!p.new,reason:p.reason}},async hear(a){let s=r?.("SARVAM_API_KEY"),p=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!p)return null;try{let f=await y(a,p);if((f.file_size??0)>2e5)return"";
let k=await fetch(f.url,{headers:{Authorization:`Bearer ${p}`}});if(!k.ok)return"";let P=new Uint8Array(await k.arrayBuffer());if(P.length>2e5)return"";let b=String(f.mime_type??"audio/ogg").split(";")[0].trim(),E=new FormData;E.append("file",new Blob([P],{type:b}),"voice.ogg"),E.append("model","saaras:v4"),E.append("language_code","te-IN");let v=await fetch("https://api.sarvam.ai/speech-to-text",
{method:"POST",headers:{"api-subscription-key":s},body:E,signal:AbortSignal.timeout(15e3)});return v.ok?String((await v.json()).transcript??"").trim().slice(0,300):(i("auto_voice_status",{status:v.status}),"")}catch{return i("auto_voice_error"),""}}},_=async a=>{let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim(),p=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!p||!a.media)return null;let f=await y(
a.media.id,p);if((f.file_size??0)>1e6)return{heard:"",say:""};let k=await fetch(f.url,{headers:{Authorization:`Bearer ${p}`}});if(!k.ok)return null;let P=new Uint8Array(await k.arrayBuffer());if(P.length>1e6)return{heard:"",say:""};let b="";for(let v=0;v<P.length;v+=32768)b+=String.fromCharCode(...P.subarray(v,v+32768));let E=String(f.mime_type??a.media.mime??"audio/ogg").split(";")[0].trim()||"au\
dio/ogg";for(let v of[r?.("VOICE_AI_MODEL"),"gemini-3-flash-preview","gemini-3.8-flash","gemini-3.5-flash"].filter((M,H,K)=>!!M&&K.indexOf(M)===H))try{let M=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${v}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(25e3),body:JSON.stringify({contents:[{role:"use\
r",parts:[{text:Hr(Date.now())},{inline_data:{mime_type:E,data:btoa(b)}}]}],generationConfig:{maxOutputTokens:400,temperature:0,responseMimeType:"application/json"}})});if(!M.ok){i("voice_status",{model:v,status:M.status});continue}let H=await M.json(),K=String((H?.candidates?.[0]?.content?.parts??[]).filter(se=>!se.thought).map(se=>se.text??"").join("")).trim(),ve=JSON.parse(K.replace(/^```(?:json)?|```$/g,
"").trim()),W=(se,un)=>String(ve[se]??"").trim().slice(0,un),ge=W("heard",500),Q=W("say",500);i("voice_heard",{model:v,heard_chars:ge.length,understood:!!Q,later:Q==="LATER"});let Ae={when:W("when",20),to:W("to",40),from:W("from",40),for:W("for",40)};return Q==="LATER"?{heard:ge,say:Q,later:Ae}:{heard:ge,say:Q}}catch{i("voice_error",{model:v})}return null},$=a=>a&&a.id?{id:String(a.id),for_whom:a.
for_whom??null,destination_name:a.destination_name??null,pickup_place:a.pickup_place??null,pickup_lat:a.pickup_lat==null?null:Number(a.pickup_lat),pickup_lng:a.pickup_lng==null?null:Number(a.pickup_lng),at:a.at??null}:null,O={now:()=>Date.now(),async draft(a){return $(n(await e.rpc("auto_later_get_svc",{p_phone:a})).data)},async set(a,s){let p=$(n(await e.rpc("auto_later_set_svc",{p_phone:a,p_patch:s})).
data);if(!p)throw new Error("later_set_failed");return p},async confirm(a){let s=$(n(await e.rpc("auto_later_confirm_svc",{p_phone:a})).data);if(!s)throw new Error("later_confirm_failed");return i("auto_later_booked"),s},async cancel(a){return Number(n(await e.rpc("auto_later_cancel_svc",{p_phone:a})).data??0)},async drop(a){return Number(n(await e.rpc("auto_later_drop_svc",{p_phone:a})).data??0)},
async list(a){return(n(await e.rpc("auto_later_list_svc",{p_phone:a})).data??[]).map($).filter(s=>!!s)}},L={async page(a){let s=n(await e.rpc("mx_page",{p_word:a})).data;return s?{word:s.word,name:s.name,name_te:s.name_te,area:s.area,open_posts:Number(s.open_posts)||0}:null},async pages(){return(n(await e.rpc("mx_wa_pages")).data??[]).map(s=>({...s,open_posts:Number(s.open_posts)||0}))}},I=r?.("GO\
OGLE_PLACES_API_KEY"),j={async state(a){let s=n(await e.from("wa_pending").select("action, expires_at").eq("wa_number",a).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{asked:!1,other:!1}:s.data.action==="find"?{asked:!0,other:!1}:{asked:!1,other:!0}},async ask(a){n(await e.from("wa_pending").upsert({wa_number:a,action:"find",payload:{},expires_at:new Date(Date.now()+
15*6e4).toISOString()}))},async clear(a){n(await e.from("wa_pending").delete().eq("wa_number",a).eq("action","find"))},async places({text:a,near:s,lang:p}){if(!I)return null;let f=s?{latitude:s.lat,longitude:s.lng}:{latitude:18.4386,longitude:79.1288},k=await fetch("https://places.googleapis.com/v1/places:searchText",{method:"POST",headers:{"Content-Type":"application/json","X-Goog-Api-Key":I,"X-G\
oog-FieldMask":["places.displayName","places.formattedAddress","places.nationalPhoneNumber","places.rating","places.userRatingCount","places.googleMapsUri","places.currentOpeningHours.openNow","places.primaryType"].join(",")},body:JSON.stringify({textQuery:a.slice(0,120),languageCode:p==="te"?"te":"en",regionCode:"IN",pageSize:5,locationBias:{circle:{center:f,radius:s?1e4:5e4}}}),signal:AbortSignal.
timeout(8e3)});if(!k.ok)return i("find_places_failed",{status:k.status}),null;let P=await k.json();return i("find_places",{n:P.places?.length??0,near:!!s}),(P.places??[]).map(b=>({name:String(b.displayName?.text??""),address:String(b.formattedAddress??""),phone:b.nationalPhoneNumber??null,rating:typeof b.rating=="number"?b.rating:null,ratingCount:typeof b.userRatingCount=="number"?b.userRatingCount:
null,openNow:typeof b.currentOpeningHours?.openNow=="boolean"?b.currentOpeningHours.openNow:null,mapsUrl:typeof b.googleMapsUri=="string"&&/^https:\/\//.test(b.googleMapsUri)?b.googleMapsUri:null,type:typeof b.primaryType=="string"?b.primaryType:null}))}},D=["vault_hold","vault_pick"],U=async a=>(n(await e.rpc("wa_whoami",{p_number:a})).data??[])[0]?.user_id??null,re={async state(a){let s=n(await e.
from("wa_pending").select("action, payload, expires_at").eq("wa_number",a).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{vault:null,other:!1}:D.includes(s.data.action)?{vault:s.data.payload,other:!1}:{vault:null,other:!0}},async setPick(a,s){let p=s.slice(0,10).map(f=>({id:f.id,title:f.title.slice(0,120),mime:f.mime,created_at:f.created_at}));n(await e.from("wa_pe\
nding").upsert({wa_number:a,action:"vault_pick",payload:{step:"pick",ids:p.map(f=>f.id),items:p},expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clear(a){n(await e.from("wa_pending").delete().eq("wa_number",a).in("action",D))},async account(a,s){if(await U(a))return{created:!1};let p=n(await e.rpc("wa_auto_account_user",{p_number:a})).data??null,f=!1;if(!p){let k=await e.auth.admin.
createUser({phone:a,phone_confirm:!0,user_metadata:{source:"whatsapp",...s?{full_name:s}:{}}});if(k.error&&i("wa_account_create_error",{err:String(k.error.message).slice(0,120)}),p=k.data?.user?.id??n(await e.rpc("wa_auto_account_user",{p_number:a})).data??null,!p)throw new Error("wa_account_failed");f=!k.error}return n(await e.rpc("wa_auto_link",{p_number:a,p_user:p})),i("wa_account",{created:f}),
{created:f}},async save(a,s,p){let f=r?.("WHATSAPP_ACCESS_TOKEN");if(!f)throw new Error("not_configured");let k=await U(a);if(!k)throw new Error("not_linked");let P=await y(s.id,f);if((P.file_size??0)>10*1024*1024)return"too_big";let b=String(P.mime_type??s.mime).toLowerCase().split(";")[0].trim();if(!Ye.includes(b))return"bad_type";let E=await fetch(P.url,{headers:{Authorization:`Bearer ${f}`}});
if(!E.ok)throw new Error(`media_get_${E.status}`);let v=new Uint8Array(await E.arrayBuffer());if(v.length>10*1024*1024)return"too_big";if(v.length<1)return"bad_type";let M=b==="application/pdf"?"pdf":b.split("/")[1].replace("jpeg","jpg"),H=`${k}/wa-${crypto.randomUUID()}.${M}`;n(await e.storage.from("customer-vault").upload(H,v,{contentType:b,upsert:!1}));try{n(await e.rpc("wa_add_document",{p_number:a,
p_path:H,p_mime:b,p_size:v.length,p_title:p}))}catch(K){if(await e.storage.from("customer-vault").remove([H]),String(K.message).includes("vault_full"))return"limit";throw K}return i("vault_paper_saved",{pdf:b==="application/pdf"}),"saved"},async papers(a){return n(await e.rpc("wa_my_documents",{p_number:a})).data??[]},async find(a,s){return n(await e.rpc("wa_find_documents",{p_number:a,p_words:s})).
data??[]},async remove(a,s){let p=n(await e.rpc("wa_delete_document",{p_number:a,p_doc:s})).data;if(!p)return!1;let f=await e.storage.from("customer-vault").remove([p]);return f.error&&i("vault_remove_file_error",{err:String(f.error.message).slice(0,120)}),i("vault_paper_removed"),!0},async link(a,s){let p=n(await e.rpc("wa_document_path",{p_number:a,p_doc:s})).data;return p?n(await e.storage.from(
"customer-vault").createSignedUrl(p,600)).data?.signedUrl??null:null}},q=m?{admins:(r?.("WA_ADMIN_NUMBERS")||r?.("WA_TEST_RECIPIENTS")||"").split(",").map(a=>a.trim()).filter(a=>/^\d{6,15}$/.test(a)),async join(a,s,p,f){let k=await crypto.subtle.importKey("raw",new TextEncoder().encode(l),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),P=await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(`ka-wa:${a}`)),
b=[...new Uint8Array(P)].map(v=>v.toString(16).padStart(2,"0")).join(""),E=String(n(await e.rpc("ka_join",{p_key:b,p_role:s,p_name:p,p_letters:f})).data);return i("ka_join",{role:s}),{code:E,key:b}}}:void 0,oe=async(a,s)=>{let p=r?.("WHATSAPP_ACCESS_TOKEN");if(!p)throw new Error("not_configured");let f=await y(a,p);if((f.file_size??0)>10*1024*1024)return"too_big";let k=String(f.mime_type??s).toLowerCase().
split(";")[0].trim();if(!We.includes(k))return"bad_type";let P=await fetch(f.url,{headers:{Authorization:`Bearer ${p}`}});if(!P.ok)throw new Error(`media_get_${P.status}`);let b=new Uint8Array(await P.arrayBuffer());return b.length>10*1024*1024?"too_big":b.length<1?"bad_type":{bytes:b,mime:k}};return{hj:{appUrl:r?.("HJ_APP_URL")||"https://karimnagar-health-connect.lovable.app",async state(a){let s=n(
await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",a).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{hj:null,other:!1}:s.data.action==="hj_resume"?{hj:s.data.payload,other:!1}:{hj:null,other:!0}},async set(a,s){n(await e.from("wa_pending").upsert({wa_number:a,action:"hj_resume",payload:s,expires_at:new Date(Date.now()+60*6e4).toISOString()}))},
async clear(a){n(await e.from("wa_pending").delete().eq("wa_number",a))},async read(a){let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim();if(!s)return null;let p=[{text:Vt}];if("text"in a)p.push({text:`Details:
`+a.text.slice(0,4e3)});else{let f=await oe(a.media.id,a.media.mime);if(typeof f=="string")return null;let k="";for(let P=0;P<f.bytes.length;P+=32768)k+=String.fromCharCode(...f.bytes.subarray(P,P+32768));p.push({inline_data:{mime_type:f.mime,data:btoa(k)}})}for(let f of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((k,P,b)=>!!k&&b.indexOf(k)===P))try{let k=await fetch(`h\
ttps://generativelanguage.googleapis.com/v1beta/models/${f}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(4e4),body:JSON.stringify({contents:[{role:"user",parts:p}],generationConfig:{maxOutputTokens:800,temperature:0,responseMimeType:"application/json"}})});if(!k.ok){i("hj_read_status",{model:f,status:k.status});continue}let P=await k.
json(),b=String((P?.candidates?.[0]?.content?.parts??[]).filter(v=>!v.thought).map(v=>v.text??"").join("")).trim(),E=qt(JSON.parse(b.replace(/^```(?:json)?|```$/g,"").trim()));return i("hj_read",{model:f,ok:!!E}),E}catch{i("hj_read_error",{model:f})}return null},async finish(a,s,p){let f=await oe(p.id,p.mime);if(typeof f=="string")return f;let k=f.mime==="application/pdf"?"pdf":f.mime.split("/")[1].
replace("jpeg","jpg"),P=`${a}/${crypto.randomUUID()}.${k}`;n(await e.storage.from("hj-proofs").upload(P,f.bytes,{contentType:f.mime,upsert:!1}));let E=[...n(await e.from("hj_wa_profiles").select("proof_paths").eq("wa_number",a).maybeSingle()).data?.proof_paths??[],P].slice(-5),v=n(await e.from("hj_wa_profiles").upsert({wa_number:a,profile:s,proof_paths:E,status:"pending",updated_at:new Date().toISOString()},
{onConflict:"wa_number"}).select("code").single());return i("hj_profile_saved",{pdf:f.mime==="application/pdf"}),{code:v.data.code}}},kaJoin:q,jobs:L,vault:re,find:j,store:o,ops:u,seva:g,shops:d,autos:w,voice:_,later:O,background:t,log:i,async autoMsgs(){let a=n(await e.rpc("auto_wa_msgs_due_svc")).data??[],s=[];for(let p of a){let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("f\
rom_number",p.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({...p,phoneNumberId:f.data?.phone_number_id??null})}return s},async replyOk(a){return n(await e.rpc("wa_reply_ok",{p_number:a})).data===!0},guard:{async check(a,s){return String(n(await e.rpc("wa_guard_check",{p_number:a,p_signals:s})).data??"ok")},async held(a){return n(await e.rpc("wa_guard_held",{p_number:a})).
data===!0}},async newsKeyOk(a){return n(await e.rpc("auto_wa_key_ok",{p_key:a})).data===!0},async autoNews(){let a=n(await e.rpc("auto_wa_due_svc")).data??[],s=[];for(let p of a){let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",p.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:p,phoneNumberId:f.data?.phone_number_id??null})}return s},
async enqueue(a,s){let p=await e.from("whatsapp_webhook_queue").insert({event_key:a,payload:s}).select("id").single();return p.error?.code==="23505"?"duplicate":(n(p),{id:p.data.id})},async claim(a){return n(await e.from("whatsapp_webhook_queue").update({status:"processing"}).eq("id",a).eq("status","pending").lte("available_at",new Date().toISOString()).select("id, payload, attempts").maybeSingle()).
data??null},async pending(a){return(n(await e.from("whatsapp_webhook_queue").select("id").eq("status","pending").lte("available_at",new Date().toISOString()).order("attempts").order("created_at").limit(a)).data??[]).map(p=>p.id)},async finish(a){n(await e.from("whatsapp_webhook_queue").update({status:"completed",processed_at:new Date().toISOString(),last_error:null}).eq("id",a))},async fail(a,s,p){
let f=Math.min(3600,30*2**s);n(await e.from("whatsapp_webhook_queue").update({status:s>=Dr?"failed":"pending",attempts:s,last_error:p,available_at:new Date(Date.now()+f*1e3).toISOString()}).eq("id",a))},async archive(a){let{messages:s,statuses:p}=fe(a),f=(a?.entry??[]).flatMap(k=>k?.changes??[]).map(k=>k?.value??{});for(let k of f){let P=k?.metadata?.phone_number_id??null;for(let b of k?.messages??
[]){if(!s.some(v=>v.id===b?.id))continue;let E=Number(b.timestamp);n(await e.from("whatsapp_inbox").upsert({wa_message_id:b.id,phone_number_id:P,from_number:b.from,contact_name:k?.contacts?.[0]?.profile?.name??null,msg_type:b.type??null,text_body:b.text?.body??null,media_id:b.image?.id??b.document?.id??b.audio?.id??b.video?.id??null,sent_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,
raw:b},{onConflict:"wa_message_id",ignoreDuplicates:!0}))}for(let b of k?.statuses??[]){if(!p.some(M=>M.id===b?.id))continue;let E=Number(b.timestamp),v=b.errors?.[0];n(await e.from("whatsapp_status").insert({wa_message_id:b.id,phone_number_id:P,recipient:b.recipient_id??null,status:b.status??null,error_code:v?.code??null,error_title:v?.title??null,error_message:v?.message??null,error_details:v?.error_data?.
details??null,status_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:b}))}}}}}Deno.serve(e=>{let t=i=>Deno.env.get(i),r=Br(t("SUPABASE_URL"),t("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:!1}});return on(e,sn(r,i=>{let o=globalThis.EdgeRuntime;o?.waitUntil?o.waitUntil(i):i.catch(()=>{})},t),t)});
