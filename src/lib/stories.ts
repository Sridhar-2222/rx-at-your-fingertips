// Bedtime stories for grandparents to read or play aloud to grandchildren (owner, 2 Dec 2026). Original short stories
// written for this page (no copied text), Telugu line + English line each, read aloud by the phone's own voice.
// Nothing is saved or sent; no sign-in. Tests: stories.test.ts.
export type Line = { te: string; en: string };
export type Story = { id: string; te: string; en: string; icon: string; lines: Line[] };

export const STORIES: Story[] = [
  { id: "ant", te: "చిన్న చీమ", en: "The little ant", icon: "🐜", lines: [
    { te: "ఒక చిన్న చీమ ఉండేది.", en: "There was a little ant." },
    { te: "దానికి ఒక పెద్ద గింజ దొరికింది.", en: "She found a very big grain." },
    { te: "గింజ చాలా బరువుగా ఉంది.", en: "The grain was very heavy." },
    { te: "చీమ ఆగలేదు. కొంచెం కొంచెం లాగింది.", en: "The ant did not stop. She pulled a little at a time." },
    { te: "చీకటి పడింది. అయినా లాగుతూనే ఉంది.", en: "Night came. Still she kept pulling." },
    { te: "చివరికి గింజ ఇంటికి చేరింది.", en: "At last the grain reached home." },
    { te: "చిన్నవాళ్లైనా ఆగకుండా ప్రయత్నిస్తే గెలుస్తారు.", en: "Even the small win if they keep trying." },
  ] },
  { id: "moon", te: "నిద్ర రాని చంద్రుడు", en: "The moon who could not sleep", icon: "🌙", lines: [
    { te: "ఒక రాత్రి చంద్రుడికి నిద్ర రాలేదు.", en: "One night the moon could not sleep." },
    { te: "చుక్కలు అడిగాయి, ఎందుకు మేల్కొన్నావు?", en: "The stars asked, why are you awake?" },
    { te: "నేను ఊరు మొత్తాన్ని చూస్తున్నాను అన్నాడు చంద్రుడు.", en: "I am watching over the whole village, said the moon." },
    { te: "అందరూ హాయిగా నిద్రపోతున్నారు.", en: "Everyone was sleeping peacefully." },
    { te: "అది చూసి చంద్రుడికి సంతోషం కలిగింది.", en: "Seeing that made the moon happy." },
    { te: "మెల్లగా అతనికీ కళ్లు మూతబడ్డాయి.", en: "Slowly his eyes closed too." },
    { te: "శుభ రాత్రి చంద్రుడా, శుభ రాత్రి పిల్లలూ.", en: "Good night moon, good night children." },
  ] },
  { id: "seed", te: "చిన్న విత్తనం", en: "The little seed", icon: "🌱", lines: [
    { te: "ఒక తోటమాలి ఒక విత్తనం నాటాడు.", en: "A gardener planted a seed." },
    { te: "ప్రతి రోజూ నీళ్లు పోశాడు.", en: "Every day he gave it water." },
    { te: "మొదటి రోజు ఏమీ కనిపించలేదు.", en: "On the first day nothing showed." },
    { te: "పదో రోజు కూడా ఏమీ లేదు.", en: "On the tenth day, still nothing." },
    { te: "అయినా అతను నమ్మకం వదల్లేదు.", en: "But he did not lose faith." },
    { te: "ఒక ఉదయం చిన్న ఆకుపచ్చ మొక్క కనిపించింది.", en: "One morning a tiny green shoot appeared." },
    { te: "ఓపిక ఉంటే మంచి జరుగుతుంది.", en: "With patience, good things come." },
  ] },
  { id: "share", te: "కాకి, కుందేలు", en: "The crow and the rabbit", icon: "🐇", lines: [
    { te: "ఒక కాకికి ఒక రొట్టె ముక్క దొరికింది.", en: "A crow found a piece of bread." },
    { te: "పక్కనే ఆకలితో ఉన్న కుందేలు ఉంది.", en: "Nearby was a hungry rabbit." },
    { te: "కాకి ఆలోచించింది.", en: "The crow thought for a moment." },
    { te: "రొట్టెను సగం చేసి కుందేలుకు ఇచ్చింది.", en: "She broke the bread in half and gave one half to the rabbit." },
    { te: "ఇద్దరూ కలిసి తిన్నారు.", en: "They ate together." },
    { te: "ఆ రోజు నుంచి వాళ్లు మంచి స్నేహితులయ్యారు.", en: "From that day they were good friends." },
    { te: "పంచుకుంటే సంతోషం రెట్టింపు అవుతుంది.", en: "Shared, happiness doubles." },
  ] },
];

export const storyOf = (id: string) => STORIES.find((s) => s.id === id) ?? null;
/** The text to speak: the Telugu lines (or the English lines), one sentence per pause. */
export const speakText = (s: Story, lang: "te" | "en") => s.lines.map((l) => l[lang]).join(" ");
