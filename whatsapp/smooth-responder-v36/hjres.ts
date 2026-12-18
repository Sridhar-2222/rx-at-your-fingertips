// v24 (owner, 28 Nov 2026): BharoSearch Health Jobs applications in WhatsApp.
// "One hi followed by upload of a resume should be enough, or random data through voice / type / written data upload...
// proof is must." Helper jobs: Aadhaar / ID; drivers: driving licence.
// Flow: HEALTH JOBS (or RESUME, the app's "Apply on WhatsApp" button) → send details in any form (resume PDF / photo,
// typed text, voice note, photo of handwritten details) → Google AI reads it into a profile → "1 Yes / 2 Send again"
// → proof photo or PDF (must) → opening-page box with the HJ code. No proof = no profile. Jobs only, never medicines.
import type { Inbound, Lang, Out } from "./bot.ts";
import { field, orType, rows, screenOut, type FlowIdFn } from "./screens.ts";
import { EDU, EXP, OTHER, eduText, expText, findJob, groupOf, groupText, pickEdu, pickExp, pickGroup, pickSub, subText } from "./jobcats.ts";

export type HjProfile = {
  name: string; title: string; qualification: string; experience_years: number | null; past_work: string;
  skills: string; town: string; expected_salary: string; shift: string; languages: string;
};
export type HjState = { step: "category"; other?: boolean } | { step: "sub"; g: number; other?: boolean }
  | { step: "edu"; cat: string } | { step: "exp"; cat: string; edu: string }
  | { step: "details"; cat?: string; edu?: string; exp?: number } | { step: "confirm"; p: HjProfile } | { step: "proof"; p: HjProfile };
