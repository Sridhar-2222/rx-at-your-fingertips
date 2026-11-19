// Caregiver link (owner, 19 Nov 2026, Patient Fingertip step 7b). Data rules are in the database
// (migration 20261119130000: patient_caregivers + RPCs). The caregiver can only SEE what the patient chose.
import { counts, dueToday, type DoseRow, type Med } from "./medicine-times";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Link = { id: string; patient_id: string; caregiver_id: string | null; label: string; code: string | null; see_doses: boolean; see_appointments: boolean; see_readings: boolean; status: "invited" | "active" | "ended"; expires_at: string; accepted_at: string | null; last_viewed_at: string | null };
export type View = {
  patient_name: string; today: string; see_doses: boolean; see_appointments: boolean; see_readings: boolean;
  medicines?: Med[]; doses?: DoseRow[];
  appointments?: { title: string; kind: string; starts_at: string; place: string | null; prepare: string | null }[];
  readings?: { metric: string; value: number; value_secondary: number | null; unit: string; meal_context: string | null; observed_at: string }[];
};

export const joinLink = (origin: string, code: string) => `${origin}/caregiver/join/${code}`;
export function inviteText(patient: string, link: string, lang: "en" | "te") {
  return lang === "te"
    ? `${patient ? patient + " " : ""}మిమ్మల్ని Rx Fingertip లో తమ సంరక్షకుడిగా ఆహ్వానిస్తున్నారు. ఈ లింక్ తెరిచి అంగీకరించండి (7 రోజుల్లో): ${link}`
    : `${patient ? patient + " " : ""}invites you to be their caregiver on Rx Fingertip. Open this link to accept (within 7 days): ${link}`;
}

/** Last 7 days, newest first: one line per day with counts. Days with nothing ticked say "not recorded". */
export function weekLines(v: View, lang: "en" | "te"): { day: string; text: string; total: number; notRecorded: number }[] {
  const meds = (v.medicines ?? []).map((m) => ({ ...m, times: m.times ?? [], dose: m.dose ?? null, food: m.food ?? null, prescriber: null }));
  const out = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(Date.parse(v.today) - i * 86_400_000).toISOString().slice(0, 10);
    const c = counts(dueToday(meds as Med[], v.doses ?? [], day));
    if (!c.total) continue;
    const parts = lang === "te"
      ? [c.taken && `${c.taken} వేసుకున్నారు`, c.notTaken && `${c.notTaken} వేసుకోలేదు`, c.unsure && `${c.unsure} గుర్తులేదు`, c.notRecorded && `${c.notRecorded} నమోదు కాలేదు`]
      : [c.taken && `${c.taken} taken`, c.notTaken && `${c.notTaken} not taken`, c.unsure && `${c.unsure} not sure`, c.notRecorded && `${c.notRecorded} not recorded`];
    out.push({ day, text: parts.filter(Boolean).join(", "), total: c.total, notRecorded: c.notRecorded });
  }
  return out;
}

