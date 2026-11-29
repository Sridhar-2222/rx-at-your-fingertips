// v29e (owner, 28 Nov 2026: "can be divided into more categories: job, skill, unskilled, qualified, unqualified,
// వృత్తి పని … headers, then subheaders" → "BOT has to respond all the way for replying and receiving").
// One list for job seekers (hjres.ts) and employers (wajobs.ts POST JOB). Every menu = 1–8 + 9 Other, so every
// reply is one digit. Skilled/unskilled and qualified/unqualified are asked once as education + experience,
// not as headers, so one job never sits under two headers.
import type { Lang } from "./bot.ts";

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
type Sub = { en: string; te: string; re: RegExp };
export type Group = { emoji: string; en: string; te: string; subs: Sub[] };

export const GROUPS: Group[] = [
  { emoji: "🏥", en: "Hospital & health", te: "ఆసుపత్రి ఉద్యోగాలు", subs: [
    { en: "Staff nurse", te: "స్టాఫ్ నర్స్", re: /nurs|నర్స్|\banm\b|\bgnm\b/i },
    { en: "Pharmacist", te: "ఫార్మసిస్ట్", re: /pharma|ఫార్మ/i },
    { en: "Lab technician", te: "ల్యాబ్ టెక్నీషియన్", re: /\blab\b|ల్యాబ్|dmlt|bmlt/i },
    { en: "Doctor", te: "డాక్టర్", re: /doctor|mbbs|డాక్టర్|వైద్యుడు/i },
    { en: "Front office / Reception", te: "రిసెప్షన్ / ఫ్రంట్ ఆఫీస్", re: /recep|front\s*office|billing|రిసెప్షన్/i },
    { en: "Ward / OT assistant", te: "వార్డ్ / OT అసిస్టెంట్", re: /ward|\bot\b|theat|వార్డ్/i },
    { en: "Housekeeping / Security", te: "హౌస్‌కీపింగ్ / సెక్యూరిటీ", re: /housekeep|aaya|ayah|హౌస్‌కీపింగ్|ఆయా/i },
    { en: "Ambulance driver", te: "అంబులెన్స్ డ్రైవర్", re: /ambulance|అంబులెన్స్/i },
  ] },
  { emoji: "🎓", en: "Qualified / office jobs", te: "చదువుతో ఉద్యోగాలు", subs: [
    { en: "Teacher / Tutor", te: "టీచర్ / ట్యూటర్", re: /teach|tutor|టీచర్|ఉపాధ్యాయ/i },
    { en: "Accountant", te: "అకౌంటెంట్", re: /account|tally|అకౌంట/i },
    { en: "Computer operator / DTP", te: "కంప్యూటర్ ఆపరేటర్ / DTP", re: /computer|dtp|data\s*entry|కంప్యూటర్/i },
    { en: "Sales / Marketing", te: "సేల్స్ / మార్కెటింగ్", re: /sales|market|సేల్స్/i },
    { en: "Shop / Office staff", te: "షాప్ / ఆఫీస్ స్టాఫ్", re: /shop\s*(staff|boy|girl)|office\s*(staff|boy|assistant)|ఆఫీస్ బాయ్/i },
    { en: "Bank / Finance", te: "బ్యాంక్ / ఫైనాన్స్", re: /bank|financ|బ్యాంక్/i },
    { en: "Engineer", te: "ఇంజినీర్", re: /engineer|ఇంజినీర్/i },
    { en: "Manager / Supervisor", te: "మేనేజర్ / సూపర్‌వైజర్", re: /manag|supervis|మేనేజర్/i },
  ] },
  { emoji: "🔧", en: "Skilled trades", te: "నైపుణ్య పనులు", subs: [
    { en: "Electrician", te: "ఎలక్ట్రీషియన్", re: /electric|ఎలక్ట్రీ/i },
    { en: "Plumber", te: "ప్లంబర్", re: /plumb|ప్లంబర్/i },
    { en: "Painter (house)", te: "పెయింటర్ (ఇళ్ళు)", re: /house\s*paint|wall\s*paint|పెయింటర్/i },
    { en: "Mason", te: "మేస్త్రీ", re: /mason|మేస్త్రీ|తాపీ/i },
    { en: "Carpenter", te: "కార్పెంటర్ / వడ్రంగి", re: /carpent|వడ్రంగి|కార్పెంటర్/i },
    { en: "Welder", te: "వెల్డర్", re: /weld|వెల్డ/i },
    { en: "Mechanic (bike / car)", te: "మెకానిక్ (బైక్ / కారు)", re: /mechanic|మెకానిక్/i },
    { en: "AC / Fridge / Mobile repair", te: "AC / ఫ్రిజ్ / మొబైల్ రిపేర్", re: /\bac\b|fridge|mobile\s*repair|repair|రిపేర్/i },
  ] },
  { emoji: "🚗", en: "Driving & delivery", te: "డ్రైవింగ్ & డెలివరీ", subs: [
    { en: "Auto driver", te: "ఆటో డ్రైవర్", re: /auto\s*driver|ఆటో డ్రైవర్/i },
    { en: "Car / Taxi driver", te: "కారు / టాక్సీ డ్రైవర్", re: /car\s*driver|taxi|cab|కారు డ్రైవర్/i },
    { en: "Lorry driver", te: "లారీ డ్రైవర్", re: /lorry|truck|లారీ/i },
    { en: "Tractor driver", te: "ట్రాక్టర్ డ్రైవర్", re: /tractor|ట్రాక్టర్/i },
    { en: "JCB / Crane operator", te: "JCB / క్రేన్ ఆపరేటర్", re: /jcb|crane|excavat|క్రేన్/i },
    { en: "Delivery boy", te: "డెలివరీ బాయ్", re: /deliver|డెలివరీ/i },
    { en: "Bus driver", te: "బస్ డ్రైవర్", re: /bus\s*driver|బస్ డ్రైవర్/i },
    { en: "School van driver", te: "స్కూల్ వ్యాన్ డ్రైవర్", re: /school\s*van|van\s*driver|వ్యాన్/i },
  ] },
  { emoji: "💪", en: "Daily work & home help", te: "కూలి / ఇంటి పని", subs: [
    { en: "Construction helper", te: "నిర్మాణ పని హెల్పర్", re: /construct|building\s*work|నిర్మాణ/i },
    { en: "Loading / Unloading", te: "లోడింగ్ / అన్‌లోడింగ్", re: /loading|hamali|హమాలీ|లోడింగ్/i },
    { en: "Farm work", te: "వ్యవసాయ పని", re: /farm|agri|field\s*work|వ్యవసాయ|పొలం/i },
    { en: "Cleaning", te: "క్లీనింగ్", re: /clean|sweep|క్లీనింగ్/i },
    { en: "Security guard", te: "సెక్యూరిటీ గార్డ్", re: /security|watchman|guard|సెక్యూరిటీ|వాచ్‌మెన్/i },
    { en: "Cook / Kitchen helper", te: "వంట మనిషి / కిచెన్ హెల్పర్", re: /cook|kitchen|chef|వంట/i },
    { en: "House help", te: "ఇంటి పని మనిషి", re: /maid|house\s*(help|work)|ఇంటి పని/i },
    { en: "Babysitter / Elder care", te: "పిల్లలు / పెద్దల సంరక్షణ", re: /baby|nanny|elder|caretaker|సంరక్షణ/i },
  ] },
  { emoji: "🪔", en: "Traditional crafts (వృత్తి పని)", te: "వృత్తి పని", subs: [
    { en: "Handloom weaver", te: "చేనేత", re: /weav|handloom|చేనేత|నేత/i },
    { en: "Pottery", te: "కుమ్మరి పని", re: /potter|కుమ్మరి/i },
    { en: "Gold / Silver work", te: "స్వర్ణకార పని", re: /gold|silver|jewel|స్వర్ణ|బంగారు/i },
    { en: "Blacksmith", te: "కమ్మరి పని", re: /blacksmith|iron\s*work|కమ్మరి/i },
    { en: "Barber", te: "క్షౌర పని / బార్బర్", re: /barber|salon|hair\s*cut|బార్బర్|క్షౌర/i },
    { en: "Laundry / Ironing", te: "లాండ్రీ / ఇస్త్రీ", re: /laundr|iron(ing)?\b|dhobi|ఇస్త్రీ|లాండ్రీ/i },
    { en: "Cobbler", te: "చెప్పుల పని", re: /cobbler|shoe\s*repair|చెప్పుల/i },
    { en: "Bamboo / Basket work", te: "వెదురు / బుట్టల పని", re: /bamboo|basket|వెదురు|బుట్ట/i },
  ] },
  { emoji: "🎨", en: "Arts & creative", te: "కళలు", subs: [
    { en: "Painting & drawing", te: "పెయింటింగ్ & డ్రాయింగ్", re: /drawing|art(ist)?\b|canvas|చిత్రకళ|డ్రాయింగ్/i },
    { en: "Music / Singing", te: "సంగీతం / పాటలు", re: /music|sing|guitar|keyboard|tabla|సంగీత|పాట/i },
    { en: "Dance", te: "నృత్యం", re: /danc|నృత్య|డాన్స్/i },
    { en: "Photography / Video", te: "ఫోటోగ్రఫీ / వీడియో", re: /photo|video|camera|edit|ఫోటో|వీడియో/i },
    { en: "Mehendi", te: "మెహందీ / గోరింటాకు", re: /mehend|henna|మెహందీ|గోరింట/i },
    { en: "Beautician", te: "బ్యూటీషియన్", re: /beaut|parlour|parlor|makeup|బ్యూటీ/i },
    { en: "Tailoring / Embroidery", te: "టైలరింగ్ / ఎంబ్రాయిడరీ", re: /tailor|stitch|embroid|టైలర్|కుట్టు/i },
    { en: "Decoration / Flower work", te: "డెకరేషన్ / పూల పని", re: /decorat|flower|florist|డెకరేషన్|పూల/i },
  ] },
  { emoji: "⚽", en: "Sports & fitness", te: "క్రీడలు & ఫిట్‌నెస్", subs: [
    { en: "Sports coach", te: "క్రీడా కోచ్", re: /coach|cricket|kabaddi|volley|కోచ్/i },
    { en: "Gym trainer", te: "జిమ్ ట్రైనర్", re: /gym|fitness|trainer|జిమ్/i },
    { en: "Yoga teacher", te: "యోగా టీచర్", re: /yoga|యోగా/i },
    { en: "Swimming", te: "ఈత శిక్షణ", re: /swim|ఈత/i },
    { en: "Karate / Martial arts", te: "కరాటే / మార్షల్ ఆర్ట్స్", re: /karate|martial|kung\s*fu|taekwondo|కరాటే/i },
    { en: "PE teacher", te: "PE టీచర్", re: /\bpe\b|physical\s*ed|pet\b/i },
    { en: "Sports ground staff", te: "గ్రౌండ్ స్టాఫ్", re: /ground\s*staff|groundsman|గ్రౌండ్/i },
    { en: "Referee / Umpire", te: "రిఫరీ / అంపైర్", re: /referee|umpire|అంపైర్/i },
  ] },
];
export const OTHER = String(GROUPS.length + 1); // "9"

