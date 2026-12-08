// Children's real-world creative playground (owner job card, 2 Dec 2026): choose an activity → do it in real life →
// capture or paint it → explain it → share with family. Everything stays on THIS phone (phone-papers shelf + one small
// notebook in localStorage): no sign-in, no server, no public profile, nothing sent anywhere except by a grown-up
// from the phone's own Share list. Outdoor activities, camera, experiments and the stage need a grown-up (a small sum
// only an adult would do quickly). No points, rewards or timers: one mission a day, then go and do it.
import type { Two } from "./kids-corner";

const p = (en: string, te: string): Two => ({ en, te });

export const KIDS_CREATIONS = "kids:creations";
export const GALLERY_KEY = "rxf-kids-gallery";
export const CHALLENGES_KEY = "rxf-kids-challenges";

export type Sup = "outdoor" | "camera" | "experiment" | "live";
export type Capture = "photo" | "video" | "paint";
export type ActivityId = "paint" | "reporter" | "gardener" | "detective" | "scientist" | "architect" | "organiser" | "stage";
export type Mission = { id: string; text: Two; sup?: Sup; capture: Capture[] };
export type Activity = { id: ActivityId; icon: string; name: Two; color: string; missions: Mission[] };

export const ACTIVITIES: Activity[] = [
  { id: "paint", icon: "🎨", name: p("Painting", "బొమ్మలు గీయడం"), color: "#7c3aed", missions: [
    { id: "pnt-1", text: p("Paint your favourite animal. Give it a name.", "నీకు ఇష్టమైన జంతువును గీయి. దానికి ఒక పేరు పెట్టు."), capture: ["paint"] },
    { id: "pnt-2", text: p("Paint your home and the people in it.", "నీ ఇల్లు, అందులో ఉన్నవాళ్లను గీయి."), capture: ["paint"] },
    { id: "pnt-3", text: p("Paint a rainbow using every colour you like.", "ఇష్టమైన రంగులతో ఇంద్రధనస్సు గీయి."), capture: ["paint"] },
  ] },
  { id: "reporter", icon: "🎤", name: p("Little Reporter", "చిన్న రిపోర్టర్"), color: "#2563ff", missions: [
    { id: "rep-1", sup: "camera", text: p("Ask someone at home: what is your favourite song? Record the answer.", "ఇంట్లో ఒకరిని అడుగు: మీకు ఇష్టమైన పాట ఏది? జవాబు రికార్డ్ చెయ్యి."), capture: ["video", "photo"] },
    { id: "rep-2", sup: "outdoor", text: p("Report on your street with a grown-up: tell us 3 things you see today.", "పెద్దవాళ్లతో వీధిలో రిపోర్ట్ చెయ్యి: ఈ రోజు కనిపించిన 3 విషయాలు చెప్పు."), capture: ["video", "photo"] },
    { id: "rep-3", sup: "camera", text: p("Report from the kitchen: what is cooking and how does it smell?", "వంటింటి నుంచి రిపోర్ట్: ఏం వండుతున్నారు, వాసన ఎలా ఉంది?"), capture: ["video", "photo"] },
  ] },
  { id: "gardener", icon: "🌱", name: p("Little Gardener", "చిన్న తోటమాలి"), color: "#10b981", missions: [
    { id: "gar-1", text: p("Look at your plant today. Take a photo or paint it. Is it taller than last time?", "ఈ రోజు నీ మొక్కను చూడు. ఫోటో తీయి లేదా గీయి. క్రితంసారి కంటే పెద్దదైందా?"), capture: ["photo", "paint"] },
    { id: "gar-2", text: p("Plant one seed in a cup of soil. Photograph the cup, and look again every morning.", "ఒక కప్పు మట్టిలో ఒక విత్తనం నాటు. కప్పు ఫోటో తీయి, రోజూ పొద్దున చూడు."), capture: ["photo", "paint"] },
    { id: "gar-3", text: p("Water the plants. Count the flowers and leaves. Tell us the numbers.", "మొక్కలకు నీళ్లు పొయ్యి. పూలు, ఆకులు లెక్కపెట్టు. సంఖ్యలు చెప్పు."), capture: ["photo", "paint"] },
  ] },
  { id: "detective", icon: "🔍", name: p("Nature Detective", "ప్రకృతి డిటెక్టివ్"), color: "#0d9488", missions: [
    { id: "det-1", sup: "outdoor", text: p("With a grown-up, find 3 birds or insects. Look closely. Photograph or paint one.", "పెద్దవాళ్లతో 3 పక్షులు లేదా పురుగులను వెతుకు. దగ్గరగా చూడు. ఒకదాని ఫోటో తీయి లేదా గీయి."), capture: ["photo", "paint"] },
    { id: "det-2", sup: "outdoor", text: p("Find 3 leaves of different shapes. Which tree is each from?", "వేర్వేరు ఆకారాల 3 ఆకులు వెతుకు. ఏ చెట్టు ఆకులో చెప్పు."), capture: ["photo", "paint"] },
    { id: "det-3", text: p("Sit by a window for one quiet minute. How many different sounds do you hear?", "కిటికీ దగ్గర ఒక్క నిమిషం నిశ్శబ్దంగా కూర్చో. ఎన్ని రకాల శబ్దాలు వినిపించాయి?"), capture: ["paint", "photo"] },
  ] },
  { id: "scientist", icon: "🧪", name: p("Little Scientist", "చిన్న శాస్త్రవేత్త"), color: "#d946ef", missions: [
    { id: "sci-1", sup: "experiment", text: p("Float or sink? Try a spoon, a leaf, a coin and a pencil in a bowl of water. Guess first!", "తేలుతుందా మునుగుతుందా? గిన్నె నీళ్లలో చెంచా, ఆకు, నాణెం, పెన్సిల్ వేసి చూడు. ముందు ఊహించు!"), capture: ["video", "photo"] },
    { id: "sci-2", sup: "experiment", text: p("What mixes into water? Stir salt, sugar and sand in 3 glasses. What disappears?", "నీళ్లలో ఏది కలుస్తుంది? 3 గ్లాసుల్లో ఉప్పు, చక్కెర, ఇసుక కలుపు. ఏది మాయమైంది?"), capture: ["video", "photo"] },
    { id: "sci-3", sup: "experiment", text: p("Does a magnet pick it up? Test 6 things at home. Sort them into two piles.", "అయస్కాంతం ఎత్తుతుందా? ఇంట్లో 6 వస్తువులు పరీక్షించు. రెండు కుప్పలుగా వేరు చెయ్యి."), capture: ["video", "photo"] },
  ] },
  { id: "architect", icon: "🏗️", name: p("Little Architect", "చిన్న ఆర్కిటెక్ట్"), color: "#ff6b57", missions: [
    { id: "arc-1", text: p("Build the tallest tower you can from cups, books or boxes. Measure it with your hand.", "గ్లాసులు, పుస్తకాలు, డబ్బాలతో నువ్వు కట్టగలిగిన ఎత్తైన గోపురం కట్టు. చేతితో కొలువు."), capture: ["photo", "video"] },
    { id: "arc-2", text: p("Make a paper bridge between two books. How many small things can it hold?", "రెండు పుస్తకాల మధ్య కాగితం వంతెన చెయ్యి. ఎన్ని చిన్న వస్తువులు మోయగలదు?"), capture: ["photo", "video"] },
    { id: "arc-3", text: p("Build a small house from sticks, clay or blocks. Show where the door is.", "పుల్లలు, మట్టి లేదా బ్లాకులతో చిన్న ఇల్లు కట్టు. తలుపు ఎక్కడో చూపించు."), capture: ["photo", "paint"] },
  ] },
  { id: "organiser", icon: "📣", name: p("Little Organiser", "చిన్న ఆర్గనైజర్"), color: "#7c3aed", missions: [
    { id: "org-1", text: p("Plan a family quiz: write 3 questions and ask everyone at dinner. Who got most right?", "కుటుంబ క్విజ్ ప్లాన్ చెయ్యి: 3 ప్రశ్నలు రాసి అందరినీ భోజనం దగ్గర అడుగు. ఎవరికి ఎక్కువ వచ్చాయి?"), capture: ["photo", "paint"] },
    { id: "org-2", text: p("Make a small exhibition of your drawings on a wall. Invite the family to walk through.", "గోడ మీద నీ బొమ్మల చిన్న ప్రదర్శన పెట్టు. కుటుంబాన్ని చూడమని పిలువు."), capture: ["photo"] },
    { id: "org-3", text: p("Plan a family show: who sings, who dances, who tells a story? Make the programme list.", "కుటుంబ కార్యక్రమం ప్లాన్ చెయ్యి: ఎవరు పాడతారు, ఎవరు డాన్స్, ఎవరు కథ? కార్యక్రమ జాబితా రాయి."), capture: ["paint", "photo"] },
  ] },
  { id: "stage", icon: "🎭", name: p("My Stage", "నా స్టేజ్"), color: "#2563ff", missions: [
    { id: "stg-1", sup: "live", text: p("Perform a song or dance for your family at home. Everyone watches together. Bow at the end!", "ఇంట్లో కుటుంబం ముందు పాట లేదా డాన్స్ చెయ్యి. అందరూ కలిసి చూస్తారు. చివరలో నమస్కారం చెయ్యి!"), capture: ["video", "photo"] },
    { id: "stg-2", sup: "live", text: p("Tell a short story to your family, with actions. Ask them to clap!", "కుటుంబానికి సైగలతో చిన్న కథ చెప్పు. చప్పట్లు కొట్టమను!"), capture: ["video", "photo"] },
  ] },
];