export const cgUi = {
  title: p("Family helpers", "కుటుంబ సహాయకులు"),
  open: p("👨‍👩‍👧 Family helpers", "👨‍👩‍👧 కుటుంబ సహాయకులు"),
  invite: p("Invite a family member", "కుటుంబ సభ్యుడిని ఆహ్వానించండి"),
  who: p("Who is it? (e.g. Son Ravi)", "ఎవరు? (ఉదా: కొడుకు రవి)"),
  what: p("What can they see?", "వారు ఏమి చూడవచ్చు?"),
  doses: p("My medicine ticks (taken / not taken)", "నా మందుల నమోదు (వేసుకున్నాను / లేదు)"),
  appointments: p("My appointments and tests", "నా అపాయింట్‌మెంట్లు, పరీక్షలు"),
  readings: p("My sugar and BP readings", "నా షుగర్, బీపీ రీడింగ్‌లు"),
  create: p("Create invite", "ఆహ్వానం తయారు చేయండి"),
  share: p("Send on WhatsApp", "వాట్సాప్‌లో పంపండి"),
  code: p("Invite code", "ఆహ్వాన కోడ్"),
  pending: p("Waiting to accept (7 days)", "అంగీకారం కోసం వేచి ఉంది (7 రోజులు)"),
  active: p("Can see", "చూడగలరు"), ended: p("Stopped", "ఆపివేయబడింది"),
  stop: p("Stop sharing", "షేరింగ్ ఆపండి"), stopAsk: p("Stop sharing with this person now?", "ఈ వ్యక్తితో షేరింగ్ ఇప్పుడే ఆపాలా?"),
  save: p("Save", "సేవ్"), cancel: p("Cancel", "వద్దు"),
  lastSeen: p("Last looked", "చివరిసారి చూసింది"), never: p("not yet", "ఇంకా లేదు"),
  none: p("No family helpers yet.", "ఇంకా కుటుంబ సహాయకులు లేరు."),
  rule: p("They can only see what you tick here. They can never change anything. You can stop at any time.", "మీరు ఇక్కడ ఎంచుకున్నవి మాత్రమే వారు చూడగలరు. వారు ఏదీ మార్చలేరు. ఎప్పుడైనా ఆపవచ్చు."),
  tooMany: p("You can have up to 5 helpers. Stop one first.", "గరిష్టంగా 5 మంది. ముందు ఒకరిని ఆపండి."), failed: p("Couldn't do that. Try again.", "కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  needOne: p("Tick at least one thing to share.", "కనీసం ఒకటి ఎంచుకోండి."),
  // Join page (family member's point of view)
  theirDoses: p("Their medicine ticks (taken / not taken)", "వారి మందుల నమోదు (వేసుకున్నారు / లేదు)"),
  theirAppointments: p("Their appointments and tests", "వారి అపాయింట్‌మెంట్లు, పరీక్షలు"),
  theirReadings: p("Their sugar and BP readings", "వారి షుగర్, బీపీ రీడింగ్‌లు"),
  joinRule: p("You can only look, never change anything. Either of you can stop at any time.", "మీరు చూడగలరు మాత్రమే, ఏదీ మార్చలేరు. మీలో ఎవరైనా ఎప్పుడైనా ఆపవచ్చు."),
  joinTitle: p("Become a family helper", "కుటుంబ సహాయకుడిగా చేరండి"),
  joinAsk: p("{name} wants you to help look after their health. You will only see:", "{name} తమ ఆరోగ్యం చూసుకోవడానికి మీ సహాయం కోరుతున్నారు. మీరు చూసేవి మాత్రమే:"),
  accept: p("I agree — I will only look, and keep it private", "అంగీకరిస్తున్నాను — చూడటం మాత్రమే, గోప్యంగా ఉంచుతాను"),
  badCode: p("This invite is not valid or has expired. Ask them to send a new one.", "ఈ ఆహ్వానం చెల్లదు లేదా గడువు ముగిసింది. కొత్తది పంపమని అడగండి."),
  ownCode: p("This is your own invite. Send it to your family member.", "ఇది మీ స్వంత ఆహ్వానం. మీ కుటుంబ సభ్యుడికి పంపండి."),
  already: p("You already help this person.", "మీరు ఇప్పటికే వీరికి సహాయకులు."),
  // Caregiver view
  caringFor: p("People I help", "నేను సహాయం చేసేవారు"), caringNone: p("You are not anyone's helper yet.", "మీరు ఇంకా ఎవరికీ సహాయకులు కాదు."),
  week: p("Medicines — last 7 days", "మందులు — గత 7 రోజులు"),
  noTicks: p("No medicine times set yet.", "ఇంకా మందుల సమయాలు పెట్టలేదు."),
  upcoming: p("Coming appointments", "రాబోయే అపాయింట్‌మెంట్లు"), readingsTitle: p("Recent readings", "ఇటీవలి రీడింగ్‌లు"),
  notShared: p("Not shared with you", "మీకు షేర్ చేయలేదు"),
  viewRule: p("'Not recorded' only means it was not ticked in the app. Please ask kindly before worrying.", "'నమోదు కాలేదు' అంటే యాప్‌లో నొక్కలేదు అని మాత్రమే. కంగారు పడకముందు ప్రేమగా అడగండి."),
  leave: p("Stop being a helper", "సహాయకుడిగా ఆపండి"),
};
export const errText = (e: unknown): keyof typeof cgUi => {
  const m = (e as { message?: string })?.message ?? "";
  return m.includes("too_many") ? "tooMany" : m.includes("nothing_shared") ? "needOne" : m.includes("own_invite") ? "ownCode" : m.includes("already_linked") ? "already" : m.includes("bad_invite") ? "badCode" : "failed";
};
