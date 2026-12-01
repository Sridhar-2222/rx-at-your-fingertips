// v51 — Temple Doorway "Decorate & share" (owner, 1 Dec 2026: "let temple goers choose what they want to upload, what
// they want to add, what all slokas they want to add extensively" → "build in this way"). One shared list of looks,
// frames, occasions and slokas, used by the bot (WhatsApp screen + chat lists + caption), the card picture
// (temple-card Edge Function) and the decorated page on the Temple screen (src/lib/temple-decor.ts is a byte copy).
// Slokas: traditional verses only (free to reproduce), Telugu script, short meaning. REVIEW: a priest or a person the
// owner trusts checks this list once before it is switched on for everyone (SLOKAS_REVIEWED below).
// Pure data and checks: no database, no network.

export type Lang = "te" | "en";
export const SLOKAS_REVIEWED = false;

export type Theme = "marigold" | "deepam" | "gopuram" | "lotus" | "kolam" | "toranam" | "photo";
export type Frame = "gold" | "kumkum" | "none";
export type Occasion = "darshan" | "pooja" | "birthday" | "anniversary" | "gruhapravesam" | "vratham" | "festival" | "thanks" | "other";

export const THEMES: { id: Theme; te: string; en: string; hint_te: string; hint_en: string }[] = [
  { id: "marigold", te: "🌼 బంతిపూల దండ", en: "🌼 Marigold garland", hint_te: "కాషాయ రంగు, పూల దండ", hint_en: "Saffron with a flower garland" },
  { id: "deepam", te: "🪔 దీపాల వరుస", en: "🪔 Row of deepams", hint_te: "సాయంత్రపు దీపాల వెలుగు", hint_en: "Evening glow of lamps" },
  { id: "gopuram", te: "🛕 గోపురం", en: "🛕 Temple gopuram", hint_te: "ఉదయపు గోపుర దృశ్యం", hint_en: "Gopuram at sunrise" },
  { id: "lotus", te: "🪷 కమలం", en: "🪷 Lotus pond", hint_te: "లేత గులాబీ, కమలాలు", hint_en: "Soft pink with lotuses" },
  { id: "kolam", te: "✳️ ముగ్గు", en: "✳️ Kolam / muggu", hint_te: "ముగ్గు అంచు", hint_en: "Rangoli border" },
  { id: "toranam", te: "🌿 మామిడి తోరణం", en: "🌿 Mango-leaf toranam", hint_te: "పచ్చని తోరణం", hint_en: "Green leaves at the top" },
  { id: "photo", te: "📷 నా ఫోటో", en: "📷 My own photo", hint_te: "మీరు పంపే మొదటి ఫోటో", hint_en: "The first photo you send" },
];
export const FRAMES: { id: Frame; te: string; en: string }[] = [
  { id: "gold", te: "✨ బంగారు అంచు", en: "✨ Gold border" },
  { id: "kumkum", te: "🔴 కుంకుమ అంచు", en: "🔴 Kumkum red border" },
  { id: "none", te: "⬜ అంచు వద్దు", en: "⬜ No border" },
];
export const OCCASIONS: { id: Occasion; te: string; en: string }[] = [
  { id: "darshan", te: "దర్శనం", en: "Darshan" },
  { id: "pooja", te: "పూజ", en: "Pooja" },
  { id: "birthday", te: "పుట్టినరోజు", en: "Birthday" },
  { id: "anniversary", te: "వివాహ వార్షికోత్సవం", en: "Wedding anniversary" },
  { id: "gruhapravesam", te: "గృహప్రవేశం", en: "Gruhapravesam" },
  { id: "vratham", te: "వ్రతం", en: "Vratham" },
  { id: "festival", te: "పండుగ", en: "Festival" },
  { id: "thanks", te: "మొక్కు తీర్చుకోవడం", en: "Thanksgiving (mokku)" },
  { id: "other", te: "ఇతర", en: "Other" },
];

