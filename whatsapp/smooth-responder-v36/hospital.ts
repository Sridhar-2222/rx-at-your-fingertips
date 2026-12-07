// v101 (owner, 7 Dec 2026: "Put REG back into the live bot"; plan docs/PLAN-HOSPITAL-WA.md step 1).
// Linked hospital / clinic staff register a patient in one line: "REG Sridhar 55 Karimnagar 9876543210".
// The bot reads the line, shows it back, and saves only after the staff member taps "patient agreed" (the plan's
// consent step). Saving is wa_reg_patient (migration 20261128060000, LIVE): service role, acts as the linked staff
// member (wa_act_as), writes to that hospital's patient_register under its normal checks, returns a code (PA SRI 1).
// Rule 00: no medicine words anywhere here. Parser first written for v22 (never wired); kept the same.
import type { Inbound, Lang, Out } from "./bot.ts";

type T2 = [te: string, en: string];
const tx = (lang: Lang, t: T2) => (lang === "te" ? t[0] : t[1]);

export type Reg = { name: string; age: number | null; place: string; phone: string };

/** "REG Name Age Place Phone" in any order of age / phone; the last other word is the place. null = not a REG line. */
export function parseReg(text: string): Reg | null {
  const m = text.trim().match(/^reg\b[\s:,-]*(.*)$/i);
  if (!m) return null;
  let rest = m[1]!.replace(/\s+/g, " ").trim();
  let phone = "";
  const ph = rest.replace(/[\s-]/g, "").match(/(?:\+?91)?([6-9]\d{9})/);
  if (ph) {
    phone = ph[1]!;
    const digits = phone.split("").join("[\\s-]*");
    rest = rest.replace(new RegExp(`(?:\\+?91[\\s-]*)?${digits}`), " ").replace(/\s+/g, " ").trim();
  }
  let age: number | null = null;
  const a = rest.match(/\b(\d{1,3})\b/);
  if (a && +a[1]! >= 1 && +a[1]! <= 120) { age = +a[1]!; rest = rest.replace(a[0], " ").replace(/\s+/g, " ").trim(); }
  const words = rest.split(" ").filter(Boolean);
  const place = words.length > 1 ? words.pop()! : "";
  const name = words.join(" ").slice(0, 80);
  return { name, age, place: place.slice(0, 60), phone };
}

export type RegState = { a: "confirm"; r: Reg };
export type RegResult = { code: string; hospital: string } | "not_linked" | "not_hospital_staff" | "name_needed" | "failed";
export type HospOps = {
  state(n: string): Promise<RegState | null>;
  /** false = another step of the bot is waiting; it is never replaced. */
  setState(n: string, st: RegState): Promise<boolean>;
  clear(n: string): Promise<void>;
  register(n: string, r: Reg): Promise<RegResult>;
};

export const YES_ID = "hreg.yes";
export const NO_ID = "hreg.no";
const YES = /^(hreg\.yes|1|yes|y|ok|అవును|ఔను|సరే)$/i;
const NO = /^(hreg\.no|2|no|n|cancel|వద్దు|కాదు)$/i;

export function regHelp(lang: Lang): string {
  return tx(lang, [
    "🏥 పేషెంట్ నమోదు ఒకే లైన్‌లో:\nREG పేరు వయసు ఊరు ఫోన్\nఉదా: REG Sridhar 55 Karimnagar 9876543210",
    "🏥 Register a patient in one line:\nREG Name Age Place Phone\nExample: REG Sridhar 55 Karimnagar 9876543210",
  ]);
}

const who = (r: Reg) => `${r.name}${r.age ? `, ${r.age}` : ""}${r.place ? ` · ${r.place}` : ""}${r.phone ? ` · ${r.phone}` : ""}`;

export function confirmText(r: Reg, lang: Lang): string {
  return tx(lang, [
    `👤 ${who(r)}\n\nఈ వివరాలు ఆసుపత్రి పేషెంట్ రిజిస్టర్‌లో నమోదు చేయడానికి పేషెంట్ అంగీకరించారా?`,
    `👤 ${who(r)}\n\nHas the patient agreed to be added to the hospital's patient register?`,
  ]);
}

