// v123 basic details (owner, 12 Dec 2026): ONE voice or typed message.
// Worker: "రమేష్, 32, కరీంనగర్ మంకమ్మతోట" / "నా పేరు రమేష్ వయసు 32 కరీంనగర్ లో ఉంటాను" → name, age, village, area.
// Employer: "కరీంనగర్, మంకమ్మతోట" → village, area. Rules only, no AI. Name defaults to the WhatsApp name (caller).
export type Person = { name?: string; age?: number; village?: string; area?: string };
const FILLER = /(నా పేరు|నాపేరు|పేరు|నేను|వయసు|వయస్సు|ఏళ్ళు|ఏళ్లు|ఏండ్లు|సంవత్సరాలు|మా ఊరు|నా ఊరు|ఊరు|ఏరియా|లో ఉంటాను|ఉంటాను|ఉంటున్నాను|గారు|my name is|name is|name|age|years old|years|yrs|old|village|area|i live in|live in|i am|i'm|from)/giu;
const clean = (s: string) => s.replace(FILLER, " ").replace(/\s+లో(?=\s|,|$)/gu, " ").replace(/[.!।:;"]+/gu, " ").replace(/\s+/gu, " ").trim();
const ok = (s?: string) => (s && s.length >= 2 && s.length <= 40 && !/[0-9@/]|https?:/i.test(s) ? s : undefined);
function placeParts(words: string[]): { village?: string; area?: string } {
  const w = words.map((x) => x.trim()).filter(Boolean);
  return { village: ok(w[0]), area: ok(w.slice(1).join(" ")) };
}
/** "కరీంనగర్, మంకమ్మతోట" / "కరీంనగర్ మంకమ్మతోట" → village + area. */
export function placeFrom(t: string): { village?: string; area?: string } {
  const parts = t.split(/[,\n،]+/u).map(clean).filter(Boolean);
  if (parts.length >= 2) return { village: ok(parts[0]), area: ok(parts.slice(1).join(" ")) };
  return placeParts((parts[0] ?? "").split(" "));
}
export function personFrom(t: string): Person {
  const raw = t.trim();
  const ageM = /(?:^|[\s,])(1[4-9]|[2-8]\d|90)(?=[\s,]|$|\s*(ఏళ్ళు|ఏళ్లు|సంవత్సరాలు|years|yrs))/u.exec(raw);
  const age = ageM ? Number(ageM[1]) : undefined;
  const commas = /[,\n،]/u.test(raw);
  if (commas) {
    const parts = raw.split(/[,\n،]+/u).map((p) => clean(p.replace(/\b\d{1,3}\b/gu, " "))).filter(Boolean);
    if (parts.length >= 2) {
      const place = parts.slice(1).join(" ").split(" ");
      return { name: ok(parts[0]), age, ...placeParts(place) };
    }
    return { age, ...placeParts((parts[0] ?? "").split(" ")) };
  }
  if (ageM) {
    // the age divides the sentence: name before it, place after it
    const before = clean(raw.slice(0, ageM.index + ageM[0].indexOf(ageM[1]))).split(" ").filter(Boolean);
    const after = clean(raw.slice(ageM.index + ageM[0].indexOf(ageM[1]) + ageM[1].length)).split(" ").filter(Boolean);
    if (after.length) return { name: ok(before.join(" ")), age, ...placeParts(after) };
    return { age, ...(before.length >= 2 ? { name: ok(before[0]), ...placeParts(before.slice(1)) } : placeParts(before)) };
  }
  const words = clean(raw).split(" ").filter(Boolean);
  if (words.length >= 2) return { name: ok(words[0]), ...placeParts(words.slice(1)) };
  return placeParts(words);
}