export type Deity = "ganesha" | "shiva" | "venkateswara" | "rama" | "hanuman" | "lakshmi" | "durga" | "saraswati" | "ayyappa" | "all";
export const DEITIES: { id: Deity; te: string; en: string }[] = [
  { id: "ganesha", te: "🐘 గణపతి", en: "🐘 Ganesha" }, { id: "shiva", te: "🔱 శివుడు", en: "🔱 Shiva" },
  { id: "venkateswara", te: "🙏 వేంకటేశ్వరుడు", en: "🙏 Venkateswara" }, { id: "rama", te: "🏹 శ్రీరాముడు", en: "🏹 Sri Rama" },
  { id: "hanuman", te: "🚩 హనుమంతుడు", en: "🚩 Hanuman" }, { id: "lakshmi", te: "🪷 లక్ష్మీదేవి", en: "🪷 Lakshmi" },
  { id: "durga", te: "🔆 దుర్గమ్మ", en: "🔆 Durga / Ammavaru" }, { id: "saraswati", te: "🎵 సరస్వతి", en: "🎵 Saraswati" },
  { id: "ayyappa", te: "⛰️ అయ్యప్ప", en: "⛰️ Ayyappa" }, { id: "all", te: "🕉️ అందరికీ", en: "🕉️ For everyone" },
];

