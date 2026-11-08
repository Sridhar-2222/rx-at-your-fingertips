// Diet plan through the person's own Meta AI app (owner, 8 Nov 2026). The app only builds a careful, fixed question
// from a few choices (condition, age group, food type, language) and opens the phone's Share list; nothing is sent
// by our servers and no name, record or contact goes into the question. General guidance only: conditions where
// amounts matter (kidney, dialysis, insulin, blood thinners, pregnancy) are marked "doctor check needed".

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Condition = {
  id: string;
  label: T;
  ask: string;
  doctorCheck?: boolean;
  words: string[];
};

export const CONDITIONS: Condition[] = [
  {
    id: "diabetes",
    label: p("Diabetes (sugar)", "షుగర్ (మధుమేహం)"),
    ask: "Type 2 diabetes",
    words: ["diabetes", "diabetic", "sugar", "షుగర్", "మధుమేహం", "डायबिटीज", "शुगर"],
  },
  {
    id: "diabetes-insulin",
    label: p("Diabetes on insulin", "ఇన్సులిన్ వాడే షుగర్"),
    ask: "diabetes treated with insulin",
    doctorCheck: true,
    words: ["insulin", "ఇన్సులిన్", "इंसुलिन"],
  },
  {
    id: "bp",
    label: p("High BP", "హై BP"),
    ask: "high blood pressure (hypertension)",
    words: ["bp", "blood pressure", "hypertension", "బీపీ", "రక్తపోటు", "ब्लड प्रेशर"],
  },
  {
    id: "heart",
    label: p("Heart disease / cholesterol", "గుండె జబ్బు / కొలెస్ట్రాల్"),
    ask: "heart disease with high cholesterol",
    words: ["heart", "cholesterol", "గుండె", "కొలెస్ట్రాల్", "दिल", "कोलेस्ट्रॉल"],
  },
  {
    id: "kidney",
    label: p("Kidney disease", "కిడ్నీ జబ్బు"),
    ask: "chronic kidney disease (not on dialysis)",
    doctorCheck: true,
    words: ["kidney", "ckd", "creatinine", "కిడ్నీ", "మూత్రపిండ", "किडनी"],
  },
  {
    id: "dialysis",
    label: p("On dialysis", "డయాలసిస్"),
    ask: "kidney failure on dialysis",
    doctorCheck: true,
    words: ["dialysis", "డయాలసిస్", "डायलिसिस"],
  },
  {
    id: "thyroid",
    label: p("Thyroid", "థైరాయిడ్"),
    ask: "hypothyroidism",
    words: ["thyroid", "థైరాయిడ్", "थायराइड"],
  },
  {
    id: "anaemia",
    label: p("Anaemia (low blood)", "రక్తహీనత"),
    ask: "iron-deficiency anaemia",
    words: [
      "anaemia",
      "anemia",
      "low blood",
      "haemoglobin",
      "hemoglobin",
      "రక్తహీనత",
      "రక్తం తక్కువ",
      "खून की कमी",
    ],
  },
  { id: "pcos", label: p("PCOS", "PCOS"), ask: "PCOS", words: ["pcos", "pcod"] },
  {
    id: "pregnancy",
    label: p("Pregnancy", "గర్భం"),
    ask: "a normal pregnancy",
    doctorCheck: true,
    words: ["pregnancy", "pregnant", "గర్భం", "గర్భిణీ", "गर्भ", "प्रेग्नेंसी"],
  },
  {
    id: "fever",
    label: p("Fever / typhoid recovery", "జ్వరం / టైఫాయిడ్"),
    ask: "recovery from fever or typhoid",
    words: ["fever", "typhoid", "dengue", "జ్వరం", "టైఫాయిడ్", "డెంగ్యూ", "बुखार", "टाइफाइड"],
  },
  {
    id: "jaundice",
    label: p("Jaundice / liver", "కామెర్లు / లివర్"),
    ask: "jaundice or fatty liver",
    words: ["jaundice", "liver", "hepatitis", "కామెర్లు", "లివర్", "पीलिया", "लिवर"],
  },
  {
    id: "acidity",
    label: p("Acidity / gastritis", "అసిడిటీ / గ్యాస్"),
    ask: "acidity and gastritis",
    words: ["acidity", "gastritis", "gas", "ulcer", "అసిడిటీ", "గ్యాస్", "एसिडिटी", "गैस"],
  },
  {
    id: "weight",
    label: p("Weight loss", "బరువు తగ్గడం"),
    ask: "safe weight loss for an overweight adult",
    words: ["weight loss", "obesity", "overweight", "బరువు", "वजन"],
  },
  {
    id: "blood-thinner",
    label: p("On blood thinners", "రక్తం పలుచబడే మందులు"),
    ask: "a person taking blood thinners (warfarin or similar)",
    doctorCheck: true,
    words: ["warfarin", "blood thinner", "acitrom", "రక్తం పలుచ"],
  },
];

