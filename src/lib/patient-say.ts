// OP desk quick patient in one sentence (owner, 22 Nov 2026: finish the app, simple, page by page).
// "Ravi Kumar 45 male" / "లక్ష్మి 60 స్త్రీ" → name, age, sex. Rules only, no AI; anything unclear stays empty.
export type SaidPatient = { name: string; age: string; sex: "" | "male" | "female" | "other" };

const MALE = /^(male|man|m|boy|gents?|పురుషుడు|మగ|అబ్బాయి|पुरुष)$/iu;
const FEMALE = /^(female|woman|f|girl|ladies|lady|స్త్రీ|ఆడ|మహిళ|అమ్మాయి|महिला|स्त्री)$/iu;
const FILLER = /^(age|aged|years?|yrs?|old|వయసు|ఏళ్ళు|సంవత్సరాలు|years-old|sex|name|పేరు)$/iu;

export function parsePatient(raw: string): SaidPatient {
  const words = raw.replace(/[,.;:]+/g, " ").split(/\s+/).filter(Boolean);
  let age = "", sex: SaidPatient["sex"] = "";
  const name: string[] = [];
  for (const w of words) {
    if (!age && /^\d{1,3}$/.test(w) && Number(w) <= 120) { age = String(Number(w)); continue; }
    if (!sex && MALE.test(w)) { sex = "male"; continue; }
    if (!sex && FEMALE.test(w)) { sex = "female"; continue; }
    if (FILLER.test(w)) continue;
    name.push(w);
  }
  return { name: name.join(" ").slice(0, 120), age, sex };
}