export type Sloka = { id: string; deity: Deity; name_te: string; name_en: string; lines: string[]; meaning_te: string; meaning_en: string };
/** 20 traditional slokas (WhatsApp's tick list holds at most 20). Line breaks are the verse's own half-lines. */
export const SLOKAS: Sloka[] = [
  { id: "ga1", deity: "ganesha", name_te: "శుక్లాంబరధరం", name_en: "Shuklambaradharam",
    lines: ["శుక్లాంబరధరం విష్ణుం శశివర్ణం చతుర్భుజమ్", "ప్రసన్నవదనం ధ్యాయేత్ సర్వవిఘ్నోపశాంతయే"],
    meaning_te: "తెల్లని వస్త్రాలు ధరించిన, ప్రసన్నవదనుడైన స్వామిని అన్ని విఘ్నాలు తొలగాలని ధ్యానిస్తాను.",
    meaning_en: "I meditate on the white-robed, four-armed Lord with a gentle face, so that every obstacle is removed." },
  { id: "ga2", deity: "ganesha", name_te: "వక్రతుండ మహాకాయ", name_en: "Vakratunda Mahakaya",
    lines: ["వక్రతుండ మహాకాయ సూర్యకోటి సమప్రభ", "నిర్విఘ్నం కురు మే దేవ సర్వకార్యేషు సర్వదా"],
    meaning_te: "కోటి సూర్యుల కాంతి గల గణపతీ, నా పనులన్నీ ఎల్లప్పుడూ విఘ్నం లేకుండా చేయి.",
    meaning_en: "O Ganesha, bright as a crore suns, keep all my work free of obstacles, always." },
  { id: "sh1", deity: "shiva", name_te: "మహామృత్యుంజయ మంత్రం", name_en: "Mahamrityunjaya mantra",
    lines: ["ఓం త్ర్యంబకం యజామహే సుగంధిం పుష్టివర్ధనమ్", "ఉర్వారుకమివ బంధనాన్ మృత్యోర్ముక్షీయ మామృతాత్"],
    meaning_te: "మూడు కన్నుల శివుని పూజిస్తాము; పండిన దోసపండు తొడిమ నుండి విడినట్లు మరణ భయం నుండి విడిపించు.",
    meaning_en: "We worship the three-eyed Lord; free us from the fear of death as a ripe fruit leaves its stem." },
  { id: "sh2", deity: "shiva", name_te: "కర్పూరగౌరం", name_en: "Karpuragauram",
    lines: ["కర్పూరగౌరం కరుణావతారం సంసారసారం భుజగేంద్రహారమ్", "సదా వసంతం హృదయారవిందే భవం భవానీసహితం నమామి"],
    meaning_te: "కర్పూరంలా తెల్లని, కరుణామూర్తి అయిన శివుని, పార్వతీసహితంగా నా హృదయంలో నమస్కరిస్తాను.",
    meaning_en: "I bow to Shiva, white as camphor and full of compassion, who lives in the heart with Parvati." },
  { id: "ve1", deity: "venkateswara", name_te: "సుప్రభాతం", name_en: "Suprabhatam",
    lines: ["కౌసల్యా సుప్రజా రామ పూర్వా సంధ్యా ప్రవర్తతే", "ఉత్తిష్ఠ నరశార్దూల కర్తవ్యం దైవమాహ్నికమ్"],
    meaning_te: "కౌసల్యా పుత్రా, తెల్లవారుతోంది; లేవండి స్వామీ, దైవ కార్యాలు మొదలవుతున్నాయి.",
    meaning_en: "O son of Kausalya, dawn is breaking; rise, Lord, the day's sacred duties begin." },
  { id: "ve2", deity: "venkateswara", name_te: "మంగళాశాసనం", name_en: "Mangalasasanam",
    lines: ["శ్రియః కాంతాయ కళ్యాణనిధయే నిధయేర్థినామ్", "శ్రీవేంకటనివాసాయ శ్రీనివాసాయ మంగళమ్"],
    meaning_te: "లక్ష్మీనాథుడు, శుభాల నిధి, భక్తుల ఆశ్రయమైన శ్రీనివాసునికి మంగళం.",
    meaning_en: "Auspiciousness to Srinivasa of Venkata, beloved of Lakshmi and treasure of all good." },
  { id: "ra1", deity: "rama", name_te: "శ్రీ రామ రామ రామేతి", name_en: "Sri Rama Rama Rameti",
    lines: ["శ్రీ రామ రామ రామేతి రమే రామే మనోరమే", "సహస్రనామ తత్తుల్యం రామనామ వరాననే"],
    meaning_te: "'రామ' అనే ఒక్క నామమే వేయి నామాలతో సమానం.",
    meaning_en: "The one name 'Rama' is equal to the thousand names of the Lord." },
  { id: "ra2", deity: "rama", name_te: "రామాయ రామభద్రాయ", name_en: "Ramaya Ramabhadraya",
    lines: ["రామాయ రామభద్రాయ రామచంద్రాయ వేధసే", "రఘునాథాయ నాథాయ సీతాయాః పతయే నమః"],
    meaning_te: "రఘువంశ నాథుడు, సీతాపతి అయిన శ్రీరామునికి నమస్కారం.",
    meaning_en: "Salutations to Rama, lord of the Raghus and husband of Sita." },
  { id: "ha1", deity: "hanuman", name_te: "మనోజవం", name_en: "Manojavam",
    lines: ["మనోజవం మారుతతుల్యవేగం జితేంద్రియం బుద్ధిమతాం వరిష్ఠమ్", "వాతాత్మజం వానరయూథముఖ్యం శ్రీరామదూతం శరణం ప్రపద్యే"],
    meaning_te: "మనసంత వేగం గల, బుద్ధిమంతులలో శ్రేష్ఠుడైన శ్రీరామదూతను శరణు వేడుకుంటాను.",
    meaning_en: "I take refuge in Rama's messenger, swift as the mind, wisest of the wise." },
  { id: "ha2", deity: "hanuman", name_te: "బుద్ధిర్బలం", name_en: "Buddhir Balam",
    lines: ["బుద్ధిర్బలం యశో ధైర్యం నిర్భయత్వమరోగతా", "అజాడ్యం వాక్పటుత్వం చ హనూమత్స్మరణాద్భవేత్"],
    meaning_te: "హనుమంతుని స్మరిస్తే బుద్ధి, బలం, కీర్తి, ధైర్యం, నిర్భయం, మంచి మాట కలుగుతాయి.",
    meaning_en: "Remembering Hanuman brings wisdom, strength, fame, courage, fearlessness and good speech." },
  { id: "la1", deity: "lakshmi", name_te: "నమస్తేస్తు మహామాయే", name_en: "Namastestu Mahamaye",
    lines: ["నమస్తేస్తు మహామాయే శ్రీపీఠే సురపూజితే", "శంఖచక్రగదాహస్తే మహాలక్ష్మి నమోస్తు తే"],
    meaning_te: "దేవతలు పూజించే, శంఖ చక్ర గదలు ధరించిన మహాలక్ష్మీ, నీకు నమస్కారం.",
    meaning_en: "Salutations to Mahalakshmi, worshipped by the gods, holding conch, discus and mace." },
  { id: "la2", deity: "lakshmi", name_te: "యా దేవీ (లక్ష్మీ)", name_en: "Ya Devi (Lakshmi)",
    lines: ["యా దేవీ సర్వభూతేషు లక్ష్మీరూపేణ సంస్థితా", "నమస్తస్యై నమస్తస్యై నమస్తస్యై నమో నమః"],
    meaning_te: "అన్ని జీవులలో లక్ష్మీ రూపంలో ఉన్న దేవికి నమస్కారం.",
    meaning_en: "Salutations to the Goddess who lives in every being as prosperity." },
  { id: "du1", deity: "durga", name_te: "సర్వమంగళ మాంగల్యే", name_en: "Sarvamangala Mangalye",
    lines: ["సర్వమంగళ మాంగల్యే శివే సర్వార్థసాధికే", "శరణ్యే త్ర్యంబకే గౌరి నారాయణి నమోస్తు తే"],
    meaning_te: "అన్ని శుభాలకు శుభమైన, కోరికలు తీర్చే నారాయణీ, నీకు నమస్కారం.",
    meaning_en: "Salutations to Narayani, the auspiciousness of all that is auspicious, our refuge." },
  { id: "du2", deity: "durga", name_te: "యా దేవీ (శక్తి)", name_en: "Ya Devi (Shakti)",
    lines: ["యా దేవీ సర్వభూతేషు శక్తిరూపేణ సంస్థితా", "నమస్తస్యై నమస్తస్యై నమస్తస్యై నమో నమః"],
    meaning_te: "అన్ని జీవులలో శక్తి రూపంలో ఉన్న దేవికి నమస్కారం.",
    meaning_en: "Salutations to the Goddess who lives in every being as strength." },
  { id: "sa1", deity: "saraswati", name_te: "సరస్వతి నమస్తుభ్యం", name_en: "Saraswati Namastubhyam",
    lines: ["సరస్వతి నమస్తుభ్యం వరదే కామరూపిణి", "విద్యారంభం కరిష్యామి సిద్ధిర్భవతు మే సదా"],
    meaning_te: "వరాలిచ్చే సరస్వతీ, చదువు మొదలుపెడుతున్నాను; ఎల్లప్పుడూ సిద్ధి కలగనీ.",
    meaning_en: "O Saraswati, giver of boons, I begin my learning; may it always succeed." },
  { id: "sa2", deity: "saraswati", name_te: "యా కుందేందు", name_en: "Ya Kundendu",
    lines: ["యా కుందేందుతుషారహారధవళా యా శుభ్రవస్త్రావృతా", "యా వీణావరదండమండితకరా యా శ్వేతపద్మాసనా",
      "యా బ్రహ్మాచ్యుతశంకరప్రభృతిభిర్దేవైః సదా వందితా", "సా మాం పాతు సరస్వతీ భగవతీ నిఃశేషజాడ్యాపహా"],
    meaning_te: "మల్లె, చంద్రుని వలె తెల్లని, వీణ ధరించిన సరస్వతీ దేవి మా అజ్ఞానాన్ని తొలగించి కాపాడుగాక.",
    meaning_en: "May Saraswati, white as jasmine and the moon, holding the veena, remove all dullness and protect us." },
  { id: "ay1", deity: "ayyappa", name_te: "భూతనాథ సదానంద", name_en: "Bhootanatha Sadananda",
    lines: ["భూతనాథ సదానంద సర్వభూత దయాపర", "రక్ష రక్ష మహాబాహో శాస్త్రే తుభ్యం నమో నమః"],
    meaning_te: "అన్ని జీవులపై దయ గల అయ్యప్ప స్వామీ, మమ్మల్ని రక్షించు.",
    meaning_en: "O ever-joyful Lord, kind to every being, protect us; salutations to Shasta." },
  { id: "ay2", deity: "ayyappa", name_te: "స్వామియే శరణం", name_en: "Swamiye Saranam",
    lines: ["స్వామియే శరణం అయ్యప్ప"],
    meaning_te: "అయ్యప్ప స్వామీ, నీవే శరణు.", meaning_en: "Lord Ayyappa, you are my refuge." },
  { id: "al1", deity: "all", name_te: "సర్వే భవంతు సుఖినః", name_en: "Sarve Bhavantu Sukhinah",
    lines: ["సర్వే భవంతు సుఖినః సర్వే సంతు నిరామయాః", "సర్వే భద్రాణి పశ్యంతు మా కశ్చిద్దుఃఖభాగ్భవేత్"],
    meaning_te: "అందరూ సుఖంగా, ఆరోగ్యంగా ఉండాలి; ఎవరికీ దుఃఖం కలగకూడదు.",
    meaning_en: "May all be happy, may all be healthy, may no one suffer." },
  { id: "al2", deity: "all", name_te: "అసతో మా సద్గమయ", name_en: "Asato Ma Sadgamaya",
    lines: ["ఓం అసతో మా సద్గమయ", "తమసో మా జ్యోతిర్గమయ", "మృత్యోర్మా అమృతం గమయ"],
    meaning_te: "అసత్యం నుండి సత్యానికి, చీకటి నుండి వెలుగుకు, మృత్యువు నుండి అమృతత్వానికి నడిపించు.",
    meaning_en: "Lead us from untruth to truth, from darkness to light, from death to immortality." },
];

