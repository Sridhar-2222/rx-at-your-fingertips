// Built by scripts/bundle-bot.mjs from whatsapp/smooth-responder-v28 — do not edit; change the source and rebuild.
import{createClient as Xr}from"npm:@supabase/supabase-js@2";var xn={patient:"patient",chemist:"chemist",distributor:"distributor",doctor:"doctor",hospital:"hospital",business:"business",search:"visitor"};function tt(e,t){if(!t||e.get("hub.mode")!=="subscribe"||!nt(e.get("hub.verify_token")??"",t))return null;let r=e.get("hub.challenge");return r&&/^[A-Za-z0-9_-]{1,200}$/.test(r)?r:null}function nt(e,t){if(e.length!==t.length)return!1;let r=0;for(let n=0;n<
e.length;n++)r|=e.charCodeAt(n)^t.charCodeAt(n);return r===0}async function On(e,t){let r=await crypto.subtle.importKey("raw",new TextEncoder().encode(e),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=typeof t=="string"?new TextEncoder().encode(t):t,i=await crypto.subtle.sign("HMAC",r,n);return[...new Uint8Array(i)].map(a=>a.toString(16).padStart(2,"0")).join("")}async function rt(e,t,r){if(!r||!t)return!1;
let n=/^sha256=([0-9a-fA-F]{64})$/.exec(t.trim())?.[1];if(!n)return!1;let i=await On(r,e);return nt(n.toLowerCase(),i)}function ye(e){let t=[],r=[],n=e?.entry;if(!Array.isArray(n))return{messages:t,statuses:r};for(let i of n)for(let a of Array.isArray(i?.changes)?i.changes:[]){let u=a?.value??{},p=typeof u.metadata?.phone_number_id=="string"?u.metadata.phone_number_id:null,m=Array.isArray(u.contacts)?
u.contacts:[];for(let c of Array.isArray(u.messages)?u.messages:[]){if(typeof c?.id!="string"||typeof c.from!="string"||!/^\d{6,15}$/.test(c.from))continue;let g=String(c.type??"unknown"),w=g==="text"?String(c.text?.body??""):g==="interactive"?String(c.interactive?.button_reply?.id??c.interactive?.list_reply?.id??""):g==="button"?String(c.button?.payload??""):"",y=g==="image"?c.image:g==="document"?
c.document:g==="audio"?c.audio:null,l=y&&typeof y.id=="string"&&/^[0-9A-Za-z_-]{1,100}$/.test(y.id)?{id:y.id,mime:String(y.mime_type??"").toLowerCase().split(";")[0].trim(),filename:typeof y.filename=="string"?y.filename.slice(0,120):null,...typeof y.caption=="string"&&y.caption.trim()?{caption:y.caption.slice(0,1e3)}:{}}:void 0,h=c.context?.forwarded===!0||c.context?.frequently_forwarded===!0,_=Number(
c.location?.latitude),b=Number(c.location?.longitude),$=g==="location"&&Number.isFinite(_)&&Number.isFinite(b)&&Math.abs(_)<=90&&Math.abs(b)<=180?{lat:_,lng:b}:void 0,x=m.find(N=>N?.wa_id===c.from)?.profile?.name,T=typeof x=="string"&&x.trim()?x.trim().slice(0,40):void 0;t.push({id:c.id,from:c.from,text:w.slice(0,4e3),kind:g,phoneNumberId:p,...l?{media:l}:{},...h?{forwarded:!0}:{},...$?{loc:$}:{},
...T?{name:T}:{}})}for(let c of Array.isArray(u.statuses)?u.statuses:[]){if(typeof c?.id!="string")continue;let g=Array.isArray(c.errors)?c.errors[0]:null,w=Number(c.timestamp);r.push({id:c.id,status:String(c.status??""),at:Number.isFinite(w)&&w>0?new Date(w*1e3).toISOString():null,error:g?`${g.code??""} ${g.title??""}`.trim():null})}}return{messages:t,statuses:r}}function An(e){let t=e.trim().toLowerCase();
if(/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(t))return"stop";if(/^(start|subscribe)$/.test(t))return"start";if(/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(t))return"menu";if(t==="lang_te"||t==="తెలుగు"||t==="telugu")return"lang_te";if(t==="lang_en"||t==="english")return"lang_en";if(t==="1"||/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.
test(t))return"patient";if(t==="2"||/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(t))return"chemist";if(t==="3"||/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(t))return"distributor";if(t==="4"||/^(doctor|clinic|డాక్టర్|క్లినిక్)$/.test(t))return"doctor";if(t==="5"||/^(hospital|ఆసుపత్రి|హాస్పిటల్)$/.
test(t))return"hospital";if(t==="6"||/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(t))return"business";if(t==="7"||/^(search|find|ambulance|108|వెతకండి)$/.test(t))return"search";if(t==="hotel"||t==="హోటల్")return"hotel";if(/^(demo|డెమో|shop demo)$/.test(t))return"demo";let r=/^d\s*([1-4])$/.exec(t);if(r)return`demo_${r[1]}`;if(/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.
test(t))return"hdemo";let n=/^h\s*([1-5])$/.exec(t);return n?`hdemo_${n[1]}`:"unknown"}var it="https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site",et={search:"/directory",chemist:"/roles/chemist",distributor:"/roles/distributor",patient:"/roles/patient",doctor:"/roles/doctor",hospital:"/roles/hospital",business:"/business-app"},H={patient:["రోగి / కుటుంబం","Patient \
/ family"],chemist:["మెడికల్ షాప్","Medical shop"],distributor:["డిస్ట్రిబ్యూటర్","Distributor"],doctor:["డాక్టర్ / క్లినిక్","Doctor / clinic"],hospital:["ఆసుపత్రి","Hospital"],business:["ఇతర షాప్ / వ్యాపారం","Other shop / business"],search:["ఆసుపత్రి, అంబులెన్స్ వెతకడం",
"Find hospital / ambulance"]},En={te:{demo:`🛍\uFE0F లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం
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
Menu: DEMO`}},Tn={te:{hdemo:`🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం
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
Menu: HDEMO`}},In=e=>e==="demo"||e.startsWith("demo_")||e==="hdemo"||e.startsWith("hdemo_");function de(e,t,r){let n=t==="te",i=a=>`${r.replace(/\/$/,"")}${a}`;switch(e){case"stop":return n?"మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి.":"You will not get more messages. Send START to opt back in.";case"start":case"menu":case"\
unknown":return n?`Rx Fingertip కు స్వాగతం 🙏
మీరు ఎవరు? ఒక సంఖ్య పంపండి:
1 – ${H.patient[0]}
2 – ${H.chemist[0]}
3 – ${H.distributor[0]}
4 – ${H.doctor[0]}
5 – ${H.hospital[0]}
6 – ${H.business[0]}
7 – ${H.search[0]}
8 – 🤝 ఫింగర్\u200Cటిప్ సేవ (పని, సేవలు, అద్దె, రవాణా)
🛺 ఆటో కావాలంటే AUTO అని పంపండి లేదా ఎక్కడికి వెళ్ళాలో వాయిస్ మెసేజ్ పంపండి. ముందుగా (రేపు) బుక్ చేయడానికి LATER.
💼 ఉద్యోగాలు: JOBS పంపండి. ఆసుపత్రి ఉద్యోగం కావాలా? HEALTH JOBS పంపండి.
📁 ఫోటో లేదా PDF పంపితే మీ ఉచిత Fingertip Vault లో దాచుకోవచ్చు (చూడడానికి MY PAPERS).
English కోసం ENGLISH. ఆపడానికి STOP.`:`Welcome to Rx Fingertip 🙏
Who are you? Reply one number:
1 – ${H.patient[1]}
2 – ${H.chemist[1]}
3 – ${H.distributor[1]}
4 – ${H.doctor[1]}
5 – ${H.hospital[1]}
6 – ${H.business[1]}
7 – ${H.search[1]}
8 – 🤝 Fingertip Seva (work, services, rent, transport)
🛺 Need an auto? Send AUTO, or a voice note saying where to go. To book for later (e.g. tomorrow), send LATER.
💼 Jobs: send JOBS. Looking for a hospital job? Send HEALTH JOBS.
📁 Send a photo or PDF to keep it in your free Fingertip Vault (MY PAPERS to see them).
Send TELUGU for Telugu. Send STOP to opt out.`;case"demo":case"demo_1":case"demo_2":case"demo_3":case"demo_4":return En[t][e];case"hdemo":case"hdemo_1":case"hdemo_2":case"hdemo_3":case"hdemo_4":case"hdemo_5":return Tn[t][e];case"hotel":return(n?"Fingertip Easy Hotel యాప్ తెరవండి: ":"Open Fingertip Easy Hotel: ")+it;case"lang_te":return de("menu","te",r);case"lang_en":return de(
"menu","en",r);case"search":case"patient":case"chemist":case"distributor":case"doctor":case"hospital":case"business":{let a=H[e][n?0:1];return n?`✅ ${a}
మీ యాప్ ఇక్కడ తెరవండి (ఉచితం):
${i(et[e])}${e==="business"?`
🛍\uFE0F వాట్సాప్\u200Cలో ఉచిత షాప్ కోసం SHOP పంపండి.`:""}
మెనూ కోసం 0 పంపండి.`:`✅ ${a}
Open your app here (free):
${i(et[e])}${e==="business"?`
🛍\uFE0F For a free shop on WhatsApp, send SHOP.`:""}
Send 0 for the menu.`}}}var Nn={app_notice:{category:"UTILITY",params:["ref"]}};function ot(e,t,r,n){let i=Nn[t];if(!/^\d{6,15}$/.test(e))throw new Error("bad_number");if(r.length!==i.params.length||r.some(a=>!/^[A-Za-z0-9 \-#/]{1,40}$/.test(a)))throw new Error("bad_params");return{messaging_product:"whatsapp",to:e,type:"template",template:{name:t,language:{code:n==="te"?"te":"en"},components:[{type:"\
body",parameters:r.map(a=>({type:"text",text:a}))}]}}}var Le={dry_run:0,accepted:1,sent:2,delivered:3,read:4,failed:5};function at(e,t){return t in Le&&(Le[t]??0)>(Le[e]??0)?t:e}function Dn(e,t){let r=t.replace(/\s+/g," ").trim().slice(0,300);return r?e==="te"?`🎤 మీరు చెప్పింది: "${r}"`:`🎤 I heard: "${r}"`:e==="te"?"🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా ట\
ైప్ చేయండి. మెనూ కోసం 0.":"🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu."}function Re(e,t){let r=e.to??t;if(!/^\d{6,15}$/.test(r))return null;let n={messaging_product:"whatsapp",to:r};if(e.image){let i=e.image.id&&/^[0-9A-Za-z_-]{1,100}$/.test(e.image.id)?{id:e.image.id}:e.image.link&&/^https:\/\/[^\s]+$/.test(e.image.link)?
{link:e.image.link}:null;return i?{...n,type:"image",image:{...i,...e.image.caption?{caption:e.image.caption.slice(0,1e3)}:{}}}:null}if(e.document)return/^https:\/\/[^\s]+$/.test(e.document.link)?{...n,type:"document",document:{link:e.document.link,...e.document.filename?{filename:e.document.filename.slice(0,120)}:{},...e.document.caption?{caption:e.document.caption.slice(0,1e3)}:{}}}:null;if(!e.text)
return null;if(e.askLocation)return{...n,type:"interactive",interactive:{type:"location_request_message",body:{text:e.text.slice(0,1024)},action:{name:"send_location"}}};if(e.buttons?.length){let i=e.buttons.slice(0,3).filter(a=>/^[\x21-\x7e]{1,256}$/.test(a.id)&&a.title.trim());if(i.length)return{...n,type:"interactive",interactive:{type:"button",body:{text:e.text.slice(0,1024)},action:{buttons:i.
map(a=>({type:"reply",reply:{id:a.id,title:a.title.trim().slice(0,20)}}))}}}}return{...n,type:"text",text:{body:e.text.slice(0,4096),preview_url:!1}}}async function st(e,t,r,n,i,a){let{messages:u,statuses:p}=ye(e);for(let m of p)await t.applyStatus(m);for(let m of u){if(!await t.claimEvent(m.id,m.from,m.kind))continue;let c=m;if(a&&c.kind==="audio"&&c.media){let w=await t.getContact(c.from),y=!w||
w.opted_in?await a(c).catch(()=>null):null;if(y){let l=w?.lang??"te",h=await r({messaging_product:"whatsapp",to:c.from,type:"text",text:{body:Dn(l,y.say?y.heard||y.say:""),preview_url:!1}},c.phoneNumberId);if(await t.recordOutbound({to:c.from,kind:"reply",reply_to:`${c.id}#heard`,wa_message_id:h.id,status:h.status,error:h.error}),!y.say){await t.upsertContact(c.from,w?{}:{opted_in:!0,lang:l}),await t.
finishEvent(c.id,"voice_unheard",null);continue}let{media:_,...b}=c;c=y.say==="LATER"?{...b,kind:"text",text:"LATER",later:y.later??{}}:{...b,kind:"text",text:y.say.slice(0,4e3)}}}let g=An(c.text);try{let w=await t.getContact(c.from),y=w?.lang??"te";if(g==="lang_te"&&(y="te"),g==="lang_en"&&(y="en"),g==="stop"?await t.upsertContact(c.from,{opted_in:!1,lang:y}):g==="start"||!w?await t.upsertContact(
c.from,{opted_in:!0,lang:y}):await t.upsertContact(c.from,{lang:y}),w&&!w.opted_in&&g!=="start"&&g!=="stop"){await t.finishEvent(c.id,g,null);continue}let h=!(g==="stop"||g==="start"||g==="lang_te"||g==="lang_en"||g==="hotel"||In(g))&&i?await i(c,y):void 0,_=xn[g];if(_&&h===void 0&&await t.upsertContact(c.from,{segment:_,segment_at:new Date().toISOString()}),Array.isArray(h)){let $=0;for(let x of h){
let T=Re(x,c.from);if(!T)continue;let N=await r(T,c.phoneNumberId),j=String(T.to);await t.recordOutbound({to:j,kind:j===c.from?"reply":"alert",reply_to:$===0?c.id:`${c.id}#${$}`,wa_message_id:N.id,status:N.status,error:N.error}),$++}await t.finishEvent(c.id,g,null);continue}let b=h!==void 0?h:de(g,y,n);if(b){let $={messaging_product:"whatsapp",to:c.from},x={...$,type:"text",text:{body:b,preview_url:!1}},
T=g==="hotel"?await r({...$,type:"interactive",interactive:{type:"cta_url",body:{text:y==="te"?"Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి.":"Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted."},action:{name:"cta_url",parameters:{display_text:"Open Hotel App",url:it}}}},c.phoneNumberId):
await r(x,c.phoneNumberId);g==="hotel"&&T.status==="failed"&&/^4\d\d /.test(T.error??"")&&(T=await r(x,c.phoneNumberId)),await t.recordOutbound({to:c.from,kind:"reply",reply_to:c.id,wa_message_id:T.id,status:T.status,error:T.error})}await t.finishEvent(c.id,g,null)}catch(w){throw await t.finishEvent(c.id,g,String(w.message).slice(0,300)),w}}return{messages:u.length,statuses:p.length}}var be=["Medicine information","Bills & receipts","Warranty","Offers","Recipes","Learning","Family","Travel","Work","Home","Other"],Ln=10,dt=/https?:\/\/[^\s<>"'`]+/gi;function He(e){let t=[];for(let r of e.match(dt)??[]){let n=r.replace(/[).,!?;:*_~]+$/,"");if(n.length<=2e3&&!t.includes(n)&&t.push(n),t.length===Ln)break}return t}function ut(e){if(!e)return null;let t="";try{t=new URL(e).hostname.
replace(/^www\.|^m\./,"").toLowerCase()}catch{return null}let r=[[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)(youtube\.com|youtu\.be)$/,"YouTube"],[/(^|\.)(facebook\.com|fb\.watch)$/,"Facebook"],[/(^|\.)(wa\.me|whatsapp\.com)$/,"WhatsApp"],[/(^|\.)(x\.com|twitter\.com)$/,"X"],[/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/,"Google Maps"],[/(^|\.)sharechat\.com$/,"ShareChat"],[/(^|\.)linkedin\.com$/,
"LinkedIn"],[/(^|\.)amazon\.(in|com)$/,"Amazon"],[/(^|\.)flipkart\.com$/,"Flipkart"]];for(let[n,i]of r)if(n.test(t))return i;return t.slice(0,40)||null}function ct(e,t){let r=He(e),n=e.replace(dt," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim();if(r.length){let i=n.split(`
`)[0].trim().slice(0,200),a=n.length>i.length?n.slice(0,2e3):null;return r.map(u=>({kind:"link",url:u,title:i||ut(u),note:a?`WhatsApp: ${a}`.slice(0,2e3):"WhatsApp",source:ut(u)}))}return t&&n?[{kind:"note",url:null,title:null,note:n.slice(0,2e3),source:"WhatsApp"}]:[]}var Rn=e=>be.map((t,r)=>`${r+1} – ${t}`).join(`
`)+D(e,`
(సంఖ్య పంపకపోతే Other లో ఉంటుంది.)`,`
(No reply keeps it in Other.)`),Ue=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"];function Mn(e){let t=e.trim(),r=t.toLowerCase(),n=/^(?:link|లింక్)\s*[:#-]?\s*(\d{6})$/i.exec(t);if(n)return{t:"link",code:n[1]};let i=/^(?:join|code|shop code|చేరండి|కోడ్)?\s*[:#-]?\s*([a-z0-9]{4})[\s-]?([a-z0-9]{4})$/i.exec(t);if(i&&/\d/.test(i[1]+i[2])&&
/[a-z]/i.test(i[1]+i[2]))return{t:"join",code:(i[1]+i[2]).toUpperCase()};if(/^(unlink|అన్\u200Cలింక్)$/i.test(r))return{t:"unlink"};if(/^(yes|y|ok|confirm|అవును|సరే)$/i.test(r))return{t:"yes"};if(/^(no|n|cancel|వద్దు|రద్దు)$/i.test(r))return{t:"no"};if(/^(shop|my shop|connect|associate|chemist shop|షాప్)$/i.test(r))return{t:"shop"};if(/^(help|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.
test(r))return{t:"help"};if(/^\d{1,2}$/.test(t))return{t:"pick",n:Number(t)};let a=/^(?:save|note|keep|సేవ్|నోట్)\s*[:\-]?\s+([\s\S]+)$/i.exec(t);if(a)return{t:"note",text:a[1].trim()};let u=/^(?:order|medicine|medicines|need|ఆర్డర్|మందులు)\s*[:\-]?\s*([\s\S]+)$/i.exec(t);return u?{t:"order",items:Cn(u[1])}:{t:"other"}}function Cn(e){let t=[];for(let r of e.
split(/[,;\n]+/)){let n=r.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,"").trim();if(!n)continue;let i=1,a=/^(.*?)\s*(?:[x×*]\s*(\d{1,4})|-\s*(\d{1,4})|\(\s*(\d{1,4})\s*\))\s*(?:strips?|tabs?|tablets?|nos?|pcs?|bottles?)?\s*$/i.exec(n),u=/^(\d{1,4})\s*(?:[x×*]|strips?|tabs?|tablets?|nos?|pcs?|bottles?)\s+(.+)$/i.exec(n);if(a&&(a[2]??a[3]??a[4])?(n=a[1].trim(),i=Number(a[2]??a[3]??a[4])):u&&(i=Number(u[1]),
n=u[2].trim()),!(!n||n.length>120||i<1||i>1e3)&&(t.push({name:n,qty:i}),t.length===20))break}return t}var D=(e,t,r)=>e==="te"?t:r;function Me(e,t){return D(e,`ఇది యాప్\u200Cలో మాత్రమే చేయవచ్చు: ${t}`,`This is done in the app only: ${t}`)}function Ce(e,t){return D(e,`ఫోటోలు, పత్రాలు యాప్\u200Cలో చేర్చండి: ${t}\
/my-records?task=records`,`Please add photos and documents in the app: ${t}/my-records?task=records`)}function jn(e,t){return D(e,`ముందు మీ వాట్సాప్\u200Cను యాప్\u200Cతో లింక్ చేయండి: ${t}/whatsapp-link తెరిచి, చూపిన కోడ్\u200Cను LINK 123456 లా ఇక్కడ పంపండి.`,`First link this What\
sApp to your account: open ${t}/whatsapp-link and send the code shown there here, like LINK 123456.`)}function je(e,t){let r=t?D(e,`నమస్తే ${t} 🙏`,`Hi ${t} 🙏`):D(e,"నమస్తే 🙏","Hi 🙏"),n=(de("menu",e,"")??"").split(`
`).slice(1).join(`
`);return`${r}
${n}
`+D(e,`• ఏ లింక్ లేదా సందేశాన్నైనా ఇక్కడ ఫార్వర్డ్ చేయండి – Fingertip Vault → Saved లో సేవ్
• UNLINK – ఈ నంబర్ లింక్ తీసివేయండి`,`• Forward any link or message here – saved to Fingertip Vault → Saved
• UNLINK – remove this number's link`)}async function lt(e,t,r,n){let i=r.replace(/\/$/,""),a=e.media?{t:"other"}:Mn(e.text);if(a.t==="link"){let m=await n.claimLink(e.from,a.code);if(m==="linked"){let c=await n.whoami(e.from);return D(t,`లింక్ అయింది ✅
`,`Linked ✅
`)+je(t,c.first_name)}return m==="too_many"?D(t,"చాలా తప్పు ప్రయత్నాలు. ఒక గంట తర్వాత యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.","Too many wrong tries. Get a new code in the app after an hour."):D(t,"కోడ్ సరిగా లేదు లేదా గడువు ముగిసింది. యాప్\u200Cలో కొత్త కోడ్ తీసుకోండి.",
"That code is wrong or expired. Get a new code in the app.")}if(a.t==="join"){let m=await n.shopByCode(a.code);return m?D(t,`${m} లో చేరడానికి ఈ లింక్ నొక్కి సైన్ ఇన్ చేయండి:
${i}/join/${a.code}`,`To join ${m}, tap this link and sign in:
${i}/join/${a.code}`):D(t,"ఈ షాప్ కోడ్ కనబడలేదు. షాప్\u200Cను సరైన కోడ్ అడగండి.","That shop code was not found. Ask the shop for the right code.")}let u=await n.whoami(e.from);if(!u.linked)return a.t==="order"?Me(t,i):e.media?Ce(t,i):a.t==="shop"||a.t==="unlink"||a.t==="yes"||a.t==="note"||a.t==="other"&&(e.forwarded||He(e.text).
length)?jn(t,i):void 0;if(a.t==="unlink")return await n.unlink(e.from),D(t,"ఈ నంబర్ లింక్ తీసివేశాం. మళ్ళీ కావాలంటే యాప్\u200Cలో లింక్ చేయండి.","This number is no longer linked. You can link it again from the app.");if(!e.media&&(a.t==="note"||a.t==="other"&&(He(e.text).length>0||e.forwarded))){let m=a.
t==="note"?ct(a.text,!0):ct(e.text,!!e.forwarded);if(!m.length)return je(t,u.first_name);let c;try{c=await n.saveItems(e.from,m)}catch(h){if(String(h.message).includes("saved_limit"))return D(t,`మీ వాల్ట్\u200Cలో 10 000 అంశాలు ఉన్నాయి. పాతవి తీసివేయండి: ${i}/vault/saved`,`Your Vault has 10 000 saved items. Remove old ones: ${i}\
/vault/saved`);throw h}let g=`${i}/vault/saved`;if(!c.ids.length)return D(t,`ఇది ఇప్పటికే మీ Fingertip Vault లో ఉంది: ${g}`,`Already in your Fingertip Vault: ${g}`);await n.setPending(e.from,{action:"item_category",ids:c.ids});let w=m.find(h=>h.kind==="note")?D(t,"నోట్","Note"):(m[0].title??m[0].url??"").slice(0,80),y=c.ids.length===1?D(t,`Fingertip Va\
ult లో సేవ్ అయింది ✅ ${w}`,`Saved to Fingertip Vault ✅ ${w}`):D(t,`${c.ids.length} లింకులు Fingertip Vault లో సేవ్ అయ్యాయి ✅`,`${c.ids.length} links saved to Fingertip Vault ✅`),l=c.duplicates?D(t,` (${c.duplicates} ఇప్పటికే ఉన్నాయి)`,` (${c.duplicates} already there)`):"";return`${y}${l}
${D(t,"విభాగం? సంఖ్య పంపండి:","Category? Reply a number:")}
${Rn(t)}
${g}`}if(e.media)return Ce(t,i);let p=await n.getPending(e.from);if(a.t==="no")return p?(await n.clearPending(e.from),D(t,"రద్దు చేశాం.","Cancelled.")):D(t,"రద్దు చేయడానికి ఏమీ లేదు.","Nothing to cancel.");if(a.t==="pick"&&p?.action==="save_media")return await n.clearPending(e.from),Ce(t,i);if(a.t==="pick"&&p?.action==="item_category"){
let m=be[a.n-1];return m?(await n.setItemCategory(e.from,p.ids,m),await n.clearPending(e.from),D(t,`విభాగం: ${m} ✅ ${i}/vault/saved`,`Category: ${m} ✅ ${i}/vault/saved`)):D(t,`1 నుండి ${be.length} వరకు సంఖ్య పంపండి.`,`Reply a number from 1 to ${be.length}.`)}if(a.t==="pick"&&p?.action==="pick_shop"||a.t==="yes"&&p?.action==="order")return await n.
clearPending(e.from),Me(t,i);if(a.t==="yes")return D(t,"నిర్ధారించడానికి ఏమీ లేదు.","Nothing waiting for YES.");if(a.t==="order")return Me(t,i);if(a.t==="shop")return D(t,`మీ షాపులు యాప్\u200Cలో: ${i}/my-shops`,`Your shops are in the app: ${i}/my-shops`);if(a.t!=="pick"&&(a.t==="help"||a.t==="other"))return je(t,u.first_name)}var I=(e,t,r)=>e==="te"?t:r,re=(e,t)=>t==="te"?e.te:e.en,se=(e,t,r)=>t==="a"?r==="te"?e.a_te:e.a_en:r==="te"?e.b_te:e.b_en,Hn=e=>e==="a"?"b":"a";function Un(e){return/^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(e.trim())}var pt=e=>/^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(e),Fn=e=>/^(busy|not free|బిజీ)$/i.test(e),Bn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.
test(e);function Kn(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>40||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}function Yn(e){let t=e.replace(/\s+/g," ").trim();return t.length<2||t.length>60||/^\d+$/.test(t)||/https?:\/\//i.test(t)?null:t}var ht=e=>`+${e}`;function mt(e,t,r){let n=I(e,"🤝 ఫింగర్\u200Cటిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు",
"🤝 Fingertip Seva – work, services, rent, transport, supplies"),i=t?`
${I(e,"మీ కోడ్","Your code")}: ${t.code}${t.free_today?I(e," · 🟢 ఈరోజు ఫ్రీ"," · 🟢 free today"):""}`:"",a=[I(e,"1 – 🔎 ఎవరినైనా వెతకండి","1 – 🔎 Find someone"),I(e,"2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)","2 – ➕ List me (I offer / I need)")];
t&&a.push(I(e,`3 – 🟢 ఈరోజు ఫ్రీ ${t.free_today?"ఆపు":"చేయి"}`,`3 – 🟢 Free today ${t.free_today?"off":"on"}`),I(e,"4 – 👤 నా జాబితాలు","4 – 👤 My listings")),a.push(I(e,"0 – ప్రధాన మెనూ","0 – Main menu"));let u=r?"":`
${I(e,"(వాట్సాప్\u200Cలో చేరడం త్వరలో.)","(Joining on WhatsApp opens soon.)")}`;return`${n}${i}
${a.join(`
`)}${u}`}function $e(e,t,r){return`${r==="find"?I(e,"ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:","What are you looking for? Reply a number:"):I(e,"దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:","Where do you want to be listed? Reply a number:")}
${t.map((i,a)=>`${a+1} – ${i.icon} ${re(i,e)}`).join(`
`)}
${I(e,"0 – ప్రధాన మెనూ","0 – Main menu")}`}function gt(e,t){return`${t.icon} ${re(t,e)} – ${I(e,"మీరు ఎవరు?","Which are you?")}
1 – ${se(t,"a",e)}
2 – ${se(t,"b",e)}`}function Fe(e,t,r){let n=r==="list"?`
${I(e,"లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).","Or type a name if it is not in the list (e.g. Wedding cook).")}`:"";return`${t.icon} ${re(t,e)} – ${I(e,"సంఖ్య పంపండి:","reply a number:")}
${t.items.map((i,a)=>`${a+1} – ${i.icon} ${re(i,e)}`).join(`
`)}${n}`}var ft=e=>I(e,"1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ","1 – Find again · 2 – List me · 0 – Menu");function Wn(e,t,r,n,i,a){let u=`${r.icon} ${re(r,e)} – ${se(t,n,e)}`;if(!i.length)return`${u}
${I(e,"ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్\u200Cకు SEVA పంపమని చెప్పండి.","Nobody yet. Tell people you know to send SEVA to this number.")}
${ft(e)}`;let p=i.map((c,g)=>`${g+1}. ${c.free_today?"🟢 ":""}${c.name}${c.area?` · ${c.area}`:""} · ${c.code}${c.phone?`
   📞 ${c.phone}`:""}`),m=i.some(c=>c.free_today)?`
${I(e,"🟢 = ఈరోజు ఫ్రీ","🟢 = free today")}`:"";return`${u}
${p.join(`
`)}${m}
${I(e,"అందరినీ చూడండి","See everyone")}: ${a}/seva
${ft(e)}`}async function _t(e,t,r,n){if(e.media)return;let i=e.text.trim(),a=r.replace(/\/$/,""),{seva:u,other:p}=await n.state(e.from),m=async()=>(await n.setState(e.from,{step:"home"}),mt(t,n.ready?await n.me(e.from):null,n.ready)),c=()=>I(t,`వాట్సాప్\u200Cలో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${a}/seva`,`Joining on W\
hatsApp opens soon. For now join here: ${a}/seva`);if(Un(i)||i==="8"&&!u&&!p)return m();if(n.ready&&(pt(i)||Fn(i)))return w(pt(i));if(!u)return;if(Bn(i)||e.forwarded||/https?:\/\//i.test(i)){await n.clearState(e.from);return}let g=/^\d{1,2}$/.test(i)?Number(i):null;async function w(l){if(!await n.me(e.from))return I(t,"ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.",
"Join first: send SEVA and choose 2.");try{await n.freeToday(e.from,l)}catch(_){if(String(_.message).includes("no_listing"))return I(t,"ముందు ఒక జాబితాలో చేరండి (2).","List yourself for something first (2).");throw _}return await n.setState(e.from,{step:"home"}),l?I(t,"🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.",
"🟢 You show as free today until midnight. People searching see you first."):I(t,"సరే, ఈరోజు ఫ్రీ ఆపాం.","OK, free today is off.")}async function y(){return n.ready?await n.me(e.from)?(await n.setState(e.from,{step:"kind",mode:"list"}),$e(t,await n.catalog(),"list")):(await n.setState(e.from,{step:"name"}),I(t,`చేరడం ఉచితం ✅
మీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).
మీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.`,`Joining is free ✅
Send your name (everyone will see it).
People who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.`)):c()}switch(u.step){case"home":{if(g===null){await n.clearState(e.from);return}if(g===1)return await n.setState(e.from,{step:"kind",mode:"find"}),$e(t,await n.catalog(),"find");if(g===2)return y();if(g===3&&n.ready){let l=await n.me(e.from);if(l)return w(!l.free_today)}if(g===4&&n.ready){let l=await n.
me(e.from);if(l){let h=await n.myListings(e.from),_=await n.catalog();if(!h.length)return I(t,`మీ కోడ్ ${l.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`,`Your code ${l.code}. You are not listed anywhere yet. Send 2.`);let b=$=>{let x=_.find(N=>N.id===$.kind),T=x?.items.find(N=>N.id===$.item);return x?`${T?.icon??x.icon} ${T?re(T,t):$.item} \
– ${se(x,$.side,t)}`:$.item};return await n.setState(e.from,{step:"mine",tags:h.map($=>`${$.kind}:${$.item}:${$.side}`)}),`👤 ${l.name}${l.area?` · ${l.area}`:""} · ${l.code}
${h.map(($,x)=>`${x+1}. ${b($)}`).join(`
`)}
${I(t,"తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to remove that listing. 0 – Menu")}`}}return m()}case"kind":{let l=await n.catalog(),h=g?l[g-1]:void 0;return h?(await n.setState(e.from,{step:"side",mode:u.mode,kind:h.id}),gt(t,h)):$e(t,l,u.mode)}case"side":{let l=(await n.catalog()).find(_=>_.id===u.kind);if(!l)return m();
if(g!==1&&g!==2)return gt(t,l);let h=g===1?"a":"b";return await n.setState(e.from,{step:"item",mode:u.mode,kind:l.id,side:h}),Fe(t,l,u.mode)}case"item":{let l=(await n.catalog()).find($=>$.id===u.kind);if(!l)return m();let h=g?l.items[g-1]:void 0;if(u.mode==="find"){if(!h)return Fe(t,l,"find");let $=Hn(u.side);return await n.setState(e.from,{step:"home"}),Wn(t,l,h,$,await n.people(l.id,h.id,$),a)}
let _=h?`${h.icon} ${re(h,t)}`:"";try{if(h)await n.list(e.from,l.id,h.id,u.side,!0);else{if(g!==null||i.length<2)return Fe(t,l,"list");await n.addItem(e.from,l.id,i,u.side),_=`✍\uFE0F ${i.replace(/\s+/g," ").slice(0,40)}`}}catch($){let x=String($.message);if(x.includes("not_allowed"))return I(t,"ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.",
"That can't be listed on Seva (no medicines here). Send another name.");if(x.includes("bad_label"))return I(t,"పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.","The name must be 2 to 40 letters.");if(x.includes("too_many"))return await n.setState(e.from,{step:"home"}),I(t,"మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.",
"You have the most listings allowed. Send 4 and remove old ones.");throw $}await n.setState(e.from,{step:"home"});let b=await n.me(e.from);return I(t,`✅ చేర్చాం: ${_} – ${se(l,u.side,t)}
మీ కోడ్ ${b?.code??""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.
1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,`✅ Listed: ${_} – ${se(l,u.side,t)}
Your code ${b?.code??""}. People who search see your WhatsApp number.
1 – Find · 2 – List more · 3 – Free today · 0 – Menu`)}case"name":{let l=Kn(i);return l?(await n.setState(e.from,{step:"area",name:l}),I(t,`ధన్యవాదాలు ${l} 🙏
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`,`Thanks ${l} 🙏
Send your area / village (e.g. Kothirampur).`)):I(t,"పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a name of 2 to 40 letters. 0 to stop.")}case"area":{let l=Yn(i);if(!l)return I(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).","Send your area name (2 to 60 letters).");let h;try{h=
await n.join(e.from,u.name,l)}catch(_){if(String(_.message).includes("busy"))return I(t,"ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.","Many people are joining right now. Send it again in a minute.");throw _}return await n.setState(e.from,{step:"kind",mode:"list"}),I(t,`🎉 మీ సే\
వ కోడ్: ${h}
ఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.
`,`🎉 Your Seva code: ${h}
Now list what you offer or need.
`)+$e(t,await n.catalog(),"list")}case"mine":{let l=g?u.tags[g-1]:void 0;if(!l)return I(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a number to remove, or 0.");let[h,_,b]=l.split(":");return await n.list(e.from,h,_,b,!1),await n.setState(e.from,{step:"home"}),I(t,`తీసివేశాం ✅
`,`Removed ✅
`)+mt(t,await n.me(e.from),n.ready)}}}var v=(e,t,r)=>e==="te"?t:r,A=(e,t)=>({en:e,te:t}),me=[{kind:"sarees",icon:"🥻",name:A("Sarees","చీరలు"),sections:[A("Silk","పట్టు"),A("Cotton","కాటన్"),A("Bridal","పెళ్లి"),A("Party wear","పార్టీ వేర్"),A("Kids","పిల్లలు")],welcome:A("Pick a section to see our sarees.","చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.")},
{kind:"kirana",icon:"🛒",name:A("Kirana","కిరాణా"),sections:[A("Rice & atta","బియ్యం, పిండి"),A("Oil","నూనె"),A("Pulses","పప్పులు"),A("Snacks","స్నాక్స్"),A("Household","ఇంటి సామాన్లు")],welcome:A("Daily needs at fair prices.","రోజువారీ సామాన్లు, సరైన ధరలు.")},
{kind:"furniture",icon:"🪑",name:A("Furniture","ఫర్నిచర్"),sections:[A("Beds","మంచాలు"),A("Sofas","సోఫాలు"),A("Tables","టేబుళ్లు"),A("Chairs","కుర్చీలు"),A("Cupboards","బీరువాలు")],welcome:A("Furniture for every home.","ప్రతి ఇంటికి ఫర్నిచర్.")},{kind:"hotel",icon:"🏨",
name:A("Hotel","హోటల్"),sections:[A("Rooms","గదులు"),A("Menu","మెనూ")],welcome:A("Rooms and food, book in one tap.","గదులు, భోజనం — ఒక్క తాకుతో.")},{kind:"tailor",icon:"✂\uFE0F",name:A("Tailor","టైలర్"),sections:[A("Blouses","బ్లౌజులు"),A("Dresses","డ్రెస్\u200Cలు"),A("Alterations","ఆల్టరేషన\
్లు")],welcome:A("Stitching with care.","జాగ్రత్తగా కుట్టు.")},{kind:"matching",icon:"🧵",name:A("Matching centre","మ్యాచింగ్ సెంటర్"),sections:[A("Blouse pieces","బ్లౌజ్ పీసులు"),A("Falls","ఫాల్స్"),A("Linings","లైనింగ్స్"),A("Sarees","చీరలు"),A("Laces & borders","\
లేసులు, బార్డర్లు")],welcome:A("Find the perfect match for your saree.","మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.")},{kind:"other",icon:"🏪",name:A("Other shop","ఇతర షాప్"),sections:[A("Products","వస్తువులు"),A("Services","సేవలు")],welcome:A("Welcome to our shop.","మా షాప్\u200C\
కు స్వాగతం.")}],We=e=>me.find(t=>t.kind===e)??me[me.length-1],Vn=/(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i,Be=e=>Vn.test(e),Jn=new Set(["MENU","HELLO","HEY","STOP","START","SEVA","JOIN","DEMO","HDEM\
O","HOTEL","SHOP","MYSHOP","SAVE","LINK","ORDER","UNLINK","YES","ENGLISH","TELUGU","HELP","MORE","SUBSCRIBE","UNSUBSCRIBE","NAMASTE","SEARCH","FIND","AMBULANCE","PATIENT","FAMILY","CHEMIST","PHARMACY","DOCTOR","CLINIC","HOSPITAL","BUSINESS","KIRANA","STORE","DISTRIBUTOR","WHOLESALE","FREE","BUSY","CANCEL","BACK","DONE","JOBS","JOB","VAULT","TEST","PAGES"]),pe=e=>e.toUpperCase().replace(/[^A-Z0-9]/g,
"").slice(0,12),ve=e=>/^[A-Z0-9]{3,12}$/.test(e)&&!/^\d+$/.test(e)&&!Jn.has(e),Ke=e=>ve(e.trim().toUpperCase())&&/^[A-Za-z0-9]+$/.test(e.trim());function qn(e){let t=pe(e.split(/\s+/).find(n=>pe(n).length>=3&&!/^(SRI|SHRI|THE|NEW)$/i.test(pe(n)))??"");if(ve(t))return t;let r=pe(e);return ve(r)?r:""}var Gn=e=>/^(shop|my ?shop|నా షాప్|షాప్|🛍\uFE0F?)$/i.test(e.trim()),zn=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel)$/i.
test(e),Zn=e=>/^(m|more|ఇంకా|మరిన్ని)$/i.test(e);function ke(e,t){let r=e.replace(/\s+/g," ").trim();return r.length<2||r.length>t||/^\d+$/.test(r)||/https?:\/\//i.test(r)?null:r}function wt(e){let t=e.replace(/₹\s*/g," ₹").replace(/\s+/g," ").trim(),r=/₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(
t),n=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)],i=r?r[1]??r[2]??"":n.length?n[n.length-1][0]:"",a=t;if(r)a=a.replace(r[0]," ");else if(i){let m=a.lastIndexOf(i);a=a.slice(0,m)+" "+a.slice(m+i.length)}a=a.replace(/\b(rs\.?|rupees?|price)\b/gi," ").replace(/(రూపాయలు|రూపాయి|ధర)/g," ").replace(/₹/g," ").replace(/\s+/g," ").trim().slice(0,80);let u=i.replace(/,/g,""),p=/^\d{1,9}(\.\d{1,2})?$/.
test(u)?Math.round(Number(u)*100):null;return{name:a,price:p}}function yt(e,t){let r=We(e),n=t.toLowerCase();return(r.sections.find(a=>new RegExp(`\\b${a.en.toLowerCase().replace(/[^a-z ]/g,"").split(" ")[0]}`).test(n)||t.includes(a.te))??r.sections[0]).en}var Qn=[["colour",A("Colour","రంగు")],["fabric",A("Fabric","బట్ట")],["size",A("Size","సైజు")],["brand",A("Brand","బ్రాం\
డ్")]],bt=A("Made with Fingertip · BharoSearch","Fingertip · భరోసెర్చ్ తో తయారైంది");function Pt(e,t){let r=e.name_te?.trim();return!r||r===e.name.trim()?r||e.name:t==="te"?`${r} (${e.name})`:`${e.name} (${r})`}function Xn(e,t,r){let n=t.price_paise!=null?` · ${Pe(t.price_paise)}${t.unit?.trim()?` / ${t.unit.trim()}`:""}`:"",i=Qn.map(([a,u])=>{let p=String(
t[a]??"").trim();return p?`${r==="te"?u.te:u.en}: ${p}`:""}).filter(Boolean);return t.note?.trim()&&i.push(t.note.trim()),(`${e}. ${Pt(t,r)}${n}`+(i.length?`
${i.join(" · ")}`:"")).slice(0,1e3)}var Pe=e=>e==null?"":"₹"+(e/100).toLocaleString("en-IN",{maximumFractionDigits:2}),er=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function Se(e){let t=new Date(new Date(e).getTime()+198e5);return`${t.getUTCDate()} ${er[t.getUTCMonth()]}`}var tr=864e5;function nr(e,t=Date.now()){return e.filter(r=>r.active&&r.wa_media_expires&&new Date(
r.wa_media_expires).getTime()-t<5*tr)}function rr(e,t,r){let n=r?`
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
0 – Menu`)}`}var $t=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`;function kt(e,t,r,n){return v(e,`🔗 కస్టమర్లు ఈ నంబర్\u200Cకు ${t} పంపితే మీ షాప్ చూస్తారు.
ఈ లింక్ పంచండి: ${$t(r,t)}
షాప్ పేజీ (QR పోస్టర్ ఇక్కడ): ${n}/shop/${t}`,`🔗 Customers send ${t} to this number to see your shop.
Share this link: ${$t(r,t)}
Shop page (QR poster there): ${n}/shop/${t}`)+`
— ${e==="te"?bt.te:bt.en}`}function St(e){return`${v(e,"మీ షాప్ రకం? సంఖ్య పంపండి:","What kind of shop? Reply a number:")}
${me.map((t,r)=>`${r+1} – ${t.icon} ${e==="te"?t.name.te:t.name.en}`).join(`
`)}`}function Ye(e,t){let r=t?v(e,`1 – ${t} వాడండి
`,`1 – Use ${t}
`):"";return v(e,`కస్టమర్లు మీ షాప్ చూడటానికి ఒక పదం పంపుతారు.
${r}లేదా మీ పదం టైప్ చేయండి (3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: LAKSHMI).`,`Customers send one word to see your shop.
${r}Or type your own word (3–12 English letters/digits, e.g. LAKSHMI).`)}var le=e=>v(e,"ఈ వస్తువు ఇక్కడ చేర్చలేము (వాట్సాప్\u200Cలో మందులు కాదు). వేరే వస్తువు ఫోటో పంపండి.","This product can't be added here (no medicines on WhatsApp). Send a photo of another product.");async function vt(e,t,r,n){
let i=r.replace(/\/$/,"");if(e.media){if(!/^image\/(jpeg|png)$/.test(e.media.mime))return;let l=await n.me(e.from);if(!l)return;if(!l.active)return v(t,"మీ షాప్ ఇప్పుడు ఆఫ్\u200Cలో ఉంది. వస్తువులు చేర్చలేము.","Your shop is switched off, so products can't be added.");let h=(e.media.caption??"").trim();if(Be(h))return le(t);
let _=await n.keepPhoto(e.media.id,e.media.mime,e.phoneNumberId);if(_==="too_big")return v(t,"ఫోటో 5 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The photo is over 5 MB. Send a smaller photo.");if(_==="bad_type")return v(t,"JPG లేదా PNG ఫోటో మాత్రమే.","Only JPG or PNG photos.");if(_==="not_configured")return v(t,"ఫో\
టోలు చేర్చడం త్వరలో. ఇప్పటికి యాప్\u200Cలో చేర్చండి: ","Adding photos on WhatsApp opens soon. For now add them in the app: ")+`${i}/shop/${l.word}`;if(_.check==="medicine")return le(t);let{name:b,price:$}=wt(h);return ke(b,80)?g(l,_.media_id,_.expires,_.check,b,$,yt(l.kind,h)):(await n.setState(e.from,{step:"caption",media_id:_.
media_id,expires:_.expires,check:_.check}),v(t,"ఫోటో అందింది ✅ ఇప్పుడు పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).","Photo received ✅ Now send the name and price (e.g. Pochampally silk 4800)."))}let a=e.text.trim();if(Gn(a)){let l=await n.me(e.from);return l?c(l):(await n.setState(e.from,{step:"name"}),
v(t,`🛍\uFE0F మీ ఉచిత వాట్సాప్ షాప్ చేద్దాం ✅
మీ షాప్ పేరు పంపండి (ఉదా: లక్ష్మి సిల్క్స్). ఆపడానికి 0.`,`🛍\uFE0F Let's make your free WhatsApp shop ✅
Send your shop name (e.g. Lakshmi Silks). Send 0 to stop.`))}let{shop:u,other:p}=await n.state(e.from);if(!u){if(p||!Ke(a))return;let l=await n.shopByWord(a);return l?w(l):void 0}if(zn(a)||e.forwarded||/https?:\/\//i.test(a)){await n.clearState(e.from);return}let m=/^\d{1,3}$/.test(a)?Number(a):null;async function c(l){return await n.setState(e.from,{step:"owner"}),rr(t,l,nr(await n.myProducts(e.from)).
length)}async function g(l,h,_,b,$,x,T){if(Be($))return await n.clearState(e.from),le(t);if(b==="unsure")return await n.setState(e.from,{step:"confirm",media_id:h,expires:_,name:$,price:x,section:T}),v(t,`"${$}" — ఇది మందు లేదా ఆరోగ్య ఉత్పత్తా?
1 – కాదు, చేర్చండి
2 – అవును, చేర్చవద్దు`,`"${$}" — is this a medicine or health product?
1 – No, add it
2 – Yes, don't add it`);try{await n.addProduct(e.from,T,$,x,h,_)}catch(j){let U=String(j.message);if(await n.clearState(e.from),U.includes("medicine_not_allowed"))return le(t);if(U.includes("too_many_products"))return v(t,"300 వస్తువుల పరిమితి దాటింది. MYSHOP → 2 లో పాతవి తీసివేయండి.","Your shop has 300 products. Rem\
ove old ones: MYSHOP → 2.");if(U.includes("no_shop"))return v(t,"మీ షాప్ ఆఫ్\u200Cలో ఉంది.","Your shop is switched off.");throw j}await n.setState(e.from,{step:"owner"});let N=We(l.kind).sections.find(j=>j.en===T);return v(t,`✅ చేర్చాం: ${$}${x!=null?` ${Pe(x)}`:""} (${N?.te??T})
${Se(_)} వరకు కనిపిస్తుంది — అంతకు ముందు మళ్ళీ పంపండి.
ఇంకో ఫోటో పంపండి, లేదా MYSHOP.`,`✅ Added: ${$}${x!=null?` ${Pe(x)}`:""} (${T})
Shown until ${Se(_)} — send it again before then.
Send another photo, or MYSHOP.`)}async function w(l){let h=(await n.sections(l.id)).map(x=>x.section),_=We(l.kind),b=`${_.icon} ${Pt(l,t)}${l.area?` · ${l.area}`:""}${l.about?.trim()?`
${l.about.trim()}`:""}`;if(!h.length)return await n.clearState(e.from),`${b}
${v(t,"ఇంకా వస్తువులు లేవు. త్వరలో చూడండి.","No products yet. Please check again soon.")}`;if(h.length===1)return y(l.id,l.word,h,h[0],0,[],b);await n.setState(e.from,{step:"browse",shop:l.id,word:l.word,sections:h});let $=x=>{let T=_.sections.find(N=>N.en===x);return t==="te"&&T?T.te:x};return`${b}
${t==="te"?_.welcome.te:_.welcome.en}
${v(t,"సంఖ్య పంపండి:","Reply a number:")}
${h.map((x,T)=>`${T+1} – ${$(x)}`).join(`
`)}
${v(t,"0 – మెనూ","0 – Menu")}`}async function y(l,h,_,b,$,x,T){let N=await n.products(l,b,$);if(!N.length)return $?v(t,`ఇంతే. కావలసిన సంఖ్య పంపండి, లేదా ${h} – విభాగాలు.`,`That's all. Reply the number you want, or ${h} for sections.`):v(t,"ఈ విభాగంలో ఇప్పుడు ఏమీ లేదు.","N\
othing in this section right now.");let j=[...x,...N.map(W=>W.id)];await n.setState(e.from,{step:"items",shop:l,word:h,sections:_,section:b,offset:$+N.length,ids:j});let U=T?[{text:T}]:[];return N.forEach((W,ae)=>{let Z=Xn(x.length+ae+1,W,t);W.wa_media_id?U.push({image:{id:W.wa_media_id,caption:Z}}):W.photo_path?U.push({image:{link:n.photoUrl(W.photo_path),caption:Z}}):U.push({text:Z})}),U.push({text:v(
t,`కావాలంటే ఆ సంఖ్య పంపండి (ఉదా: ${x.length+1}).${N.length===5?`
M – ఇంకా చూడండి`:""}${_.length>1?`
${h} – విభాగాలు`:""}
0 – మెనూ`,`Want one? Reply its number (e.g. ${x.length+1}).${N.length===5?`
M – see more`:""}${_.length>1?`
${h} – sections`:""}
0 – Menu`)}),U}switch(u.step){case"name":{let l=ke(a,60);return l?(await n.setState(e.from,{step:"area",name:l}),v(t,`${l} ✅
మీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కరీంనగర్).`,`${l} ✅
Send your area / town (e.g. Karimnagar).`)):v(t,"షాప్ పేరు 2 నుండి 60 అక్షరాలు పంపండి. ఆపడానికి 0.","Send a shop name of 2 to 60 letters. 0 to stop.")}case"area":{let l=ke(a,60);return l?(await n.setState(e.from,{step:"kind",name:u.name,area:l}),St(t)):v(t,"ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).",
"Send your area name (2 to 60 letters).")}case"kind":{let l=m?me[m-1]:void 0;if(!l)return St(t);let h=qn(u.name);return await n.setState(e.from,{step:"word",name:u.name,area:u.area,kind:l.kind,suggest:h}),Ye(t,h)}case"word":{let l=m===1&&u.suggest?u.suggest:pe(a);if(!ve(l)||m!==null&&m!==1)return Ye(t,u.suggest);let h;try{h=await n.create(e.from,u.name,u.area,u.kind,l)}catch(_){let b=String(_.message);
if(b.includes("word_taken"))return v(t,`${l} ఇప్పటికే వేరే షాప్\u200Cది. వేరే పదం టైప్ చేయండి.`,`${l} is already another shop's word. Type another word.`);if(b.includes("word_reserved")||b.includes("bad_word"))return Ye(t,"");if(b.includes("already_owner")){let $=await n.me(e.from);if($)return c($)}throw _}return await n.setState(e.
from,{step:"owner"}),v(t,`🎉 మీ షాప్ ${h} సిద్ధం!
`,`🎉 Your shop ${h} is ready!
`)+kt(t,h,n.botNumber,i)+`
`+v(t,`➕ వస్తువు చేర్చడానికి: ఫోటోతో పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800).
MYSHOP – మీ మెనూ`,`➕ To add a product: send a photo with name and price (e.g. Pochampally silk 4800).
MYSHOP – your menu`)}case"owner":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(m===1){let h=await n.myRequests(e.from);return h.length?`📥 ${v(t,"కస్టమర్ అభ్యర్థనలు","Customer requests")}
${h.map((_,b)=>{let $=_.customer_wa?`+${_.customer_wa}`:_.phone??v(t,"యాప్ కస్టమర్","app customer");return`${b+1}. ${_.product??"—"} · ${$} · ${Se(_.created_at)}${_.customer_wa?`
   💬 https://wa.me/${_.customer_wa}`:""}`}).join(`
`)}
${v(t,"అన్నీ యాప్\u200Cలో","All in the app")}: ${i}/shop/${l.word}?tab=edit
0 – ${v(t,"మెనూ","Menu")}`:v(t,"ఇంకా అభ్యర్థనలు లేవు. మీ షాప్ లింక్ పంచండి (3).","No requests yet. Share your shop link (3).")}if(m===2){let h=(await n.myProducts(e.from)).filter(b=>b.active).slice(0,20);if(!h.length)return v(t,"ఇంకా వస్తువులు లేవు. ఫోటోతో పేరు, ధర పంపండి.",
"No products yet. Send a photo with name and price.");await n.setState(e.from,{step:"remove",ids:h.map(b=>b.id)});let _=Date.now();return`🧾 ${v(t,"నా వస్తువులు","My products")}
${h.map((b,$)=>{let x=b.wa_media_expires?new Date(b.wa_media_expires).getTime():null,T=x==null?"":x<=_?v(t," · ⛔ ఫోటో ముగిసింది – మళ్ళీ పంపండి"," · ⛔ photo ended – send again"):` · ${v(t,"వరకు","until")} ${Se(b.wa_media_expires)}`;return`${$+1}. ${b.name}${b.price_paise!=null?` ${Pe(b.price_paise)}`:""}${T}`}).join(`
`)}
${v(t,"షాప్ నుండి తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ","Send a number to take it off the shop. 0 – Menu")}`}return m===3?kt(t,l.word,n.botNumber,i):c(l)}case"remove":{let l=m?u.ids[m-1]:void 0;if(!l)return v(t,"తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.","Send a numbe\
r to remove, or 0.");await n.hide(e.from,l);let h=await n.me(e.from);return v(t,`తీసివేశాం ✅
`,`Taken off ✅
`)+(h?await c(h):"")}case"caption":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}if(Be(a))return await n.clearState(e.from),le(t);let{name:h,price:_}=wt(a);return ke(h,80)?g(l,u.media_id,u.expires,u.check,h,_,yt(l.kind,a)):v(t,"పేరు, ధర పంపండి (ఉదా: పోచంపల్లి పట్టు 4800). ఆపడానికి 0.","Send the name and \
price (e.g. Pochampally silk 4800). 0 to stop.")}case"confirm":{let l=await n.me(e.from);if(!l){await n.clearState(e.from);return}return m===2?(await n.setState(e.from,{step:"owner"}),v(t,"సరే, చేర్చలేదు.","OK, not added.")):m!==1?v(t,"1 – కాదు, చేర్చండి · 2 – అవును, చేర్చవద్దు","1 – No, add it · 2 – Yes, don't add \
it"):g(l,u.media_id,u.expires,"ok",u.name,u.price,u.section)}case"browse":{let l=m?u.sections[m-1]:void 0;if(l)return y(u.shop,u.word,u.sections,l,0,[]);if(Ke(a)){let h=await n.shopByWord(a);if(h)return w(h)}return v(t,"విభాగం సంఖ్య పంపండి, లేదా 0 – మెనూ.","Reply a section number, or 0 for the menu.")}case"items":{if(Zn(a))return y(u.shop,u.word,
u.sections,u.section,u.offset,u.ids);let l=/^(?:i\s*want\s*|want\s*|కావాలి\s*)?(\d{1,3})(?:\s*కావాలి)?$/i.exec(a),h=l?u.ids[Number(l[1])-1]:void 0;if(h){let _;try{_=await n.request(e.from,h)}catch($){let x=String($.message);if(x.includes("too_many_requests"))return v(t,"మీ అభ్యర్థనలు చాలా ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి.",
"You have many open requests. Please wait for the shop to call.");if(x.includes("not_found"))return v(t,"ఈ వస్తువు ఇప్పుడు లేదు.","This product is no longer available.");throw $}let b=[{text:v(t,`✅ ${_.shop_name} కు పంపాం: ${_.product}
వారు ఈ నంబర్\u200Cకు కాల్ / మెసేజ్ చేస్తారు.
ఇంకోటి కావాలంటే సంఖ్య పంపండి. 0 – మెనూ`,`✅ Sent to ${_.shop_name}: ${_.product}
They will call or message this number.
Want another? Reply its number. 0 – Menu`)}];return _.owner_wa&&_.owner_wa!==e.from&&b.push({to:_.owner_wa,text:`🛍\uFE0F ${v(t,"కొత్త అభ్యర్థన","New request")} – ${_.product}
${v(t,"కస్టమర్","Customer")}: +${e.from}
💬 https://wa.me/${e.from}
MYSHOP → 1`}),b}if(Ke(a)){let _=await n.shopByWord(a);if(_)return w(_)}return v(t,"కావలసిన వస్తువు సంఖ్య పంపండి, M – ఇంకా, లేదా 0 – మెనూ.","Reply the number you want, M for more, or 0 for the menu.")}}}var q={KOTHIRAMPUR:{te:"కోతిరాంపూర్",en:"Kothirampur",say:["కోతిరాంపూర్","కొత్తిరాంపూర్","కొత్తరాంపూర్","kothirampur","kotirampur"]},ALGUNUR:{te:"అలుగునూరు",en:"Algunur",say:["అలుగునూరు","అలుగునూర్","అల్గునూర్","algunur","alugunur"]},
BUS_STAND:{te:"కరీంనగర్ బస్ స్టాండ్",en:"Karimnagar Bus Stand",say:["బస్ స్టాండ్","బస్టాండ్","బస్సు స్టాండ్","బస్ స్టేషన్","bus stand","busstand","bus station"]},CIVIL_HOSPITAL:{te:"సివిల్ హాస్పిటల్",en:"Civil Hospital",say:["సివిల్ హాస్పిటల్",
"సివిల్ ఆసుపత్రి","ప్రభుత్వ ఆసుపత్రి","పెద్దాసుపత్రి","civil hospital","government hospital","govt hospital"]},KAMAN:{te:"కమాన్",en:"Kaman",say:["కమాన్","కమాను","kaman","kamaan"]},HUSNABAD:{te:"హుస్నాబాద్",en:"Husnabad",say:["హుస్నాబాద్","హుస్న\
ాబాదు","husnabad"]}},Ee=Object.keys(q),xe=Ee,Oe=e=>(e||"").normalize("NFC").toLowerCase().replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[^\p{L}\p{M}\p{N}]+/gu,"");function Q(e){let t=Oe(e);if(!t)return null;let r=null;for(let[n,i]of Object.entries(q))for(let a of i.say){let u=t.lastIndexOf(Oe(a));u>=0&&(!r||u>r.pos)&&(r={key:n,pos:u})}return r?.key??null}var ir=e=>/^(auto|ride|ఆటో|ఆటొ|🛺|auto kavali|ఆటో కావాలి)$/i.
test(e.trim()),or=e=>e.length<=80&&/(^|[^a-z])auto([^a-z]|$)|ఆటో|🛺/i.test(e),Ae=e=>{let t=Oe(e);return t.length<=30&&["రద్దు","క్యాన్సిల్","cancel","raddu"].some(r=>t.startsWith(Oe(r)))},fe=(e,t,r)=>e==="te"?t:r,xt=(e,t)=>{let r=t?q[t]:null;return r?fe(e,r.te,r.en):fe(e,"మీరు చెప్పిన చోటు","your place")};function ge(e,t=!1){let r=xe.
map((n,i)=>`${i+1} – ${q[n].te} · ${q[n].en}`).join(`
`);return fe(e,`${t?"క్షమించండి, వినిపించలేదు. ":""}🛺 ఎక్కడికి వెళ్ళాలి? ఒక సంఖ్య పంపండి, లేదా చోటు పేరు టైప్ చేయండి / వాయిస్ మెసేజ్ పంపండి:
${r}
రద్దు చేయడానికి "రద్దు".`,`${t?"Sorry, we could not hear that. ":""}🛺 Where do you want to go? Reply a number, or type the place / send a voice note:
${r}
Send CANCEL to stop.`)}var Tt=(e,t)=>{let r=xe.map((n,i)=>`${i+1} – ${q[n].te} · ${q[n].en}`).join(`
`);return{askLocation:!0,text:fe(e,`🛺 ${xt("te",t)} కి ఆటో వెతుకుతాం.
📍 మీరు ఇప్పుడు ఎక్కడ ఉన్నారు? సంఖ్య పంపండి:
${r}
లేదా క్రింద "Send location" నొక్కండి (సరిగ్గా అదే చోటుకు ఆటో వస్తుంది).
ℹ\uFE0F ఆటో దొరికితే మీ నంబర్ ఆ డ్రైవర్\u200Cకి మాత్రమే ఇస్తాం.`,`🛺 We'll find an auto to ${xt("en",t)}.
📍 Where are you now? Reply a number:
${r}
Or tap "Send location" below (the auto comes to that exact spot).
ℹ\uFE0F Your number goes only to the driver who accepts.`)}},J=(e,t,r)=>[{text:fe(e,t,r)}],It=[["నేను కింద / బయట ఉన్నాను","I'm downstairs / outside"],["5 నిమిషాల్లో వస్తాను","Coming in 5 minutes"],["మీరు ఎక్కడ ఉన్నారు?","Where are you?"],["గేట్ దగ్గర ఉన్నాను","I'm at\
 the gate"],["దయచేసి కాల్ చేయండి","Please call me"]],ar=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|my bookings|cancel booking)$/i,sr=e=>/^(register|రిజిస్టర్|join auto|ఆటో యాప్)(?:\s+(.{2,40}))?$/i.exec(e.trim()),
