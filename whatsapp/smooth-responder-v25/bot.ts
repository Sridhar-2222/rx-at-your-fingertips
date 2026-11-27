// v25 (28 Nov 2026, owner: "Start building Tier 1 changes with the menu fixes"): a short main menu of the services
//      people use in the chat — 1 Auto, 2 Find hospital / lab / ambulance (answered in the chat, find.ts), 3 Seva,
//      4 My papers, 5 More (shop, jobs, later, each group's app page by word). A menu number is only a shortcut when
//      no step claimed it (the step's own numbers still come first). tidy() lets loose replies through: "yes.",
//      "AUTO!", "నమస్తే!", avunu / sare (yes), vaddu (no). HOSPITAL alone now finds hospitals; the hospital team's
//      app page is HOSPITAL APP.
// v17: Inbound.name (WhatsApp profile name, for REGISTER) and Inbound.later (what a voice note said about a later
//      booking: when / to / from / for); a voice note asking for later becomes LATER for later.ts.
// v16 (owner, 26 Nov 2026: "every service by voice", Gemini): a voice note is heard first (VoiceHook) and then handled
//      exactly like the words it became; the person sees "🎤 I heard: …" so they can correct it.
// v15: autos in chat (autos.ts): AUTO, voice notes and location pins book an auto; the menu says so.
// v13: BharoSearch shops in chat (shops.ts): photo captions reach the hook, and a hook may answer with several
//      messages (Out[]: product photos, and an alert to the shop owner's number).
// v11: front desk adds 8 – Fingertip Seva (seva.ts); the group is remembered only when no other part answered.
// WhatsApp Cloud API bot logic — pure, runtime-agnostic (WebCrypto), unit tested.
// Unlinked numbers get only menus and app links. Account actions for LINKED numbers live in ops.ts (v6).

export type Lang = "te" | "en";
export type Intent = "menu" | "stop" | "start" | "lang_te" | "lang_en" | "search" | "chemist" | "distributor" | "patient" | "doctor" | "hospital" | "business" | "hotel" | "demo" | "demo_1" | "demo_2" | "demo_3" | "demo_4" | "hdemo" | "hdemo_1" | "hdemo_2" | "hdemo_3" | "hdemo_4" | "hdemo_5" | "auto" | "seva" | "papers" | "more" | "unknown";
/** v10 front desk: who the person says they are (stored on wa_contacts.segment, server-only). */
export type Segment = "patient" | "chemist" | "distributor" | "doctor" | "hospital" | "business" | "visitor";
export const SEGMENT_OF: Partial<Record<Intent, Segment>> = { patient: "patient", chemist: "chemist", distributor: "distributor", doctor: "doctor", hospital: "hospital", business: "business", search: "visitor" };