/** What a person chose for one event's card and page. */
export type Decor = {
  theme: Theme; frame: Frame; slokas: string[]; own_lines: string | null; occasion: Occasion | null;
  family: string | null; show_temple: boolean; show_time: boolean; show_name: boolean; meaning: boolean;
};
export const DECOR_DEFAULT: Decor = { theme: "marigold", frame: "gold", slokas: [], own_lines: null, occasion: null, family: null, show_temple: true, show_time: true, show_name: true, meaning: false };
export const MAX_SLOKAS = 3;
export const MAX_PHOTOS = 5;
export const slokaOf = (id: string) => SLOKAS.find((s) => s.id === id) ?? null;
const THEME_IDS = new Set(THEMES.map((t) => t.id)), FRAME_IDS = new Set(FRAMES.map((f) => f.id)), OCC_IDS = new Set(OCCASIONS.map((o) => o.id));

/** Plain words only (same rule as the bot's textProblem): no links, no phone numbers. */
export function wordsProblem(t: string): boolean {
  return /(https?:\/\/|www\.|\.(com|in|net|org|xyz|me|ly)\b|wa\.me)/i.test(t) || /(\d[\s-]?){8,}/.test(t);
}
const clean = (v: unknown, max: number): string | null => {
  const s = typeof v === "string" ? v.normalize("NFC").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").replace(/[ \t]+/g, " ").trim() : "";
  return s ? s.slice(0, max) : null;
};
/** Any shape (screen answer, web form, stored JSON) → a safe Decor, plus what was wrong. Unknown ids are dropped. */
export function decorOf(raw: Record<string, unknown>): { decor: Decor; problem: "words" | null } {
  const ticks = (v: unknown) => Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(/[,\s]+/) : [];
  const yes = (v: unknown, d: boolean) => v === undefined || v === null || v === "" ? d : v === true || v === "true" || v === "1" || v === "yes";
  const slokas = [...new Set(ticks(raw["slokas"]).filter((id) => !!slokaOf(id)))].slice(0, MAX_SLOKAS);
  const own = clean(raw["own_lines"], 300), family = clean(raw["family"], 120);
  const show = ticks(raw["show"]);
  const hasShow = Array.isArray(raw["show"]) || typeof raw["show"] === "string";
  const decor: Decor = {
    theme: THEME_IDS.has(raw["theme"] as Theme) ? raw["theme"] as Theme : DECOR_DEFAULT.theme,
    frame: FRAME_IDS.has(raw["frame"] as Frame) ? raw["frame"] as Frame : DECOR_DEFAULT.frame,
    slokas, own_lines: own, occasion: OCC_IDS.has(raw["occasion"] as Occasion) ? raw["occasion"] as Occasion : null, family,
    show_temple: hasShow ? show.includes("temple") : yes(raw["show_temple"], true),
    show_time: hasShow ? show.includes("time") : yes(raw["show_time"], true),
    show_name: hasShow ? show.includes("name") : yes(raw["show_name"], true),
    meaning: hasShow ? show.includes("meaning") : yes(raw["meaning"], false),
  };
  const problem = (own && wordsProblem(own)) || (family && wordsProblem(family)) ? "words" : null;
  if (problem) { decor.own_lines = own && wordsProblem(own) ? null : own; decor.family = family && wordsProblem(family) ? null : family; }
  return { decor, problem };
}

/** The slokas and own lines as caption text (Telugu script always; meaning in the person's language when asked). */
export function slokaText(d: Decor, l: Lang): string {
  const parts = d.slokas.map((id) => slokaOf(id)!).map((s) => `🕉️ ${s.lines.join("\n")}${d.meaning ? `\n— ${l === "te" ? s.meaning_te : s.meaning_en}` : ""}`);
  if (d.own_lines) parts.push(`🙏 ${d.own_lines}`);
  return parts.join("\n\n");
}
export const occasionName = (o: Occasion | null, l: Lang) => { const x = OCCASIONS.find((y) => y.id === o); return x ? (l === "te" ? x.te : x.en) : ""; };