/** Owner rule: one "opening page" box — from, to, code, what happens next. */
export function regReply(r: Reg, code: string, hospital: string, lang: Lang): string {
  return [
    "━━━━━━━━━━━━━━",
    `🏥 ${tx(lang, ["నుండి", "From"])}: ${hospital}`,
    `👤 ${tx(lang, ["పేషెంట్", "Patient"])}: ${who(r)}`,
    `🔖 ${tx(lang, ["పేషెంట్ కోడ్", "Patient code"])}: ${code}`,
    `✅ ${tx(lang, ["పేషెంట్ రిజిస్టర్‌లో సేవ్ అయింది.", "Saved in the patient register."])}`,
    "━━━━━━━━━━━━━━",
    tx(lang, ["ఇంకొకరు: REG పేరు వయసు ఊరు ఫోన్", "Next patient: REG Name Age Place Phone"]),
  ].join("\n");
}

const ERR: Record<Exclude<RegResult, { code: string }>, T2> = {
  not_linked: [
    "ఈ నంబర్ ఇంకా మీ Fingertip ఖాతాకు లింక్ కాలేదు. వెబ్‌సైట్‌లో సైన్ ఇన్ చేసి 'WhatsApp లింక్' నుండి LINK కోడ్ పంపండి.",
    "This number is not linked to your Fingertip account yet. Sign in on the website, open 'WhatsApp link' and send the LINK code here.",
  ],
  not_hospital_staff: [
    "మీరు ఏ ఆసుపత్రి / క్లినిక్ సిబ్బందిలోనూ లేరు. మీ ఆసుపత్రి యజమాని మిమ్మల్ని సిబ్బందిగా చేర్చాలి.",
    "You are not staff of any hospital or clinic. Ask your hospital's owner to add you as staff.",
  ],
  name_needed: ["పేషెంట్ పేరు కావాలి.", "The patient's name is needed."],
  failed: ["సేవ్ కాలేదు. కొంతసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.", "Could not save. Please try again in a little while."],
};

export async function handleHosp(m: Inbound, lang: Lang, ops: HospOps): Promise<Out[] | undefined> {
  if (m.media || m.loc) return undefined;
  const text = m.text.trim();
  const r = parseReg(text);
  const st = r ? null : await ops.state(m.from).catch(() => null);

  if (st) {
    if (YES.test(text)) {
      await ops.clear(m.from).catch(() => {});
      const res = await ops.register(m.from, st.r).catch(() => "failed" as const);
      if (typeof res === "string") return [{ text: tx(lang, ERR[res]) }];
      return [{ text: regReply(st.r, res.code, res.hospital, lang) }];
    }
    if (NO.test(text)) {
      await ops.clear(m.from).catch(() => {});
      return [{ text: tx(lang, ["సరే, నమోదు చేయలేదు. ఏమీ సేవ్ కాలేదు.", "OK, not registered. Nothing was saved."]) }];
    }
    await ops.clear(m.from).catch(() => {}); // they moved on; let the message go
    return undefined;
  }

  if (!r) return undefined;
  if (!r.name) return [{ text: regHelp(lang) }];
  const ok = await ops.setState(m.from, { a: "confirm", r }).catch(() => false);
  if (!ok) return [{ text: tx(lang, ["ముందు మొదలుపెట్టిన పని పూర్తి చేయండి (లేదా 0 పంపండి), తర్వాత మళ్ళీ REG పంపండి.", "Please finish the step you started (or send 0), then send REG again."]) }];
  return [{
    text: confirmText(r, lang),
    buttons: [
      { id: YES_ID, title: tx(lang, ["✅ అంగీకరించారు", "✅ Patient agreed"]) },
      { id: NO_ID, title: tx(lang, ["❌ వద్దు", "❌ Cancel"]) },
    ],
  }];
}
