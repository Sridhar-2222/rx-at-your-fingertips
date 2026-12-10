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

import { homeMenu } from "./homemenu.ts";
export type Lang = "te" | "en";
export type Intent = "menu" | "stop" | "start" | "lang_te" | "lang_en" | "search" | "chemist" | "distributor" | "patient" | "doctor" | "hospital" | "business" | "hotel" | "demo" | "demo_1" | "demo_2" | "demo_3" | "demo_4" | "hdemo" | "hdemo_1" | "hdemo_2" | "hdemo_3" | "hdemo_4" | "hdemo_5" | "unknown";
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
  loc?: { lat: number; lng: number }; name?: string; later?: { when?: string; to?: string; from?: string; for?: string };
  /** v48: the answer to a WhatsApp Flow screen (interactive nfm_reply): its flow_token and the form's fields as text. */
  flow?: { token: string; data: Record<string, string> };
  /** v84: set when the text came from a heard voice note (words as heard). */
  viaVoice?: boolean; heard?: string };
/** v48: response_json of an nfm_reply → { token, data }. Anything odd → undefined (the message is then ignored as empty). */
export function flowReply(raw: unknown): { token: string; data: Record<string, string> } | undefined {
  let o: unknown = raw;
  if (typeof raw === "string") { try { o = JSON.parse(raw); } catch { return undefined; } }
  if (!o || typeof o !== "object" || Array.isArray(o)) return undefined;
  const token = String((o as Record<string, unknown>).flow_token ?? "");
  if (!/^[\x21-\x7e]{1,200}$/.test(token)) return undefined;
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(o as Record<string, unknown>).slice(0, 21)) {
    if (k === "flow_token" || !/^[a-z_]{1,30}$/.test(k)) continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") data[k] = String(v).slice(0, 1000);
    // v51: tick boxes (CheckboxGroup) arrive as a list of ids → "a,b,c".
    else if (Array.isArray(v) && v.length <= 30 && v.every((x) => typeof x === "string" && /^[\w-]{1,40}$/.test(x))) data[k] = v.join(",");
  }
  return { token, data };
}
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
        const md: Raw = kind === "image" ? m.image : kind === "document" ? m.document : kind === "audio" ? m.audio : kind === "video" ? m.video : null;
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
        // v48: a filled WhatsApp Flow screen. Every field is untrusted text (cut to 1000; at most 20 fields).
        const flow = kind === "interactive" && m.interactive?.type === "nfm_reply" ? flowReply(m.interactive?.nfm_reply?.response_json) : undefined;
        messages.push({ id: m.id, from: m.from, text: text.slice(0, 4000), kind, phoneNumberId: pid, ...(media ? { media } : {}), ...(forwarded ? { forwarded: true } : {}), ...(loc ? { loc } : {}), ...(name ? { name } : {}), ...(flow ? { flow } : {}) });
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

