// Sanatana AI: nationwide centres of pilgrimage, kept by the central team (not by any one temple's Pujari).
// Local temples furnish their own details through Pujari Control; this list is the second space the owner asked for
// (3 Dec 2026). Only widely known basics are listed here (place, state, main deity, what the place is known for);
// timings, rates and booking details belong to each temple's own office, so none are shown.
export type Kshetra = {
  id: string;
  name: string;
  place: string;
  state: string;
  deity: string;
  known: string;
};

export const KSHETRAS: Kshetra[] = [
  {
    id: "kashi",
    name: "కాశీ విశ్వనాథ ఆలయం",
    place: "వారణాసి",
    state: "ఉత్తర ప్రదేశ్",
    deity: "శ్రీ విశ్వనాథుడు (శివుడు)",
    known: "ద్వాదశ జ్యోతిర్లింగాల్లో ఒకటి; గంగా తీరం",
  },
  {
    id: "tirumala",
    name: "తిరుమల శ్రీ వేంకటేశ్వర ఆలయం",
    place: "తిరుపతి",
    state: "ఆంధ్ర ప్రదేశ్",
    deity: "శ్రీ వేంకటేశ్వరుడు",
    known: "ప్రపంచంలో ఎక్కువ మంది దర్శించే క్షేత్రాల్లో ఒకటి",
  },
  {
    id: "srisailam",
    name: "శ్రీశైలం",
    place: "శ్రీశైలం",
    state: "ఆంధ్ర ప్రదేశ్",
    deity: "శ్రీ మల్లికార్జునుడు, భ్రమరాంబ",
    known: "జ్యోతిర్లింగం మరియు శక్తిపీఠం ఒకే క్షేత్రంలో",
  },
  {
    id: "puri",
    name: "పూరీ జగన్నాథ ఆలయం",
    place: "పూరీ",
    state: "ఒడిశా",
    deity: "శ్రీ జగన్నాథుడు",
    known: "చార్ ధామ్ క్షేత్రాల్లో ఒకటి; రథయాత్ర",
  },
  {
    id: "rameswaram",
    name: "రామేశ్వరం",
    place: "రామేశ్వరం",
    state: "తమిళనాడు",
    deity: "శ్రీ రామనాథస్వామి",
    known: "జ్యోతిర్లింగం; చార్ ధామ్ క్షేత్రాల్లో ఒకటి",
  },
  {
    id: "kedarnath",
    name: "కేదార్‌నాథ్",
    place: "రుద్రప్రయాగ జిల్లా",
    state: "ఉత్తరాఖండ్",
    deity: "శ్రీ కేదారేశ్వరుడు",
    known: "జ్యోతిర్లింగం; హిమాలయాల్లో, ఏడాదిలో కొన్ని నెలలే తెరిచి ఉంటుంది",
  },
  {
    id: "dwaraka",
    name: "ద్వారకాధీశ ఆలయం",
    place: "ద్వారక",
    state: "గుజరాత్",
    deity: "శ్రీకృష్ణుడు",
    known: "చార్ ధామ్ క్షేత్రాల్లో ఒకటి",
  },
  {
    id: "somnath",
    name: "సోమనాథ ఆలయం",
    place: "ప్రభాస్ పాటన్",
    state: "గుజరాత్",
    deity: "శ్రీ సోమనాథుడు (శివుడు)",
    known: "ద్వాదశ జ్యోతిర్లింగాల్లో మొదటిదిగా చెబుతారు",
  },
  {
    id: "ujjain",
    name: "మహాకాళేశ్వర ఆలయం",
    place: "ఉజ్జయిని",
    state: "మధ్య ప్రదేశ్",
    deity: "శ్రీ మహాకాళేశ్వరుడు",
    known: "జ్యోతిర్లింగం; భస్మ ఆరతి",
  },
  {
    id: "madurai",
    name: "మధుర మీనాక్షి ఆలయం",
    place: "మధురై",
    state: "తమిళనాడు",
    deity: "శ్రీ మీనాక్షి, సుందరేశ్వరుడు",
    known: "ఎత్తైన గోపురాలు, ద్రావిడ శిల్పకళ",
  },
];

/** Search the pilgrimage-centre list by name, place, state, deity or what it is known for (Telugu or Latin letters, any case). Empty search = everything. */
export function filterKshetras<T extends Pick<Kshetra, "name" | "place" | "state" | "deity" | "known">>(rows: T[], q: string): T[] {
  const words = q.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return rows;
  return rows.filter((r) => {
    const hay = `${r.name} ${r.place} ${r.state} ${r.deity} ${r.known}`.toLocaleLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
