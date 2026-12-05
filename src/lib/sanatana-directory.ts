// Sanatana AI temple directory, phase 1: the 12 Jyotirlingas and the 18 Ashtadasha Shakti Peethas (Adi Shankara's list).
// Built from public pages only, one source link + date per record. Anything not confirmed is left blank (""), nothing is guessed.
// Body-part assignments of the Shakti Peethas differ between sources, so they are deliberately NOT stored.
// Timings, rates and booking belong to each temple's own office and are not stored here.
export type DirGroup = "jyotirlinga" | "shaktipeeth";

export type DirEntry = {
  id: string;
  group: DirGroup;
  no: number; // position in the traditional list
  name: string;
  deity: string;
  place: string;
  state: string; // "" when sources disagree or it is outside India
  kshetraId?: string | undefined; // same temple as an entry in KSHETRAS: shown once, tagged, never duplicated
  note: string; // disputes, access remarks; "" when none
  source: string;
  checked: string;
};

export const GROUP_LABEL: Record<DirGroup, string> = {
  jyotirlinga: "జ్యోతిర్లింగం",
  shaktipeeth: "అష్టాదశ శక్తి పీఠం",
};

const J = "https://en.wikipedia.org/wiki/Jyotirlinga";
const S = "https://en.wikipedia.org/wiki/Shakti_Peetha";
const D = "2026-12-05";

type Seed = [string, number, string, string, string, string, string?, string?];
const j = (r: Seed): DirEntry => ({
  id: `jl-${r[0]}`,
  group: "jyotirlinga",
  no: r[1],
  name: r[2],
  deity: r[3],
  place: r[4],
  state: r[5],
  kshetraId: r[6] || undefined,
  note: r[7] ?? "",
  source: J,
  checked: D,
});
const s = (r: Seed): DirEntry => ({
  id: `sp-${r[0]}`,
  group: "shaktipeeth",
  no: r[1],
  name: r[2],
  deity: r[3],
  place: r[4],
  state: r[5],
  kshetraId: r[6] || undefined,
  note: r[7] ?? "",
  source: S,
  checked: D,
});

export const JYOTIRLINGAS: DirEntry[] = (
  [
    ["somnath", 1, "సోమనాథ్", "శ్రీ సోమనాథుడు", "ప్రభాస్ పాటన్ (వేరావల్)", "గుజరాత్", "somnath"],
    [
      "mallikarjuna",
      2,
      "మల్లికార్జున స్వామి",
      "శ్రీ మల్లికార్జునుడు",
      "శ్రీశైలం",
      "ఆంధ్ర ప్రదేశ్",
      "srisailam",
    ],
    [
      "mahakaleshwar",
      3,
      "మహాకాళేశ్వర్",
      "శ్రీ మహాకాళేశ్వరుడు",
      "ఉజ్జయిని",
      "మధ్య ప్రదేశ్",
      "ujjain",
    ],
    [
      "omkareshwar",
      4,
      "ఓంకారేశ్వర్",
      "శ్రీ ఓంకారేశ్వరుడు",
      "మాంధాత (ఖండ్వా జిల్లా)",
      "మధ్య ప్రదేశ్",
    ],
    [
      "baidyanath",
      5,
      "వైద్యనాథ్",
      "శ్రీ వైద్యనాథుడు",
      "దేవఘర్",
      "జార్ఖండ్",
      "",
      "కొందరు పరళి (మహారాష్ట్ర) అని కూడా చెబుతారు",
    ],
    ["bhimashankar", 6, "భీమశంకర్", "శ్రీ భీమశంకరుడు", "పుణే జిల్లా", "మహారాష్ట్ర"],
    [
      "ramanathaswamy",
      7,
      "రామనాథస్వామి",
      "శ్రీ రామనాథస్వామి",
      "రామేశ్వరం",
      "తమిళనాడు",
      "rameswaram",
    ],
    [
      "nageshwar",
      8,
      "నాగేశ్వర్",
      "శ్రీ నాగేశ్వరుడు",
      "ద్వారక పరిసరం",
      "గుజరాత్",
      "",
      "ఈ క్షేత్రంపై భిన్నాభిప్రాయం: ఔంధ (మహారాష్ట్ర), జాగేశ్వర్ (ఉత్తరాఖండ్) కూడా చెబుతారు",
    ],
    ["kashi", 9, "కాశీ విశ్వనాథ్", "శ్రీ విశ్వనాథుడు", "వారణాసి", "ఉత్తర ప్రదేశ్", "kashi"],
    ["trimbakeshwar", 10, "త్రయంబకేశ్వర్", "శ్రీ త్రయంబకేశ్వరుడు", "నాశిక్ జిల్లా", "మహారాష్ట్ర"],
    ["kedarnath", 11, "కేదారనాథ్", "శ్రీ కేదారేశ్వరుడు", "కేదార్‌నాథ్", "ఉత్తరాఖండ్", "kedarnath"],
    [
      "grishneshwar",
      12,
      "ఘృష్ణేశ్వర్",
      "శ్రీ ఘృష్ణేశ్వరుడు",
      "ఛత్రపతి సంభాజీనగర్ (ఔరంగాబాద్) సమీపం",
      "మహారాష్ట్ర",
    ],
  ] as Seed[]
).map(j);

