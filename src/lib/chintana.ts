// నిత్య చింతన — a 15-day daily contemplation plan. All wording lives in DAYS below (edit here).
// Progress stays in this phone's browser only (localStorage); nothing is sent anywhere.
export const CHINTANA_DAYS = 15;
export const CHINTANA_KEY = "rxf-chintana";

export type Day = { title: string; thought: string; practice: string };

export const DAYS: Day[] = [
  { title: "కృతజ్ఞత", thought: "ఈ ఉదయం మీకు దొరికిన మూడు మంచి విషయాలు ఏమిటి?", practice: "మూడు విషయాలను మనసులో ఒక్కొక్కటిగా తలచుకుని 'ధన్యవాదాలు' చెప్పండి." },
  { title: "శ్వాస", thought: "శ్వాస మనతోనే ఉంటుంది; దాన్ని గమనిస్తే మనసు నెమ్మదిస్తుంది.", practice: "ఐదు నిమిషాలు నిశ్శబ్దంగా కూర్చుని, లోపలికి–బయటికి వెళ్ళే శ్వాసను మాత్రమే గమనించండి." },
  { title: "క్షమ", thought: "క్షమించడం ఎదుటివారికి ఇచ్చే బహుమతి మాత్రమే కాదు, మనకూ ఊరట.", practice: "చిన్న మనస్తాపం ఒకటి గుర్తుచేసుకుని, 'వదిలేస్తున్నాను' అని మనసులో అనుకోండి." },
  { title: "సేవ", thought: "చిన్న సాయం కూడా రోజును వెలిగిస్తుంది.", practice: "ఈ రోజు ఒకరికి అడగకుండానే చిన్న సాయం చేయండి." },
  { title: "మాట", thought: "మాటలు గాయం చేయగలవు, ఓదార్చగలవు కూడా.", practice: "ఈ రోజు ఒక్క మంచి మాట ఇంట్లో ఒకరికి చెప్పండి." },
  { title: "ప్రకృతి", thought: "చెట్టు, ఆకాశం, నీరు — అన్నీ మౌనంగా మనకు నేర్పుతాయి.", practice: "పది నిమిషాలు బయట నిలబడి ఆకాశాన్ని, చెట్లను చూడండి." },
  { title: "సంతృప్తి", thought: "ఉన్నదానిలో సంతోషం చూడగలిగితేనే ఆనందం.", practice: "మీ ఇంట్లో ఉన్న ఒక వస్తువును ఇష్టంగా చూసి, అది ఉన్నందుకు సంతోషించండి." },
  { title: "మౌనం", thought: "కొద్ది సేపు మౌనం మనసుకు విశ్రాంతి.", practice: "ఈ రోజు ఒక గంట అనవసరమైన మాటలు, ఫోన్ లేకుండా గడపండి." },
  { title: "పెద్దలు", thought: "పెద్దల అనుభవం మనకు దారి చూపే దీపం.", practice: "ఒక పెద్దవారితో కూర్చుని వారి జీవితంలోని ఒక జ్ఞాపకం అడగండి." },
  { title: "ఓర్పు", thought: "ఓర్పు ఉన్నవాడికి సగం పని అయినట్టే.", practice: "ఈ రోజు కోపం వచ్చినప్పుడు పది అంకెలు లెక్కించి, తరువాతే మాట్లాడండి." },
  { title: "ఆహారం", thought: "తినే ముందు ఒక్క క్షణం కృతజ్ఞత, తిన్నది రుచిగా మారుస్తుంది.", practice: "ఒక భోజనాన్ని ఫోన్ లేకుండా, నెమ్మదిగా, ప్రతి ముద్దను గమనిస్తూ తినండి." },
  { title: "స్నేహం", thought: "మంచి స్నేహితుడు మనకు రెండో కుటుంబం.", practice: "చాలా కాలంగా మాట్లాడని ఒక స్నేహితుడికి ఫోన్ చేయండి." },
  { title: "వినయం", thought: "తెలుసుకోవలసింది ఎప్పుడూ ఉంటుంది.", practice: "ఈ రోజు ఒకరి నుండి కొత్త విషయం నేర్చుకోండి, 'నాకు తెలియదు' అనడానికి సంకోచించకండి." },
  { title: "సంకల్పం", thought: "చిన్న మంచి అలవాటు నిలిచినదే నిజమైన మార్పు.", practice: "ఒక చిన్న మంచి అలవాటును (నీళ్ళు తాగడం, నడక, ప్రార్థన) ఎంచుకుని రేపటి నుంచి కొనసాగించండి." },
  { title: "ఆశీస్సు", thought: "అందరికీ మంచి జరగాలని కోరడం మనసును తేలిక చేస్తుంది.", practice: "ఇంట్లో, ఊరిలో అందరి శ్రేయస్సును కోరుతూ ఒక నిమిషం ప్రార్థించండి." },
];

export type Progress = { start: string; done: number[] };

const DAY = 86_400_000;
const istDay = (ms: number) => Math.floor((ms + 5.5 * 3_600_000) / DAY);

/** Day 1 is the start day (India time). Clamped to 1..CHINTANA_DAYS+1; the extra value means "finished". */
export function dayNow(startIso: string, now: number = Date.now()): number {
  const s = Date.parse(startIso);
  if (!Number.isFinite(s) || s > now + DAY) return 1;
  return Math.min(CHINTANA_DAYS + 1, Math.max(1, istDay(now) - istDay(s) + 1));
}

export function readProgress(raw: string | null): Progress | null {
  try {
    const p = JSON.parse(raw ?? "null") as Progress | null;
    if (!p || typeof p.start !== "string" || !Number.isFinite(Date.parse(p.start))) return null;
    const done = Array.isArray(p.done)
      ? [...new Set(p.done.filter((n) => Number.isInteger(n) && n >= 1 && n <= CHINTANA_DAYS))]
      : [];
    return { start: p.start, done };
  } catch {
    return null;
  }
}

export const toggleDone = (p: Progress, day: number): Progress => ({
  ...p,
  done: p.done.includes(day) ? p.done.filter((d) => d !== day) : [...p.done, day].sort((a, b) => a - b),
});