Ot="https://github.com/Sridhar-2222/fingertip-auto-dispatch/releases/download/test-app/fingertip-auto.apk";async function Nt(e,t,r){let n=e.from,i=e.text.trim();if(e.kind==="location"&&e.loc){let p=await r.awaiting(n);if(!p){let m=await r.open(n);return m?.status==="SEARCHING"?J(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన్లు ఆగండి.",
"Still looking for your auto, please wait a few seconds."):m?.status==="CONFIRMED"?J(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):[{text:ge(t)}]}return p.destination_name?At(t,r,await r.search(p.id,e.loc.lat,e.loc.lng)):[{text:ge(
t)}]}if(e.kind==="audio"&&e.media){let p=await r.hear(e.media.id,e.phoneNumberId);return p===null?J(t,"🛺 ఆటో కోసం AUTO అని టైప్ చేయండి, తర్వాత చోటు సంఖ్య పంపండి.","🛺 For an auto, type AUTO, then reply with the place number."):Ae(p)?Et(n,t,r):Ve(n,t,r,p,Q(p),!0)}if(!i)return;let a=sr(i);if(a){let p=await r.register(
n,a[2]?.trim()||e.name||null);if(!p.ok)return J(t,"ఈ నంబర్\u200Cతో నమోదు కుదరదు (భారత మొబైల్ నంబర్ కావాలి).","This number can't be registered (an Indian mobile number is needed).");let m=n.replace(/^91/,"");return J(t,`✅ ${p.new?"నమోదు అయింది":"మీ కోడ్"}! Fingertip ఆటో యాప్\u200Cలో ప్రయాణికు\
డిగా చేరండి:
1. యాప్: ${Ot}
2. "🧍 ప్రయాణికుడు" ఎంచుకోండి
3. ఫోన్: *${m}* · కోడ్: *${p.code}*
(వాట్సాప్\u200Cలో బుక్ చేయడానికి యాప్ అవసరం లేదు: AUTO పంపండి.)`,`✅ ${p.new?"Registered":"Your code"}! Join the Fingertip Auto app as a passenger:
1. App: ${Ot}
2. Choose "🧍 Passenger"
3. Phone: *${m}* · Code: *${p.code}*
(No app needed to book on WhatsApp: send AUTO.)`)}if(ir(i)){let p=await r.open(n);return p?.status==="CONFIRMED"?J(t,'మీ ఆటో ఇప్పటికే బుక్ అయింది. రద్దు చేయడానికి "రద్దు" పంపండి.',"Your auto is already booked. Send CANCEL to cancel."):p?.status==="SEARCHING"?J(t,"ఇంకా ఆటో కోసం వెతుకుతున్నాం, కొద్ది సెకన\
్లు ఆగండి.","Still looking for your auto, please wait a few seconds."):(await r.book(n,null,null),[{text:ge(t)}])}let u=await r.awaiting(n);if(Ae(i))return u||await r.open(n)?Et(n,t,r):void 0;if(!u&&!ar.test(i)&&i.length<=200&&!(/^\d+$/.test(i)&&!/^[1-5]$/.test(i))&&(await r.open(n))?.status==="CONFIRMED"){let m=/^[1-5]$/.test(i)?It[Number(i)-1]:null,c=m?`${m[0]} · ${m[1]}`:i,g=await r.
say(n,c);if(g.ok)return J(t,`✅ డ్రైవర్\u200Cకి పంపాం: "${m?m[0]:i}"`,`✅ Sent to your driver: "${m?m[1]:i}"`);if(g.reason==="too_many")return J(t,"చాలా మెసేజ్\u200Cలు పంపారు. డ్రైవర్\u200Cకి కాల్ చేయండి.","Too many messages. Please call the driver.")}if(u&&!u.destination_name){let m=(/^[1-9]$/.test(i)?xe[Number(
i)-1]??null:null)??Q(i);return m?Ve(n,t,r,i,m,!1,u):[{text:ge(t)}]}if(u&&u.destination_name){let m=(/^[1-9]$/.test(i)?xe[Number(i)-1]??null:null)??Q(i);if(m){let c=await r.fromPlace(u.id,m);if(c!==null)return At(t,r,c)}if(/^\d{1,2}$/.test(i))return[Tt(t,u.destination_name)]}if(or(i)){let p=Q(i);if(p&&!await r.open(n))return Ve(n,t,r,i,p,!1)}}async function Ve(e,t,r,n,i,a,u){if(!i)return n&&await r.
book(e,n,null),[{text:ge(t,a&&!n)}];let p=u===void 0?await r.awaiting(e):u,m=p&&!p.destination_name?await r.setPlace(p.id,i):await r.book(e,n||null,i);return[Tt(t,m?.destination_name??i)]}async function At(e,t,r){if(!r){let n=await t.radiusKm();return J(e,`😔 క్షమించండి, ఇప్పుడు ${n} కి.మీ. లోపల ఖాళీ ఆటోలు లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి.`,
`😔 Sorry, no free autos within ${n} km right now. Send AUTO again in a few minutes.`)}return J(e,`🔔 దగ్గరలో ఉన్న ${r} ఆటోలకు చెప్పాము. 30 సెకన్లలో తెలియజేస్తాం.`,`🔔 We alerted ${r} nearby auto${r===1?"":"s"}. We'll tell you within 30 seconds.`)}async function Et(e,t,r){let n=await r.cancel(e);return J(
t,n?"❌ మీ రైడ్ రద్దు చేశాము.":"రద్దు చేయడానికి రైడ్ ఏదీ లేదు.",n?"❌ Your ride is cancelled.":"You have no ride to cancel.")}function Dt(e,t){return`🛺 ${e||"డ్రైవర్ / Driver"}: ${t}`.slice(0,1e3)}function Lt(e){let t=e.ride_code.split("").join(" ");switch(e.event){case"CONFIRMED":return["✅ ఆటో వ\
స్తోంది! / Auto is coming!",`డ్రైవర్ / Driver: ${e.driver_name_te||e.driver_name||""}`,`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,`📞 +${e.driver_phone??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఆటో ఎక్కినప్పుడు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver when you get in.",
"","💬 డ్రైవర్\u200Cకి చెప్పడానికి సంఖ్య పంపండి / Reply a number to tell the driver:",...It.map(([r,n],i)=>`${i+1} – ${r} · ${n}`),"",'రద్దు చేయడానికి "రద్దు" పంపండి. / Send CANCEL to cancel.'].join(`
`);case"ARRIVED":return["📍 డ్రైవర్ వచ్చారు! / Your driver has arrived!",`ఆటో నంబర్ / Auto no.: ${e.auto_number??""}`,"",`🔐 మీ PIN / Your PIN: *${t}*`,"ఎక్కేముందు ఈ PIN డ్రైవర్\u200Cకి చెప్పండి. / Tell this PIN to the driver before you get in."].join(`
`);case"STARTED":return"▶\uFE0F ట్రిప్ ప్రారంభమైంది. సురక్షిత ప్రయాణం! / Trip started. Have a safe ride!";case"COMPLETED":return"🙏 ప్రయాణం పూర్తయింది. ధన్యవాదాలు! మళ్ళీ కావాలంటే AUTO పంపండి. / Trip done. Thank you! Send AUTO for another.";case"\
NO_AUTO":return"😔 ఏ ఆటో అంగీకరించలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ AUTO పంపండి. / No auto accepted. Please send AUTO again in a few minutes.";case"CANCELLED":return"❌ మీ రైడ్ రద్దయింది. మళ్ళీ కావాలంటే AUTO పంపండి. / Your ride was cancelled. Send AUTO to book again."}
return null}var M=(e,t,r)=>e==="te"?t:r,Je=/^(health\s*jobs?|hospital\s*jobs?|resume|హెల్త్ జాబ్స్|ఆసుపత్రి ఉద్యోగం|ఆసుపత్రి ఉద్యోగాలు|రెజ్యూమ్)$/i,ur=/^(0|cancel|stop|రద్దు|menu|మెనూ)$/i,qe=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],cr=/(ward|aaya|ayah|housekeep|security|attendant|cleaner|helper|sweeper|catering|cook|వార్డ్|ఆయా|సెక్యూరిటీ)/i,
dr=/(driver|డ్రైవర్)/i;function lr(e){return dr.test(e)?"licence":cr.test(e)?"id":"certificate"}function Rt(e){return M(e,`👩\u200D⚕\uFE0F *BharoSearch Health Jobs*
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
Google AI reads them. Send 0 to stop.`)}var K=e=>e&&e.trim()?e.trim():"—";function Mt(e,t){let r=e.experience_years===null?"—":`${e.experience_years}`;return[M(t,"📋 *మీ వివరాలు*","📋 *Your details*"),`👤 ${K(e.name)}`,`💼 ${K(e.title)}`,`🎓 ${K(e.qualification)}`,M(t,`⏳ అనుభవం: ${r} సం.`,`⏳ Experience: ${r} yrs`),`🏥 ${K(e.past_work)}`,`🛠 ${K(
e.skills)}`,`📍 ${K(e.town)}`,`💰 ${K(e.expected_salary)}`,`🕐 ${K(e.shift)}`,`🗣 ${K(e.languages)}`,"",M(t,`సరైనవేనా?
1 – అవును ✅
2 – మళ్ళీ పంపుతాను ✏\uFE0F`,`Is this correct?
1 – Yes ✅
2 – Send again ✏\uFE0F`)].join(`
`)}function Ct(e,t){let r=lr(e.title),n=r==="licence"?M(t,"డ్రైవింగ్ లైసెన్స్","driving licence"):r==="id"?M(t,"ఆధార్ లేదా ఏదైనా ID","Aadhaar or any ID"):M(t,"చదువు సర్టిఫికెట్ (కౌన్సిల్ రిజిస్ట్రేషన్ ఉంటే అది కూడా)","qualification certificat\
e (and council registration, if you have one)");return M(t,`🪪 ప్రూఫ్ తప్పనిసరి. మీ ${n} ఫోటో లేదా PDF పంపండి.
ఇది మా వద్ద ప్రైవేట్\u200Cగా ఉంటుంది; ఉద్యోగ ఇచ్చేవారికి మీరు ఒప్పుకున్నాకే.`,`🪪 Proof is a must. Send a photo or PDF of your ${n}.
It stays private with us; employers see it only after you agree.`)}function pr(e,t,r,n,i){let a=i.replace(/\/$/,"");return["━━━━━━━━━━━━━━",M(n,"📖 *మొదటి పేజీ*","📖 *Opening page*"),M(n,"నుండి: BharoSearch Health Jobs","From: BharoSearch Health Jobs"),M(n,`కు: ${K(e.name)} · ఉద్యోగం కోరేవారు · ${K(e.title)}`,
`To: ${K(e.name)} · Job seeker · ${K(e.title)}`),M(n,`కోడ్: *${t}*`,`Code: *${t}*`),`📱 +${r}`,M(n,"లాగిన్: ఈ వాట్సాప్ నంబర్ (పాస్\u200Cవర్డ్ లేదు)","Sign-in: this WhatsApp number (no password)"),`🔗 ${a}`,M(n,"కావాల్సింది: ✅ వివరాలు · 🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది",
"Needed: ✅ details · 🪪 proof received — ✅ Verified after our check"),"━━━━━━━━━━━━━━",M(n,'యాప్\u200Cలో "వాట్సాప్\u200Cతో లాగిన్" నొక్కితే ఈ వివరాలు అక్కడ వస్తాయి.','Tap "Login with WhatsApp" in the app and these details appear there.')].join(`
`)}var mr=e=>(e.kind==="image"||e.kind==="document")&&e.media&&qe.includes(String(e.media.mime).toLowerCase().split(";")[0].trim())?{id:e.media.id,mime:String(e.media.mime).toLowerCase().split(";")[0].trim()}:null;async function Ge(e,t,r){let n=(e.kind==="text"&&e.text||"").trim();if(e.kind==="text"&&/^jobs\s+login\s+[A-Z0-9]{10}$/i.test(n))return M(t,"✅ లాగిన్ అయింది. ఇప్పుడు యాప్\u200Cకి తిరిగి వెళ్ళ\
ండి.","✅ Logged in. Go back to the app now.");if(e.kind==="text"&&Je.test(n)){let p=await r.state(e.from);return p.other&&!p.hj&&await r.clear(e.from).catch(()=>{}),await r.set(e.from,{step:"details"}),Rt(t)}let{hj:i}=await r.state(e.from);if(!i)return;if(e.kind==="text"&&ur.test(n))return await r.clear(e.from),M(t,"సరే, ఆపాం. మళ్ళీ మొదలు పెట్టడానికి HEALTH JOBS పంపండి.",
"OK, stopped. Send HEALTH JOBS to start again.");let a=mr(e);if(i.step==="details"){if(!a&&!n)return M(t,"వివరాలు టైప్ చేయండి, వాయిస్ నోట్ లేదా రెజ్యూమ్ ఫోటో / PDF పంపండి.","Type your details, or send a voice note or resume photo / PDF.");let p=await r.read(a?{media:a}:{text:n});return p?p.title.trim()?
(await r.set(e.from,{step:"confirm",p}),Mt(p,t)):M(t,"ఏ ఉద్యోగం కావాలి? (ఉదా: స్టాఫ్ నర్స్, ఫార్మసిస్ట్, OT అసిస్టెంట్) — ఉద్యోగం పేరుతో మళ్ళీ వివరాలు పంపండి.","Which job do you want? (e.g. staff nurse, pharmacist, OT assistant) — send yo\
ur details again with the job."):M(t,"😔 చదవలేకపోయాం. స్పష్టమైన ఫోటో పంపండి లేదా టైప్ చేయండి.","😔 Could not read that. Send a clearer photo, or type it.")}if(i.step==="confirm")return n==="1"?(await r.set(e.from,{step:"proof",p:i.p}),Ct(i.p,t)):n==="2"?(await r.set(e.from,{step:"details"}),Rt(t)):a||n&&n.length>
15?(await r.set(e.from,{step:"details"}),Ge(e,t,r)):Mt(i.p,t);if(!a)return Ct(i.p,t);let u=await r.finish(e.from,i.p,a);return u==="too_big"?M(t,"ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.","The file is over 10 MB. Send a smaller photo."):u==="bad_type"?M(t,"ఫోటో (JPG/PNG) లేదా PDF మాత్రమే.","Only a photo (J\
PG/PNG) or PDF."):(await r.clear(e.from),pr(i.p,u.code,e.from,t,r.appUrl))}var jt=["You read a job seeker's details for a healthcare job board in Karimnagar, Telangana, India.","The input is a resume, a photo of handwritten notes, or words typed or spoken in Telugu, English or a mix.",'Reply with JSON only: {"name":"","title":"","qualification":"","experience_years":null,"past_work":"","skills":""\
,"town":"","expected_salary":"","shift":"","languages":""}.',"title = the job wanted, in English (e.g. Staff nurse, Pharmacist, OT assistant, Lab technician, Doctor, Ward boy, Ambulance driver).","experience_years = a number or null. past_work = hospitals/places and years, short. expected_salary = as said, e.g. ₹18,000/month.",'Write values in English letters except names and towns, which keep t\
he spelling given. Use only what is in the input; never invent. Unknown = "".',`If the input is not a person's job details at all, reply {"name":"","title":"","not_details":true}.`].join(`
`);function Ht(e){if(!e||typeof e!="object")return null;let t=e;if(t.not_details===!0)return null;let r=(a,u=120)=>typeof t[a]=="string"?String(t[a]).replace(/\s+/g," ").trim().slice(0,u):"",n=Number(t.experience_years),i={name:r("name",60),title:r("title",60),qualification:r("qualification"),past_work:r("past_work",300),experience_years:t.experience_years===null||t.experience_years===void 0||t.experience_years===
""||!Number.isFinite(n)||n<0||n>60?null:Math.round(n*10)/10,skills:r("skills",200),town:r("town",60),expected_salary:r("expected_salary",60),shift:r("shift",40),languages:r("languages",80)};return i.name||i.title||i.qualification?i:null}var R=(e,t,r)=>e==="te"?t:r;var Y={online:"DRV_ONLINE",offline:"DRV_OFFLINE",ride:"DRV_RIDE",arrived:"DRV_ARRIVED",start:"DRV_START",done:"DRV_DONE",menu:"DRV_MENU"},gr=/^DRV_(ACCEPT|SKIP)(?::([0-9a-f-]{36}))?$/i,Ut=e=>/^(driver|డ్రైవర్|డ్రైవరు|ఆటో డ్రైవర్|auto driver|duty)$/i.test(e.trim()),Ft=e=>/^(online|ఆన్\u200Cలైన్|ఆన్లైన్|go online|duty on)$/i.test(
e.trim()),Bt=e=>/^(offline|ఆఫ్\u200Cలైన్|ఆఫ్లైన్|go offline|duty off)$/i.test(e.trim()),ze=e=>/^(accept|ok|yes|అంగీకరించు|సరే)$/i.test(e.trim()),Kt=e=>/^(skip|no|వద్దు|స్కిప్)$/i.test(e.trim()),Yt=e=>/^(arrived|reached|వచ్చాను|చేరుకున్నాను)$/i.test(e.trim()),Wt=e=>/^(done|complete|completed|finish|trip done|పూర్తి|పూర్తయింది)$/i.
test(e.trim()),fr=/^(0|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|demo|hdemo|shop|my ?shop|seva|సేవ|hotel|register|later|auto|my bookings|cancel booking|jobs|vault|my papers)$/i,hr=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी|jobs? login\b.*|help|undo|తీసేయి|తీసేయండి)$/i,
Vt=e=>fr.test(e)||Je.test(e.trim())||hr.test(e.trim()),qt=[["నేను వస్తున్నాను","I'm on my way"],["నేను పికప్ దగ్గర ఉన్నాను","I'm at the pickup point"],["దయచేసి కాల్ చేయండి","Please call me"]],Gt=(e,t)=>typeof e=="number"&&typeof t=="number"?`https://maps.google.com/?q=${e.toFixed(5)},${t.toFixed(
5)}`:null;var he=(e,t)=>({text:e,buttons:t});function _r(e,t){if(t.ride){let r=t.ride,n=r.destination_name??"",i=Gt(r.pickup_lat,r.pickup_lng),a=R(e,`🛺 మీ రైడ్ – ${n}
📞 ప్రయాణికుడు: +${r.passenger_phone}${r.pickup_place?`
📍 పికప్: ${r.pickup_place}`:""}${i?`
🗺\uFE0F ${i}`:""}`,`🛺 Your ride – ${n}
📞 Passenger: +${r.passenger_phone}${r.pickup_place?`
📍 Pickup: ${r.pickup_place}`:""}${i?`
🗺\uFE0F ${i}`:""}`);return r.started?he(`${a}

${R(e,"▶\uFE0F ట్రిప్ జరుగుతోంది. గమ్యం చేరాక నొక్కండి.","▶\uFE0F Trip is on. Tap when you reach the destination.")}`,[{id:Y.done,title:R(e,"✅ రైడ్ పూర్తి","✅ Complete ride")}]):r.arrived?he(`${a}

${R(e,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.")}`,[{id:Y.start,title:R(e,"🔐 PIN ఇవ్వండి","🔐 Enter PIN")}]):he(`${a}

${R(e,'పికప్ చోటుకు చేరాక "చేరుకున్నాను" నొక్కండి. ప్రయాణికుడికి చెప్పడానికి 1–3 పంపండి:',"Tap Arrived when you reach the pickup. Reply 1–3 to tell the passenger:")}
${qt.map(([u,p],m)=>`${m+1} – ${R(e,u,p)}`).join(`
`)}`,[{id:Y.arrived,title:R(e,"📍 చేరుకున్నాను","📍 I've arrived")}])}return t.online?he(R(e,`🛺 ${t.name}, మీరు ఆన్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్ వస్తే ఇక్కడ చెబుతాం – Accept నొక్కండి.
📍 మీరు కదిలితే "Go online" మళ్ళీ నొక్కి లొకేషన్ పంపండి.`,`🛺 ${t.name}, you are online. When a ride comes you'll see it here – tap Accept.
📍 If you move far, tap Go online again and share your location.`),[{id:Y.online,title:R(e,"📍 లొకేషన్ అప్\u200Cడేట్","📍 Update location")},{id:Y.offline,title:R(e,"⏹ ఆఫ్\u200Cలైన్","⏹ Go offline")}]):he(R(e,`🛺 ${t.name}, మీరు ఆఫ్\u200Cలైన్\u200Cలో ఉన్నారు. రైడ్లు రావడానికి ఆన్\u200Cలైన్ అవ్వండి.`,
`🛺 ${t.name}, you are offline. Go online to get rides.`),[{id:Y.online,title:R(e,"🟢 ఆన్\u200Cలైన్ అవ్వండి","🟢 Go online")}])}var wr=e=>({askLocation:!0,text:R(e,'📍 ఆన్\u200Cలైన్ అవ్వడానికి మీ ప్రస్తుత లొకేషన్ పంపండి (క్రింద "Send location" నొక్కండి). దగ్గరలో ఉన్న రైడ్లు మీకు వస్తాయి.',
`📍 To go online, share your current location (tap "Send location" below). You'll get rides near you.`)}),B=(e,t,r)=>[{text:R(e,t,r)}],Jt=(e,t)=>{switch(t){case"taken":case"no_offer":return B(e,"ఈ రైడ్ ఇప్పటికే వేరే ఆటోకు వెళ్ళింది లేదా ముగిసింది.","This ride was already taken or has ended.");case"expired":return B(
e,"ఈ రైడ్ సమయం ముగిసింది.","This ride has timed out.");case"cancelled":return B(e,"ప్రయాణికుడు రైడ్ రద్దు చేశారు.","The passenger cancelled this ride.");case"driver_not_available":return B(e,"మీరు ఇప్పుడు ఖాళీగా లేరు (ఆన్\u200Cలైన్ అవ్వండి లేదా ప్రస్తుత రైడ్ పూర్తి చేయండి).",
"You are not free right now (go online, or finish your current ride).");default:return B(e,"ఇప్పుడు కుదరలేదు. మళ్ళీ ప్రయత్నించండి.","That didn't work. Please try again.")}};async function zt(e,t,r){let n=e.from,i=e.text.trim(),a=e.kind==="location"&&!!e.loc,u=/^DRV_[A-Z]+(:|$)/.test(i);if(!a&&e.kind!=="text"&&e.kind!=="interactive"&&
e.kind!=="button"||!a&&!i||!(a||u||Ut(i)||Ft(i)||Bt(i)||ze(i)||Kt(i)||Yt(i)||Wt(i)||/^\d{1,4}$/.test(i.replace(/[\s-]/g,""))||i.length<=200&&!Vt(i)))return;let m=await r.me(n);if(!m)return;let c=async()=>{let w=await r.me(n);return _r(t,w??m)};if(a){let w=await r.loc(n,e.loc.lat,e.loc.lng);return w.reason==="passenger"?void 0:w.ok?[{text:R(t,`🟢 మీరు ఆన్\u200Cలైన్ అయ్యారు (${w.
hours??4} గంటలు). దగ్గరలో రైడ్ వస్తే ఇక్కడ చెబుతాం.`,`🟢 You're online for ${w.hours??4} hours. We'll tell you here when a ride comes near you.`)},await c()]:B(t,"లొకేషన్ అందలేదు. మళ్ళీ పంపండి.","We couldn't use that location. Please send it again.")}let g=gr.exec(i);if(g||m.offer&&
!m.ride&&(ze(i)||Kt(i))){let w=g?g[1].toUpperCase()==="ACCEPT":ze(i),y=g?.[2]?.toLowerCase()??null;if(!w)return await r.skip(n,y),B(t,"సరే, ఈ రైడ్ వదిలేశాం.","OK, skipped this ride.");let l=await r.accept(n,y);if(!l.ok)return Jt(t,l.reason);let h=Gt(l.pickup_lat,l.pickup_lng);return[{text:R(t,`✅ రైడ్ మీది! ${l.destination_name??""}
📞 ప్రయాణికుడు: +${l.passenger_phone}${l.pickup_place?`
📍 పికప్: ${l.pickup_place}`:""}${h?`
🗺\uFE0F ${h}`:""}
ప్రయాణికుడికి మీ వివరాలు పంపాం.`,`✅ Ride is yours! ${l.destination_name??""}
📞 Passenger: +${l.passenger_phone}${l.pickup_place?`
📍 Pickup: ${l.pickup_place}`:""}${h?`
🗺\uFE0F ${h}`:""}
We've sent your details to the passenger.`)},await c()]}if(Ut(i)||i===Y.menu||i===Y.ride)return[await c()];if(i===Y.online||Ft(i))return[wr(t)];if(i===Y.offline||Bt(i))return(await r.off(n)).reason==="busy"?[{text:R(t,"రైడ్ నడుస్తోంది – ముందు పూర్తి చేయండి.","A ride is on – finish it first.")},await c()]:B(t,'⏹ మీరు ఆఫ్\u200Cలైన్ అయ్యారు\
. మళ్ళీ "DRIVER" పంపండి.',"⏹ You're offline. Send DRIVER to come back.");if(m.ride){if(i===Y.arrived||Yt(i))return(await r.arrived(n)).ok?[{text:R(t,"📍 ప్రయాణికుడికి చెప్పాం. వారు చెప్పే 4 అంకెల PIN ఇక్కడ పంపండి.","📍 Passenger told. Send the 4-digit PIN they say to you here.")},
await c()]:[{text:R(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip has already started.")},await c()];if(i===Y.start)return B(t,"🔐 ప్రయాణికుడు చెప్పే 4 అంకెల PIN పంపండి.","🔐 Send the 4-digit PIN the passenger tells you.");let w=i.replace(/[\s-]/g,"");if(/^\d{4}$/.test(w)&&!m.ride.started){let y=await r.
start(n,w);return y.ok?[{text:y.already?R(t,"ట్రిప్ ఇప్పటికే మొదలైంది.","The trip had already started."):R(t,"▶\uFE0F ట్రిప్ మొదలైంది. సురక్షిత ప్రయాణం!","▶\uFE0F Trip started. Drive safe!")},await c()]:y.reason==="locked"?B(t,"🔒 చాలా తప్పు PINలు. 15 నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి లేదా ప్రయాణిక\
ుడికి కాల్ చేయండి.","🔒 Too many wrong PINs. Try again in 15 minutes, or call the passenger."):y.reason==="wrong"?B(t,`❌ PIN తప్పు. ${y.left??""} ప్రయత్నాలు మిగిలాయి. ప్రయాణికుడిని మళ్ళీ అడగండి.`,`❌ Wrong PIN. ${y.left??""} tries left. Ask the passenger again.`):Jt(t,y.
reason)}if(i===Y.done||Wt(i)){let y=await r.done(n);return y.reason==="not_started"?B(t,"ముందు ప్రయాణికుడి PIN తో ట్రిప్ మొదలుపెట్టండి.","Start the trip with the passenger's PIN first."):y.ok?[{text:R(t,`🙏 రైడ్ పూర్తయింది. ధన్యవాదాలు! ${y.online?"మీరు ఇంకా ఆన్\u200Cలైన్\u200Cలోనే ఉన్న\
ారు.":'మళ్ళీ రైడ్లకు "DRIVER" పంపి ఆన్\u200Cలైన్ అవ్వండి.'}`,`🙏 Ride completed. Thank you! ${y.online?"You're still online.":"Send DRIVER to go online for more rides."}`)},await c()]:[await c()]}if(!Vt(i)&&i.length<=200&&!(/^\d+$/.test(i)&&!/^[1-3]$/.test(i))){let y=/^[1-3]$/.test(i)?qt[Number(i)-1]:null,l=await r.say(n,y?`${y[0]} ·\
 ${y[1]}`:i);if(l.ok)return B(t,`✅ ప్రయాణికుడికి పంపాం: "${y?y[0]:i}"`,`✅ Sent to the passenger: "${y?y[1]:i}"`);if(l.reason==="too_many")return B(t,"చాలా మెసేజ్\u200Cలు పంపారు. ప్రయాణికుడికి కాల్ చేయండి.","Too many messages. Please call the passenger.")}}}function Zt(e){if(!/^\d{6,15}$/.
test(e.phone))return null;let t=e.phone;switch(e.kind){case"OFFER":{let r=e.ride_id??"",n=e.distance_km===null?"":`${e.distance_km} కి.మీ. / km`,i=e.expires_at?Math.max(0,Math.round((new Date(e.expires_at).getTime()-Date.now())/1e3)):0;return{to:t,text:`🔔 కొత్త రైడ్! / New ride!
📍 ${n?`${n} · `:""}${e.pickup_place??""}
➡\uFE0F ${e.destination_name??""}
⏱\uFE0F ${i?`${i} సెకన్లు / sec`:""}`.trim(),buttons:[{id:`DRV_ACCEPT:${r}`,title:"✅ Accept / అంగీకరించు".slice(0,20)},{id:`DRV_SKIP:${r}`,title:"⏭ Skip / వద్దు".slice(0,20)}]}}case"CLOSED":return{to:t,text:e.body==="TAKEN"?"ℹ\uFE0F ఆ రైడ్ వేరే ఆటోకు వెళ్ళింది. / That ride went to another auto.":"ℹ\uFE0F ఆ రైడ్ \
ముగిసింది. / That ride has ended."};case"CANCELLED":return{to:t,text:"❌ ప్రయాణికుడు రైడ్ రద్దు చేశారు. మీరు మళ్ళీ ఖాళీ. / The passenger cancelled the ride. You're free again."};case"MSG":return{to:t,text:`💬 ప్రయాణికుడు / Passenger: ${(e.body??"").slice(0,300)}`}}return null}var z=(e,t,r)=>e==="te"?t:r,X=(e,t,r)=>[{text:z(e,t,r)}],ue=330*6e4,yr=e=>/^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(e.trim()),br=e=>/^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(e.trim()),$r=e=>/^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.
test(e.trim()),kr=e=>/^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(e.trim());function ie(e,t,r,n){let i=new Date(e+ue),a=Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()+t,r,n)-ue;return new Date(a).toISOString()}function Sr(e,t){let r=e.toLowerCase(),n=/(\d{1,2})(?:[:.](\d{2}))?/.exec(r.replace(/\d{1,2}\/\d{1,2}/,""));if(!n)return null;let i=Number(n[1]),a=Number(n[2]??
0);if(i>23||a>59)return null;let u=/pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(r),p=/am|ఉదయం|పొద్దున|morning/.test(r);u&&i<12&&(i+=12),p&&i===12&&(i=0);let m=/(\d{1,2})\/(\d{1,2})/.exec(r);if(m){let g=new Date(t+ue),w=Date.UTC(g.getUTCFullYear(),Number(m[2])-1,Number(m[1])),y=Date.UTC(g.getUTCFullYear(),g.getUTCMonth(),
g.getUTCDate()),l=Math.round((w-y)/864e5);return l>=0&&l<=7?ie(t,l,i,a):null}if(/రేపు|tomorrow/.test(r))return ie(t,1,i,a);let c=ie(t,0,i,a);return Date.parse(c)>t+5*6e4?c:ie(t,1,i,a)}function Pr(e){let t=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e??"");return t?new Date(Date.UTC(+t[1],+t[2]-1,+t[3],+t[4],+t[5])-ue).toISOString():null}function oe(e,t,r){let n=new Date(Date.parse(t)+ue),
i=new Date(r+ue),a=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()))/864e5),u=n.getUTCHours(),p=String(n.getUTCMinutes()).padStart(2,"0"),m=(u+11)%12+1,c=a===0?"ఈ రోజు":a===1?"రేపు":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,g=a===0?"Today":a===1?"Tomorrow":`${n.getUTCDate()}/${n.getUTCMonth()+1}`,w=u<
12?"ఉదయం":u<16?"మధ్యాహ్నం":u<19?"సాయంత్రం":"రాత్రి";return z(e,`${c} ${w} ${m}:${p}`,`${g} ${m}:${p} ${u<12?"am":"pm"}`)}var Ze=[[6,0],[7,0],[8,0],[9,0],[18,0]],_e=(e,t)=>{let r=t?q[t]:null;return r?z(e,r.te,r.en):"—"},Te=()=>Ee.map((e,t)=>`${t+1} – ${q[e].te} · ${q[e].en}`).join(`
`),vr=e=>(/^[1-9]$/.test(e)?Ee[Number(e)-1]??null:null)??Q(e),Qt=e=>e.at?e.destination_name?!e.pickup_place&&e.pickup_lat==null?"from":"confirm":"to":"when";function ee(e,t,r,n=""){let i=n?`${n}
`:"",a=t.for_whom?z(e,` (${t.for_whom} కోసం)`,` (for ${t.for_whom})`):"";switch(Qt(t)){case"when":return[{text:i+z(e,`🕒 ఆటో ఎప్పుడు కావాలి${a}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):
${Ze.map(([u],p)=>`${p+1} – ${oe("te",ie(r,1,u,0),r)}`).join(`
`)}
ఆపడానికి "రద్దు".`,`🕒 When do you need the auto${a}? Reply a number or type a time (e.g. tomorrow 7:30):
${Ze.map(([u],p)=>`${p+1} – ${oe("en",ie(r,1,u,0),r)}`).join(`
`)}
Send CANCEL to stop.`)}];case"to":return[{text:i+z(e,`🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:
${Te()}`,`🛺 Where to? Reply a number:
${Te()}`)}];case"from":return[{askLocation:!0,text:i+z(e,`📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:
${Te()}
లేదా "Send location" నొక్కండి.`,`📍 Where should the auto pick up? Reply a number:
${Te()}
Or tap "Send location".`)}];case"confirm":{let u=t.pickup_place?_e(e,t.pickup_place):z(e,"మీరు పంపిన లొకేషన్","your shared location");return[{text:i+z(e,`✅ సరిచూడండి${a}:
🕒 ${oe("te",t.at,r)}
📍 ${u} → ${_e("te",t.destination_name)}
1 – బుక్ చేయండి · 2 – రద్దు`,`✅ Please check${a}:
🕒 ${oe("en",t.at,r)}
📍 ${u} → ${_e("en",t.destination_name)}
1 – Book it · 2 – Cancel`)}]}}}async function Xt(e,t,r){let n=e.from,i=e.text.trim(),a=r.now();if(br(i)){let c=await r.list(n);if(!c.length)return X(t,"మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.","You have no booked autos. Send LATER to book one.");let g=c.map((w,y)=>`${y+1}. \
🕒 ${oe(t,w.at,a)} · ${w.pickup_place?_e(t,w.pickup_place):"📍"} → ${_e(t,w.destination_name)}${w.for_whom?` · ${w.for_whom}`:""}`);return X(t,`📅 మీ బుకింగ్స్:
${g.join(`
`)}
అన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`,`📅 Your bookings:
${g.join(`
`)}
To cancel them all, send CANCEL BOOKING.`)}if($r(i)){let c=await r.cancel(n);return X(t,c?"❌ మీ ముందు బుకింగ్ రద్దు చేశాం.":"రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.",c?"❌ Your booking is cancelled.":"You have no booking to cancel.")}let u=yr(i)||!!e.later,p=await r.draft(n);if(!p&&!u)return;if(u){
let c=e.later??{},g={},w=Pr(c.when);w&&(g.at=w);let y=c.to?Q(c.to):null;y&&(g.destination=y);let l=c.from?Q(c.from):null;l&&(g.pickup_place=l),c.for&&(g.for_whom=c.for);try{p=await r.set(n,g)}catch{delete g.at,p=await r.set(n,g)}return ee(t,p,a)}if(p=p,Ae(i))return await r.drop(n),X(t,"❌ ముందు బుకింగ్ ఆపాం.","❌ Booking stopped.");if(kr(i)){await r.drop(n);return}
let m=Qt(p);if(e.kind==="location"&&e.loc&&m==="from")return ee(t,await r.set(n,{pickup_lat:e.loc.lat,pickup_lng:e.loc.lng}),a);if(m==="when"){let c=/^[1-5]$/.test(i)?Ze[Number(i)-1]:null,g=c?ie(a,1,c[0],c[1]):Sr(i,a);if(!g)return ee(t,p,a);try{return ee(t,await r.set(n,{at:g}),a)}catch{return ee(t,p,a,z(t,"⚠\uFE0F సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.",
"⚠\uFE0F The time must be at least 5 minutes ahead and within 7 days."))}}if(m==="to"||m==="from"){let c=vr(i);return c?ee(t,await r.set(n,m==="to"?{destination:c}:{pickup_place:c}),a):ee(t,p,a)}if(i==="2")return await r.drop(n),X(t,"❌ సరే, బుక్ చేయలేదు.","❌ OK, not booked.");if(i==="1"||/^(yes|ok|అవును|సరే)$/i.test(i)){try{p=await r.confirm(n)}catch(c){
let g=String(c.message);if(g.includes("too_many"))return X(t,'మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. "నా బుకింగ్స్" పంపి చూడండి.',"You already have 3 bookings. Send MY BOOKINGS to see them.");if(g.includes("bad_time"))return await r.drop(n),X(t,"⚠\uFE0F ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోండి\
.","⚠\uFE0F That time has passed. Send LATER again and pick a new time.");throw c}return X(t,`✅ బుక్ అయింది: ${oe("te",p.at,a)}${p.for_whom?` (${p.for_whom} కోసం)`:""}.
ఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.
చూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,`✅ Booked for ${oe("en",p.at,a)}${p.for_whom?` (for ${p.for_whom})`:""}.
At that time we alert nearby autos. The driver's name, phone and PIN come here.
Send MY BOOKINGS to see it · CANCEL BOOKING to cancel.`)}return ee(t,p,a)}var xr="https://karimnagar-auto.lovable.app",Or=[[/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i,"driver"],[/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i,"traveler"],[/^(patient|pa|రోగి)$/i,"patient"]],en=(e,t,r)=>e==="te"?t:r;function Ar(e){let t=e.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);if(!t)return null;
let r=Or.find(([n])=>n.test(t[2]));return r?{role:r[1],name:t[3].trim()}:null}async function tn(e,t,r){if(e.kind!=="text")return;let n=Ar(e.text||"");if(!n)return;let i=(n.name||e.name||"").replace(/\s+/g," ").slice(0,40),a=i.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),u=n.role==="driver"?"DRIVER":n.role==="patient"?"PATIENT":"AUTO";if(i.length<2||a.length<2)return[{text:en(t,`మీ పేరు ఇంగ్లీ\
ష్ అక్షరాలలో పంపండి, ఇలా:
JOIN ${u} Raju`,`Please send your name in English letters, like:
JOIN ${u} Raju`)}];let p=await r.join(e.from,n.role,i,a),m=`${xr}/${n.role==="driver"?"d":""}#k=${p.key}`,c=n.role==="driver"?"డ్రైవర్":n.role==="patient"?"రోగి":"ప్రయాణికుడు",g=n.role==="driver"?"Driver":n.role==="patient"?"Patient":"Traveler",w="━━━━━━━━━━━━━━";return[...r.admins.filter(l=>l!==e.from).map(l=>({to:l,text:`📖 \
*Karimnagar Auto – new member*
${w}
📤 Sender: Rx Fingertip bot
📥 Receiver: ${i} · +${e.from}
👤 Role: ${g}
🔑 Code: *${p.code}*
🔓 Sign-in: WhatsApp link (sent to member only)
🧾 Needs: internet, location on
${w}`})),{text:en(t,`📖 *కరీంనగర్ ఆటో*
${w}
📤 పంపినవారు: Rx Fingertip బాట్
📥 అందుకునేవారు: ${i}
👤 పాత్ర: ${c}
🔑 కోడ్: *${p.code}*
📱 వాట్సాప్: +${e.from}
🔓 సైన్ ఇన్: అవసరం లేదు – లింక్ నొక్కండి
🔗 లింక్: ${m}
🧾 కావాల్సినవి: ఫోన్ ఇంటర్నెట్, లొకేషన్ ఆన్
${w}
⚠\uFE0F ఈ లింక్ మీ ఫోన్ కోసం మాత్రమే, ఎవరికీ పంపకండి.`,`📖 *Karimnagar Auto*
${w}
📤 From: Rx Fingertip bot
📥 To: ${i}
👤 Role: ${g}
🔑 Code: *${p.code}*
📱 WhatsApp: +${e.from}
🔓 Sign-in: not needed – just tap the link
🔗 Link: ${m}
🧾 Needs: internet, location on
${w}
⚠\uFE0F This link is for your phone only – don't forward it.`)}]}var te=(e,t,r)=>e==="te"?t:r,Er=/^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i,Tr=/^(vault|వాల్ట్|my vault)$/i,Ir=e=>/^[A-Za-z0-9]{3,12}$/.test(e.trim())&&!/^\d+$/.test(e.trim()),nn=(e,t)=>t==="te"&&e.name_te||e.name;function rn(e,t,r){let n=`${r.replace(/\/$/,"")}/p/${e.word}`;return[`💼 *${nn(e,t)}\
*${e.area?` · ${e.area}`:""}`,te(t,`తెరిచిన ఉద్యోగాలు: ${e.open_posts}`,`Open jobs: ${e.open_posts}`),"",te(t,`🙋 ఉద్యోగం కావాలి: ${n}?tab=me&side=b`,`🙋 I want a job: ${n}?tab=me&side=b`),te(t,`🏢 ఉద్యోగం ఇస్తాను: ${n}?tab=me&side=a`,`🏢 I am hiring: ${n}?tab=me&side=a`),"",te(t,"🔐 చేరగానే మీకు ఉచిత *F\
ingertip Vault* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.","🔐 Joining also gives you a free *Fingertip Vault* — your resume, certificates and papers in one place."),te(t,"ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.",
"Forward this message to friends.")].join(`
`)}function Nr(e,t,r){if(e.length===0)return te(t,"ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.","No jobs pages yet. Coming soon.");if(e.length===1)return rn(e[0],t,r);let n=e.map(i=>`• *${i.word}* — ${nn(i,t)}${i.area?` · ${i.area}`:""} (${i.open_posts})`);return[te(t,"💼 ఉద్యోగ పేజీలు — పదం పంపండి:",
"💼 Jobs pages — send the word:"),...n].join(`
`)}function Dr(e,t){let r=`${t.replace(/\/$/,"")}/vault`;return te(e,`🔐 *Fingertip Vault* — మీ పత్రాలు, బిల్లులు, లింకులు, రెజ్యూమ్ ఒకే చోట, మీకు మాత్రమే.
ఉచితం. ఈమెయిల్\u200Cతో లాగిన్ అవ్వండి:
${r}
ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,`🔐 *Fingertip Vault* — your papers, bills, links and resume in one place, private to you.
Free. Sign in with your email:
${r}
Forward this message to friends.`)}async function on(e,t,r,n){if(e.kind!=="text")return;let i=(e.text||"").trim();if(Er.test(i))return Nr(await n.pages(),t,r);if(Tr.test(i))return Dr(t,r);if(!Ir(i))return;let a=await n.page(i.toUpperCase());return a?rn(a,t,r):void 0}var Xe=["image/jpeg","image/png","image/webp","image/heic","image/heif","application/pdf"],C=(e,t,r)=>e==="te"?t:r,Lr=/(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i,
Rr=/(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i,Mr=/(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్\u200Cరే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i,
an=e=>!!e&&Lr.test(e)&&!(Rr.test(e)&&!Mr.test(e)),Cr=/^(my papers|my files|papers|files|vault papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i,jr=/^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i,sn=/^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i,
un=/^(2|no|n|cancel|వద్దు|రద్దు)$/i,dn=/^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;function Hr(e){return!e.media||e.kind!=="image"&&e.kind!=="document"?null:{id:e.media.id,mime:e.media.mime,name:e.media.filename,caption:e.media.caption?.trim()||null}}function Qe(e,t){let r=new Date(t+198e5),n=`${r.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][r.getUTCMonth()]} ${r.getUTCFullYear()}`;return(e.caption??e.name??"").replace(/\s+/g," ").trim().
slice(0,100)||`${e.mime==="application/pdf"?"PDF":"Photo"} · ${n}`}function Ur(e){let t=e.replace(/\s+/g," ").trim();if(!t||t.length>40||dn.test(t)||/^\d+$/.test(t)||/https?:\/\/|www\./i.test(t))return null;let r=t.split(" ");return r.length>3||r.some(n=>n.length<2||n.length>30||!/^[\p{L}\p{M}\p{N}.\-]+$/u.test(n))?null:r}function Fr(e,t){if(e.mime==="image/jpeg"||e.mime==="image/png")return{image:{
link:t,caption:e.title}};let r=e.mime==="application/pdf"?"pdf":e.mime.split("/")[1]??"file",n=e.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().slice(0,60)||"paper";return{document:{link:t,filename:n.toLowerCase().endsWith(`.${r}`)?n:`${n}.${r}`,caption:e.title}}}var Br=e=>C(e,"🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్\u200Cలో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ \
పదం లేకుండా మళ్ళీ పంపండి.","🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");function ln(e,t,r){let n=t.map((i,a)=>`${a+1}. ${i.mime==="application/pdf"?"📄":"🖼\uFE0F"} ${i.title}`);return[r,...n,C(e,"కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.",
"Reply a number and the file comes right here.")].join(`
`)}async function pn(e,t,r,n){let i=await n.link(e,t.id);return i?[Fr(t,i)]:C(r,"ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.","That paper was not found. Send MY PAPERS.")}async function cn(e,t,r,n){let i=e.from,a=await r.account(i,e.name??null),u=Date.now(),p=(await r.papers(i)).filter(b=>u-new Date(b.created_at).getTime()<45e3).length,m=0,c=0,g=0,w=!1;for(let b of n){
let $=await r.save(i,b,Qe(b,Date.now()));if($==="saved")m++;else if($==="too_big")c++;else if($==="bad_type")g++;else{w=!0;break}}let y=[];if(c&&y.push(C(t,"⚠\uFE0F ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.","⚠\uFE0F That file is over 10 MB — send a smaller one.")),g&&y.push(C(t,"⚠\uFE0F ఇది ఫోటో/PDF కాదు.","⚠\uFE0F That was\
 not a photo or PDF.")),w&&y.push(C(t,"⚠\uFE0F Vault నిండింది (500 పత్రాలు).","⚠\uFE0F Your Vault is full (500 papers).")),!m)return y.join(`
`)||null;let l=Date.now();if(p>0&&!a.created&&!y.length){let b=p+m;return b%5===0?C(t,`✅ ${b} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${b} papers saved.`):null}let h=n[0],_=!!(h.caption||h.name);return a.created&&y.unshift(C(t,"🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్\u200Cవర్డ్ అవసరం లేదు.",
"🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account, no password needed.")),y.push(n.length===1?C(t,`✅ సేవ్ అయింది: ${Qe(h,l)}`,`✅ Saved: ${Qe(h,l)}`):C(t,`✅ ${m} పత్రాలు సేవ్ అయ్యాయి.`,`✅ ${m} papers saved.`)),y.push(_||n.length>1?C(t,"తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. త\
ప్పు ఫైల్ అయితే UNDO.","To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO."):C(t,"చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
"Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO.")),y.join(`
`)}async function mn(e,t,r){let n=e.from,i=Hr(e);if(i){if(!Xe.includes(i.mime))return C(t,"ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.","Only photos (JPG, PNG) and PDFs can be saved.");if(an(i.caption)||an(i.name))return Br(t);let{vault:p,other:m}=await r.state(n);if(m)return;let c=p?.step==="hold"?[...p.files.filter(g=>g.id!==i.id),i]:[i];return p&&
await r.clear(n),cn(e,t,r,c)}if(e.kind!=="text")return;let a=e.text.trim();if(Cr.test(a)){let{other:p}=await r.state(n);p&&await r.clear(n);let m=await r.papers(n);return m.length?(await r.setPick(n,m),ln(t,m,C(t,"📁 మీ పత్రాలు (తాజా 10):","📁 Your papers (latest 10):"))):(await r.clear(n),C(t,"📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ\
్ చేయండి.","📁 No papers in your Vault yet. Send or forward a photo or PDF here."))}if(jr.test(a)){let p=(await r.papers(n))[0];return p&&await r.remove(n,p.id)?(await r.clear(n),C(t,`🗑\uFE0F తీసేశాం: ${p.title}`,`🗑\uFE0F Removed: ${p.title}`)):C(t,"గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి యాప్\u200Cలోని Vault లో తీసేయవచ్చు.",
"Nothing saved here in the last hour to remove. Older papers can be removed in the Vault in the app.")}let{vault:u}=await r.state(n);if(u){if(dn.test(a)&&!sn.test(a)&&!un.test(a)||e.forwarded||/https?:\/\//i.test(a)){await r.clear(n);return}if(u.step==="pick"){let p=/^\d{1,2}$/.test(a)?Number(a):0,m=p?u.ids[p-1]:void 0;if(!m){await r.clear(n);return}let c=u.items?.find(g=>g.id===m)??(await r.papers(
n)).find(g=>g.id===m);return c?pn(n,c,t,r):C(t,"ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.","That paper was not found. Send MY PAPERS again.")}if(un.test(a))return await r.clear(n),C(t,"సరే, సేవ్ చేయలేదు.","OK, nothing saved.");if(!sn.test(a)){await r.clear(n);return}return await r.clear(n),cn(e,t,r,u.files)}}async function gn(e,t,r){
if(e.kind!=="text"||e.media||e.forwarded)return;let n=Ur(e.text);if(!n)return;let{other:i}=await r.state(e.from);if(i)return;let a=await r.find(e.from,n);if(a.length)return a.length===1?pn(e.from,a[0],t,r):(await r.setPick(e.from,a),ln(t,a,C(t,`📁 "${n.join(" ")}" ఉన్న పత్రాలు:`,`📁 Papers with "${n.join(" ")}":`)))}function fn(e){let t=Math.floor(Number(e.open_count));if(!/^\d{6,15}$/.test(e.phone)||!Number.isFinite(t)||t<1||t>9999)return null;let r=e.lang==="en"?"en":"te";return ot(e.phone,"app_notice",[`SD ${t}`],r)}var Kr=/https?:\/\/|\bwww\.|\bwa\.me\/|\bbit\.ly\/|\b[a-z0-9-]{2,}\.(com|in|net|org|xyz|top|link|info|site|online|click|live|io|co|me|ly)(\/|\b)/i,Yr=/\botp\b|ఓటీపీ|ఓటిపి|ओटीपी|verification code|one[ -]?time (password|code)/i,Wr=/\b(upi|gpay|google ?pay|phone ?pe|paytm)\b|send (the )?money|money transfer|transfer (the )?(money|amount)|\brefund\b|\blottery\b|\bprize\b|cash ?back|డబ్బులు పంప|పైసలు పంప|पैसे भेज/i,
Vr=/bank (account|details)|account (no\b|number)|a\/c (no\b|number)|\bifsc\b|\bcvv\b|card (no\b|number)|\bkyc\b|atm pin|బ్యాంక్ (ఖాతా|వివరాలు)|ఖాతా నంబర్|बैंक (खाता|डिटेल)/i;function hn(e){let t=String(e??"").slice(0,5e3),r=[];return Kr.test(t)&&r.push("link"),Yr.test(t)&&r.push("otp"),Wr.test(t)&&r.push("money"),Vr.test(
t)&&r.push("bank"),r}var _n=e=>e==="flagged"||e==="blocked";var wn=1e6,Jr=8,qr="https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";function Gr(e){let t=new Date(e+198e5),r=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][t.getUTCDay()];return["You are the ears of a WhatsApp helper bot in Karimnagar, Telangana, India. The audio is a voice note in Telugu, English or a mix.",`Now in India: ${`${t.toISOString().slice(0,16).
replace("T"," ")} (${r})`}.`,'Reply with JSON only: {"heard": "<the exact words, in the script they were spoken>", "say": "<what the bot should treat it as>", "when": "", "to": "", "from": "", "for": ""}.',"Places (use exactly these names when one is meant): కోతిరాంపూర్, అలుగునూరు, బస్ స్టాండ్, సివిల్ హాస్పిటల్, కమాన్, హుస్నాబాద్.",
"Rules for say:",'- Only a number (ఒకటి, రెండు, మూడు, three, 5 ...): the digits only, e.g. "2".','- Wants an auto / ride now: "ఆటో" plus the destination if named, e.g. "బస్ స్టాండ్ ఆటో".','- Only names one of the places (e.g. telling where they are now): just that place name, e.g. "కమాన్".','- Wants an auto for a later time (tomor\
row, evening, at 7 ...): "LATER", and fill when = "YYYY-MM-DDTHH:MM" in India time (morning = 07:00, afternoon = 13:00, evening = 18:00, night = 20:00 when no hour is said), to = destination place name, from = pickup place name, for = who will travel if it is someone else (e.g. "అమ్మ"). Leave a field "" when not said.','- Cancel / stop this ride or step: "రద్దు".','- Hello / menu\
 / help: "0". English: "ENGLISH". Telugu: "TELUGU". Stop all messages: "STOP".','- Workers, services, house rent, transport, join Seva: "SEVA". Make my shop: "SHOP". My shop: "MYSHOP". Demo shop: "DEMO". Hospital demo: "HDEMO". Hotel: "HOTEL". My bookings: "MY BOOKINGS". Register for the app: "REGISTER".','- Medicines, tablets, prescriptions, medical bills or payments: "order medicine".','- Anythi\
ng else (a name, an area, a product with price, a message for the driver like "నేను కింద ఉన్నాను"): the heard words as they are.','- If nothing clear was said: heard "" and say "".'].join(`
`)}async function zr(e){let t=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e));return[...new Uint8Array(t)].map(r=>r.toString(16).padStart(2,"0")).join("")}var yn=e=>e.length>4?"…"+e.slice(-4):"…";function kn(e,t,r,n){return async(i,a)=>{let u=String(i.to??"");if(n&&await n(u).catch(()=>(t("guard_held_failed"),!1)))return t("reply_held"),{id:null,status:"held",error:null};let p=(e(
"WA_TEST_RECIPIENTS")??"").split(",").map(l=>l.trim()).filter(Boolean),m=e("WHATSAPP_ACCESS_TOKEN"),c=p.includes(u)||e("WA_LIVE_SEND")==="true"&&/^\d{6,15}$/.test(u)&&!!r&&await r(u).catch(()=>!1);if(e("WA_LIVE_SEND")!=="true"||!c)return t("reply_dry_run",{to:yn(u)}),{id:null,status:"dry_run",error:null};if(!m||!a)return{id:null,status:"failed",error:"not_configured"};let g=await fetch(`https://gr\
aph.facebook.com/v21.0/${encodeURIComponent(a)}/messages`,{method:"POST",headers:{Authorization:`Bearer ${m}`,"Content-Type":"application/json"},body:JSON.stringify(i)}),w=await g.text();if(!g.ok)return t("reply_failed",{status:g.status}),{id:null,status:"failed",error:`${g.status} ${w.slice(0,200)}`};let y=JSON.parse(w).messages?.[0]?.id??null;return t("reply_accepted",{to:yn(u)}),{id:y,status:"a\
ccepted",error:null}}}async function Zr(e,t,r){let n=new Set;if(!t.guard)return n;let i=(r("WA_TEST_RECIPIENTS")??"").split(",").map(a=>a.trim()).filter(Boolean);for(let a of ye(e).messages){if(i.includes(a.from)||n.has(a.from))continue;let u=await t.guard.check(a.from,hn(`${a.text}
${a.media?.caption??""}`)).catch(()=>(t.log("guard_check_failed"),"ok"));_n(u)&&(n.add(a.from),t.log("guard_held",{status:u}))}return n}async function bn(e,t,r){let n=await t.claim(e);if(n)try{await t.archive(n.payload);let i=r("APP_PUBLIC_URL")||qr,a=t.ops,u=t.seva,p=t.shops,m=t.autos,c=t.later,g=await Zr(n.payload,t,r),w=t.voice&&g.size?_=>g.has(_.from)?Promise.resolve(null):t.voice(_):t.voice,y=w&&
t.hj?async _=>{let b=await w(_);return!b||!b.heard?b:(await t.hj.state(_.from).catch(()=>null))?.hj?.step==="details"?{heard:b.heard,say:b.heard}:b}:w,l=t.drivers||t.hj||t.vault||t.jobs||t.kaJoin||a||u||p||m||c||t.guard?async(_,b)=>{if(g.has(_.from))return null;let $=t.drivers?await zt(_,b,t.drivers):void 0;if($!==void 0)return $;let x=t.hj?await Ge(_,b,t.hj):void 0;if(x!==void 0)return x;let T=t.
kaJoin?await tn(_,b,t.kaJoin):void 0;if(T!==void 0)return T;let N=t.jobs?await on(_,b,i,t.jobs):void 0;if(N!==void 0)return N;let j=c?await Xt(_,b,c):void 0;if(j!==void 0)return j;let U=m?await Nt(_,b,m):void 0;if(U!==void 0)return U;let W=p?await vt(_,b,i,p):void 0;if(W!==void 0)return W;let ae=t.vault?await mn(_,b,t.vault):void 0;if(ae!==void 0)return ae;let Z=u?await _t(_,b,i,u):void 0;if(Z!==void 0)
return Z;let Ie=t.vault?await gn(_,b,t.vault):void 0;return Ie!==void 0?Ie:a?lt(_,b,i,a):void 0}:void 0,h=await st(n.payload,t.store,kn(r,t.log,t.replyOk,t.guard?.held),i,l,y);await t.finish(e),t.log("processed",{id:e,...h})}catch(i){await t.fail(e,n.attempts+1,String(i.message).slice(0,300)),t.log("process_error",{id:e,attempt:n.attempts+1})}}async function Qr(e,t){if(!e.autoNews)return;let r=kn(
t,e.log,e.replyOk,e.guard?.held);for(let{news:n,phoneNumberId:i}of await e.autoNews()){let a=Lt(n);if(!a||!/^\d{6,15}$/.test(n.phone))continue;let u=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:a,preview_url:!1}},i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`auto:${n.ride_id}:${n.event}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("auto_\
news",{event:n.event,status:u.status})}if(e.driverNews)for(let{news:n,phoneNumberId:i}of await e.driverNews()){let a=Zt(n),u=a?Re(a,n.phone):null;if(!u)continue;let p=await r(u,i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`autodrv:${n.kind}:${n.ride_id??crypto.randomUUID()}`,wa_message_id:p.id,status:p.status,error:p.error}),e.log("auto_driver_news",{kind:n.kind,status:p.status})}
if(e.specialDue)for(let{row:n,phoneNumberId:i}of await e.specialDue()){let a=fn(n);if(!a)continue;let u=await r(a,i);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`special:${n.phone}:${new Date().toISOString().slice(0,10)}`,wa_message_id:u.id,status:u.status,error:u.error}),e.log("special_weekly",{status:u.status})}if(e.autoMsgs)for(let n of await e.autoMsgs()){if(!/^\d{6,15}$/.test(
n.phone))continue;let i=await r({messaging_product:"whatsapp",to:n.phone,type:"text",text:{body:Dt(n.driver_name,n.body),preview_url:!1}},n.phoneNumberId);await e.store.recordOutbound({to:n.phone,kind:"alert",reply_to:`automsg:${crypto.randomUUID()}`,wa_message_id:i.id,status:i.status,error:i.error}),e.log("auto_msg",{status:i.status})}}async function $n(e,t,r){r!==void 0&&await bn(r,e,t);for(let n of await e.
pending(5))n!==r&&await bn(n,e,t)}async function Sn(e,t,r){let n=new URL(e.url);if(e.method==="GET"){let w=tt(n.searchParams,r("WHATSAPP_VERIFY_TOKEN"));return t.log(w?"challenge_ok":"challenge_rejected",{token_configured:!!r("WHATSAPP_VERIFY_TOKEN")}),w?new Response(w,{status:200,headers:{"content-type":"text/plain"}}):new Response("forbidden",{status:403})}if(e.method!=="POST")return new Response(
"method not allowed",{status:405});let i=e.headers.get("x-auto-notify");if(i!==null)return i.length>=32&&i.length<=200&&!!t.newsKeyOk&&await t.newsKeyOk(i).catch(()=>!1)?(t.background(Qr(t,r)),new Response("ok")):(t.log("auto_news_rejected"),new Response("forbidden",{status:403}));let a=r("WHATSAPP_APP_SECRET");if(!a)return t.log("rejected_no_app_secret"),new Response("not configured",{status:503});
if(Number(e.headers.get("content-length")??"0")>wn)return new Response("too large",{status:413});let p=new Uint8Array(await e.arrayBuffer());if(p.length>wn)return new Response("too large",{status:413});if(!await rt(p,e.headers.get("x-hub-signature-256"),a))return t.log("rejected_bad_signature"),new Response("bad signature",{status:401});let m;try{m=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).
decode(p)}catch{return t.log("rejected_bad_utf8"),new Response("bad body",{status:400})}let c;try{c=JSON.parse(m)}catch{return t.log("rejected_bad_json"),new Response("bad json",{status:400})}let g;try{g=await t.enqueue(await zr(m),c)}catch(w){return t.log("enqueue_failed",{err:String(w.message).slice(0,120)}),new Response("retry",{status:500})}return g==="duplicate"?(t.log("duplicate_delivery"),t.
background($n(t,r)),new Response("ok")):(t.log("queued",{id:g.id}),t.background($n(t,r,g.id)),new Response("ok"))}function Pn(e,t,r){let n=o=>{if(o.error)throw new Error(String(o.error.message??o.error));return o},i=(o,s={})=>console.log(JSON.stringify({fn:"smooth-responder",event:o,...s})),a={async claimEvent(o,s,d){let f=await e.from("wa_events").insert({wa_message_id:o,from_number:s,kind:d});if(!f.
error)return!0;if(f.error.code!=="23505")throw new Error(f.error.message);let S=n(await e.from("wa_events").select("processed_at, processing_error").eq("wa_message_id",o).single());return!S.data.processed_at||!!S.data.processing_error},async finishEvent(o,s,d){n(await e.from("wa_events").update({intent:s,processed_at:new Date().toISOString(),processing_error:d}).eq("wa_message_id",o))},async getContact(o){
let s=n(await e.from("wa_contacts").select("opted_in, lang").eq("wa_number",o).maybeSingle());return s.data?{opted_in:s.data.opted_in,lang:s.data.lang==="en"?"en":"te"}:null},async upsertContact(o,s){let d=new Date().toISOString();n(await e.from("wa_contacts").upsert({wa_number:o,...s,...s.opted_in===!1?{opted_out_at:d}:{},last_inbound_at:d,updated_at:d}))},async recordOutbound(o){n(await e.from("\
wa_outbound").upsert({to_number:o.to,kind:o.kind,reply_to:o.reply_to,wa_message_id:o.wa_message_id,status:o.status,error:o.error,status_at:new Date().toISOString()},{onConflict:"reply_to"}))},async applyStatus(o){let s=n(await e.from("wa_outbound").select("status").eq("wa_message_id",o.id).maybeSingle());if(!s.data)return;let d=at(s.data.status,o.status);(d!==s.data.status||o.error)&&n(await e.from(
"wa_outbound").update({status:d,status_at:o.at??new Date().toISOString(),error:o.error}).eq("wa_message_id",o.id))}},u={async whoami(o){let d=(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0];return{linked:!!d?.linked,first_name:d?.first_name??""}},async claimLink(o,s){return n(await e.rpc("wa_claim_link",{p_number:o,p_code:s})).data},async shopByCode(o){return(n(await e.rpc("preview_join_cod\
e",{p_code:o})).data??[])[0]?.shop_name??null},async unlink(o){return!!n(await e.rpc("wa_unlink_number",{p_number:o})).data},async myShops(o){return n(await e.rpc("wa_my_shops",{p_number:o})).data??[]},async submitPreorder(o,s,d,f){n(await e.rpc("wa_submit_preorder",{p_number:o,p_business:s,p_request:d,p_items:f}))},async getPending(o){let s=n(await e.from("wa_pending").select("action, payload, ex\
pires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?null:{action:s.data.action,...s.data.payload}},async setPending(o,s){let{action:d,...f}=s;n(await e.from("wa_pending").upsert({wa_number:o,action:d,payload:f,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearPending(o){n(await e.from("wa_pending").delete().eq("wa_number",o))},
async saveMedia(o,s,d,f){let S=r?.("WHATSAPP_ACCESS_TOKEN");if(!S)return"not_configured";if(!Ue.includes(d))return"bad_type";let P=n(await e.rpc("wa_whoami",{p_number:o})).data?.[0];if(!P?.linked||!P.user_id)throw new Error("not_linked");let k=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(s)}`,{headers:{Authorization:`Bearer ${S}`}});if(!k.ok)throw new Error(`media_meta_${k.status}`);
let E=await k.json();if(!E.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(E.url))throw new Error("media_url");if((E.file_size??0)>10*1024*1024)return"too_big";let O=String(E.mime_type??d).toLowerCase().split(";")[0].trim();if(!Ue.includes(O))return"bad_type";let L=await fetch(E.url,{headers:{Authorization:`Bearer ${S}`}});if(!L.ok)throw new Error(`media_get_${L.status}`);
let F=new Uint8Array(await L.arrayBuffer());if(F.length>10*1024*1024)return"too_big";let V=crypto.randomUUID(),Ne=O==="application/pdf"?"pdf":O.split("/")[1].replace("jpeg","jpg"),G=`${P.user_id}/wa-${V}.${Ne}`;n(await e.storage.from("patient-vault").upload(G,F,{contentType:O,upsert:!1}));let ne=`${f==="prescription"?"Prescription":f==="report"?"Report":"Document"} from WhatsApp ${new Date().toISOString().
slice(0,10)}`;try{n(await e.rpc("wa_add_record",{p_number:o,p_record:V,p_kind:f,p_title:ne,p_path:G}))}catch(De){throw await e.storage.from("patient-vault").remove([G]),De}return i("vault_saved",{kind:f}),"saved"},newRequestId(){return crypto.randomUUID()},async saveItems(o,s){let f=n(await e.rpc("wa_save_items",{p_number:o,p_items:s})).data??{};return i("saved_items",{saved:f.ids?.length??0,duplicates:f.
duplicates??0}),{ids:f.ids??[],duplicates:f.duplicates??0}},async setItemCategory(o,s,d){return Number(n(await e.rpc("wa_set_saved_category",{p_number:o,p_ids:s,p_category:d})).data??0)}},p=r?.("SEVA_WA_SECRET")??"",m=p.length>=32,c=async o=>{if(!m)throw new Error("seva_not_ready");let s=await crypto.subtle.importKey("raw",new TextEncoder().encode(p),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),d=await crypto.
subtle.sign("HMAC",s,new TextEncoder().encode(`seva-wa:${o}`));return[...new Uint8Array(d)].map(f=>f.toString(16).padStart(2,"0")).join("")},g={ready:m,async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{seva:null,other:!1}:s.data.action==="seva"?{seva:s.data.payload,
other:!1}:{seva:null,other:!0}},async setState(o,s){n(await e.from("wa_pending").upsert({wa_number:o,action:"seva",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","seva"))},async catalog(){return n(await e.rpc("seva_catalog")).data??[]},async me(o){if(!m)return null;let s=(n(await e.rpc("seva\
_wa_me",{p_key:await c(o)})).data??[])[0];return s?{code:s.code,name:s.name,area:s.area??null,free_today:!!s.free_today}:null},async myListings(o){return n(await e.rpc("seva_my_listings",{p_key:await c(o)})).data??[]},async join(o,s,d){let f=n(await e.rpc("seva_wa_join",{p_key:await c(o),p_name:s,p_phone:ht(o),p_area:d}));return i("seva_joined"),String(f.data)},async list(o,s,d,f,S){n(await e.rpc(
"seva_listing_set",{p_key:await c(o),p_kind:s,p_item:d,p_side:f,p_on:S}))},async addItem(o,s,d,f){return String(n(await e.rpc("seva_add_item",{p_key:await c(o),p_kind:s,p_label:d,p_side:f})).data)},async people(o,s,d){return n(await e.rpc("seva_wa_people",{p_kind:o,p_item:s,p_side:d,p_limit:5})).data??[]},async freeToday(o,s){n(await e.rpc("seva_free_today",{p_key:await c(o),p_on:s}))}},w=async(o,s)=>{
let d=await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(o)}`,{headers:{Authorization:`Bearer ${s}`}});if(!d.ok)throw new Error(`media_meta_${d.status}`);let f=await d.json();if(!f.url||!/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(f.url))throw new Error("media_url");return f},y=async(o,s)=>{let d=r?.("GEMINI_API_KEY")||r?.("GEMMA_API_KEY");if(!d)return"un\
sure";let f="";for(let P=0;P<o.length;P+=32768)f+=String.fromCharCode(...o.subarray(P,P+32768));let S="Look at this product photo from a small shop. Is the product a medicine or pharmaceutical/health product (tablets, capsules, strips, syrup, injection, ointment, medical drops, prescription)? Answer with exactly one word: MEDICINE, NOT_MEDICINE or UNSURE.";for(let P of[r?.("FREE_AI_MODEL"),"gemini\
-3.8-flash","gemini-3.5-flash-lite"].filter((k,E,O)=>!!k&&O.indexOf(k)===E))try{let k=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${P}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":d},signal:AbortSignal.timeout(2e4),body:JSON.stringify({contents:[{role:"user",parts:[{text:S},{inline_data:{mime_type:s,data:btoa(f)}}]}],generationConfig:{
maxOutputTokens:10,temperature:0,thinkingConfig:{thinkingLevel:"minimal"}}})});if(!k.ok){i("photo_check_status",{model:P,status:k.status});continue}let E=await k.json(),O=String((E?.candidates?.[0]?.content?.parts??[]).filter(L=>!L.thought).map(L=>L.text??"").join("")).toUpperCase();return/NOT_MEDICINE|NOT MEDICINE/.test(O)?"ok":/MEDICINE/.test(O)?"medicine":"unsure"}catch{i("photo_check_error",{model:P})}
return"unsure"},l={botNumber:(r?.("BS_BOT_NUMBER")??"917842449808").replace(/\D/g,"")||"917842449808",async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{shop:null,other:!1}:s.data.action==="shop"?{shop:s.data.payload,other:!1}:{shop:null,other:!0}},async setState(o,s){
n(await e.from("wa_pending").upsert({wa_number:o,action:"shop",payload:s,expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clearState(o){n(await e.from("wa_pending").delete().eq("wa_number",o).eq("action","shop"))},async me(o){return(n(await e.rpc("bs_wa_me",{p_number:o})).data??[])[0]??null},async create(o,s,d,f,S){let P=n(await e.rpc("bs_wa_create_shop",{p_number:o,p_name:s,p_area:d,
p_kind:f,p_word:S}));return i("shop_created"),String(P.data)},async keepPhoto(o,s,d){let f=r?.("WHATSAPP_ACCESS_TOKEN");if(!f||!d)return"not_configured";let S=await w(o,f);if((S.file_size??0)>5*1024*1024)return"too_big";let P=String(S.mime_type??s).toLowerCase().split(";")[0].trim();if(P!=="image/jpeg"&&P!=="image/png")return"bad_type";let k=await fetch(S.url,{headers:{Authorization:`Bearer ${f}`}});
if(!k.ok)throw new Error(`media_get_${k.status}`);let E=new Uint8Array(await k.arrayBuffer());if(E.length>5*1024*1024)return"too_big";let O=await y(E,P);if(O==="medicine")return i("shop_photo_refused"),{media_id:"",expires:"",check:O};let L=new FormData;L.append("messaging_product","whatsapp"),L.append("type",P),L.append("file",new Blob([E],{type:P}),P==="image/png"?"product.png":"product.jpg");let F=await fetch(
`https://graph.facebook.com/v21.0/${encodeURIComponent(d)}/media`,{method:"POST",headers:{Authorization:`Bearer ${f}`},body:L});if(!F.ok)throw new Error(`media_upload_${F.status}`);let V=String((await F.json()).id??"");if(!/^[0-9A-Za-z_-]{1,100}$/.test(V))throw new Error("media_upload_id");return{media_id:V,expires:new Date(Date.now()+29*864e5).toISOString(),check:O}},async addProduct(o,s,d,f,S,P){
let k=n(await e.rpc("bs_wa_add_product",{p_number:o,p_section:s,p_name:d,p_price_paise:f,p_media_id:S,p_expires:P}));return i("shop_product_added"),String(k.data)},async myProducts(o){return n(await e.rpc("bs_wa_my_products",{p_number:o})).data??[]},async hide(o,s){return!!n(await e.rpc("bs_wa_hide_product",{p_number:o,p_product:s})).data},async myRequests(o){return n(await e.rpc("bs_wa_my_request\
s",{p_number:o})).data??[]},async shopByWord(o){return(n(await e.rpc("bs_wa_shop",{p_word:o})).data??[])[0]??null},async sections(o){return(n(await e.rpc("bs_wa_sections",{p_shop:o})).data??[]).map(s=>({section:s.section,items:Number(s.items)}))},async products(o,s,d){return n(await e.rpc("bs_wa_products",{p_shop:o,p_section:s,p_offset:d})).data??[]},async request(o,s){let d=(n(await e.rpc("bs_wa_\
request",{p_customer:o,p_product:s})).data??[])[0];if(!d)throw new Error("not_found");return i("shop_request"),d},photoUrl(o){return`${(r?.("SUPABASE_URL")??"").replace(/\/$/,"")}/storage/v1/object/public/bs-photos/${o.split("/").map(encodeURIComponent).join("/")}`}},h=o=>o&&o.id?{id:o.id,status:String(o.status),destination_name:o.destination_name??null,ride_code:String(o.ride_code??"")}:null,_={async awaiting(o){
return h(n(await e.rpc("awaiting_ride_svc",{p_passenger_phone:o})).data)},async open(o){return h(n(await e.rpc("open_ride_svc",{p_passenger_phone:o})).data)},async book(o,s,d){let f=h(n(await e.rpc("auto_wa_book_svc",{p_phone:o,p_transcript:s,p_destination:d})).data);if(!f)throw new Error("auto_book_failed");return i("auto_booked",{place:d??"?"}),f},async setPlace(o,s){return h(n(await e.rpc("set_\
destination_svc",{p_ride_id:o,p_destination:s})).data)},async search(o,s,d){let f=n(await e.rpc("start_search_svc",{p_ride_id:o,p_lat:s,p_lng:d})).data??[];return i("auto_search",{drivers:f.length}),f.length},async fromPlace(o,s){let d=n(await e.rpc("auto_wa_pickup_svc",{p_ride_id:o,p_place:s})).data;return i("auto_pickup_place",{place:s,drivers:d}),d==null?null:Number(d)},async radiusKm(){let o=n(
await e.from("dispatch_settings").select("search_radius_m").limit(1).maybeSingle());return Math.round(Number(o.data?.search_radius_m??3e3)/100)/10},async cancel(o){return!!n(await e.rpc("cancel_by_phone_svc",{p_passenger_phone:o})).data?.ok},async say(o,s){let d=n(await e.rpc("auto_wa_ride_say_svc",{p_phone:o,p_body:s})).data??{};return i("auto_say",{ok:!!d.ok}),{ok:!!d.ok,reason:d.reason}},async register(o,s){
let d=n(await e.rpc("auto_wa_register_svc",{p_phone:o,p_name:s})).data??{};return i("auto_register",{ok:!!d.ok,new:!!d.new}),{ok:!!d.ok,code:d.code,new:!!d.new,reason:d.reason}},async hear(o){let s=r?.("SARVAM_API_KEY"),d=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!d)return null;try{let f=await w(o,d);if((f.file_size??0)>2e5)return"";let S=await fetch(f.url,{headers:{Authorization:`Bearer ${d}`}});if(!S.
ok)return"";let P=new Uint8Array(await S.arrayBuffer());if(P.length>2e5)return"";let k=String(f.mime_type??"audio/ogg").split(";")[0].trim(),E=new FormData;E.append("file",new Blob([P],{type:k}),"voice.ogg"),E.append("model","saaras:v4"),E.append("language_code","te-IN");let O=await fetch("https://api.sarvam.ai/speech-to-text",{method:"POST",headers:{"api-subscription-key":s},body:E,signal:AbortSignal.
timeout(15e3)});return O.ok?String((await O.json()).transcript??"").trim().slice(0,300):(i("auto_voice_status",{status:O.status}),"")}catch{return i("auto_voice_error"),""}}},b=async o=>{let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim(),d=r?.("WHATSAPP_ACCESS_TOKEN");if(!s||!d||!o.media)return null;let f=await w(o.media.id,d);if((f.file_size??0)>1e6)return{heard:"",say:""};let S=await fetch(
f.url,{headers:{Authorization:`Bearer ${d}`}});if(!S.ok)return null;let P=new Uint8Array(await S.arrayBuffer());if(P.length>1e6)return{heard:"",say:""};let k="";for(let O=0;O<P.length;O+=32768)k+=String.fromCharCode(...P.subarray(O,O+32768));let E=String(f.mime_type??o.media.mime??"audio/ogg").split(";")[0].trim()||"audio/ogg";for(let O of[r?.("VOICE_AI_MODEL"),"gemini-3-flash-preview","gemini-3.8\
-flash","gemini-3.5-flash"].filter((L,F,V)=>!!L&&V.indexOf(L)===F))try{let L=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${O}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(25e3),body:JSON.stringify({contents:[{role:"user",parts:[{text:Gr(Date.now())},{inline_data:{mime_type:E,data:btoa(k)}}]}],generationConfig:{
maxOutputTokens:400,temperature:0,responseMimeType:"application/json"}})});if(!L.ok){i("voice_status",{model:O,status:L.status});continue}let F=await L.json(),V=String((F?.candidates?.[0]?.content?.parts??[]).filter(ce=>!ce.thought).map(ce=>ce.text??"").join("")).trim(),Ne=JSON.parse(V.replace(/^```(?:json)?|```$/g,"").trim()),G=(ce,vn)=>String(Ne[ce]??"").trim().slice(0,vn),we=G("heard",500),ne=G(
"say",500);i("voice_heard",{model:O,heard_chars:we.length,understood:!!ne,later:ne==="LATER"});let De={when:G("when",20),to:G("to",40),from:G("from",40),for:G("for",40)};return ne==="LATER"?{heard:we,say:ne,later:De}:{heard:we,say:ne}}catch{i("voice_error",{model:O})}return null},$=o=>o&&o.id?{id:String(o.id),for_whom:o.for_whom??null,destination_name:o.destination_name??null,pickup_place:o.pickup_place??
null,pickup_lat:o.pickup_lat==null?null:Number(o.pickup_lat),pickup_lng:o.pickup_lng==null?null:Number(o.pickup_lng),at:o.at??null}:null,x={now:()=>Date.now(),async draft(o){return $(n(await e.rpc("auto_later_get_svc",{p_phone:o})).data)},async set(o,s){let d=$(n(await e.rpc("auto_later_set_svc",{p_phone:o,p_patch:s})).data);if(!d)throw new Error("later_set_failed");return d},async confirm(o){let s=$(
n(await e.rpc("auto_later_confirm_svc",{p_phone:o})).data);if(!s)throw new Error("later_confirm_failed");return i("auto_later_booked"),s},async cancel(o){return Number(n(await e.rpc("auto_later_cancel_svc",{p_phone:o})).data??0)},async drop(o){return Number(n(await e.rpc("auto_later_drop_svc",{p_phone:o})).data??0)},async list(o){return(n(await e.rpc("auto_later_list_svc",{p_phone:o})).data??[]).map(
$).filter(s=>!!s)}},T={async page(o){let s=n(await e.rpc("mx_page",{p_word:o})).data;return s?{word:s.word,name:s.name,name_te:s.name_te,area:s.area,open_posts:Number(s.open_posts)||0}:null},async pages(){return(n(await e.rpc("mx_wa_pages")).data??[]).map(s=>({...s,open_posts:Number(s.open_posts)||0}))}},N=["vault_hold","vault_pick"],j=async o=>(n(await e.rpc("wa_whoami",{p_number:o})).data??[])[0]?.
user_id??null,U={async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{vault:null,other:!1}:N.includes(s.data.action)?{vault:s.data.payload,other:!1}:{vault:null,other:!0}},async setPick(o,s){let d=s.slice(0,10).map(f=>({id:f.id,title:f.title.slice(0,120),mime:f.mime,
created_at:f.created_at}));n(await e.from("wa_pending").upsert({wa_number:o,action:"vault_pick",payload:{step:"pick",ids:d.map(f=>f.id),items:d},expires_at:new Date(Date.now()+15*6e4).toISOString()}))},async clear(o){n(await e.from("wa_pending").delete().eq("wa_number",o).in("action",N))},async account(o,s){if(await j(o))return{created:!1};let d=n(await e.rpc("wa_auto_account_user",{p_number:o})).
data??null,f=!1;if(!d){let S=await e.auth.admin.createUser({phone:o,phone_confirm:!0,user_metadata:{source:"whatsapp",...s?{full_name:s}:{}}});if(S.error&&i("wa_account_create_error",{err:String(S.error.message).slice(0,120)}),d=S.data?.user?.id??n(await e.rpc("wa_auto_account_user",{p_number:o})).data??null,!d)throw new Error("wa_account_failed");f=!S.error}return n(await e.rpc("wa_auto_link",{p_number:o,
p_user:d})),i("wa_account",{created:f}),{created:f}},async save(o,s,d){let f=r?.("WHATSAPP_ACCESS_TOKEN");if(!f)throw new Error("not_configured");let S=await j(o);if(!S)throw new Error("not_linked");let P=await w(s.id,f);if((P.file_size??0)>10*1024*1024)return"too_big";let k=String(P.mime_type??s.mime).toLowerCase().split(";")[0].trim();if(!Xe.includes(k))return"bad_type";let E=await fetch(P.url,{
headers:{Authorization:`Bearer ${f}`}});if(!E.ok)throw new Error(`media_get_${E.status}`);let O=new Uint8Array(await E.arrayBuffer());if(O.length>10*1024*1024)return"too_big";if(O.length<1)return"bad_type";let L=k==="application/pdf"?"pdf":k.split("/")[1].replace("jpeg","jpg"),F=`${S}/wa-${crypto.randomUUID()}.${L}`;n(await e.storage.from("customer-vault").upload(F,O,{contentType:k,upsert:!1}));try{
n(await e.rpc("wa_add_document",{p_number:o,p_path:F,p_mime:k,p_size:O.length,p_title:d}))}catch(V){if(await e.storage.from("customer-vault").remove([F]),String(V.message).includes("vault_full"))return"limit";throw V}return i("vault_paper_saved",{pdf:k==="application/pdf"}),"saved"},async papers(o){return n(await e.rpc("wa_my_documents",{p_number:o})).data??[]},async find(o,s){return n(await e.rpc(
"wa_find_documents",{p_number:o,p_words:s})).data??[]},async remove(o,s){let d=n(await e.rpc("wa_delete_document",{p_number:o,p_doc:s})).data;if(!d)return!1;let f=await e.storage.from("customer-vault").remove([d]);return f.error&&i("vault_remove_file_error",{err:String(f.error.message).slice(0,120)}),i("vault_paper_removed"),!0},async link(o,s){let d=n(await e.rpc("wa_document_path",{p_number:o,p_doc:s})).
data;return d?n(await e.storage.from("customer-vault").createSignedUrl(d,600)).data?.signedUrl??null:null}},W={async me(o){let s=n(await e.rpc("auto_wa_driver_me_svc",{p_phone:o})).data??{};return s.ok?{name:String(s.name??""),status:String(s.status),online:!!s.online,offer:s.offer??null,ride:s.ride??null}:null},async loc(o,s,d){let f=n(await e.rpc("auto_wa_driver_loc_svc",{p_phone:o,p_lat:s,p_lng:d})).
data??{};return i("auto_driver_loc",{ok:!!f.ok}),{ok:!!f.ok,reason:f.reason,hours:f.hours}},async off(o){let s=n(await e.rpc("auto_wa_driver_off_svc",{p_phone:o})).data??{};return i("auto_driver_off",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async accept(o,s){let d=n(await e.rpc("auto_wa_driver_accept_svc",{p_phone:o,p_ride:s})).data??{};return i("auto_driver_accept",{ok:!!d.ok,reason:d.reason??""}),
{ok:!!d.ok,reason:d.reason,passenger_phone:d.passenger_phone,destination_name:d.destination_name,pickup_place:d.pickup_place,pickup_lat:d.pickup_lat,pickup_lng:d.pickup_lng}},async skip(o,s){let d=n(await e.rpc("auto_wa_driver_skip_svc",{p_phone:o,p_ride:s})).data??{};return i("auto_driver_skip",{ok:!!d.ok}),{ok:!!d.ok}},async arrived(o){let s=n(await e.rpc("auto_wa_driver_arrived_svc",{p_phone:o})).
data??{};return i("auto_driver_arrived",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason}},async start(o,s){let d=n(await e.rpc("auto_wa_driver_start_svc",{p_phone:o,p_code:s})).data??{};return i("auto_driver_start",{ok:!!d.ok,reason:d.reason??""}),{ok:!!d.ok,reason:d.reason,left:d.left,already:!!d.already}},async done(o){let s=n(await e.rpc("auto_wa_driver_done_svc",{p_phone:o})).data??{};return i("auto_d\
river_done",{ok:!!s.ok}),{ok:!!s.ok,reason:s.reason,online:!!s.online}},async say(o,s){let d=n(await e.rpc("auto_wa_driver_say_svc",{p_phone:o,p_body:s})).data??{};return{ok:!!d.ok,reason:d.reason}}},ae=m?{admins:(r?.("WA_ADMIN_NUMBERS")||r?.("WA_TEST_RECIPIENTS")||"").split(",").map(o=>o.trim()).filter(o=>/^\d{6,15}$/.test(o)),async join(o,s,d,f){let S=await crypto.subtle.importKey("raw",new TextEncoder().
encode(p),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),P=await crypto.subtle.sign("HMAC",S,new TextEncoder().encode(`ka-wa:${o}`)),k=[...new Uint8Array(P)].map(O=>O.toString(16).padStart(2,"0")).join(""),E=String(n(await e.rpc("ka_join",{p_key:k,p_role:s,p_name:d,p_letters:f})).data);return i("ka_join",{role:s}),{code:E,key:k}}}:void 0,Z=async(o,s)=>{let d=r?.("WHATSAPP_ACCESS_TOKEN");if(!d)throw new Error(
"not_configured");let f=await w(o,d);if((f.file_size??0)>10*1024*1024)return"too_big";let S=String(f.mime_type??s).toLowerCase().split(";")[0].trim();if(!qe.includes(S))return"bad_type";let P=await fetch(f.url,{headers:{Authorization:`Bearer ${d}`}});if(!P.ok)throw new Error(`media_get_${P.status}`);let k=new Uint8Array(await P.arrayBuffer());return k.length>10*1024*1024?"too_big":k.length<1?"bad_\
type":{bytes:k,mime:S}};return{hj:{appUrl:r?.("HJ_APP_URL")||"https://karimnagar-health-connect.lovable.app",async state(o){let s=n(await e.from("wa_pending").select("action, payload, expires_at").eq("wa_number",o).maybeSingle());return!s.data||new Date(s.data.expires_at).getTime()<Date.now()?{hj:null,other:!1}:s.data.action==="hj_resume"?{hj:s.data.payload,other:!1}:{hj:null,other:!0}},async set(o,s){
n(await e.from("wa_pending").upsert({wa_number:o,action:"hj_resume",payload:s,expires_at:new Date(Date.now()+60*6e4).toISOString()}))},async clear(o){n(await e.from("wa_pending").delete().eq("wa_number",o))},async read(o){let s=(r?.("GEMINI_API_KEY")??r?.("GEMMA_API_KEY")??"").trim();if(!s)return null;let d=[{text:jt}];if("text"in o)d.push({text:`Details:
`+o.text.slice(0,4e3)});else{let f=await Z(o.media.id,o.media.mime);if(typeof f=="string")return null;let S="";for(let P=0;P<f.bytes.length;P+=32768)S+=String.fromCharCode(...f.bytes.subarray(P,P+32768));d.push({inline_data:{mime_type:f.mime,data:btoa(S)}})}for(let f of[r?.("FREE_AI_MODEL"),"gemini-3.8-flash","gemini-3.5-flash-lite"].filter((S,P,k)=>!!S&&k.indexOf(S)===P))try{let S=await fetch(`ht\
tps://generativelanguage.googleapis.com/v1beta/models/${f}:generateContent`,{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":s},signal:AbortSignal.timeout(4e4),body:JSON.stringify({contents:[{role:"user",parts:d}],generationConfig:{maxOutputTokens:800,temperature:0,responseMimeType:"application/json"}})});if(!S.ok){i("hj_read_status",{model:f,status:S.status});continue}let P=await S.
json(),k=String((P?.candidates?.[0]?.content?.parts??[]).filter(O=>!O.thought).map(O=>O.text??"").join("")).trim(),E=Ht(JSON.parse(k.replace(/^```(?:json)?|```$/g,"").trim()));return i("hj_read",{model:f,ok:!!E}),E}catch{i("hj_read_error",{model:f})}return null},async finish(o,s,d){let f=await Z(d.id,d.mime);if(typeof f=="string")return f;let S=f.mime==="application/pdf"?"pdf":f.mime.split("/")[1].
replace("jpeg","jpg"),P=`${o}/${crypto.randomUUID()}.${S}`;n(await e.storage.from("hj-proofs").upload(P,f.bytes,{contentType:f.mime,upsert:!1}));let E=[...n(await e.from("hj_wa_profiles").select("proof_paths").eq("wa_number",o).maybeSingle()).data?.proof_paths??[],P].slice(-5),O=n(await e.from("hj_wa_profiles").upsert({wa_number:o,profile:s,proof_paths:E,status:"pending",updated_at:new Date().toISOString()},
{onConflict:"wa_number"}).select("code").single());return i("hj_profile_saved",{pdf:f.mime==="application/pdf"}),{code:O.data.code}}},kaJoin:ae,jobs:T,vault:U,store:a,ops:u,seva:g,shops:l,autos:_,voice:b,later:x,drivers:W,background:t,log:i,async specialDue(){let o=n(await e.rpc("special_wa_due_svc")).data??[],s=[];for(let d of o){let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq(
"from_number",d.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({row:d,phoneNumberId:f.data?.phone_number_id??null})}return s},async driverNews(){let o=n(await e.rpc("auto_wa_driver_due_svc")).data??[],s=[];for(let d of o){let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",d.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());
s.push({news:d,phoneNumberId:f.data?.phone_number_id??null})}return s},async autoMsgs(){let o=n(await e.rpc("auto_wa_msgs_due_svc")).data??[],s=[];for(let d of o){let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",d.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({...d,phoneNumberId:f.data?.phone_number_id??null})}return s},async replyOk(o){
return n(await e.rpc("wa_reply_ok",{p_number:o})).data===!0},guard:{async check(o,s){return String(n(await e.rpc("wa_guard_check",{p_number:o,p_signals:s})).data??"ok")},async held(o){return n(await e.rpc("wa_guard_held",{p_number:o})).data===!0}},async newsKeyOk(o){return n(await e.rpc("auto_wa_key_ok",{p_key:o})).data===!0},async autoNews(){let o=n(await e.rpc("auto_wa_due_svc")).data??[],s=[];for(let d of o){
let f=n(await e.from("whatsapp_inbox").select("phone_number_id").eq("from_number",d.phone).order("received_at",{ascending:!1}).limit(1).maybeSingle());s.push({news:d,phoneNumberId:f.data?.phone_number_id??null})}return s},async enqueue(o,s){let d=await e.from("whatsapp_webhook_queue").insert({event_key:o,payload:s}).select("id").single();return d.error?.code==="23505"?"duplicate":(n(d),{id:d.data.
id})},async claim(o){return n(await e.from("whatsapp_webhook_queue").update({status:"processing"}).eq("id",o).eq("status","pending").lte("available_at",new Date().toISOString()).select("id, payload, attempts").maybeSingle()).data??null},async pending(o){return(n(await e.from("whatsapp_webhook_queue").select("id").eq("status","pending").lte("available_at",new Date().toISOString()).order("attempts").
order("created_at").limit(o)).data??[]).map(d=>d.id)},async finish(o){n(await e.from("whatsapp_webhook_queue").update({status:"completed",processed_at:new Date().toISOString(),last_error:null}).eq("id",o))},async fail(o,s,d){let f=Math.min(3600,30*2**s);n(await e.from("whatsapp_webhook_queue").update({status:s>=Jr?"failed":"pending",attempts:s,last_error:d,available_at:new Date(Date.now()+f*1e3).toISOString()}).
eq("id",o))},async archive(o){let{messages:s,statuses:d}=ye(o),f=(o?.entry??[]).flatMap(S=>S?.changes??[]).map(S=>S?.value??{});for(let S of f){let P=S?.metadata?.phone_number_id??null;for(let k of S?.messages??[]){if(!s.some(O=>O.id===k?.id))continue;let E=Number(k.timestamp);n(await e.from("whatsapp_inbox").upsert({wa_message_id:k.id,phone_number_id:P,from_number:k.from,contact_name:S?.contacts?.[0]?.
profile?.name??null,msg_type:k.type??null,text_body:k.text?.body??null,media_id:k.image?.id??k.document?.id??k.audio?.id??k.video?.id??null,sent_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:k},{onConflict:"wa_message_id",ignoreDuplicates:!0}))}for(let k of S?.statuses??[]){if(!d.some(L=>L.id===k?.id))continue;let E=Number(k.timestamp),O=k.errors?.[0];n(await e.from("whatsapp_s\
tatus").insert({wa_message_id:k.id,phone_number_id:P,recipient:k.recipient_id??null,status:k.status??null,error_code:O?.code??null,error_title:O?.title??null,error_message:O?.message??null,error_details:O?.error_data?.details??null,status_at:Number.isFinite(E)&&E>0?new Date(E*1e3).toISOString():null,raw:k}))}}}}}Deno.serve(e=>{let t=i=>Deno.env.get(i),r=Xr(t("SUPABASE_URL"),t("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:!1}});return Sn(e,Pn(r,i=>{let a=globalThis.EdgeRuntime;a?.waitUntil?a.waitUntil(i):i.catch(()=>{})},t),t)});