export const AGE_GROUPS: { id: string; label: T; ask: string }[] = [
  { id: "child", label: p("Child (5–12)", "పిల్లలు (5–12)"), ask: "a child aged 5–12" },
  { id: "teen", label: p("Teen (13–18)", "టీనేజ్ (13–18)"), ask: "a teenager" },
  { id: "adult", label: p("Adult (19–59)", "పెద్దలు (19–59)"), ask: "an adult" },
  {
    id: "senior",
    label: p("Senior (60+)", "వృద్ధులు (60+)"),
    ask: "an older adult aged 60 or more",
  },
];
export const FOOD_TYPES: { id: string; label: T; ask: string }[] = [
  { id: "veg", label: p("Vegetarian", "శాకాహారం"), ask: "vegetarian" },
  { id: "egg", label: p("Veg + egg", "శాకాహారం + గుడ్డు"), ask: "vegetarian who eats eggs" },
  { id: "nonveg", label: p("Non-veg", "మాంసాహారం"), ask: "non-vegetarian" },
];

export type DietChoice = {
  condition: string;
  age: string;
  food: string;
  lang: "te" | "en";
  sex?: string | undefined;
  weightKg?: string | undefined;
  heightCm?: string | undefined;
};

/** The fixed question for Meta AI. Only the choices go in: never a name, phone, record or other personal detail. */
export function dietPrompt(c: DietChoice): string | null {
  const cond = CONDITIONS.find((x) => x.id === c.condition);
  const age = AGE_GROUPS.find((x) => x.id === c.age);
  const food = FOOD_TYPES.find((x) => x.id === c.food);
  if (!cond || !age || !food) return null;
  const language = c.lang === "te" ? "Telugu (simple words)" : "simple English";
  // Body details only when known (from the patient register): never a name, phone or record.
  const sex = c.sex === "female" ? " woman" : c.sex === "male" ? " man" : "";
  const h = Number(c.heightCm),
    w = Number(c.weightKg);
  const body = [
    w > 0 ? `weight ${w} kg` : "",
    h > 0 ? `height ${h} cm` : "",
    w > 0 && h > 0 ? `BMI ${Math.round((w / (h / 100) ** 2) * 10) / 10}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  return [
    `Make a precise 7-day South Indian (Telugu home food) ${food.ask} diet plan for ${age.ask}${sex} with ${cond.ask}${body ? ` (${body})` : ""}.`,
    "At the top, state the daily calorie and protein target you chose for this person.",
    "For each day, Day 1 to Day 7, list: Early morning, Breakfast, Mid-morning, Lunch, Evening snack, Dinner, Bedtime.",
    "Give every item an exact quantity in grams or ml AND a household measure, e.g. 2 idlis (about 120 g), 1 cup dal (150 ml), 1 medium roti (40 g).",
    "Use foods easily available in Telangana and Andhra Pradesh; do not repeat the same main dish on two days in a row.",
    "After the 7 days add: foods to avoid, water per day, a weekly grocery list with amounts, and 3 tips.",
    "General guidance only. Do not mention medicine doses. End with: Follow your doctor's advice; check with your doctor before changing your diet.",
    `Reply in ${language}.`,
  ].join("\n");
}

/** The condition named in spoken/typed text ("diet for sugar", "కిడ్నీ ఆహారం"), or null. */
export function conditionIn(text: string): string | null {
  const t = ` ${text.toLowerCase()} `;
  // More specific first (insulin before diabetes, dialysis before kidney).
  for (const id of ["diabetes-insulin", "dialysis", "blood-thinner"]) {
    const c = CONDITIONS.find((x) => x.id === id)!;
    if (c.words.some((w) => t.includes(w))) return id;
  }
  for (const c of CONDITIONS)
    if (
      c.words.some((w) => (/^[a-z ]+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(t) : t.includes(w)))
    )
      return c.id;
  return null;
}

const DIET_WORDS = [
  "diet",
  "food",
  "foods",
  "eat",
  "eating",
  "nutrition",
  "meal",
  "meals",
  "what to eat",
  "ఆహారం",
  "డైట్",
  "ఏమి తినాలి",
  "ఏం తినాలి",
  "తిండి",
  "आहार",
  "खाना",
  "क्या खाएं",
  "डाइट",
];
/** "diet for diabetes", "షుగర్ ఉన్నవారికి ఆహారం" → a diet question. */
export function isDietQuestion(text: string): boolean {
  const t = ` ${text.toLowerCase()} `;
  return DIET_WORDS.some((w) =>
    /^[a-z ]+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(t) : t.includes(w),
  );
}

export const dietUi = {
  title: p("Diet plan", "ఆహార ప్రణాళిక"),
  intro: p(
    "Choose a few things and send the question to your Meta AI app. It writes a 7-day plan with local food and exact quantities.",
    "కొన్ని ఎంచుకుని ప్రశ్నను మీ Meta AI యాప్‌కి పంపండి. అది స్థానిక ఆహారంతో, ఖచ్చితమైన పరిమాణాలతో 7 రోజుల ప్లాన్ రాస్తుంది.",
  ),
  condition: p("Health condition", "ఆరోగ్య సమస్య"),
  age: p("Age group", "వయస్సు"),
  food: p("Food habit", "ఆహార అలవాటు"),
  fromRecord: p("From the patient record:", "పేషెంట్ రికార్డు నుండి:"),
  language: p("Answer language", "జవాబు భాష"),
  send: p("Send to Meta AI", "Meta AI కి పంపండి"),
  copy: p("Copy question", "ప్రశ్న కాపీ చేయండి"),
  see: p("See the question", "ప్రశ్న చూడండి"),
  copied: p(
    "Question copied. Open the Meta AI app and paste it.",
    "ప్రశ్న కాపీ అయింది. Meta AI యాప్ తెరిచి పేస్ట్ చేయండి.",
  ),
  noShare: p(
    "This phone cannot share from here. The question is copied: open the Meta AI app and paste it.",
    "ఈ ఫోన్ ఇక్కడి నుండి పంపలేదు. ప్రశ్న కాపీ అయింది: Meta AI యాప్ తెరిచి పేస్ట్ చేయండి.",
  ),
  pick: p(
    "Choose the condition, age group and food habit.",
    "సమస్య, వయస్సు, ఆహార అలవాటు ఎంచుకోండి.",
  ),
  doctorCheck: p(
    "Doctor check needed: for this condition the right amounts depend on your tests and medicines. Show the plan to your doctor before following it.",
    "డాక్టర్ నిర్ధారణ అవసరం: ఈ సమస్యలో సరైన మోతాదులు మీ పరీక్షలు, మందులపై ఆధారపడతాయి. పాటించే ముందు ప్లాన్‌ను డాక్టర్‌కు చూపించండి.",
  ),
  general: p(
    "General guidance, not a prescription. Follow your doctor's advice.",
    "ఇది సాధారణ సూచన మాత్రమే, ప్రిస్క్రిప్షన్ కాదు. మీ డాక్టర్ సలహా పాటించండి.",
  ),
  privacy: p(
    "Only the condition, age group and food habit go to Meta AI, from your own Meta AI app. No name or record is sent.",
    "సమస్య, వయస్సు, ఆహార అలవాటు మాత్రమే మీ స్వంత Meta AI యాప్ నుండి Metaకు వెళ్తాయి. పేరు లేదా రికార్డు పంపబడదు.",
  ),
  answerLabel: p(
    "Meta AI's answer (paste here to send it on)",
    "Meta AI జవాబు (ముందుకు పంపడానికి ఇక్కడ పేస్ట్ చేయండి)",
  ),
  sendToPatient: p("Send to patient (WhatsApp)", "పేషెంట్‌కి పంపండి (WhatsApp)"),
  chartHeader: p("Diet chart", "ఆహార చార్ట్"),
  from: p("From", "నుండి"),
  doctorTip: p(
    "Doctors: choose for the patient during the consultation, check Meta AI's plan, correct it, then share it with the patient.",
    "డాక్టర్లు: సంప్రదింపులో పేషెంట్ కోసం ఎంచుకుని, Meta AI ప్లాన్‌ను చూసి, సరిచేసి, పేషెంట్‌కి పంపండి.",
  ),
};

/** Name of the hospital or doctor that sends a chart (from the register link); plain text, short. */
export function senderName(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v
    .replace(/[<>\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return t || undefined;
}