export const activityOf = (id: string) => ACTIVITIES.find((a) => a.id === id) ?? null;
export const allMissions = (): { act: Activity; m: Mission }[] => ACTIVITIES.flatMap((act) => act.missions.map((m) => ({ act, m })));
/** One mission a day (changes with the date, repeats after the list). */
export function missionOf(day: number): { act: Activity; m: Mission } {
  const all = allMissions();
  return all[((day % all.length) + all.length) % all.length]!;
}
export const missionById = (id: string) => allMissions().find((x) => x.m.id === id) ?? null;

export const SUP_TEXT: Record<Sup, Two> = {
  outdoor: p("Outdoors: a grown-up must come with you.", "బయట: ఒక పెద్దవాళ్లు నీతో రావాలి."),
  camera: p("Camera: a grown-up must be with you.", "కెమెరా: ఒక పెద్దవాళ్లు నీతో ఉండాలి."),
  experiment: p("Experiment: a grown-up must watch. Use only water, spoons, cups.", "ప్రయోగం: ఒక పెద్దవాళ్లు చూస్తూ ఉండాలి. నీళ్లు, చెంచాలు, గ్లాసులు మాత్రమే."),
  live: p("Stage: your family is with you, watching together.", "స్టేజ్: నీ కుటుంబం నీతో ఉండి కలిసి చూస్తారు."),
};

