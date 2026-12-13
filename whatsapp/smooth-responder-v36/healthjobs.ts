// v132 (owner, 13 Dec 2026: "check whether a hi or one job's name will lead to old app or few of old app pages will fall in
// between … yes, prepare the bot fix"): health jobs now lead to ONE place, the Bharose Health Jobs app (the Karimnagar Health
// Connect Lovable project). Nothing here reads or writes the database.
//
// Rules:
// - JOBS LOGIN <code> is answered before any waiting step (the app signs the person in from the inbox row; this is only the reply).
// - The 🏥 Hospital jobs Hi-list row, BHAROSE JOBS and the old HCJOBS page word → one Bharose Health Jobs button.
// - A health job name ("nurse", "pharmacist", "lab technician" …, or "<name> job") is taken ONLY when nothing else in the bot
//   took the message (where the bot used to fall back to the Hi list), so waiting steps and existing words still win.
//   Bare doctor / hospital / ambulance / pharmacy are not job words: they mean patient help today.
import type { Lang, Out } from "./bot.ts";

export const HJ_APP_DEFAULT = "https://karimnagar-health-connect.lovable.app";
export const HJ_ROW = "hm.r.health";
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);

/** The one-time login message the app pre-fills (10 letters/digits). */
export const LOGIN_RE = /^jobs\s+login\s+[A-Z0-9]{10}$/i;
export const loginOut = (l: Lang): Out => ({
  text: T(l, "📩 లాగిన్ మెసేజ్ అందింది. భరోసే హెల్త్ జాబ్స్‌కు తిరిగి వెళ్ళండి — కోడ్ సరైనదైతే కొన్ని సెకన్లలో లాగిన్ అవుతుంది. కాకపోతే అక్కడ కొత్త కోడ్ తీసుకోండి.", "📩 Login message received. Go back to Bharose Health Jobs — if the code is valid, you are signed in within a few seconds. If not, get a new code there."),
});

/** Words that always mean the app itself (whole message). HCJOBS was the old, empty "Health care jobs" page. */
export const APP_WORDS = /^(bharose health jobs|bharosa health jobs|bharose jobs|bharosa jobs|bharose job|hcjobs|health jobs app|hospital jobs app|భరోసే హెల్త్ జాబ్స్|భరోసే జాబ్స్|భరోసా జాబ్స్|भरोसे जॉब्स|भरोसे हेल्थ जॉब्स)$/iu;

