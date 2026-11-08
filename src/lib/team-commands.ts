// Team commands (owner, 8 Nov 2026): each hospital, clinic, chemist or distributor saves its own named instructions
// for the Meta AI app. Staff tap or say the name ("7-day diet plan", "check products"), add details or photos, and
// the app opens the phone's Share list with the instruction. Our servers send nothing to any AI.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type AnswerLang = "te" | "en" | "hi" | "te+en";
export type TeamCommand = {
  id: string;
  name: string;
  instruction: string;
  needs_photos: boolean;
  answer_lang: AnswerLang | null;
};
export type Starter = Omit<TeamCommand, "id">;

const LANG_LINE: Record<AnswerLang, string> = {
  te: "Reply in Telugu (simple words).",
  en: "Reply in simple English.",
  hi: "Reply in simple Hindi.",
  "te+en": "Reply in Telugu and English: give each point in both languages.",
};
export const LANG_LABEL: Record<AnswerLang, T> = {
  te: p("Telugu", "తెలుగు"),
  en: p("English", "English"),
  hi: p("Hindi", "हिंदी"),
  "te+en": p("Telugu + English", "తెలుగు + English"),
};

/** Ready-made commands per role; the owner adds them with one tap and can change the words. */
export const STARTERS: Record<string, Starter[]> = {
  hospital: [
    {
      name: "7-day diet plan",
      needs_photos: false,
      answer_lang: "te+en",
      instruction:
        "Make a precise 7-day South Indian (Telugu home food) diet plan for the patient described in the details. At the top state the daily calorie and protein target. For each day list Early morning, Breakfast, Mid-morning, Lunch, Evening snack, Dinner, Bedtime, with exact grams/ml and a household measure for every item. Then foods to avoid, water per day, a weekly grocery list, 3 tips. General guidance only; no medicine doses; end with: Follow your doctor's advice.",
    },
    {
      name: "Discharge advice",
      needs_photos: false,
      answer_lang: "te+en",
      instruction:
        "Write simple discharge advice for the patient described in the details: diet, activity, warning signs to return to hospital, and follow-up. Short numbered points. No medicine doses.",
    },
  ],
  clinic: [
    {
      name: "7-day diet plan",
      needs_photos: false,
      answer_lang: "te+en",
      instruction:
        "Make a precise 7-day South Indian (Telugu home food) diet plan for the patient described in the details. At the top state the daily calorie and protein target. For each day list Early morning, Breakfast, Mid-morning, Lunch, Evening snack, Dinner, Bedtime, with exact grams/ml and a household measure for every item. Then foods to avoid, water per day, a weekly grocery list, 3 tips. General guidance only; no medicine doses; end with: Follow your doctor's advice.",
    },
  ],
  chemist: [
    {
      name: "Check product details",
      needs_photos: true,
      answer_lang: "te+en",
      instruction:
        "For each product photo (up to 10), give a numbered entry with: brand name, generic (salt) name and strength, pack size, batch number, expiry date, MRP, manufacturer, main use, and 2 common side effects. If something is not readable, write 'not clear' instead of guessing.",
    },
    {
      name: "Explain to patient",
      needs_photos: true,
      answer_lang: "te",
      instruction:
        "Explain each medicine in the photos to a patient in very simple words: what it is for, when to take it (before/after food), and one common caution. Do not change any dose written by the doctor.",
    },
  ],
  distributor: [
    {
      name: "Read order list",
      needs_photos: true,
      answer_lang: "en",
      instruction:
        "Read the order list in the photos and write it as a numbered list: product name, strength, pack, quantity. Mark anything not readable as 'not clear'.",
    },
  ],
};