const name = (l: Lang, x: { en: string; te: string }) => T(l, x.te, x.en);

/** step 1: the headers. who = seeker (I want) or employer (I hire). */
export function groupText(l: Lang, who: "seeker" | "employer"): string {
  return [
    who === "seeker"
      ? T(l, "💼 *BharoSearch Jobs*\nమీకు ఏ రకం పని కావాలి? సంఖ్య పంపండి:", "💼 *BharoSearch Jobs*\nWhat kind of work do you want? Reply a number:")
      : T(l, "🏢 ఏ రకం పనికి మనిషి కావాలి? సంఖ్య పంపండి:", "🏢 What kind of worker do you need? Reply a number:"),
    ...GROUPS.map((g, i) => `${i + 1} – ${g.emoji} ${name(l, g)}`),
    T(l, `${OTHER} – ✍️ ఇతర (పని పేరు టైప్ చేయండి)`, `${OTHER} – ✍️ Other (type the job name)`),
    who === "seeker"
      ? T(l, "రెజ్యూమ్ రెడీగా ఉంటే నేరుగా పంపవచ్చు. ఆపడానికి 0.", "Have a resume ready? You can send it straight away. Stop: 0")
      : T(l, "పని పేరు నేరుగా టైప్ చేయవచ్చు. ఆపడానికి 0.", "Or just type the job name. Stop: 0"),
  ].join("\n");
}