type Target = { group?: string; role?: string; te: string; en: string };
/** Health job names → the app's group (circle) or role. Keys are lower-case whole messages. */
const NAMES: [RegExp, Target][] = [
  [/^(nurse|nurses|nursing|staff nurse|staff nurses|gnm|anm|నర్స్|నర్సు|నర్సులు|నర్సింగ్|స్టాఫ్ నర్స్|नर्स|स्टाफ नर्स|नर्सिंग)$/iu, { group: "nursing", te: "నర్సింగ్", en: "Nursing" }],
  [/^(scrub nurse|స్క్రబ్ నర్స్)$/iu, { role: "scrub_nurse", te: "స్క్రబ్ నర్స్", en: "Scrub nurse" }],
  [/^(home nurse|home nursing|ఇంటి నర్సింగ్|ఇంటి నర్స్|होम नर्सिंग)$/iu, { group: "home_nursing", te: "ఇంటి నర్సింగ్", en: "Home nursing" }],
  [/^(pharmacist|pharmacists|ఫార్మసిస్ట్|ఫార్మసిస్టు|फार्मासिस्ट)$/iu, { group: "pharmacists", te: "ఫార్మసిస్ట్", en: "Pharmacist" }],
  [/^(pharmacy assistant|pharmacy staff|ఫార్మసీ అసిస్టెంట్|फार्मेसी असिस्टेंट)$/iu, { group: "pharmacy_staff", te: "ఫార్మసీ సిబ్బంది", en: "Pharmacy staff" }],
  [/^(lab technician|lab tech|lab technicians|dmlt|ల్యాబ్ టెక్నీషియన్|लैब टेक्नीशियन)$/iu, { group: "lab", te: "ల్యాబ్", en: "Lab" }],
  [/^(dialysis technician|డయాలసిస్ టెక్నీషియన్)$/iu, { role: "dialysis_technician", te: "డయాలసిస్ టెక్నీషియన్", en: "Dialysis technician" }],
  [/^(x-?ray technician|radiographer|radiology technician|ఎక్స్-?రే టెక్నీషియన్|एक्स-?रे टेक्नीशियन)$/iu, { group: "radiology", te: "రేడియాలజీ", en: "Radiology" }],
  [/^(ot assistant|ot technician|theatre assistant|ఓటీ అసిస్టెంట్)$/iu, { role: "ot_assistant", te: "ఆపరేషన్ థియేటర్ అసిస్టెంట్", en: "Theatre (OT) assistant" }],
  [/^(dental assistant|dental nurse|డెంటల్ అసిస్టెంట్)$/iu, { group: "dental", te: "డెంటల్", en: "Dental" }],
  [/^(physiotherapist|physio|ఫిజియోథెరపిస్ట్|ఫిజియో|फिजियोथेरेपिस्ट)$/iu, { group: "physio", te: "ఫిజియో", en: "Physio" }],
  [/^(ward boy|ward boys|aaya|aya|ayah|వార్డ్ బాయ్|ఆయా|वार्ड बॉय|आया)$/iu, { role: "ward_boy_aaya", te: "వార్డ్ బాయ్ / ఆయా", en: "Ward boy / aaya" }],
  [/^(patient attendant|పేషెంట్ అటెండెంట్)$/iu, { role: "patient_attendant", te: "పేషెంట్ అటెండెంట్", en: "Patient attendant" }],
  [/^(receptionist|hospital receptionist|రిసెప్షనిస్ట్|रिसेप्शनिस्ट)$/iu, { role: "front_office", te: "రిసెప్షన్", en: "Reception" }],
  [/^(medical rep|medical reps|medical representative|మెడికల్ రెప్|మెడికల్ రిప్రజెంటేటివ్|मेडिकल रिप्रेजेंटेटिव)$/iu, { group: "medical_reps", te: "మెడికల్ రెప్స్", en: "Medical reps" }],
  [/^(ambulance driver|అంబులెన్స్ డ్రైవర్|एम्बुलेंस ड्राइवर)$/iu, { role: "ambulance_driver", te: "అంబులెన్స్ డ్రైవర్", en: "Ambulance driver" }],
  [/^(rmo|duty doctor|డ్యూటీ డాక్టర్)$/iu, { role: "duty_doctor_rmo", te: "డ్యూటీ డాక్టర్", en: "Duty doctor (RMO)" }],
];
/** "<name> job(s)" — here doctor / hospital / pharmacy / medical are fine, because "job" says what the person wants. */
const JOB_SUFFIX = /\s+(jobs?|ఉద్యోగం|ఉద్యోగాలు|జాబ్|జాబ్స్|नौकरी|जॉब|जॉब्स)$/iu;
const WITH_JOB: [RegExp, Target][] = [
  [/^(doctor|doctors|mbbs|డాక్టర్|డాక్టర్ల|डॉक्टर)$/iu, { group: "doctors", te: "డాక్టర్", en: "Doctor" }],
  [/^(hospital|health|medical|ఆసుపత్రి|హాస్పిటల్|हॉस्पिटल|अस्पताल)$/iu, { te: "ఆసుపత్రి", en: "Hospital" }],
  [/^(pharmacy|ఫార్మసీ|फार्मेसी)$/iu, { group: "pharmacy_staff", te: "ఫార్మసీ", en: "Pharmacy" }],
];

const clean = (s: string) => s.trim().replace(/[.!?।]+$/u, "").replace(/\s+/g, " ");