/** The final message for Meta AI: the team's instruction, the details said or typed now, and the answer language. */
export function commandText(
  cmd: Pick<TeamCommand, "instruction" | "answer_lang">,
  details = "",
): string {
  const d = details.trim();
  return [
    cmd.instruction.trim(),
    d ? `Details: ${d}` : "",
    cmd.answer_lang ? LANG_LINE[cmd.answer_lang] : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[.,!?;:"'()\-–]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const FILLER = new Set([
  "the",
  "a",
  "an",
  "please",
  "plan",
  "for",
  "of",
  "all",
  "and",
  "check",
  "details",
]);
/** The saved command named in what was said, and the rest as details ("7 day diet plan for diabetes 55 male"). */
export function matchCommand(
  text: string,
  cmds: TeamCommand[],
): { cmd: TeamCommand; details: string } | null {
  const said = norm(text);
  const words = new Set(said.split(" "));
  let best: TeamCommand | null = null,
    bestLen = 0;
  for (const c of cmds) {
    const name = norm(c.name);
    const key = name.split(" ").filter((w) => w && !FILLER.has(w));
    const ok =
      said.includes(name) || (key.length > 0 && key.every((w) => words.has(w) || said.includes(w)));
    if (ok && name.length > bestLen) {
      best = c;
      bestLen = name.length;
    }
  }
  if (!best) return null;
  const name = norm(best.name);
  const rest = said.includes(name)
    ? said.replace(name, " ").replace(/\s+/g, " ").trim()
    : stripName(said, best.name);
  return { cmd: best, details: rest.replace(/^(please|pls|kindly|దయచేసి)\s+/i, "").trim() };
}
function stripName(said: string, name: string): string {
  let out = ` ${said} `;
  for (const w of norm(name).split(" "))
    if (w) out = out.replace(new RegExp(`\\s${w}(?=\\s)`), " ");
  return out.replace(/\s+/g, " ").trim();
}

export const tcUi = {
  title: p("Team commands", "బృంద ఆదేశాలు"),
  intro: p(
    "Your own instructions for the Meta AI app. Say or tap the name, add details or photos, and send.",
    "Meta AI యాప్ కోసం మీ స్వంత సూచనలు. పేరు చెప్పండి లేదా నొక్కండి, వివరాలు లేదా ఫోటోలు చేర్చి, పంపండి.",
  ),
  none: p("No commands yet.", "ఇంకా ఆదేశాలు లేవు."),
  ownerOnly: p(
    "Only the owner or an admin can add or change commands.",
    "యజమాని లేదా అడ్మిన్ మాత్రమే ఆదేశాలు చేర్చగలరు లేదా మార్చగలరు.",
  ),
  suggested: p("Suggested for you (tap to add)", "మీ కోసం సూచనలు (చేర్చడానికి నొక్కండి)"),
  name: p("Command name (what staff will say)", "ఆదేశం పేరు (సిబ్బంది చెప్పేది)"),
  instruction: p("What Meta AI should do", "Meta AI ఏమి చేయాలి"),
  photos: p("Needs photos (up to 10)", "ఫోటోలు అవసరం (10 వరకు)"),
  language: p("Answer language", "జవాబు భాష"),
  save: p("Save command", "ఆదేశం సేవ్ చేయండి"),
  add: p("New command", "కొత్త ఆదేశం"),
  edit: p("Edit", "మార్చండి"),
  remove: p("Delete", "తొలగించండి"),
  removeAsk: p(
    "Delete this command for the whole team?",
    "ఈ ఆదేశాన్ని మొత్తం బృందానికి తొలగించాలా?",
  ),
  run: p("Use", "వాడండి"),
  details: p(
    "Details for this time (optional): patient, products, anything",
    "ఈసారి వివరాలు (ఐచ్ఛికం): పేషెంట్, ఉత్పత్తులు, ఏదైనా",
  ),
  speakDetails: p("Speak details", "వివరాలు చెప్పండి"),
  addPhotos: p("Add the photos (up to 10)", "ఫోటోలు చేర్చండి (10 వరకు)"),
  photosAdded: p("photos added", "ఫోటోలు చేర్చబడ్డాయి"),
  tooMany: p("Only the first 10 photos are sent.", "మొదటి 10 ఫోటోలు మాత్రమే పంపబడతాయి."),
  send: p("Send to Meta AI", "Meta AI కి పంపండి"),
  sent: p("Opened the Share list: choose Meta AI.", "షేర్ జాబితా తెరిచింది: Meta AI ఎంచుకోండి."),
  copied: p(
    "This phone cannot share from here. The text is copied: open Meta AI, paste it and attach the photos.",
    "ఈ ఫోన్ ఇక్కడి నుండి పంపలేదు. టెక్స్ట్ కాపీ అయింది: Meta AI తెరిచి, పేస్ట్ చేసి, ఫోటోలు జత చేయండి.",
  ),
  preview: p("See the message", "సందేశం చూడండి"),
  needPhotos: p("Add at least one photo for this command.", "ఈ ఆదేశానికి కనీసం ఒక ఫోటో చేర్చండి."),
  failed: p(
    "Could not save. Check the internet and try again.",
    "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  duplicate: p("A command with this name already exists.", "ఈ పేరుతో ఆదేశం ఇప్పటికే ఉంది."),
  privacy: p(
    "The message and photos go from this phone to the Meta AI app you choose. Do not add patient names or phone numbers.",
    "సందేశం, ఫోటోలు ఈ ఫోన్ నుండి మీరు ఎంచుకున్న Meta AI యాప్‌కి వెళ్తాయి. పేషెంట్ పేర్లు, ఫోన్ నంబర్లు చేర్చవద్దు.",
  ),
};