export type HjMedia = { id: string; mime: string };
export type HjOps = {
  /** this number's resume step, or null; other = another bot step is waiting (then we step aside). */
  state(n: string): Promise<{ hj: HjState | null; other: boolean }>;
  set(n: string, s: HjState): Promise<void>;
  clear(n: string): Promise<void>;
  /** AI reading of words or a file; null = could not read / not set up. */
  read(input: { text: string } | { media: HjMedia }): Promise<HjProfile | null>;
  /** stores the proof file and the profile; returns the HJ code, or a refusal. */
  finish(n: string, p: HjProfile, proof: HjMedia): Promise<{ code: string } | "too_big" | "bad_type">;
  /** v91: a 30-minute secret link code to edit the saved resume; null = no resume saved yet. Absent = not wired. */
  editLink?(n: string): Promise<string | null>; // returns the full https link
  /** v132: a single-use 15-minute sign-in secret for the app's buttons (hj_login_link); null = none. Absent = not wired. */
  loginLink?(n: string, name: string, role: "seeker" | "employer"): Promise<string | null>;
  appUrl: string;
  /** v51: full-screen page switch (temple_flows); absent / null = the chat steps only. */
  flowId?: FlowIdFn;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export const START = /^(health\s*jobs?|hospital\s*jobs?|resume|హెల్త్ జాబ్స్|ఆసుపత్రి ఉద్యోగం|ఆసుపత్రి ఉద్యోగాలు|రెజ్యూమ్)$/i;
export const EDIT_WORD = /^(edit\s*resume|resume\s*edit|రెజ్యూమ్ మార్చు|రెజ్యూమ్ ఎడిట్)$/i;
const CANCEL = /^(0|cancel|stop|రద్దు|menu|మెనూ)$/i;
/** v29c (owner phone test: "Hi" inside the resume step went to the AI): a greeting leaves the step and shows the menu. */
export const GREET = /^(hi+|hii+|hello|helo|hey|hai|namaste|namaskar|start|నమస్తే|నమస్కారం|హాయ్|హలో)[\s!.🙏]*$/i;
export const FILE_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
const HELPER = /(ward|aaya|ayah|housekeep|security|attendant|cleaner|helper|sweeper|catering|cook|వార్డ్|ఆయా|సెక్యూరిటీ)/i;
const DRIVER = /(driver|డ్రైవర్)/i;

export function proofKind(title: string): "licence" | "id" | "certificate" {
  if (DRIVER.test(title)) return "licence";
  if (HELPER.test(title)) return "id";
  // v29e: by the job's header — driving = licence; hospital and qualified jobs = certificate; trades, daily work,
  // crafts, arts and sports = any ID (many good workers have no certificate).
  const g = groupOf(title);
  if (g === 3) return "licence";
  if (g === 0 || g === 1 || g === -1) return "certificate";
  return "id";
}

/** v29e: the first question is the job header list (jobcats.ts); kept as categoryText for older callers. */
export const categoryText = (l: Lang) => groupText(l, "seeker");
const otherAsk = (l: Lang) => T(l, "✍️ ఏ పని? పేరు టైప్ చేయండి (ఉదా: ఫిజియోథెరపిస్ట్, హోటల్ వెయిటర్).", "✍️ Which job? Type its name (e.g. Physiotherapist, Hotel waiter).");

export function introText(l: Lang, cat?: string): string {
  const head = cat ? `💼 *${cat}* ✅` : "💼 *BharoSearch Jobs*";
  return head + "\n" + T(l,
    "మీ వివరాలు ఎలా పంపుతారు? సంఖ్య పంపండి, లేదా నేరుగా పంపండి:\n1️⃣ 📄 రెజ్యూమ్ (PDF / ఫోటో)\n2️⃣ 🎤 వాయిస్ నోట్\n3️⃣ ⌨️ టైప్ చేసి\n4️⃣ 📝 చేతితో రాసిన కాగితం ఫోటో\n(పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం)\nవివరాలను Google AI చదువుతుంది. ఆపడానికి 0.",
    "How will you send your details? Reply a number, or just send them:\n1️⃣ 📄 Resume (PDF / photo)\n2️⃣ 🎤 Voice note\n3️⃣ ⌨️ Typed message\n4️⃣ 📝 Photo of handwritten details\n(name, job, qualification, experience, town, salary)\nGoogle AI reads them. Send 0 to stop.");
}

/** what to send after picking 1–4 in the intro. */
export function howTo(n: number, l: Lang): string {
  return [
    T(l, "📄 మీ రెజ్యూమ్ PDF లేదా ఫోటో ఇప్పుడు పంపండి (📎 నొక్కి).", "📄 Send your resume PDF or photo now (tap 📎)."),
    T(l, "🎤 మైక్ బటన్ నొక్కి పట్టుకుని మీ పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం చెప్పండి.", "🎤 Hold the mic button and say your name, job, qualification, experience, town and salary."),
    T(l, "⌨️ ఒకే మెసేజ్‌లో టైప్ చేయండి. ఉదా: రవి, GNM నర్స్, 3 సంవత్సరాలు, హుజూరాబాద్, 15000", "⌨️ Type it in one message. e.g. Ravi, GNM nurse, 3 years, Huzurabad, 15000"),
    T(l, "📝 కాగితంపై మీ వివరాలు రాసి, దాని ఫోటో పంపండి (📷 నొక్కి).", "📝 Write your details on paper and send a photo of it (tap 📷)."),
  ][n - 1]!;
}

const v = (s: string) => (s && s.trim() ? s.trim() : "—");
export function summaryText(p: HjProfile, l: Lang): string {
  const exp = p.experience_years === null ? "—" : `${p.experience_years}`;
  return [
    T(l, "📋 *మీ వివరాలు*", "📋 *Your details*"),
    `👤 ${v(p.name)}`,
    `💼 ${v(p.title)}`,
    `🎓 ${v(p.qualification)}`,
    T(l, `⏳ అనుభవం: ${exp} సం.`, `⏳ Experience: ${exp} yrs`),
    `🏢 ${v(p.past_work)}`,
    `🛠 ${v(p.skills)}`,
    `📍 ${v(p.town)}`,
    `💰 ${v(p.expected_salary)}`,
    `🕐 ${v(p.shift)}`,
    `🗣 ${v(p.languages)}`,
    "",
    T(l, "సరైనవేనా?\n1 – అవును ✅\n2 – మళ్ళీ పంపుతాను ✏️", "Is this correct?\n1 – Yes ✅\n2 – Send again ✏️"),
  ].join("\n");
}

export function proofAsk(p: HjProfile, l: Lang): string {
  const k = proofKind(p.title);
  const what = k === "licence" ? T(l, "డ్రైవింగ్ లైసెన్స్", "driving licence")
    : k === "id" ? T(l, "ఆధార్ లేదా ఏదైనా ID", "Aadhaar or any ID")
    : T(l, "చదువు సర్టిఫికెట్ (కౌన్సిల్ రిజిస్ట్రేషన్ ఉంటే అది కూడా)", "qualification certificate (and council registration, if you have one)");
  return T(l,
    `🪪 ప్రూఫ్ తప్పనిసరి. మీ ${what} ఫోటో లేదా PDF పంపండి.\nఇది మా వద్ద ప్రైవేట్‌గా ఉంటుంది; ఉద్యోగ ఇచ్చేవారికి మీరు ఒప్పుకున్నాకే.`,
    `🪪 Proof is a must. Send a photo or PDF of your ${what}.\nIt stays private with us; employers see it only after you agree.`);
}

/** The "opening page" box (owner rule, 27 Nov 2026): from, to with role details, code, sign-in, link, what's needed. */
export function openingPage(p: HjProfile, code: string, phone: string, l: Lang, appUrl: string): string {
  void appUrl; // v36: no page link in the card
  return [
    "━━━━━━━━━━━━━━",
    T(l, "📖 *మొదటి పేజీ*", "📖 *Opening page*"),
    T(l, "నుండి: భరోసే హెల్త్ జాబ్స్", "From: Bharose Health Jobs"),
    T(l, `కు: ${v(p.name)} · ఉద్యోగం కోరేవారు · ${v(p.title)}`, `To: ${v(p.name)} · Job seeker · ${v(p.title)}`),
    T(l, `కోడ్: *${code}*`, `Code: *${code}*`),
    `📱 +${phone}`,
    T(l, "లాగిన్: ఈ వాట్సాప్ నంబర్ (పాస్‌వర్డ్ లేదు)", "Sign-in: this WhatsApp number (no password)"),
    T(l, "కావాల్సింది: ✅ వివరాలు · 🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది",
      "Needed: ✅ details · 🪪 proof received — ✅ Verified after our check"),
    "━━━━━━━━━━━━━━",
    T(l, "భరోసే హెల్త్ జాబ్స్‌లో \"వాట్సాప్‌తో లాగిన్\" నొక్కితే ఈ వివరాలు అక్కడ వస్తాయి.", "Tap \"Login with WhatsApp\" on Bharose Health Jobs and these details appear there."),
  ].join("\n");
}

const fileOf = (m: Inbound): HjMedia | null =>
  (m.kind === "image" || m.kind === "document") && m.media && FILE_MIME.includes(String(m.media.mime).toLowerCase().split(";")[0]!.trim())
    ? { id: m.media.id, mime: String(m.media.mime).toLowerCase().split(";")[0]!.trim() } : null;

/** undefined = not a Health Jobs message (the next handler looks at it). */
/** v51: the job card as one full-screen page (name, job, education, experience, town, pay, languages, past work). */
export async function profileScreen(l: Lang, ops: Pick<HjOps, "flowId">, name: string | null | undefined, job = ""): Promise<Out | null> {
  return await screenOut(ops.flowId, "bharose_job_profile", "hj:profile", "PROFILE",
    T(l, `📝 మీ జాబ్ కార్డ్ ఒకే స్క్రీన్‌లో నింపండి 👇\n${orType(l)}`, `📝 Fill your job card on ONE screen 👇\n${orType(l)}`), l, {
      title: T(l, "💼 నా జాబ్ కార్డ్", "💼 My job card"),
      intro: T(l, "యజమానులకు ఇది కనిపిస్తుంది — మీ నంబర్ కాదు.", "Employers see this card — never your number."),
      l_name: T(l, "మీ పేరు", "Your name"), name: (name ?? "").slice(0, 40),
      l_job: T(l, "ఏ ఉద్యోగం కావాలి?", "Which job do you want?"), job: job.slice(0, 60),
      l_edu: T(l, "చదువు", "Education"), edus: rows(EDU.map((e, i) => ({ id: `e${i}`, title: T(l, e.te, e.en) }))),
      l_exp: T(l, "అనుభవం", "Experience"), exps: rows(EXP.map((e, i) => ({ id: `x${i}`, title: T(l, e.te, e.en) }))),
      l_town: T(l, "మీ ఊరు", "Your town"), l_pay: T(l, "ఆశించే జీతం (ఐచ్ఛికం)", "Pay you expect (optional)"),
      l_lang: T(l, "భాషలు (ఐచ్ఛికం)", "Languages (optional)"), l_work: T(l, "ఇంతకు ముందు పని, నైపుణ్యాలు (ఐచ్ఛికం)", "Past work and skills (optional)"),
    });
}
/** No links or phone numbers on a job card (employers get the number only when the seeker says yes). */
const CARD_BAD = /(https?:\/\/|www\.|\b\d{10}\b|\+\s?91)/i;

/** v51: a filled job-card page → the same summary as a read resume (1 = yes, then proof). Checked like typed details. */
async function onProfile(m: Inbound, lang: Lang, ops: HjOps, d: Record<string, string>): Promise<string> {
  const name = field(d, "name"), job = field(d, "job"), town = field(d, "town");
  const pay = field(d, "pay"), langs = field(d, "langs"), work = field(d, "work");
  const edu = EDU[Number(/^e(\d)$/.exec(field(d, "edu"))?.[1] ?? -1)];
  const exp = EXP[Number(/^x(\d)$/.exec(field(d, "exp"))?.[1] ?? -1)];
  const bad = name.length < 2 || name.length > 40 || job.length < 2 || job.length > 60 || town.length < 2 || town.length > 40
    || pay.length > 30 || langs.length > 60 || work.length > 300 || !edu || !exp;
  if (bad) return T(lang, "కార్డ్‌లో కొన్ని వివరాలు సరిగా లేవు. HEALTH JOBS పంపి మళ్ళీ నింపండి.", "Some details on the card were not right. Send HEALTH JOBS and fill it again.");
  if (CARD_BAD.test(`${name} ${job} ${town} ${pay} ${langs} ${work}`)) {
    return T(lang, "కార్డ్‌లో లింకులు, ఫోన్ నంబర్లు వద్దు — మీరు ఒప్పుకుంటేనే నంబర్ యజమానికి వెళ్తుంది. మళ్ళీ నింపండి: HEALTH JOBS",
      "No links or phone numbers on the card — your number goes to an employer only when you agree. Fill it again: HEALTH JOBS");
  }
  const p: HjProfile = { name, title: job, qualification: T(lang, edu.te, edu.en), experience_years: exp.years, past_work: work,
    skills: "", town, expected_salary: pay, shift: "", languages: langs };
  await ops.set(m.from, { step: "confirm", p });
  return summaryText(p, lang);
}

export async function handleHj(m: Inbound, lang: Lang, ops: HjOps): Promise<string | Out[] | undefined> {
  if (m.flow?.token === "hj:profile") return await onProfile(m, lang, ops, m.flow.data);
  const text = (m.kind === "text" ? m.text || "" : "").trim();
  if (m.kind === "text" && /^jobs\s+login\s+[A-Z0-9]{10}$/i.test(text)) {
    return T(lang, "📩 లాగిన్ మెసేజ్ అందింది. భరోసే హెల్త్ జాబ్స్‌కు తిరిగి వెళ్ళండి — కోడ్ సరైనదైతే కొన్ని సెకన్లలో లాగిన్ అవుతుంది. కాకపోతే అక్కడ కొత్త కోడ్ తీసుకోండి.", "📩 Login message received. Go back to Bharose Health Jobs — if the code is valid, you are signed in within a few seconds. If not, get a new code there.");
  }
  // v91: a tapped button arrives as "interactive" (its id is the word), so START and EDIT RESUME accept it too.
  const isWord = m.kind === "text" || m.kind === "interactive" || m.kind === "button";
  const word = (isWord ? m.text || "" : "").trim();
  if (isWord && EDIT_WORD.test(word) && ops.editLink) {
    const url = await ops.editLink(m.from).catch(() => null);
    if (!url) return T(lang, "ముందు మీ రెజ్యూమ్ తయారు చేయండి: RESUME పంపండి.", "Make your resume first: send RESUME.");
    return [{ text: T(lang, "✏️ మీ రెజ్యూమ్ మార్చడానికి ఈ లింక్ (30 నిమిషాలు మాత్రమే, ఎవరికీ పంపవద్దు). మార్చాక అక్కడే PDF తీసుకోవచ్చు.",
      "✏️ Use this link to edit your resume (works 30 minutes only; do not share it). You can save it as PDF there."),
      cta: { button: T(lang, "రెజ్యూమ్ మార్చు", "Edit resume"), url } }];
  }
  if (isWord && START.test(word)) {
    const st = await ops.state(m.from);
    if (st.other && !st.hj) await ops.clear(m.from).catch(() => {});
    await ops.set(m.from, { step: "category" });
    // v51: the whole card on one full-screen page when it is switched on; the numbered list still works below it.
    const page = await profileScreen(lang, ops, m.name);
    return page ? [page, { text: categoryText(lang) }] : categoryText(lang);
  }
  const { hj } = await ops.state(m.from);
  if (!hj) return undefined;
  if (hj.step === "sub" && text === "0") { await ops.set(m.from, { step: "category" }); return groupText(lang, "seeker"); }
  if (m.kind === "text" && CANCEL.test(text)) {
    await ops.clear(m.from);
    return T(lang, "సరే, ఆపాం. ఉద్యోగాలకు 9 · మెనూకి Hi", "OK, stopped. Jobs: 9 · Menu: Hi");
  }
  if (m.kind === "text" && GREET.test(text)) { await ops.clear(m.from); return undefined; }
  const file = fileOf(m);
  // A resume sent straight away, or long details with numbers, skip the questions (owner: "one hi + resume is enough").
  const direct = !!file || (text.length > 30 || /\d.*\D|\D.*\d/.test(text) && text.length > 8);
  if (hj.step === "category") {
    if (direct) { await ops.set(m.from, { step: "details" }); return handleHj(m, lang, ops); }
    if (!text) return groupText(lang, "seeker");
    if (text === OTHER) { await ops.set(m.from, { step: "category", other: true }); return otherAsk(lang); }
    const g = pickGroup(text);
    if (g !== null) { await ops.set(m.from, { step: "sub", g }); return subText(g, lang); }
    const cat = findJob(text, lang) ?? (hj.other || (!/^\d+$/.test(text) && text.length >= 3) ? text.slice(0, 60) : null);
    if (!cat) return groupText(lang, "seeker");
    await ops.set(m.from, { step: "edu", cat });
    return eduText(cat, lang);
  }
  if (hj.step === "sub") {
    if (direct) { await ops.set(m.from, { step: "details" }); return handleHj(m, lang, ops); }
    if (!text) return subText(hj.g, lang);
    if (text === OTHER) { await ops.set(m.from, { step: "sub", g: hj.g, other: true }); return otherAsk(lang); }
    const cat = pickSub(hj.g, text, lang) ?? (!/^\d+$/.test(text) && text.length >= 3 ? findJob(text, lang) ?? text.slice(0, 60) : null);
    if (!cat) return subText(hj.g, lang);
    await ops.set(m.from, { step: "edu", cat });
    return eduText(cat, lang);
  }
  if (hj.step === "edu") {
    const edu = file ? null : pickEdu(text, lang);
    if (!edu && direct) { await ops.set(m.from, { step: "details", cat: hj.cat }); return handleHj(m, lang, ops); }
    if (!edu) return eduText(hj.cat, lang);
    await ops.set(m.from, { step: "exp", cat: hj.cat, edu });
    return expText(lang);
  }
  if (hj.step === "exp") {
    const exp = file ? null : pickExp(text);
    if (exp === null && direct) { await ops.set(m.from, { step: "details", cat: hj.cat, edu: hj.edu }); return handleHj(m, lang, ops); }
    if (exp === null) return expText(lang);
    await ops.set(m.from, { step: "details", cat: hj.cat, edu: hj.edu, exp });
    return introText(lang, hj.cat);
  }
  if (hj.step === "details") {
    if (!file && !text) return T(lang, "వివరాలు టైప్ చేయండి, వాయిస్ నోట్ లేదా రెజ్యూమ్ ఫోటో / PDF పంపండి.", "Type your details, or send a voice note or resume photo / PDF.");
    // v29 (owner: the four ways are numbered 1–4): a bare 1–4 is a pick, not details — say what to send for it.
    if (!file && /^[1-4]$/.test(text)) return howTo(Number(text), lang);
    // A word or two is not a resume: ask for the details instead of sending it to the AI.
    if (!file && text.length < 12 && !/\d/.test(text)) {
      return T(lang, "మీ వివరాలన్నీ ఒకే మెసేజ్‌లో పంపండి — పేరు, ఉద్యోగం, చదువు, అనుభవం, ఊరు, జీతం. లేదా రెజ్యూమ్ PDF / ఫోటో పంపండి.\nఆపడానికి 0 · మెనూకి Hi",
        "Send all your details in one message — name, job, qualification, experience, town, salary. Or send your resume PDF / photo.\nStop: 0 · Menu: Hi");
    }
    const read = await ops.read(file ? { media: file } : { text });
    const p = read ? { ...read } : null;
    if (!p) return T(lang, "😔 చదవలేకపోయాం. స్పష్టమైన ఫోటో పంపండి లేదా టైప్ చేయండి.\nఆపడానికి 0 · మెనూకి Hi", "😔 Could not read that. Send a clearer photo, or type it.\nStop: 0 · Menu: Hi");
    if (!p.title.trim() && hj.cat) p.title = hj.cat; // the job they picked first
    if (!p.qualification.trim() && hj.edu) p.qualification = hj.edu; // v29e: the education they picked
    if (p.experience_years === null && hj.exp !== undefined) p.experience_years = hj.exp; // v29e: lower end of their pick
    if (!p.title.trim()) {
      return T(lang, "ఏ పని కావాలి? (ఉదా: స్టాఫ్ నర్స్, ప్లంబర్, డ్రైవర్) — పని పేరుతో మళ్ళీ వివరాలు పంపండి.",
        "Which job do you want? (e.g. staff nurse, plumber, driver) — send your details again with the job.");
    }
    await ops.set(m.from, { step: "confirm", p });
    return summaryText(p, lang);
  }
  if (hj.step === "confirm") {
    if (text === "1") { await ops.set(m.from, { step: "proof", p: hj.p }); return proofAsk(hj.p, lang); }
    if (text === "2") { await ops.set(m.from, { step: "details", cat: hj.p.title }); return introText(lang); }
    if (file || (text && text.length > 15)) { // new details straight away
      await ops.set(m.from, { step: "details", cat: hj.p.title });
      return handleHj(m, lang, ops);
    }
    return summaryText(hj.p, lang);
  }
  // proof
  if (!file) return proofAsk(hj.p, lang);
  const r = await ops.finish(m.from, hj.p, file);
  if (r === "too_big") return T(lang, "ఫైల్ 10 MB కంటే పెద్దది. చిన్న ఫోటో పంపండి.", "The file is over 10 MB. Send a smaller photo.");
  if (r === "bad_type") return T(lang, "ఫోటో (JPG/PNG) లేదా PDF మాత్రమే.", "Only a photo (JPG/PNG) or PDF.");
  await ops.clear(m.from);
  // v29 (owner: everything inside the bot, no links): the resume ends in chat with the code and what to do next.
  return T(lang,
    `✅ మీ దరఖాస్తు సమర్పించబడింది!\n🔖 మీ రిఫరెన్స్ నంబర్: *${r.code}* (దాచుకోండి)\n• *9* పంపి, తర్వాత *2* – ఉద్యోగాలు చూసి ఇక్కడే అప్లై చేయండి (లేదా JOBS)\n• ఉద్యోగ యజమాని షార్ట్‌లిస్ట్ చేస్తే ఇక్కడే చెబుతాం; మీరు ఒప్పుకుంటేనే మీ నంబర్ వారికి వెళ్తుంది.\n🪪 ప్రూఫ్ అందింది — చెక్ చేశాక ✅ Verified వస్తుంది.`,
    `✅ Your application is submitted!\n🔖 Your reference number: *${r.code}* (keep it)\n• Send *9*, then *2* – see jobs and apply right here (or JOBS)\n• If an employer shortlists you, we'll tell you here; your number goes to them only if you agree.\n🪪 Proof received — ✅ Verified after our check.`);
}

/** The AI instruction: details → JSON profile. Nothing is invented; unknown = "". */
export const HJ_PROMPT = [
  "You read a job seeker's details for a local job board in Karimnagar, Telangana, India (hospital, office, skilled trades, driving, daily work, crafts, arts, sports).",
  "The input is a resume, a photo of handwritten notes, or words typed or spoken in Telugu, English or a mix.",
  'Reply with JSON only: {"name":"","title":"","qualification":"","experience_years":null,"past_work":"","skills":"","town":"","expected_salary":"","shift":"","languages":""}.',
  "title = the job wanted, in English (e.g. Staff nurse, Pharmacist, Electrician, Plumber, Auto driver, Cook, Handloom weaver, Gym trainer).",
  "experience_years = a number or null. past_work = workplaces and years, short. expected_salary = as said, e.g. ₹18,000/month.",
  "Write values in English letters except names and towns, which keep the spelling given. Use only what is in the input; never invent. Unknown = \"\".",
  "If the input is not a person's job details at all, reply {\"name\":\"\",\"title\":\"\",\"not_details\":true}.",
].join("\n");

/** Strict clean-up of the AI answer. */
export function toProfile(raw: unknown): HjProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (o.not_details === true) return null;
  const s = (k: string, max = 120) => (typeof o[k] === "string" ? String(o[k]).replace(/\s+/g, " ").trim().slice(0, max) : "");
  const e = Number(o.experience_years);
  const p: HjProfile = {
    name: s("name", 60), title: s("title", 60), qualification: s("qualification"), past_work: s("past_work", 300),
    experience_years: o.experience_years === null || o.experience_years === undefined || o.experience_years === "" || !Number.isFinite(e) || e < 0 || e > 60 ? null : Math.round(e * 10) / 10,
    skills: s("skills", 200), town: s("town", 60), expected_salary: s("expected_salary", 60), shift: s("shift", 40), languages: s("languages", 80),
  };
  return p.name || p.title || p.qualification ? p : null;
}