export function verifyChallenge(q: URLSearchParams, token: string | undefined): string | null {
  if (!token) return null;
  if (q.get("hub.mode") !== "subscribe") return null;
  if (!timingSafeEqualStr(q.get("hub.verify_token") ?? "", token)) return null;
  const c = q.get("hub.challenge");
  return c && /^[A-Za-z0-9_-]{1,200}$/.test(c) ? c : null;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// HMAC over the exact bytes Meta signed. A string is encoded as UTF-8; pass the raw bytes when you have them.
export async function hmacHex(secret: string, body: string | Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = typeof body === "string" ? new TextEncoder().encode(body) : body;
  const sig = await crypto.subtle.sign("HMAC", key, bytes);
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Fails closed: no secret, no header, or a header that is not exactly "sha256=" + 64 hex digits is rejected.
export async function verifySignature(rawBody: string | Uint8Array<ArrayBuffer>, header: string | null, appSecret: string | undefined): Promise<boolean> {
  if (!appSecret || !header) return false;
  const got = /^sha256=([0-9a-fA-F]{64})$/.exec(header.trim())?.[1];
  if (!got) return false;
  const expected = await hmacHex(appSecret, rawBody);
  return timingSafeEqualStr(got.toLowerCase(), expected);
}

export type Media = { id: string; mime: string; filename: string | null; caption?: string };
/** v7: forwarded = WhatsApp marked the message as forwarded (context.forwarded / frequently_forwarded). */
/** v15: loc = a shared location pin (autos); audio voice notes carry their media id in media. */
export type Inbound = { id: string; from: string; text: string; kind: string; phoneNumberId: string | null; media?: Media; forwarded?: boolean;
  loc?: { lat: number; lng: number }; name?: string; later?: { when?: string; to?: string; from?: string; for?: string } };
export type StatusEv = { id: string; status: string; at: string | null; error: string | null };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;
export function parsePayload(p: unknown): { messages: Inbound[]; statuses: StatusEv[] } {
  const messages: Inbound[] = []; const statuses: StatusEv[] = [];
  const entries: Raw[] = (p as Raw)?.entry;
  if (!Array.isArray(entries)) return { messages, statuses };
  for (const e of entries) {
    for (const ch of (Array.isArray(e?.changes) ? e.changes : []) as Raw[]) {
      const v: Raw = ch?.value ?? {};
      const pid: string | null = typeof v.metadata?.phone_number_id === "string" ? v.metadata.phone_number_id : null;
      const contacts: Raw[] = Array.isArray(v.contacts) ? v.contacts : [];
      for (const m of (Array.isArray(v.messages) ? v.messages : []) as Raw[]) {
        if (typeof m?.id !== "string" || typeof m.from !== "string" || !/^\d{6,15}$/.test(m.from)) continue;
        const kind = String(m.type ?? "unknown");
        const text = kind === "text" ? String(m.text?.body ?? "")
          : kind === "interactive" ? String(m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id ?? "")
          : kind === "button" ? String(m.button?.payload ?? "") : "";
        // v6: photos and documents carry their media id so a LINKED person can choose to save them to their vault.
        const md: Raw = kind === "image" ? m.image : kind === "document" ? m.document : kind === "audio" ? m.audio : null;
        const media: Media | undefined = md && typeof md.id === "string" && /^[0-9A-Za-z_-]{1,100}$/.test(md.id)
          ? { id: md.id, mime: String(md.mime_type ?? "").toLowerCase().split(";")[0]!.trim(), filename: typeof md.filename === "string" ? md.filename.slice(0, 120) : null,
            ...(typeof md.caption === "string" && md.caption.trim() ? { caption: md.caption.slice(0, 1000) } : {}) }
          : undefined;
        // v7: up to 4000 characters so forwarded links and notes arrive whole (WhatsApp allows 4096).
        const forwarded = m.context?.forwarded === true || m.context?.frequently_forwarded === true;
        // v15: a location pin (for autos), only when both numbers are real coordinates.
        const la = Number(m.location?.latitude), lo = Number(m.location?.longitude);
        const loc = kind === "location" && Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { lat: la, lng: lo } : undefined;
        // v17: the WhatsApp profile name (only used as the default name for REGISTER).
        const pn = contacts.find((c) => c?.wa_id === m.from)?.profile?.name;
        const name = typeof pn === "string" && pn.trim() ? pn.trim().slice(0, 40) : undefined;
        messages.push({ id: m.id, from: m.from, text: text.slice(0, 4000), kind, phoneNumberId: pid, ...(media ? { media } : {}), ...(forwarded ? { forwarded: true } : {}), ...(loc ? { loc } : {}), ...(name ? { name } : {}) });
      }
      for (const s of (Array.isArray(v.statuses) ? v.statuses : []) as Raw[]) {
        if (typeof s?.id !== "string") continue;
        const err: Raw = Array.isArray(s.errors) ? s.errors[0] : null;
        const ts = Number(s.timestamp);
        statuses.push({ id: s.id, status: String(s.status ?? ""), at: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : null, error: err ? `${err.code ?? ""} ${err.title ?? ""}`.trim() : null });
      }
    }
  }
  return { messages, statuses };
}

/** v25: loose short replies → the words the bot knows. Only short plain messages (≤ 40 characters, no link) change:
 *  punctuation around them goes ("yes." "AUTO!" "నమస్తే!"), avunu / sare / 👍 = yes, vaddu / ledu = no,
 *  hii / namaskaram / 🙏 = hi. Anything longer is left exactly as sent. */
export function tidy(text: string): string {
  const t = text.trim();
  if (!t || t.length > 40 || /https?:\/\/|www\./i.test(t)) return text;
  const s = t.replace(/^[\s.!?,;:'"“”‘’।…]+/u, "").replace(/[\s.!?,;:'"“”‘’।…🙏]+$/u, "");
  if (!s) return t.includes("🙏") ? "hi" : t;
  const l = s.toLowerCase();
  if (/^(avunu|avnu|aunu|sare|sari|haan|ha|👍)$/.test(l)) return "yes";
  if (/^(vaddu|vadhu|vaddhu|ledu|nahi|nahin|వద్దు)$/.test(l)) return "no";
  if (/^(hi+|hai|helo|hello+|namaskaram|namaskar|namasthe|నమస్కారం)$/.test(l)) return "hi";
  return s;
}

export function intentOf(text: string): Intent {
  const s = text.trim().toLowerCase();
  if (/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(s)) return "stop";
  if (/^(start|subscribe)$/.test(s)) return "start";
  if (/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(s)) return "menu";
  if (s === "lang_te" || s === "తెలుగు" || s === "telugu") return "lang_te";
  if (s === "lang_en" || s === "english") return "lang_en";
  // v23 main menu numbers: shortcuts to the services in the chat (processPayload sends them on as AUTO / FIND /
  // SEVA / MY PAPERS when no step claimed the number).
  if (s === "1") return "auto";
  if (s === "2" || /^(search|find|ambulance|108|వెతకండి)$/.test(s)) return "search";
  if (s === "3") return "seva";
  if (s === "4") return "papers";
  if (s === "5" || /^(more|ఇంకా)$/.test(s)) return "more";
  // v10 front desk groups, now by word (listed under 5 – More): your own app page.
  if (/^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.test(s)) return "patient";
  if (/^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(s)) return "chemist";
  if (/^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(s)) return "distributor";
  if (/^(doctor|డాక్టర్)$/.test(s)) return "doctor";
  if (/^(hospital app|hospital staff|ఆసుపత్రి యాప్)$/.test(s)) return "hospital";
  if (/^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(s)) return "business";
  // Kept from the live bot (version 33, deployed outside GitHub): HOTEL opens the Fingertip Easy Hotel app.
  if (s === "hotel" || s === "హోటల్") return "hotel";
  // v12 demo shop (owner, 25 Nov 2026): a pretend sari shop so family can try the business bot. Example data only.
  if (/^(demo|డెమో|shop demo)$/.test(s)) return "demo";
  const d = /^d\s*([1-4])$/.exec(s); if (d) return `demo_${d[1]}` as Intent;
  if (/^(hdemo|hospital demo|ఆసుపత్రి డెమో)$/.test(s)) return "hdemo";
  const h = /^h\s*([1-5])$/.exec(s); if (h) return `hdemo_${h[1]}` as Intent;
  return "unknown";
}

const HOTEL_APP_URL = "https://fingertip-easy-hotel.sridharrenukunta91.chatgpt.site";

const LINKS = { search: "/directory", chemist: "/roles/chemist", distributor: "/roles/distributor", patient: "/roles/patient", doctor: "/roles/doctor", hospital: "/roles/hospital", business: "/business-app" } as const;
const NAMES = {
  patient: ["రోగి / కుటుంబం", "Patient / family"], chemist: ["మెడికల్ షాప్", "Medical shop"], distributor: ["డిస్ట్రిబ్యూటర్", "Distributor"],
  doctor: ["డాక్టర్ / క్లినిక్", "Doctor / clinic"], hospital: ["ఆసుపత్రి", "Hospital"], business: ["ఇతర షాప్ / వ్యాపారం", "Other shop / business"], search: ["ఆసుపత్రి, అంబులెన్స్ వెతకడం", "Find hospital / ambulance"],
} as const;

const DEMO = {
  te: {
    demo: "🛍️ లక్ష్మి సిల్క్స్ (డెమో షాప్) కు స్వాగతం\nఒకటి పంపండి:\nD1 – పట్టు చీరలు\nD2 – కాటన్ చీరలు\nD3 – సమయం, అడ్రస్\nD4 – యజమానితో మాట్లాడండి\n(ఇది డెమో మాత్రమే. ధరలు ఉదాహరణలు.)",
    demo_1: "పట్టు చీరలు:\n• పోచంపల్లి పట్టు – ₹4,800 (చేనేత, 6 మీ)\n• కంచి పట్టు – ₹9,500 (జరీ అంచు)\n• ధర్మవరం పట్టు – ₹6,200\nకావాలంటే D4 పంపండి. మెనూ: DEMO",
    demo_2: "కాటన్ చీరలు:\n• గద్వాల్ కాటన్ – ₹1,450\n• మంగళగిరి కాటన్ – ₹980\n• నారాయణపేట – ₹1,200\nకావాలంటే D4 పంపండి. మెనూ: DEMO",
    demo_3: "సమయం: ఉదయం 10 – రాత్రి 9 (ప్రతిరోజు)\nఅడ్రస్: మెయిన్ రోడ్, కరీంనగర్ (డెమో)\nమెనూ: DEMO",
    demo_4: "✅ మీ అభ్యర్థన యజమానికి పంపాము. వారు మీకు కాల్ చేస్తారు.\n(డెమో: నిజమైన షాప్‌లో ఇది యజమాని ఫోన్‌కు వెళ్తుంది.)\nమెనూ: DEMO",
  },
  en: {
    demo: "🛍️ Welcome to Lakshmi Silks (demo shop)\nReply one:\nD1 – Silk sarees\nD2 – Cotton sarees\nD3 – Timings and address\nD4 – Talk to the owner\n(Demo only. Prices are examples.)",
    demo_1: "Silk sarees:\n• Pochampally silk – ₹4,800 (handloom, 6 m)\n• Kanchi silk – ₹9,500 (zari border)\n• Dharmavaram silk – ₹6,200\nWant one? Send D4. Menu: DEMO",
    demo_2: "Cotton sarees:\n• Gadwal cotton – ₹1,450\n• Mangalagiri cotton – ₹980\n• Narayanpet – ₹1,200\nWant one? Send D4. Menu: DEMO",
    demo_3: "Open 10 am – 9 pm, every day\nAddress: Main Road, Karimnagar (demo)\nMenu: DEMO",
    demo_4: "✅ Your request has gone to the owner. They will call you.\n(Demo: in a real shop this goes to the owner's phone.)\nMenu: DEMO",
  },
} as const;
const HDEMO = {
  te: {
    hdemo: "🏥 శ్రీ సాయి హాస్పిటల్ (డెమో) కు స్వాగతం\nఒకటి పంపండి:\nH1 – డాక్టర్లు, సమయాలు\nH2 – సేవలు, ధరలు\nH3 – హెల్త్ ప్యాకేజీలు\nH4 – అపాయింట్‌మెంట్ బుక్ చేయండి\nH5 – అడ్రస్, ఎమర్జెన్సీ\n(డెమో మాత్రమే. ధరలు ఉదాహరణలు.)",
    hdemo_1: "డాక్టర్లు:\n• డా. రవి – ఎముకలు – సోమ, బుధ, శని 10–1\n• డా. లత – గైనకాలజీ – ప్రతిరోజు 11–2\n• డా. కిరణ్ – జనరల్ మెడిసిన్ – ప్రతిరోజు 9–1, 5–8\n• డా. సుమ – పిల్లలు – సోమ–శని 10–1\nOP ఫీజు: ₹300 (7 రోజుల్లో మళ్ళీ ఉచితం)\nబుక్ చేయడానికి H4. మెనూ: HDEMO",
    hdemo_2: "సేవలు, ధరలు (అంచనా):\n• OP కన్సల్టేషన్ – ₹300\n• రక్త పరీక్ష (CBP) – ₹250\n• షుగర్ పరీక్ష – ₹80\n• ఎక్స్‌రే – ₹400\n• అల్ట్రాసౌండ్ – ₹1,200\n• ECG – ₹300\nతుది బిల్లు డాక్టర్ సలహాపై ఆధారపడి ఉంటుంది. మెనూ: HDEMO",
    hdemo_3: "హెల్త్ ప్యాకేజీలు:\n• బేసిక్ చెకప్ – ₹999 (రక్తం, షుగర్, యూరిన్, డాక్టర్ చూడటం)\n• ఫుల్ బాడీ – ₹2,499 (బేసిక్ + లివర్, కిడ్నీ, థైరాయిడ్, ECG)\n• సీనియర్ సిటిజన్ – ₹3,499 (ఫుల్ బాడీ + ఎక్స్‌రే, అల్ట్రాసౌండ్)\nబుక్ చేయడానికి H4. మెనూ: HDEMO",
    hdemo_4: "✅ మీ అపాయింట్‌మెంట్ అభ్యర్థన రిసెప్షన్‌కు పంపాము. వారు 15 నిమిషాల్లో కాల్ చేసి సమయం నిర్ధారిస్తారు.\n(డెమో: నిజమైన హాస్పిటల్‌లో ఇది రిసెప్షన్ ఫోన్‌కు వెళ్తుంది.)\nమెనూ: HDEMO",
    hdemo_5: "అడ్రస్: మెయిన్ రోడ్, కరీంనగర్ (డెమో)\nOP: ఉదయం 9 – రాత్రి 8\n🚨 ఎమర్జెన్సీ అయితే వెంటనే 108 కి కాల్ చేయండి.\nమెనూ: HDEMO",
  },
  en: {
    hdemo: "🏥 Welcome to Sri Sai Hospital (demo)\nReply one:\nH1 – Doctors and timings\nH2 – Services and costs\nH3 – Health packages\nH4 – Book an appointment\nH5 – Address and emergency\n(Demo only. Prices are examples.)",
    hdemo_1: "Doctors:\n• Dr. Ravi – Orthopaedics – Mon, Wed, Sat 10–1\n• Dr. Latha – Gynaecology – daily 11–2\n• Dr. Kiran – General medicine – daily 9–1, 5–8\n• Dr. Suma – Children – Mon–Sat 10–1\nOP fee: ₹300 (free review within 7 days)\nTo book, send H4. Menu: HDEMO",
    hdemo_2: "Services and costs (estimates):\n• OP consultation – ₹300\n• Blood test (CBP) – ₹250\n• Sugar test – ₹80\n• X-ray – ₹400\n• Ultrasound – ₹1,200\n• ECG – ₹300\nThe final bill depends on the doctor's advice. Menu: HDEMO",
    hdemo_3: "Health packages:\n• Basic check-up – ₹999 (blood, sugar, urine, doctor visit)\n• Full body – ₹2,499 (basic + liver, kidney, thyroid, ECG)\n• Senior citizen – ₹3,499 (full body + X-ray, ultrasound)\nTo book, send H4. Menu: HDEMO",
    hdemo_4: "✅ Your appointment request has gone to reception. They will call you within 15 minutes to confirm a time.\n(Demo: in a real hospital this goes to the reception phone.)\nMenu: HDEMO",
    hdemo_5: "Address: Main Road, Karimnagar (demo)\nOP: 9 am – 8 pm\n🚨 In an emergency, call 108 right away.\nMenu: HDEMO",
  },
} as const;
/** v25: menu number → the word its service already understands. */
const SHORTCUT: Partial<Record<Intent, string>> = { auto: "AUTO", search: "FIND", seva: "SEVA", papers: "MY PAPERS" };
export const isDemo =(i: Intent) => i === "demo" || i.startsWith("demo_") || i === "hdemo" || i.startsWith("hdemo_");

export function replyFor(intent: Intent, lang: Lang, appUrl: string): string | null {
  const te = lang === "te";
  const u = (p: string) => `${appUrl.replace(/\/$/, "")}${p}`;
  switch (intent) {
    case "stop": return te ? "మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి." : "You will not get more messages. Send START to opt back in.";
    case "start":
    case "menu":
    case "unknown":
      // v25: five things, one number each; the emergency line is always on the menu.
      return te
        ? `Rx Fingertip కు స్వాగతం 🙏\nఒక సంఖ్య పంపండి:\n1 – 🛺 ఆటో బుక్ చేయండి\n2 – 🏥 ఆసుపత్రి / ల్యాబ్ / అంబులెన్స్ వెతకండి\n3 – 🤝 ఫింగర్‌టిప్ సేవ (పని, సేవలు, అద్దె)\n4 – 📁 నా పత్రాలు (ఉచిత Vault)\n5 – ➕ ఇంకా (షాప్, ఉద్యోగాలు, యాప్)\n🚨 ఎమర్జెన్సీ: 108 కి కాల్ చేయండి.\n🎤 వాయిస్ మెసేజ్ కూడా పంపవచ్చు.\nEnglish కోసం ENGLISH · ఆపడానికి STOP`
        : `Welcome to Rx Fingertip 🙏\nReply one number:\n1 – 🛺 Book an auto\n2 – 🏥 Find a hospital / lab / ambulance\n3 – 🤝 Fingertip Seva (work, services, rent)\n4 – 📁 My papers (free Vault)\n5 – ➕ More (shop, jobs, apps)\n🚨 Emergency: call 108.\n🎤 You can also send a voice note.\nSend TELUGU for Telugu · STOP to opt out`;
    case "more":
      return te
        ? `➕ ఇంకా:\n• LATER – ఆటో ముందుగా బుక్ (ఉదా: రేపు ఉదయం 7)\n• SHOP – మీ వ్యాపారానికి ఉచిత వాట్సాప్ షాప్\n• JOBS – ఉద్యోగాలు\n• HEALTH JOBS – రెజ్యూమ్ పంపండి (ఆసుపత్రి ఉద్యోగాలు)\n• 📁 ఫోటో లేదా PDF పంపితే మీ Vault లో దాచుకోవచ్చు\nమీ ఉచిత యాప్ – ఒక పదం పంపండి:\nPATIENT · CHEMIST · DISTRIBUTOR · DOCTOR · HOSPITAL APP · BUSINESS\n0 – మెనూ`
        : `➕ More:\n• LATER – book an auto ahead (e.g. tomorrow 7 am)\n• SHOP – a free WhatsApp shop for your business\n• JOBS – jobs pages\n• HEALTH JOBS – send your resume (hospital jobs)\n• 📁 Send a photo or PDF to keep it in your Vault\nYour free app – send one word:\nPATIENT · CHEMIST · DISTRIBUTOR · DOCTOR · HOSPITAL APP · BUSINESS\n0 – Menu`;
    // v25: used only when the service is not wired in (the hooks answer these shortcuts first).
    case "auto": return te ? "🛺 ఆటో కోసం AUTO అని పంపండి. మెనూ కోసం 0." : "🛺 For an auto, send AUTO. Send 0 for the menu.";
    case "seva": return te ? "🤝 సేవ కోసం SEVA అని పంపండి. మెనూ కోసం 0." : "🤝 For Seva, send SEVA. Send 0 for the menu.";
    case "papers": return te ? "📁 మీ పత్రాల కోసం MY PAPERS పంపండి. మెనూ కోసం 0." : "📁 For your papers, send MY PAPERS. Send 0 for the menu.";
    case "demo": case "demo_1": case "demo_2": case "demo_3": case "demo_4": return DEMO[lang][intent];
    case "hdemo": case "hdemo_1": case "hdemo_2": case "hdemo_3": case "hdemo_4": case "hdemo_5": return HDEMO[lang][intent];
    case "hotel": return (te ? "Fingertip Easy Hotel యాప్ తెరవండి: " : "Open Fingertip Easy Hotel: ") + HOTEL_APP_URL;
    case "lang_te": return replyFor("menu", "te", appUrl);
    case "lang_en": return replyFor("menu", "en", appUrl);
    case "search": case "patient": case "chemist": case "distributor": case "doctor": case "hospital": case "business": {
      const name = NAMES[intent][te ? 0 : 1];
      return te
        ? `✅ ${name}\nమీ యాప్ ఇక్కడ తెరవండి (ఉచితం):\n${u(LINKS[intent])}${intent === "business" ? "\n🛍️ వాట్సాప్‌లో ఉచిత షాప్ కోసం SHOP పంపండి." : ""}\nమెనూ కోసం 0 పంపండి.`
        : `✅ ${name}\nOpen your app here (free):\n${u(LINKS[intent])}${intent === "business" ? "\n🛍️ For a free shop on WhatsApp, send SHOP." : ""}\nSend 0 for the menu.`;
    }
  }
}

// Utility alert templates (must be created and approved in Meta before live use). v9: no order or bill templates —
// orders, bills and payments never go on WhatsApp (Rule 00); only a neutral "open the app" notice with a short ref.
export const ALERT_TEMPLATES = {
  app_notice: { category: "UTILITY", params: ["ref"] },
} as const;
export type AlertName = keyof typeof ALERT_TEMPLATES;

export function buildAlert(to: string, name: AlertName, params: string[], lang: Lang) {
  const def = ALERT_TEMPLATES[name];
  if (!/^\d{6,15}$/.test(to)) throw new Error("bad_number");
  if (params.length !== def.params.length || params.some((p) => !/^[A-Za-z0-9 \-#/]{1,40}$/.test(p))) throw new Error("bad_params");
  return { messaging_product: "whatsapp", to, type: "template", template: { name, language: { code: lang === "te" ? "te" : "en" }, components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] } };
}

const RANK: Record<string, number> = { dry_run: 0, accepted: 1, sent: 2, delivered: 3, read: 4, failed: 5 };
export function nextStatus(cur: string, incoming: string): string {
  if (!(incoming in RANK)) return cur;
  return (RANK[incoming] ?? 0) > (RANK[cur] ?? 0) ? incoming : cur;
}

// Orchestration with injectable storage/sender so it can be exercised without Meta.
export type BotStore = {
  claimEvent(id: string, from: string, kind: string): Promise<boolean>; // false = already processed
  finishEvent(id: string, intent: string, error: string | null): Promise<void>;
  getContact(n: string): Promise<{ opted_in: boolean; lang: Lang } | null>;
  upsertContact(n: string, c: { opted_in?: boolean; lang?: Lang; segment?: Segment; segment_at?: string }): Promise<void>;
  recordOutbound(o: { to: string; kind: string; reply_to: string; wa_message_id: string | null; status: string; error: string | null }): Promise<void>;
  applyStatus(s: StatusEv): Promise<void>;
};
export type Sender = (body: unknown, phoneNumberId: string | null) => Promise<{ id: string | null; status: string; error: string | null }>;

/** v13: one outgoing message. `to` defaults to the sender; an image goes by Meta media id or a public https link. */
/** v15: askLocation = the text goes with WhatsApp's "Send location" button. */
/** v25: document = a file by public https link (PDFs and other papers from the Vault, sent back to their owner). */
export type Out = { to?: string; text?: string; image?: { id?: string; link?: string; caption?: string }; askLocation?: boolean;
  document?: { link: string; filename?: string; caption?: string } };
/** v6: account actions for linked numbers (ops.ts). Returns the reply, or undefined to fall back to the menu.
 *  v13: or several messages (Out[]), sent in order. */
export type OpsHook = (m: Inbound, lang: Lang) => Promise<string | Out[] | null | undefined>;
/** v16: a voice note → what was heard and what to treat it as ("say"). null = voice is not set up (old behaviour).
 *  say "" = nothing understood. */
export type VoiceHook = (m: Inbound) => Promise<{ heard: string; say: string; later?: Inbound["later"] } | null>;

/** v16: "🎤 I heard: …" (the person can correct it), or the "could not hear" reply. */
export function heardText(lang: Lang, heard: string): string {
  const h = heard.replace(/\s+/g, " ").trim().slice(0, 300);
  return h
    ? (lang === "te" ? `🎤 మీరు చెప్పింది: "${h}"` : `🎤 I heard: "${h}"`)
    : (lang === "te" ? "🎤 క్షమించండి, వినిపించలేదు. మళ్ళీ చెప్పండి లేదా టైప్ చేయండి. మెనూ కోసం 0." : "🎤 Sorry, I could not hear that. Please say it again or type it. Send 0 for the menu.");
}

/** v13: Meta message body for one Out (null when it has nothing valid to send). */
export function outBody(o: Out, from: string): Record<string, unknown> | null {
  const to = o.to ?? from;
  if (!/^\d{6,15}$/.test(to)) return null;
  const target = { messaging_product: "whatsapp", to };
  if (o.image) {
    const img = o.image.id && /^[0-9A-Za-z_-]{1,100}$/.test(o.image.id) ? { id: o.image.id }
      : o.image.link && /^https:\/\/[^\s]+$/.test(o.image.link) ? { link: o.image.link } : null;
    if (!img) return null;
    return { ...target, type: "image", image: { ...img, ...(o.image.caption ? { caption: o.image.caption.slice(0, 1000) } : {}) } };
  }
  if (o.document) {
    if (!/^https:\/\/[^\s]+$/.test(o.document.link)) return null;
    return { ...target, type: "document", document: { link: o.document.link,
      ...(o.document.filename ? { filename: o.document.filename.slice(0, 120) } : {}),
      ...(o.document.caption ? { caption: o.document.caption.slice(0, 1000) } : {}) } };
  }
  if (!o.text) return null;
  if (o.askLocation) {
    return { ...target, type: "interactive", interactive: { type: "location_request_message", body: { text: o.text.slice(0, 1024) }, action: { name: "send_location" } } };
  }
  return { ...target, type: "text", text: { body: o.text.slice(0, 4096), preview_url: false } };
}

export async function processPayload(payload: unknown, store: BotStore, send: Sender, appUrl: string, ops?: OpsHook, voice?: VoiceHook) {
  const { messages, statuses } = parsePayload(payload);
  for (const s of statuses) await store.applyStatus(s);
  for (const m0 of messages) {
    if (!(await store.claimEvent(m0.id, m0.from, m0.kind))) continue;
    let m = m0;
    // v16: hear a voice note first (only for contacts who have not opted out), then treat it as the words it became.
    if (voice && m.kind === "audio" && m.media) {
      const c0 = await store.getContact(m.from);
      const v = !c0 || c0.opted_in ? await voice(m).catch(() => null) : null;
      if (v) {
        const lang0: Lang = c0?.lang ?? "te";
        const echo = await send({ messaging_product: "whatsapp", to: m.from, type: "text", text: { body: heardText(lang0, v.say ? v.heard || v.say : ""), preview_url: false } }, m.phoneNumberId);
        await store.recordOutbound({ to: m.from, kind: "reply", reply_to: `${m.id}#heard`, wa_message_id: echo.id, status: echo.status, error: echo.error });
        if (!v.say) { await store.upsertContact(m.from, c0 ? {} : { opted_in: true, lang: lang0 }); await store.finishEvent(m.id, "voice_unheard", null); continue; }
        const { media: _heard, ...rest } = m;
        // v17: a later booking goes to later.ts as LATER with what was said (when / to / from / for).
        m = v.say === "LATER" ? { ...rest, kind: "text", text: "LATER", later: v.later ?? {} } : { ...rest, kind: "text", text: v.say.slice(0, 4000) };
      }
    }
    // v25: loose short replies ("yes.", "avunu", "AUTO!") reach every step as the words it knows. Forwarded text and
    // photo captions are left exactly as sent.
    if (!m.forwarded && !m.media && m.text) { const t = tidy(m.text); if (t !== m.text) m = { ...m, text: t }; }
    const intent = intentOf(m.text);
    try {
      const c = await store.getContact(m.from);
      let lang: Lang = c?.lang ?? "te";
      if (intent === "lang_te") lang = "te"; if (intent === "lang_en") lang = "en";
      if (intent === "stop") await store.upsertContact(m.from, { opted_in: false, lang });
      else if (intent === "start" || !c) await store.upsertContact(m.from, { opted_in: true, lang });
      else await store.upsertContact(m.from, { lang });
      // Opted-out contacts get nothing except the one STOP confirmation.
      if (c && !c.opted_in && intent !== "start" && intent !== "stop") { await store.finishEvent(m.id, intent, null); continue; }
      const base = intent === "stop" || intent === "start" || intent === "lang_te" || intent === "lang_en" || intent === "hotel" || isDemo(intent);
      let handled = !base && ops ? await ops(m, lang) : undefined;
      // v10: remember who they said they are, so the team can see the groups (server-only column).
      // v11: only when the front desk answered (a "1" inside a Seva step is not "patient").
      const seg = SEGMENT_OF[intent];
      if (seg && handled === undefined) await store.upsertContact(m.from, { segment: seg, segment_at: new Date().toISOString() });
      // v25: a menu number nobody claimed opens that service, exactly as if its word had been sent.
      const via = SHORTCUT[intent];
      if (handled === undefined && via && ops && m.text.trim() !== via) handled = await ops({ ...m, text: via }, lang);
      if (Array.isArray(handled)) {
        // v13: several messages (photos, then a text; maybe an alert to another number). Each keeps its own outbound row.
        let i = 0;
        for (const o of handled) {
          const body = outBody(o, m.from);
          if (!body) continue;
          const r = await send(body, m.phoneNumberId);
          const to = String(body["to"]);
          await store.recordOutbound({ to, kind: to === m.from ? "reply" : "alert", reply_to: i === 0 ? m.id : `${m.id}#${i}`, wa_message_id: r.id, status: r.status, error: r.error });
          i++;
        }
        await store.finishEvent(m.id, intent, null);
        continue;
      }
      const text = handled !== undefined ? handled : replyFor(intent, lang, appUrl);
      if (text) {
        const target = { messaging_product: "whatsapp", to: m.from };
        const textReply = { ...target, type: "text", text: { body: text, preview_url: false } };
        let r = intent === "hotel"
          ? await send({
            ...target, type: "interactive", interactive: {
              type: "cta_url",
              body: { text: lang === "te" ? "Fingertip Easy Hotel తెరవండి. అవసరమైతే మీ ChatGPT ఖాతాతో సైన్ ఇన్ చేయండి." : "Open Fingertip Easy Hotel. Sign in with your ChatGPT account if prompted." },
              action: { name: "cta_url", parameters: { display_text: "Open Hotel App", url: HOTEL_APP_URL } },
            },
          }, m.phoneNumberId)
          : await send(textReply, m.phoneNumberId);
        if (intent === "hotel" && r.status === "failed" && /^4\d\d /.test(r.error ?? "")) {
          r = await send(textReply, m.phoneNumberId);
        }
        await store.recordOutbound({ to: m.from, kind: "reply", reply_to: m.id, wa_message_id: r.id, status: r.status, error: r.error });
      }
      await store.finishEvent(m.id, intent, null);
    } catch (e) {
      await store.finishEvent(m.id, intent, String((e as Error).message).slice(0, 300));
      throw e;
    }
  }
  return { messages: messages.length, statuses: statuses.length };
}