export const SHAKTI_PEETHS: DirEntry[] = (
  [
    [
      "shankari",
      1,
      "శాంకరీ దేవి",
      "శాంకరీ దేవి",
      "లంక (త్రికోణమలై అని ప్రతీతి)",
      "",
      "",
      "శ్రీలంకలో ఉంది; ఖచ్చితమైన స్థలంపై భిన్నాభిప్రాయం",
    ],
    ["kamakshi", 2, "కామాక్షి ఆలయం", "కామాక్షి దేవి", "కాంచీపురం", "తమిళనాడు"],
    [
      "shrinkhala",
      3,
      "శృంఖలా దేవి",
      "శృంఖలా దేవి",
      "పాండువా",
      "",
      "",
      "రాష్ట్రంపై భిన్నాభిప్రాయం (పశ్చిమ బెంగాల్ అని కొన్ని మూలాలు, గుజరాత్ అని కొన్ని)",
    ],
    ["chamundeshwari", 4, "చాముండేశ్వరి ఆలయం", "చాముండేశ్వరి దేవి", "మైసూరు", "కర్ణాటక"],
    ["jogulamba", 5, "జోగులాంబ ఆలయం", "జోగులాంబ దేవి", "అలంపూర్", "తెలంగాణ"],
    ["bhramaramba", 6, "భ్రమరాంబ ఆలయం", "భ్రమరాంబా దేవి", "శ్రీశైలం", "ఆంధ్ర ప్రదేశ్"],
    ["mahalakshmi", 7, "మహాలక్ష్మి ఆలయం", "మహాలక్ష్మి దేవి", "కొల్హాపూర్", "మహారాష్ట్ర"],
    [
      "renuka",
      8,
      "ఏకవీర / రేణుకా దేవి",
      "ఏకవీర (రేణుకా) దేవి",
      "మాహుర్",
      "మహారాష్ట్ర",
      "",
      "మూలాలను బట్టి దేవి పేరు వేరుగా చెబుతారు",
    ],
    ["mahakali", 9, "మహాకాళి ఆలయం", "ఉజ్జయిని మహాకాళి", "ఉజ్జయిని", "మధ్య ప్రదేశ్"],
    ["puruhutika", 10, "పురూహూతిక ఆలయం", "పురూహూతికా దేవి", "పిఠాపురం", "ఆంధ్ర ప్రదేశ్"],
    ["biraja", 11, "బిరజా ఆలయం", "బిరజా (గిరిజా) దేవి", "జాజ్‌పూర్", "ఒడిశా"],
    ["manikyamba", 12, "మాణిక్యాంబ ఆలయం", "మాణిక్యాంబ దేవి", "ద్రాక్షారామం", "ఆంధ్ర ప్రదేశ్"],
    ["kamakhya", 13, "కామాఖ్య ఆలయం", "కామాఖ్య దేవి", "గౌహతి", "అస్సాం"],
    [
      "madhaveshwari",
      14,
      "మాధవేశ్వరి ఆలయం",
      "మాధవేశ్వరి (అలోపి) దేవి",
      "ప్రయాగరాజ్",
      "ఉత్తర ప్రదేశ్",
    ],
    [
      "jwala",
      15,
      "జ్వాలాముఖి ఆలయం",
      "జ్వాలాముఖి దేవి",
      "జ్వాలాముఖి",
      "హిమాచల్ ప్రదేశ్",
      "",
      "కొన్ని మూలాల్లో దేవి పేరు వేరుగా ఉంది",
    ],
    ["mangala", 16, "సర్వమంగళ ఆలయం", "సర్వమంగళ (మంగళగౌరి) దేవి", "గయ", "బిహార్"],
    ["vishalakshi", 17, "విశాలాక్షి ఆలయం", "విశాలాక్షి దేవి", "వారణాసి", "ఉత్తర ప్రదేశ్"],
    [
      "sharada",
      18,
      "శారదా పీఠం",
      "శారదా దేవి",
      "శారదా (కశ్మీర్)",
      "",
      "",
      "నియంత్రణ రేఖ అవతల ఉంది; ప్రస్తుతం శిథిలాలు, దర్శనం సాధ్యం కాదు",
    ],
  ] as Seed[]
).map(s);

export const DIRECTORY: DirEntry[] = [...JYOTIRLINGAS, ...SHAKTI_PEETHS];

/** Directory tags of an existing kshetra (e.g. Kashi -> జ్యోతిర్లింగం). */
export function tagsOf(kshetraId: string): DirEntry[] {
  return DIRECTORY.filter((d) => d.kshetraId === kshetraId);
}