export function intentOf(text: string): Intent {
  const s = text.trim().toLowerCase();
  if (/^(stop|unsubscribe|ఆపు|ఆపండి)$/.test(s)) return "stop";
  if (/^(start|subscribe)$/.test(s)) return "start";
  if (/^(hi|hello|hey|menu|namaste|నమస్తే|హాయ్|0)$/.test(s)) return "menu";
  if (s === "lang_te" || s === "తెలుగు" || s === "telugu") return "lang_te";
  if (s === "lang_en" || s === "english") return "lang_en";
  // v10 front desk numbers (owner, 22 Nov 2026): who are you? → your own app page.
  if (s === "1" || /^(patient|family|రోగి|పేషెంట్|కుటుంబం)$/.test(s)) return "patient";
  if (s === "2" || /^(chemist|pharmacy|medical shop|మెడికల్ షాప్|కెమిస్ట్)$/.test(s)) return "chemist";
  if (s === "3" || /^(distributor|wholesale|డిస్ట్రిబ్యూటర్)$/.test(s)) return "distributor";
  if (s === "4" || /^(doctor|clinic|డాక్టర్|క్లినిక్)$/.test(s)) return "doctor";
  if (s === "5" || /^(hospital|ఆసుపత్రి|హాస్పిటల్)$/.test(s)) return "hospital";
  if (s === "6" || /^(business|kirana|store|వ్యాపారం|దుకాణం)$/.test(s)) return "business";
  if (s === "7" || /^(search|find|ambulance|108|వెతకండి)$/.test(s)) return "search";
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
export const isDemo = (i: Intent) => i === "demo" || i.startsWith("demo_") || i === "hdemo" || i.startsWith("hdemo_");

export function replyFor(intent: Intent, lang: Lang, appUrl: string): string | null {
  const te = lang === "te";
  switch (intent) {
    case "stop": return te ? "మీకు ఇక సందేశాలు రావు. మళ్ళీ కావాలంటే START పంపండి." : "You will not get more messages. Send START to opt back in.";
    case "start":
    case "menu":
    case "unknown":
      // v10 front desk: one question, one number reply.
      return te
        ? `భరోసే AI కు స్వాగతం 🙏 (Fingertip)\nమీరు ఎవరు? ఒక సంఖ్య పంపండి:\n1 – ${NAMES.patient[0]}\n2 – ${NAMES.chemist[0]}\n3 – ${NAMES.distributor[0]}\n4 – ${NAMES.doctor[0]}\n5 – ${NAMES.hospital[0]}\n6 – ${NAMES.business[0]}\n7 – 🏥 ${NAMES.search[0]}\n8 – 🤝 ఫింగర్‌టిప్ సేవ (పని, సేవలు, అద్దె, రవాణా)\n9 – 💼 ఉద్యోగాలు (ఉద్యోగం కావాలి · రెజ్యూమ్ · ఉద్యోగం ఇవ్వాలి)\n🛕 గుడి వాకిలి: ప్రత్యక్ష దర్శనం, కుటుంబ పూజ, ఆశీర్వాదాలు – TEMPLE అని పంపండి.\n🙏 గుడి పూజారులు: PUJARI అని పంపండి.\n🧑‍🏫 తరగతులు & టీచర్లు: తరగతులు అని పంపండి (పిల్లలకు: పిల్లల తరగతులు · నేర్పించేవారు: TEACH).\n🧒 పిల్లల ఆటలు: KIDS అని పంపండి.\n🛺 ఆటో కావాలంటే AUTO (లేదా AUTO AI) అని పంపండి లేదా ఎక్కడికి వెళ్ళాలో వాయిస్ మెసేజ్ పంపండి. ముందుగా (రేపు) బుక్ చేయడానికి LATER.\n📁 మీ ఉచిత భరోసే స్టోర్: ఫోటో / PDF పంపితే దాచుకుంటుంది (MY PAPERS) · 🎉 యువత సర్కిల్స్: ఫోటోలు, వీడియోలు, ఛాలెంజ్ (సర్కిల్స్). తెరవడానికి: FILE BANK.\nEnglish కోసం ENGLISH. ఆపడానికి STOP.`
        : `Welcome to Bharose AI 🙏 (by Fingertip)\nWho are you? Reply one number:\n1 – ${NAMES.patient[1]}\n2 – ${NAMES.chemist[1]}\n3 – ${NAMES.distributor[1]}\n4 – ${NAMES.doctor[1]}\n5 – ${NAMES.hospital[1]}\n6 – ${NAMES.business[1]}\n7 – 🏥 ${NAMES.search[1]}\n8 – 🤝 Fingertip Seva (work, services, rent, transport)\n9 – 💼 Jobs (find a job · send resume · hire)\n🛕 Temple Doorway: live darshan, family poojas, blessings – send TEMPLE.\n🙏 Temple priests: send PUJARI.\n🧑‍🏫 Classes & teachers: send CLASSES (for children: KIDS CLASSES · teachers: TEACH).\n🧒 Kids' games: send KIDS.\n🛺 Need an auto? Send AUTO (or AUTO AI), or a voice note saying where to go. To book for later (e.g. tomorrow), send LATER.\n📁 Your free Bharose Store: send a photo or PDF to keep it (MY PAPERS) · 🎉 Youth Circles: photos, clips, challenges (CIRCLES). Open it: FILE BANK.\nSend TELUGU for Telugu. Send STOP to opt out.`;
    case "demo": case "demo_1": case "demo_2": case "demo_3": case "demo_4": return DEMO[lang][intent];
    case "hdemo": case "hdemo_1": case "hdemo_2": case "hdemo_3": case "hdemo_4": case "hdemo_5": return HDEMO[lang][intent];
    case "hotel": return (te ? "Fingertip Easy Hotel తెరవండి: " : "Open Fingertip Easy Hotel: ") + HOTEL_APP_URL;
    case "lang_te": return replyFor("menu", "te", appUrl);
    case "lang_en": return replyFor("menu", "en", appUrl);
    // v36: 7 = hospital and ambulance help in chat (care.ts words), no page.
    case "search": return te
      ? "🚨 అత్యవసరం అయితే వెంటనే కాల్ చేయండి:\n📞 108 — అంబులెన్స్ (ఉచితం)\n📞 102 — గర్భిణులు, పిల్లల వాహనం\n📞 112 — అన్ని అత్యవసరాలు\n\nదగ్గరి ఆసుపత్రుల ఫోన్ నంబర్ల కోసం మీ జిల్లా లేదా ఊరు పేరుతో పంపండి, ఉదా: HOSPITALS Karimnagar\nమెనూ కోసం 0."
      : "🚨 In an emergency, call right away:\n📞 108 — ambulance (free)\n📞 102 — mother and child transport\n📞 112 — all emergencies\n\nFor nearby hospital phone numbers, send your district or town, e.g. HOSPITALS Karimnagar\nSend 0 for the menu.";
    case "patient": case "chemist": case "distributor": case "doctor": case "hospital": case "business": {
      const name = NAMES[intent][te ? 0 : 1];
      // v36: no page links (the role menu in rolemenu.ts normally answers first).
      return te
        ? `✅ ${name}\nఅన్నీ ఇక్కడే ఈ చాట్‌లో.${intent === "business" ? "\n🛍️ వాట్సాప్‌లో ఉచిత షాప్ కోసం SHOP పంపండి." : ""}\nమెనూ కోసం 0 పంపండి.`
        : `✅ ${name}\nEverything happens right here in this chat.${intent === "business" ? "\n🛍️ For a free shop on WhatsApp, send SHOP." : ""}\nSend 0 for the menu.`;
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
  /** opts.ifAbsent: create the row only when none exists (first contact); an existing row, e.g. a STOP that got there first, is left untouched. */
  upsertContact(n: string, c: { opted_in?: boolean; lang?: Lang; segment?: Segment; segment_at?: string }, opts?: { ifAbsent?: boolean }): Promise<void>;
  recordOutbound(o: { to: string; kind: string; reply_to: string; wa_message_id: string | null; status: string; error: string | null }): Promise<void>;
  applyStatus(s: StatusEv): Promise<void>;
  /** Optional durable send ledger (needs the outbound-state table; absent = old behaviour). begin() runs BEFORE each send with a deterministic key (event id + reply index):
   *  "new" = send; "sending" = an earlier attempt may or may not have reached Meta (quarantine: do NOT resend); "sent" = already accepted (skip). done() records Meta's answer. */
  outbound?: { begin(key: string): Promise<"new" | "sending" | "sent">; done(key: string, id: string | null, status: string): Promise<void> };
};
export type Sender = (body: unknown, phoneNumberId: string | null) => Promise<{ id: string | null; status: string; error: string | null }>;

/** v13: one outgoing message. `to` defaults to the sender; an image goes by Meta media id or a public https link. */
/** v15: askLocation = the text goes with WhatsApp's "Send location" button. */
/** v23: document = a file by public https link (PDFs and other papers from the Vault, sent back to their owner). */
/** v25: buttons = up to 3 reply buttons under the text (drivers.ts menus and ride offers). Button ids come back as the message text. */
export type Out = { /** v84: also say this reply as a WhatsApp audio note (only when the person sent a voice note and the switch is on). */
  speak?: { text: string; lang: "te" | "hi" | "en" }; to?: string; text?: string; image?: { id?: string; link?: string; caption?: string }; askLocation?: boolean;
  document?: { link: string; filename?: string; caption?: string }; buttons?: { id: string; title: string }[];
  /** v34: a WhatsApp list (one "Open menu" button, up to 10 rows). Row ids come back as the message text. */
  list?: { button: string; rows: { id: string; title: string; description?: string }[] };
  /** v37: a voice note by Meta media id (Stand Circle wall). */
  audio?: { id: string };
  /** v38: a video by Meta media id (Kids' Corner show). */
  video?: { id: string };
  /** v44: a location pin (Temple Doorway: where the temple is). */
  location?: { lat: number; lng: number; name?: string; address?: string };
  /** v46: a WhatsApp sticker by Meta media id (Job Zone). */
  sticker?: { id: string };
  /** v48 (Job Zone): a picture on top of a buttons message (Meta media id, or since v101 a public https link; WhatsApp allows it on reply buttons, not on lists). */
  header?: { image: string };
  /** v48: a WhatsApp Flow screen (a form inside WhatsApp) with the text as its body; the answer comes back as Inbound.flow. */
  flow?: { id: string; token: string; cta: string; screen: string; data: Record<string, unknown> };
  /** v56: a message with one button that opens a page inside WhatsApp (cta_url), a picture on top. */
  cta?: { button: string; url: string; image?: string } };
/** v6: account actions for linked numbers (ops.ts). Returns the reply, or undefined to fall back to the menu.
 *  v13: or several messages (Out[]), sent in order. */
export type OpsHook = (m: Inbound, lang: Lang) => Promise<string | Out[] | null | undefined>;
/** v16: a voice note → what was heard and what to treat it as ("say"). null = voice is not set up (old behaviour).
 *  say "" = nothing understood. */
export type VoiceHook = (m: Inbound) => Promise<{ heard: string; say: string; later?: Inbound["later"]; quiet?: boolean } | null>;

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
  if (o.video) {
    if (!/^[0-9A-Za-z_-]{1,100}$/.test(o.video.id)) return null;
    return { ...target, type: "video", video: { id: o.video.id } };
  }
  if (o.sticker) {
    if (!/^[0-9A-Za-z_-]{1,100}$/.test(o.sticker.id)) return null;
    return { ...target, type: "sticker", sticker: { id: o.sticker.id } };
  }
  if (o.audio) {
    if (!/^[0-9A-Za-z_-]{1,100}$/.test(o.audio.id)) return null;
    return { ...target, type: "audio", audio: { id: o.audio.id } };
  }
  if (o.location) {
    const { lat, lng } = o.location;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { ...target, type: "location", location: { latitude: lat, longitude: lng,
      ...(o.location.name ? { name: o.location.name.slice(0, 100) } : {}), ...(o.location.address ? { address: o.location.address.slice(0, 100) } : {}) } };
  }
  if (o.document) {
    if (!/^https:\/\/[^\s]+$/.test(o.document.link)) return null;
    return { ...target, type: "document", document: { link: o.document.link,
      ...(o.document.filename ? { filename: o.document.filename.slice(0, 120) } : {}),
      ...(o.document.caption ? { caption: o.document.caption.slice(0, 1000) } : {}) } };
  }
  if (!o.text) return null;
  if (o.cta) {
    const c = o.cta;
    if (!/^https:\/\/[^\s]+$/.test(c.url) || !c.button.trim()) return null;
    return { ...target, type: "interactive", interactive: { type: "cta_url",
      ...(c.image && /^https:\/\/[^\s]+$/.test(c.image) ? { header: { type: "image", image: { link: c.image } } } : {}),
      body: { text: o.text.slice(0, 1024) },
      action: { name: "cta_url", parameters: { display_text: c.button.trim().slice(0, 20), url: c.url } } } };
  }
  if (o.flow) {
    const f = o.flow;
    if (!/^\d{6,25}$/.test(f.id) || !/^[\x21-\x7e]{1,200}$/.test(f.token) || !/^[A-Z_]{1,40}$/.test(f.screen)) return null;
    return { ...target, type: "interactive", interactive: { type: "flow", body: { text: o.text.slice(0, 1024) },
      action: { name: "flow", parameters: { flow_message_version: "3", flow_token: f.token, flow_id: f.id, flow_cta: (f.cta.trim() || "Open").slice(0, 20),
        flow_action: "navigate", flow_action_payload: { screen: f.screen, data: f.data } } } } };
  }
  if (o.askLocation) {
    return { ...target, type: "interactive", interactive: { type: "location_request_message", body: { text: o.text.slice(0, 1024) }, action: { name: "send_location" } } };
  }
  if (o.list?.rows.length) {
    const rows = o.list.rows.slice(0, 10).filter((r) => /^[\x21-\x7e]{1,200}$/.test(r.id) && r.title.trim());
    if (rows.length) {
      return { ...target, type: "interactive", interactive: { type: "list", body: { text: o.text.slice(0, 1024) },
        action: { button: (o.list.button.trim() || "Menu").slice(0, 20), sections: [{ title: (o.list.button.trim() || "Menu").slice(0, 24),
          rows: rows.map((r) => ({ id: r.id, title: r.title.trim().slice(0, 24), ...(r.description?.trim() ? { description: r.description.trim().slice(0, 72) } : {}) })) }] } } };
    }
  }
  if (o.buttons?.length) {
    const btns = o.buttons.slice(0, 3).filter((b) => /^[\x21-\x7e]{1,256}$/.test(b.id) && b.title.trim());
    if (btns.length) {
      // v101: the header picture may also be a public https link (the work card poster).
      const header = o.header && /^[0-9A-Za-z_-]{1,100}$/.test(o.header.image) ? { header: { type: "image", image: { id: o.header.image } } }
        : o.header && /^https:\/\/[^\s]+$/.test(o.header.image) ? { header: { type: "image", image: { link: o.header.image } } } : {};
      return { ...target, type: "interactive", interactive: { type: "button", ...header, body: { text: o.text.slice(0, 1024) },
        action: { buttons: btns.map((b) => ({ type: "reply", reply: { id: b.id, title: b.title.trim().slice(0, 20) } })) } } };
    }
  }
  return { ...target, type: "text", text: { body: o.text.slice(0, 4096), preview_url: false } };
}

export async function processPayload(payload: unknown, store: BotStore, send0: Sender, appUrl: string, ops?: OpsHook, voice?: VoiceHook, speak?: (text: string, lang: "te" | "hi" | "en", phoneNumberId: string | null) => Promise<string | null>) {
  const { messages, statuses } = parsePayload(payload);
  for (const s of statuses) await store.applyStatus(s);
  for (const m0 of messages) {
    // Speed: read the contact while the dedup claim is in flight (independent; the read is ignored for a duplicate).
    const contactP = store.getContact(m0.from); contactP.catch(() => {});
    if (!(await store.claimEvent(m0.id, m0.from, m0.kind))) continue;
    let m = m0;
    // Ambiguous-acceptance guard: with a ledger, a retry never blindly re-sends a message whose first attempt may have reached Meta (loss is preferred to a duplicate; the row stays "sending" for reconciliation).
    let seq = 0;
    const send: Sender = !store.outbound ? send0 : async (body, pid) => {
      const key = `${m0.id}:${seq++}`;
      const st = await store.outbound!.begin(key);
      if (st === "sending") return { id: null, status: "quarantined", error: "ambiguous_prior_attempt" };
      if (st === "sent") return { id: null, status: "already_sent", error: null };
      const r = await send0(body, pid);
      await store.outbound!.done(key, r.id, r.status).catch(() => {});
      return r;
    };
    // v16: hear a voice note first (only for contacts who have not opted out), then treat it as the words it became.
    if (voice && m.kind === "audio" && m.media) {
      const c0 = await store.getContact(m.from);
      const v = !c0 || c0.opted_in ? await voice(m).catch(() => null) : null;
      if (v) {
        const lang0: Lang = c0?.lang ?? "te";
        // v37: quiet = the note was kept as audio (Stand Circle wall), not heard as words: no "I heard" echo.
        const echo = v.quiet ? null : await send({ messaging_product: "whatsapp", to: m.from, type: "text", text: { body: heardText(lang0, v.say ? v.heard || v.say : ""), preview_url: false } }, m.phoneNumberId);
        if (echo) await store.recordOutbound({ to: m.from, kind: "reply", reply_to: `${m.id}#heard`, wa_message_id: echo.id, status: echo.status, error: echo.error });
        if (!v.say) { await store.upsertContact(m.from, c0 ? {} : { opted_in: true, lang: lang0 }); await store.finishEvent(m.id, "voice_unheard", null); continue; }
        const { media: _heard, ...rest } = m;
        // v17: a later booking goes to later.ts as LATER with what was said (when / to / from / for).
        m = v.say === "LATER" ? { ...rest, kind: "text", text: "LATER", later: v.later ?? {}, viaVoice: !v.quiet, heard: v.heard } : { ...rest, kind: "text", text: v.say.slice(0, 4000), viaVoice: !v.quiet, heard: v.heard || v.say };
      }
    }
    const intent = intentOf(m.text);
    let pendingWrite: Promise<void> | undefined; let writeFailed = false;
    try {
      const c = await contactP; // started above, same number and no write in between
      let lang: Lang = c?.lang ?? "te";
      if (intent === "lang_te") lang = "te"; if (intent === "lang_en") lang = "en";
      if (intent === "stop") await store.upsertContact(m.from, { opted_in: false, lang });
      else if (intent === "start") await store.upsertContact(m.from, { opted_in: true, lang });
      // Speed: the "seen again" write for an EXISTING contact (lang + last seen only) does not gate the reply. It runs while the reply is prepared, gets one retry, and is awaited before the event is finished. If it still fails after the reply was accepted, the event is finished normally (the reply must not be sent twice by a retry); the next message repairs last-seen.
      else if (!c) await store.upsertContact(m.from, { opted_in: true, lang }, { ifAbsent: true }); // first contact: consent is created only if no row exists, so a concurrent STOP that wrote first is never overwritten
      else pendingWrite = store.upsertContact(m.from, { lang }).catch(() => store.upsertContact(m.from, { lang })).catch(() => { writeFailed = true; }); // existing contact: only lang + last-seen; one retry, never touches opted_in; a final failure is recorded on the event (intent label), not discarded
      // Opted-out contacts get nothing except the one STOP confirmation.
      if (c && !c.opted_in && intent !== "start" && intent !== "stop") { await pendingWrite; await store.finishEvent(m.id, writeFailed ? `${intent}+contact_write_failed` : intent, null); continue; }
      const base = intent === "stop" || intent === "start" || intent === "lang_te" || intent === "lang_en" || intent === "hotel" || isDemo(intent);
      // v61: Hi / menu / start / unknown / language → the native list (homemenu.ts) instead of the long text.
      const handled0 = !base && ops ? await ops(m, lang) : undefined;
      const handled = handled0 === undefined && (intent === "menu" || intent === "start" || intent === "unknown" || intent === "lang_te" || intent === "lang_en") ? homeMenu(lang) : handled0;
      // v10: remember who they said they are, so the team can see the groups (server-only column).
      // v11: only when the front desk answered (a "1" inside a Seva step is not "patient").
      const seg = SEGMENT_OF[intent];
      if (seg && handled === undefined) await store.upsertContact(m.from, { segment: seg, segment_at: new Date().toISOString() });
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
          // v84: a spoken question gets a spoken answer too (never fails the text reply).
          if (o.speak && speak && m.viaVoice && to === m.from) {
            const aid = await speak(o.speak.text, o.speak.lang, m.phoneNumberId).catch(() => null);
            if (aid) {
              const ar = await send({ messaging_product: "whatsapp", to: m.from, type: "audio", audio: { id: aid } }, m.phoneNumberId);
              await store.recordOutbound({ to: m.from, kind: "reply", reply_to: `${m.id}#a${i}`, wa_message_id: ar.id, status: ar.status, error: ar.error });
            }
          }
        }
        await pendingWrite;
        await store.finishEvent(m.id, writeFailed ? `${intent}+contact_write_failed` : intent, null);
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
              action: { name: "cta_url", parameters: { display_text: "Open Hotel", url: HOTEL_APP_URL } },
            },
          }, m.phoneNumberId)
          : await send(textReply, m.phoneNumberId);
        if (intent === "hotel" && r.status === "failed" && /^4\d\d /.test(r.error ?? "")) {
          r = await send(textReply, m.phoneNumberId);
        }
        await store.recordOutbound({ to: m.from, kind: "reply", reply_to: m.id, wa_message_id: r.id, status: r.status, error: r.error });
      }
      await pendingWrite;
      await store.finishEvent(m.id, writeFailed ? `${intent}+contact_write_failed` : intent, null);
    } catch (e) {
      await store.finishEvent(m.id, intent, String((e as Error).message).slice(0, 300));
      throw e;
    }
  }
  return { messages: messages.length, statuses: statuses.length };
}