// ---- Grown-up check: a small sum an adult does in a moment (a child who guesses gets a new sum) ----
export function gateSum(seed: number): { a: number; b: number; c: number; answer: number } {
  const a = 11 + ((seed * 7) % 8), b = 13 + ((seed * 5) % 9), c = 2 + (seed % 4);
  return { a, b, c, answer: a + b * c };
}
export const gateOk = (typed: string, seed: number) => typed.trim() === String(gateSum(seed).answer);

// ---- Notes kept next to each creation (this phone only) ----
export const HEARTS = ["❤️", "👏", "🎉", "😍", "🌈", "🔥"] as const;
export const FAMILY = [p("Amma", "అమ్మ"), p("Nanna", "నాన్న"), p("Ammamma", "అమ్మమ్మ"), p("Thatha", "తాతయ్య"), p("Family", "కుటుంబం")] as const;
export type Heart = { who: number; e: string };
export type Meta = { act: ActivityId; mission?: string; explain?: string; narration?: string; hearts: Heart[]; replies: string[]; at: number };
export type Gallery = Record<string, Meta>;

export function readGallery(raw: string | null): Gallery {
  try { const v = raw ? JSON.parse(raw) : {}; return v && typeof v === "object" && !Array.isArray(v) ? (v as Gallery) : {}; } catch { return {}; }
}
export const withMeta = (g: Gallery, id: string, meta: Meta): Gallery => ({ ...g, [id]: meta });
/** One heart per family member per creation (a new one replaces theirs); the child cannot send themselves hearts. */
export function addHeart(g: Gallery, id: string, who: number, e: string): Gallery {
  const m = g[id]; if (!m || who < 0 || who >= FAMILY.length || !(HEARTS as readonly string[]).includes(e)) return g;
  return { ...g, [id]: { ...m, hearts: [...m.hearts.filter((h) => h.who !== who), { who, e }] } };
}
export const addReply = (g: Gallery, id: string, paperId: string): Gallery => { const m = g[id]; return m ? { ...g, [id]: { ...m, replies: [...m.replies, paperId].slice(0, 10) } } : g; };
export const dropMeta = (g: Gallery, id: string): Gallery => { const { [id]: _x, ...rest } = g; return rest; };