/** step 2: the jobs under header g (0-based). */
export function subText(g: number, l: Lang): string {
  const grp = GROUPS[g]!;
  return [
    `${grp.emoji} *${name(l, grp)}* — ${T(l, "సంఖ్య పంపండి:", "reply a number:")}`,
    ...grp.subs.map((s, i) => `${i + 1} – ${name(l, s)}`),
    T(l, `${OTHER} – ✍️ ఇతర (పని పేరు టైప్ చేయండి)`, `${OTHER} – ✍️ Other (type the job name)`),
    T(l, "వెనక్కి (రకాలు): 0", "Back to the list: 0"),
  ].join("\n");
}

/** a header number 1–8 → 0-based index; null otherwise. */
export function pickGroup(text: string): number | null {
  const t = text.trim();
  if (!/^\d$/.test(t)) return null;
  const i = Number(t) - 1;
  return i >= 0 && i < GROUPS.length ? i : null;
}

/** a job number 1–8 under header g → its name; null otherwise. */
export function pickSub(g: number, text: string, l: Lang): string | null {
  const t = text.trim();
  if (!/^\d$/.test(t)) return null;
  const s = GROUPS[g]?.subs[Number(t) - 1];
  return s ? name(l, s) : null;
}

/** a typed job name matched against every job ("plumber", "nurse"); the first group's match wins. */
export function findJob(text: string, l: Lang): string | null {
  const t = text.trim();
  if (t.length < 3 || /^\d+$/.test(t)) return null;
  for (const g of GROUPS) for (const s of g.subs) if (s.re.test(t)) return name(l, s);
  return null;
}