/** The app target for a health job name (whole message), or null. */
export function healthJobOf(text: string | null | undefined): Target | null {
  const t = clean(text ?? "");
  if (!t || t.length > 40) return null;
  for (const [re, tg] of NAMES) if (re.test(t)) return tg;
  if (JOB_SUFFIX.test(t)) {
    const base = t.replace(JOB_SUFFIX, "");
    for (const [re, tg] of [...NAMES, ...WITH_JOB]) if (re.test(base)) return tg;
  }
  return null;
}

export function jobsUrl(base: string, tg?: Target | null): string {
  const b = base.replace(/\/+$/, "");
  if (tg?.role) return `${b}/jobs?role=${encodeURIComponent(tg.role)}`;
  if (tg?.group) return `${b}/jobs?group=${encodeURIComponent(tg.group)}`;
  return `${b}/jobs`;
}

/** v132 one-tap sign-in (owner, 13 Dec 2026): the button's link carries ?wl=<single-use 15-minute secret> for the number
 *  being answered (hj_login_link), so the person lands in the app signed in, not sent back here to log in. */
export function withWl(url: string, wl?: string | null): string {
  if (!wl || !/^[A-Z2-9]{24}$/.test(wl)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}wl=${wl}`;
}

/** One Bharose Health Jobs button; with a target, its jobs are filtered. */
export function bharoseJobsOut(l: Lang, base: string, tg?: Target | null, wl?: string | null): Out {
  // Promise "already logged in" only when the link really carries the secret.
  const signIn = withWl("x", wl) !== "x"
    ? { te: "ఈ బటన్ నొక్కితే లాగిన్ అయ్యే తెరుచుకుంటుంది (15 నిమిషాలు).", en: "This button opens it with you already logged in (15 minutes)." }
    : { te: "లాగిన్ వాట్సాప్‌తోనే, పాస్‌వర్డ్ లేదు.", en: "Log in with WhatsApp, no password." };
  const what = tg ? T(l, `${tg.te} ఉద్యోగాలు`, `${tg.en} jobs`) : T(l, "ఆసుపత్రి, క్లినిక్, ఫార్మసీ ఉద్యోగాలు", "Hospital, clinic and pharmacy jobs");
  return {
    text: T(l,
      `🏥 భరోసే హెల్త్ జాబ్స్ · కరీంనగర్\n${what} ఇక్కడ చూడండి. ${signIn.te}\n\nఇక్కడే చాట్‌లో జాబ్ కార్డ్ కావాలంటే HEALTH JOBS పంపండి.`,
      `🏥 Bharose Health Jobs · Karimnagar\nSee ${what.charAt(0).toLowerCase()}${what.slice(1)} here. ${signIn.en}\n\nTo make your job card here in chat, send HEALTH JOBS.`),
    cta: { button: T(l, "భరోసే హెల్త్ జాబ్స్", "Bharose Health Jobs"), url: withWl(jobsUrl(base, tg), wl) },
  };
}

/** After the general employer screen: hospitals, clinics and pharmacies post on Bharose Health Jobs. */
export function healthEmployerOut(l: Lang, base: string, wl?: string | null): Out {
  return {
    text: T(l, "🏥 ఆసుపత్రి / క్లినిక్ / ఫార్మసీ సిబ్బంది కావాలా? భరోసే హెల్త్ జాబ్స్‌లో ఉద్యోగం పోస్ట్ చేయండి.",
      "🏥 Hospital, clinic or pharmacy staff? Post the job on Bharose Health Jobs."),
    cta: { button: T(l, "పోస్ట్ చేయండి", "Post a job"), url: withWl(`${base.replace(/\/+$/, "")}/employer`, wl) },
  };
}

/** After the in-chat job card start (HEALTH JOBS / HOSPITAL JOBS / RESUME): the app as the other way. */
export function appAlsoOut(l: Lang, base: string, wl?: string | null): Out {
  return {
    text: T(l, "లేదా అన్ని ఉద్యోగాలు భరోసే హెల్త్ జాబ్స్‌లో చూడండి.", "Or see every job on Bharose Health Jobs."),
    cta: { button: T(l, "భరోసే హెల్త్ జాబ్స్", "Bharose Health Jobs"), url: withWl(jobsUrl(base), wl) },
  };
}