/** What a child may type as an explanation: short, no phone numbers or links. */
export function explainProblem(s: string): "long" | "private" | null {
  if (s.length > 300) return "long";
  if (/\d[\d\s-]{8,}\d/.test(s) || /https?:\/\/|www\./i.test(s)) return "private";
  return null;
}

// ---- Challenges set by parents and grandparents (this phone) ----
export type Challenge = { id: string; who: number; text: string; done: boolean; at: number };
export function readChallenges(raw: string | null): Challenge[] {
  try { const v = raw ? JSON.parse(raw) : []; return Array.isArray(v) ? (v as Challenge[]).filter((c) => c && typeof c.text === "string") : []; } catch { return []; }
}
export function addChallenge(list: Challenge[], who: number, text: string, now = Date.now()): { list: Challenge[]; error?: "empty" | "long" | "private" | "many" } {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) return { list, error: "empty" };
  if (t.length > 160) return { list, error: "long" };
  if (explainProblem(t)) return { list, error: "private" };
  if (list.filter((c) => !c.done).length >= 5) return { list, error: "many" };
  return { list: [{ id: `c${now}`, who: Math.max(0, Math.min(FAMILY.length - 1, who)), text: t, done: false, at: now }, ...list].slice(0, 30) };
}
export const finishChallenge = (list: Challenge[], id: string): Challenge[] => list.map((c) => (c.id === id ? { ...c, done: true } : c));

// ---- Painting ----
export const PALETTE = ["#1c1233", "#ffffff", "#e11d48", "#ff6b57", "#f97316", "#ec4899", "#d946ef", "#7c3aed", "#2563ff", "#38bdf8", "#14b8a6", "#10b981", "#16a34a", "#92400e"] as const;
export const BRUSH_SIZES = [6, 14, 28] as const;
export type Tool = "brush" | "crayon" | "rainbow" | "eraser" | "shape" | "stamp";
export type Shape = "circle" | "square" | "triangle" | "star" | "heart";
export const SHAPES: Shape[] = ["circle", "square", "triangle", "star", "heart"];
export const STAMPS = ["🌸", "🐘", "🦚", "🛺", "🏠", "🌳", "🐦", "🦋", "🐟", "🌈"] as const;
export const UNDO_LIMIT = 20;
/** Keeps the newest states; the list always holds at least the blank page. */
export const pushUndo = <T,>(stack: T[], s: T): T[] => [...stack, s].slice(-UNDO_LIMIT);
export const popUndo = <T,>(stack: T[]): { stack: T[]; state: T | null } => (stack.length <= 1 ? { stack, state: null } : { stack: stack.slice(0, -1), state: stack[stack.length - 2]! });
/** Rainbow brush colour along the stroke (never yellow: hues skip 40–75). */
export function rainbowAt(i: number): string {
  const hues = [350, 12, 285, 265, 225, 195, 165, 140];
  return `hsl(${hues[Math.floor(i / 6) % hues.length]} 85% 55%)`;
}