/** the header a job name belongs to (any language), or -1. Used for the proof kind. */
export function groupOf(job: string): number {
  const t = job.trim().toLowerCase();
  for (let i = 0; i < GROUPS.length; i++) {
    if (GROUPS[i]!.subs.some((s) => s.en.toLowerCase() === t || s.te === job.trim() || s.re.test(job))) return i;
  }
  return -1;
}

export const EDU: { en: string; te: string }[] = [
  { en: "No schooling", te: "చదువు లేదు" },
  { en: "10th", te: "10వ తరగతి" },
  { en: "Inter / 12th", te: "ఇంటర్ / 12వ తరగతి" },
  { en: "Degree / ITI / Diploma", te: "డిగ్రీ / ITI / డిప్లొమా" },
  { en: "Professional (B.Tech, MBBS, B.Pharm, Nursing…)", te: "ప్రొఫెషనల్ (B.Tech, MBBS, B.Pharm, నర్సింగ్…)" },
];
export const EXP: { en: string; te: string; years: number }[] = [
  { en: "New (no experience)", te: "కొత్త (అనుభవం లేదు)", years: 0 },
  { en: "1–3 years", te: "1–3 సంవత్సరాలు", years: 1 },
  { en: "More than 3 years", te: "3 సంవత్సరాలకు పైగా", years: 3 },
];

export function eduText(job: string, l: Lang): string {
  return [
    `💼 *${job}* ✅`,
    T(l, "🎓 మీ చదువు? సంఖ్య పంపండి:", "🎓 Your education? Reply a number:"),
    ...EDU.map((e, i) => `${i + 1} – ${name(l, e)}`),
    T(l, "ఆపడానికి 0", "Stop: 0"),
  ].join("\n");
}
export function expText(l: Lang): string {
  return [
    T(l, "⏳ ఈ పనిలో అనుభవం? సంఖ్య పంపండి:", "⏳ Experience in this work? Reply a number:"),
    ...EXP.map((e, i) => `${i + 1} – ${name(l, e)}`),
    T(l, "ఆపడానికి 0", "Stop: 0"),
  ].join("\n");
}
/** a number 1–5, or words like "10th", "inter", "B.Tech", "చదువు లేదు" (typed or from a voice note). */
export const pickEdu = (text: string, l: Lang): string | null => {
  const t = text.trim();
  let i = /^\d$/.test(t) ? Number(t) - 1 : -1;
  if (i < 0) {
    if (/b\.?\s?tech|mbbs|b\.?\s?pharm|nursing|\bmba\b|\bmca\b|m\.?\s?tech|bds|professional|ప్రొఫెషనల్|నర్సింగ్/i.test(t)) i = 4;
    else if (/degree|\biti\b|diploma|b\.?\s?sc|b\.?\s?com|\bb\.?a\b|graduat|డిగ్రీ|డిప్లొమా/i.test(t)) i = 3;
    else if (/inter|\b12(th)?\b|plus\s*two|ఇంటర్/i.test(t)) i = 2;
    else if (/\b10(th)?\b|ssc|tenth|పది|10వ/i.test(t)) i = 1;
    else if (/no\s*(school|study|education)|illiterate|not\s*studied|చదువు\s*లేదు|చదువుకోలేదు/i.test(t)) i = 0;
  }
  const e = EDU[i];
  return e ? name(l, e) : null;
};
/** a number 1–3, or words like "fresher", "2 years", "5 సంవత్సరాలు" → the lower end of the range in years. */
export const pickExp = (text: string): number | null => {
  const t = text.trim();
  if (/^\d$/.test(t)) { const e = EXP[Number(t) - 1]; return e ? e.years : null; }
  if (/fresher|\bnew\b|no\s*experience|కొత్త|అనుభవం\s*లేదు/i.test(t)) return 0;
  const y = /(\d{1,2})\s*(years?|yrs?|సంవత్సరా|ఏళ్ళు|ఏళ్లు)/i.exec(t);
  if (y) { const n = Number(y[1]); return n > 3 ? 3 : n >= 1 ? 1 : 0; }
  return null;
};
export const expLabel = (years: number, l: Lang) => name(l, EXP.find((e) => e.years === years) ?? EXP[0]!);
