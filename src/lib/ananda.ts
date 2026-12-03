// Ananda Vedika (owner job card, 3 Dec 2026): 100-game catalogue as structured data, 10 categories, reusable engines.
// These are original games inspired by the traditions named per category; no game or quote is attributed to a
// scripture or scholar. Only games with status "playable" are shown as playable; the rest say Coming Soon.
// Safety rules are enforced in ananda.test.ts.

export type Engine = "quiz" | "word" | "relay" | "draw" | "media" | "bingo" | "turns" | "household" | "perform" | "guided";
export type Age = "kids" | "youth" | "family" | "elders";
export type Status = "catalogue" | "playable";

export type Category = {
  id: number;
  te: string;
  en: string;
  icon: string;
  color: string;
  psychology: string;
  inspiration: string;
};

export const CATEGORIES: Category[] = [
  { id: 1, te: "కుటుంబ ఆనందం", en: "Family Bonding", icon: "🏡", color: "#b4443c", psychology: "Belonging, affection, shared memories and intergenerational relationships.", inspiration: "Family storytelling traditions." },
  { id: 2, te: "నవ్వుల వేదిక", en: "Laughter and Humour", icon: "😄", color: "#d9693a", psychology: "Shared laughter and social bonding.", inspiration: "Tenali Rama and Birbal folk tales." },
  { id: 3, te: "జ్ఞాన వినోదం", en: "Ancient Wisdom and Intelligence", icon: "🦉", color: "#4b5fa8", psychology: "Reflection, perspective-taking and reasoning.", inspiration: "Mahabharata, Panchatantra, Upanishadic inquiry, Socrates and ancient storytelling." },
  { id: 4, te: "సృజనాత్మక ప్రపంచం", en: "Creativity and Imagination", icon: "🎨", color: "#8e4aa8", psychology: "Imagination, play and flow.", inspiration: "Montessori, Piaget, Vygotsky and flow psychology." },
  { id: 5, te: "అన్వేషణ", en: "Real-world Discovery", icon: "🔍", color: "#2f8f6b", psychology: "Curiosity, exploration, observation and experiential learning.", inspiration: "Experiential learning." },
  { id: 6, te: "సేవలో ఆనందం", en: "Happiness Through Kindness", icon: "🤝", color: "#d4577c", psychology: "Gratitude, compassion and prosocial happiness.", inspiration: "Seva, compassion, Buddhist and Jain traditions, gratitude and positive psychology." },
  { id: 7, te: "సంస్కృతి సంప్రదాయాలు", en: "Culture and Traditions", icon: "🪔", color: "#a8582e", psychology: "Identity, heritage and cultural curiosity.", inspiration: "Vedas, Puranas, Indian heritage, folk traditions and world cultures." },
  { id: 8, te: "ఆటలు ఆరోగ్యం", en: "Movement and Physical Fun", icon: "🤸", color: "#1f87a8", psychology: "Playful movement, coordination, social synchronisation and accessible activity.", inspiration: "Folk games and yoga." },
  { id: 9, te: "స్నేహ వేదిక", en: "Social Circles and Friendship", icon: "🫂", color: "#3b8f4f", psychology: "Belonging, social learning and cooperative play.", inspiration: "Aristotle's friendship philosophy." },
  { id: 10, te: "మనసుకు ఆనందం", en: "Inner Happiness", icon: "🌿", color: "#5b7a46", psychology: "Reflection, savouring and self-determination.", inspiration: "Upanishadic reflection, mindfulness, Stoicism, Martin Seligman and self-determination theory." },
];

type Row = [te: string, en: string, desc: string, engine: Engine];
const ROWS: Record<number, Row[]> = {
  1: [
    ["నేనెవరికి బాగా తెలుసు?", "Who Knows Me Best?", "Family members guess each other's favourite things.", "guided"],
    ["అమ్మమ్మ జ్ఞాపకాలు", "Grandmother's Secret", "Grandparents give clues about their childhood.", "guided"],
    ["చిన్ననాటి సరదాలు", "Childhood Rewind", "Recreate amusing childhood incidents.", "perform"],
    ["కుటుంబ నిధి", "Family Treasure", "Find an old meaningful object and explain its history.", "household"],
    ["మనవాళ్లను గుర్తించండి", "Guess the Relative", "Identify relatives from funny descriptions.", "quiz"],
    ["సరదా అనుకరణ", "Family Mimicry", "Lovingly imitate consenting family members.", "perform"],
    ["జ్ఞాపకాల గొలుసు", "Memory Chain", "Everyone adds a shared family memory.", "relay"],
    ["పాత్రల మార్పిడి", "Reverse Generations", "Children act as grandparents and vice versa.", "perform"],
    ["కుటుంబ రేడియో", "Family Radio", "Interview family members through voice.", "media"],
    ["అభినందనల వలయం", "Appreciation Circle", "Express something admirable about another participant.", "guided"],
  ],
  2: [
    ["నవ్వకుండా ఉండగలరా?", "Don't Laugh", "Participants try to make each other laugh.", "turns"],
    ["తప్పు జవాబులే చెప్పాలి", "Wrong Answers Only", "Give deliberately funny answers.", "turns"],
    ["సరదా వార్తలు", "Funny News Reader", "Present imaginary humorous news.", "perform"],
    ["వింత ప్రకటన", "Crazy Advertisement", "Advertise ordinary household objects creatively.", "perform"],
    ["జంతువుల సభ", "Animal Parliament", "Speak as animals discussing human behaviour.", "perform"],
    ["జోక్ పూర్తి చేయండి", "Finish My Joke", "One starts a joke and another completes it.", "turns"],
    ["మాటల్లేని నవ్వులు", "Silent Comedy", "Perform funny scenes without speaking.", "perform"],
    ["ఎమోజీ నటన", "Emoji Acting", "Act out randomly assigned emojis.", "perform"],
    ["వింత ఇంటర్వ్యూ", "Impossible Interview", "Interview an imaginary talking mosquito, tree or refrigerator.", "perform"],
    ["తెనాలి రాముడి సవాలు", "Tenali's Challenge", "Find clever and humorous solutions to problems.", "guided"],
  ],
  3: [
    ["యక్ష ప్రశ్నలు", "Yaksha Questions", "Answer thought-provoking questions about life.", "quiz"],
    ["కృష్ణుని వ్యూహం", "Krishna's Strategy", "Solve fictional problems through peaceful intelligence.", "guided"],
    ["పంచతంత్ర రహస్యం", "Panchatantra Detective", "Discover hidden lessons in animal stories.", "guided"],
    ["బీర్బల్ సభ", "Birbal's Court", "Give creative judgments on imaginary disputes.", "guided"],
    ["ధర్మ సందేహం", "Dharma Dilemma", "Discuss different solutions to ethical situations.", "guided"],
    ["పురాతన పొడుపుకథలు", "Ancient Riddles", "Solve riddles from different civilizations.", "quiz"],
    ["తెలివా తొందరపాటా?", "Wise or Foolish?", "Discuss fictional decisions.", "guided"],
    ["నేటి గురువు", "Become a Guru", "Teach everyone one useful life lesson.", "guided"],
    ["ప్రశ్నకే ప్రశ్న", "Question the Question", "Explore assumptions behind everyday beliefs.", "guided"],
    ["జ్ఞాన సభ", "Council of Wisdom", "Jointly solve a fictional community problem.", "guided"],
  ],
  4: [
    ["గీత గీతకు బొమ్మ", "One Line Drawing", "Everyone contributes one line to a shared drawing.", "draw"],
    ["కొత్త జీవిని సృష్టించండి", "Create a Creature", "Invent an imaginary animal.", "draw"],
    ["మన ఊరిని నిర్మిద్దాం", "Build a Village", "Collectively design an ideal village.", "draw"],
    ["భవిష్యత్తు ఇల్లు", "Future House", "Draw an imagined house in 2050.", "draw"],
    ["వ్యర్థాలతో కళ", "Waste to Wonder", "Create something beautiful using reusable materials.", "household"],
    ["కథల గొలుసు", "Story Relay", "Each participant adds one sentence to a story.", "relay"],
    ["మీరే దర్శకులు", "Become a Director", "Create a short family film.", "media"],
    ["వంటింటి సంగీతం", "Musical Kitchen", "Create music using safe household objects.", "household"],
    ["రంగుల సవాలు", "Colour Challenge", "Find and arrange objects of a selected colour.", "household"],
    ["కొత్త ఆవిష్కరణ", "Invent Something", "Invent something imaginary that helps humanity.", "guided"],
  ],
  5: [
    ["ప్రకృతి పరిశోధకుడు", "Nature Detective", "Discover something interesting in your surroundings.", "household"],
    ["పక్షుల ప్రపంచం", "Bird Watch", "Observe birds and describe their behaviour.", "household"],
    ["శబ్దాన్ని గుర్తించండి", "Sound Detective", "Record or imitate environmental sounds.", "media"],
    ["వంటింటి శాస్త్రవేత్త", "Kitchen Scientist", "Perform a safe household experiment.", "household"],
    ["మొక్క నా మిత్రుడు", "Plant My Friend", "Grow a plant and share its progress.", "household"],
    ["నీడల ఆట", "Shadow Challenge", "Create interesting shadow shapes.", "media"],
    ["ఇంట్లో నిధి వేట", "Household Treasure Hunt", "Find objects matching clues.", "household"],
    ["చిన్న నిర్మాణ శిల్పి", "Little Architect", "Build structures using paper or cardboard.", "household"],
    ["ఆకాశాన్ని చూద్దాం", "Sky Observer", "Observe clouds and imagine shapes.", "household"],
    ["మా వీధి కథ", "My Street Story", "Discover interesting facts about your locality safely.", "household"],
  ],
  6: [
    ["రహస్య సహాయం", "Secret Kindness", "Perform an anonymous helpful act.", "household"],
    ["కృతజ్ఞతల కుండ", "Gratitude Jar", "Collect grateful and happy moments.", "guided"],
    ["ఒక చిరునవ్వు కోసం", "Make Someone Smile", "Brighten someone's day.", "household"],
    ["అడగకుండానే సహాయం", "Help Without Asking", "Voluntarily complete a helpful household task.", "household"],
    ["పాత మిత్రునితో మాట", "Call an Old Friend", "Reconnect with someone you miss.", "household"],
    ["ప్రశంసల గొలుసు", "Compliment Relay", "Exchange genuine compliments.", "turns"],
    ["ఆనంద సందేశం", "Happiness Postcard", "Create a cheerful message for someone.", "media"],
    ["ఒక నైపుణ్యం నేర్పండి", "Teach One Skill", "Share a useful skill.", "media"],
    ["మన చుట్టూ మహనీయులు", "Community Heroes", "Tell stories of ordinary people helping others.", "guided"],
    ["సహాయ గొలుసు", "Kindness Chain", "Inspire another participant to perform a helpful act.", "household"],
  ],
  7: [
    ["శ్లోకాల అంత్యాక్షరి", "Sloka Antakshari", "Continue a sequence of familiar slokas.", "word"],
    ["పాటల అంత్యాక్షరి", "Global Antakshari", "Sing songs from different languages.", "word"],
    ["పండుగను గుర్తించండి", "Festival Detective", "Guess festivals from their traditions.", "quiz"],
    ["ఆలయాల అన్వేషణ", "Temple Explorer", "Discover temple histories.", "guided"],
    ["వంటల వెనుక కథలు", "Traditional Food Stories", "Explain family recipes and their history.", "guided"],
    ["కలిసి ముగ్గులు", "Rangoli Together", "Create collaborative rangoli designs.", "draw"],
    ["ప్రపంచ పలకరింపులు", "World Greetings", "Learn greetings from different cultures.", "quiz"],
    ["జానపద కథలు", "Folk Story Exchange", "Exchange regional and international folk tales.", "guided"],
    ["వాయిద్యాన్ని గుర్తించండి", "Guess the Instrument", "Identify instruments through sounds.", "quiz"],
    ["కాలయానం", "Cultural Time Machine", "Imagine and portray life in ancient civilizations.", "perform"],
  ],
  8: [
    ["నన్ను అనుకరించండి", "Mirror Me", "Copy another participant's movements.", "turns"],
    ["ఆగిపో నాట్యం", "Freeze Dance", "Dance and freeze when music stops.", "turns"],
    ["చప్పట్ల లయ", "Hand Rhythm", "Repeat creative clapping patterns.", "turns"],
    ["కాగితపు బంతి", "Paper Ball Basket", "Toss paper balls into a basket.", "turns"],
    ["నెమ్మదిగా పోటీ", "Slow Motion Race", "Complete movements in entertaining slow motion.", "turns"],
    ["సైగల సందేశం", "Gesture Telephone", "Pass a gesture between participants.", "turns"],
    ["బెలూన్ ఆట", "Balloon Challenge", "Keep a balloon in the air safely, with age-appropriate supervision.", "turns"],
    ["కూర్చునే నాట్యం", "Seated Dance", "Perform comfortable seated dance movements.", "turns"],
    ["కుటుంబ యోగా", "Family Yoga Shapes", "Recreate simple and comfortable poses.", "household"],
    ["నడుస్తూ కథలు", "Walking Stories", "Share stories while taking a safe walk.", "guided"],
  ],
  9: [
    ["రహస్య ప్రతిభ", "Mystery Talent", "Guess which friend possesses a particular talent.", "quiz"],
    ["ప్రతిభా వేదిక", "Live Talent Show", "Sing, act, dance or perform.", "perform"],
    ["రెండు నిజాలు ఒక కల్పన", "Two Truths and a Fiction", "Identify the invented statement.", "turns"],
    ["స్నేహ పరీక్ష", "Friendship Quiz", "Discover how well friends know one another.", "quiz"],
    ["ఒక్క నిమిషం నిపుణుడు", "One Minute Expert", "Explain a random subject entertainingly.", "perform"],
    ["వింత వాదన", "Debate the Impossible", "Debate funny imaginary situations.", "guided"],
    ["సర్కిల్ సవాలు", "Circle Championship", "Teams solve puzzles cooperatively.", "quiz"],
    ["వృత్తిని గుర్తించండి", "Guess My Profession", "Identify professions from gestures and clues.", "quiz"],
    ["చిత్రానికి కథ", "Photo Story", "Share a chosen photo and let friends imagine its story.", "media"],
    ["పాత స్నేహాల సందడి", "Reunion Challenge", "Recreate memorable school or college moments.", "perform"],
  ],
  10: [
    ["మూడు మంచి విషయాలు", "Three Good Things", "Share three positive moments from the day.", "guided"],
    ["ప్రశాంత నిమిషం", "Peaceful Minute", "Spend a quiet minute observing surroundings.", "household"],
    ["రేపటి నా కల", "My Dream Tomorrow", "Describe something you look forward to.", "guided"],
    ["చిన్న విజయాలు", "Small Victory", "Celebrate a small personal achievement.", "guided"],
    ["భావాలను గుర్తించండి", "Emotion Detective", "Identify emotions in fictional situations.", "quiz"],
    ["భవిష్యత్తులో నాకు ఉత్తరం", "Letter to Future Me", "Record a hopeful message for your future self.", "media"],
    ["సమస్యలే అవకాశాలు", "Problems into Possibilities", "Brainstorm constructive responses to challenges.", "guided"],
    ["నా ఆనంద ప్రదేశం", "My Happy Place", "Describe or draw a comforting place.", "draw"],
    ["జీవితంలో ముఖ్యమైనది ఏది?", "What Really Matters?", "Explore personal values through friendly questions.", "guided"],
    ["మానవత్వ వేదిక", "Humanity Circle", "Everyone contributes an idea for making the world happier.", "relay"],
  ],
};

export type Game = {
  id: number;
  category: number;
  te: string;
  en: string;
  desc: string;
  psychology: string;
  inspiration: string;
  ages: Age[];
  minPlayers: number;
  maxPlayers: number;
  minutes: number;
  materials: string;
  engine: Engine;
  status: Status;
  safety: string;
  sameHouse: boolean;
  remote: boolean;
  accessibility: string;
};

/** Games that are fully playable on one phone today (the owner's first ten). Everything else is Coming Soon. */
export const PLAYABLE_IDS = [11, 1, 36, 2, 31, 47, 82, 20, 51, 91] as const;

const NEEDS: Partial<Record<Engine, string>> = {
  household: "Things found around the house",
  draw: "A phone screen or paper and pencil",
  media: "A phone for voice or photo (only with everyone's consent)",
  perform: "Nothing needed",
};
const SAFE = "Everyone joins by choice; anyone can pass. No humiliation, no forced disclosure, no unsafe physical challenges.";
const ACCESS = "Can be done seated, by voice, or by one helper for those who cannot use the phone.";

export const GAMES: Game[] = CATEGORIES.flatMap((c) =>
  (ROWS[c.id] ?? []).map(([te, en, desc, engine], i): Game => {
    const id = (c.id - 1) * 10 + i + 1;
    return {
      id,
      category: c.id,
      te,
      en,
      desc,
      psychology: c.psychology,
      inspiration: c.inspiration,
      ages: c.id === 3 || c.id === 9 || c.id === 10 ? ["youth", "family", "elders"] : ["kids", "youth", "family", "elders"],
      minPlayers: engine === "relay" || engine === "turns" || engine === "perform" ? 2 : 1,
      maxPlayers: 12,
      minutes: engine === "household" || engine === "media" ? 20 : 10,
      materials: NEEDS[engine] ?? "Nothing needed",
      engine,
      status: (PLAYABLE_IDS as readonly number[]).includes(id) ? "playable" : "catalogue",
      safety: SAFE,
      sameHouse: true,
      remote: false,
      accessibility: ACCESS,
    };
  }),
);

export const gameById = (id: number) => GAMES.find((g) => g.id === id);
export const isPlayable = (g: Game) => g.status === "playable";

export type Audience = "all" | "family" | "friends" | "kids" | "elders";
/** Dashboard filters: kids and elders by age tag; family and friends by category. */
export function gamesFor(a: Audience): Game[] {
  switch (a) {
    case "kids": return GAMES.filter((g) => g.ages.includes("kids"));
    case "elders": return GAMES.filter((g) => g.ages.includes("elders"));
    case "family": return GAMES.filter((g) => [1, 2, 4, 5, 6, 7, 8].includes(g.category));
    case "friends": return GAMES.filter((g) => [2, 3, 9, 10].includes(g.category));
    default: return GAMES;
  }
}

/** One playable game per day, same for everyone (India date). */
export function todaysGame(now: Date): Game {
  const day = Math.floor((now.getTime() + 5.5 * 3_600_000) / 86_400_000);
  const list = GAMES.filter(isPlayable);
  return list[day % list.length]!;
}

/** Fair turn order that starts from a different person each round. No ranking. */
export function turnOf(players: string[], step: number): string {
  return players[step % players.length]!;
}

// ---------- Playable game content (Telugu and English). Predefined, so no AI cost. ----------
export type Rules = { te: string; en: string; steps: { te: string; en: string }[]; end: { te: string; en: string } };
export type Prompt = { te: string; en: string };

export const APPRECIATION: Prompt = {
  te: "అందరికీ ధన్యవాదాలు! కలిసి ఆడినందుకు సంతోషం 🌼",
  en: "Thank you all! It was lovely playing together 🌼",
};

export const RULES: Record<number, Rules> = {
  11: {
    te: "ఒకరు నవ్వించడానికి ప్రయత్నిస్తారు, మిగిలినవారు నవ్వకుండా ఉండాలి. నవ్వితే అందరూ కలిసి నవ్వుకోవడమే, ఓటమి లేదు.",
    en: "One person tries to make the others laugh; the rest try to keep a straight face. If you laugh, everyone laughs together. Nobody loses.",
    steps: [
      { te: "ఆటగాళ్ల పేర్లు రాయండి", en: "Enter the players' names" },
      { te: "కార్డు చూసి, ఆ వంతు వారు నవ్వించండి", en: "Read the card; the person whose turn it is makes the others laugh" },
      { te: "తర్వాత వంతుకు వెళ్ళండి", en: "Move to the next turn" },
    ],
    end: { te: "కొన్ని వంతుల తర్వాత ఎప్పుడైనా ముగించవచ్చు", en: "End any time after a few turns" },
  },
  1: {
    te: "ఒకరు తమ ఇష్టాల గురించి మనసులో జవాబు అనుకుంటారు, మిగిలినవారు ఊహిస్తారు. సరైన జవాబు చెప్పాక అందరూ నవ్వుకుంటారు.",
    en: "One person thinks of their answer; the others guess. Reveal it and share a smile.",
    steps: [
      { te: "పేర్లు రాయండి", en: "Enter names" },
      { te: "ప్రశ్న చదవండి, వంతు వారు రహస్యంగా జవాబు అనుకోండి", en: "Read the question; the person whose turn it is thinks of an answer" },
      { te: "మిగిలినవారు ఊహించి, తర్వాత జవాబు చెప్పండి", en: "The others guess, then the answer is told" },
    ],
    end: { te: "ఎప్పుడైనా ముగించవచ్చు", en: "End any time" },
  },
  36: {
    te: "ఒక్కొక్కరు ఒక్క వాక్యం చేర్చి కథను కొనసాగిస్తారు. మొదటి వాక్యం కార్డు నుంచి వస్తుంది.",
    en: "Each person adds one sentence to continue the story. The first sentence comes from a card.",
    steps: [
      { te: "పేర్లు రాయండి", en: "Enter names" },
      { te: "మీ వంతులో ఒక్క వాక్యం రాయండి", en: "On your turn, write one sentence" },
      { te: "కథ పూర్తయ్యాక ఒకరు చదివి వినిపించండి", en: "When done, one person reads the story aloud" },
    ],
    end: { te: "ప్రతి ఒక్కరు 2 సార్లు చేర్చాక ముగించండి", en: "Finish after everyone has added twice" },
  },
  2: {
    te: "పెద్దవారు తమ బాల్యం గురించి ఆధారాలు చెబుతారు, పిల్లలు ఊహిస్తారు. పెద్దవారు మాట్లాడలేకపోతే ఎవరైనా సహాయం చేయవచ్చు.",
    en: "Grandparents give clues about their childhood; the children guess. A helper may speak for anyone who prefers.",
    steps: [
      { te: "కార్డు చదివి పెద్దవారికి వినిపించండి", en: "Read the card aloud to the elder" },
      { te: "వారు జ్ఞాపకం చెబుతారు", en: "They share a memory" },
      { te: "అందరూ ఒక ప్రశ్న అడగవచ్చు", en: "Everyone may ask one question" },
    ],
    end: { te: "పెద్దవారికి ధన్యవాదాలు చెప్పి ముగించండి", en: "Thank the elder and finish" },
  },
  31: {
    te: "ఒక్కొక్కరు ఒక్క గీత గీస్తారు. అందరి గీతలతో ఒక చిత్రం తయారవుతుంది.",
    en: "Each person adds one line. Together the lines become one picture.",
    steps: [
      { te: "పేర్లు రాయండి", en: "Enter names" },
      { te: "మీ వంతులో వేలితో ఒక్క గీత గీయండి", en: "On your turn, draw one line with your finger" },
      { te: "అందరూ గీశాక చిత్రానికి పేరు పెట్టండి", en: "When all have drawn, give the picture a name" },
    ],
    end: { te: "మూడు రౌండ్ల తర్వాత ముగించండి", en: "Finish after three rounds" },
  },
  47: {
    te: "ఇంట్లో ఆధారాలకు తగిన వస్తువులు వెతకండి. కనబడగానే టిక్ పెట్టండి. కలిసి వెతకవచ్చు.",
    en: "Find objects around the house that match the clues. Tick each one. You can search together.",
    steps: [
      { te: "ఆధారం చదవండి", en: "Read a clue" },
      { te: "ఇంట్లో వెతికి తీసుకురండి", en: "Find it in the house" },
      { te: "టిక్ పెట్టండి. పరుగెత్తవద్దు, జాగ్రత్తగా", en: "Tick it. Walk, don't run" },
    ],
    end: { te: "అన్నీ దొరికితే లేదా సమయం అయితే ముగించండి", en: "Finish when all are found or time is up" },
  },
  82: {
    te: "ఒక్కొక్కరు పాట, నాట్యం, నటన లేదా కథ చూపిస్తారు. వద్దనుకుంటే వదిలేయవచ్చు. చప్పట్లు మాత్రమే, పోటీ లేదు.",
    en: "Each person sings, dances, acts or tells a story. You may pass. Only applause, no contest.",
    steps: [
      { te: "పేర్లు రాయండి", en: "Enter names" },
      { te: "వంతు వచ్చినవారు ప్రదర్శన ఇవ్వండి", en: "The person whose turn it is performs" },
      { te: "అందరూ చప్పట్లు కొట్టండి", en: "Everyone applauds" },
    ],
    end: { te: "అందరి వంతు అయ్యాక ముగించండి", en: "Finish when everyone has had a turn" },
  },
  20: {
    te: "ఒక సమస్య వస్తుంది. తెనాలి రాముడిలా తెలివైన, సరదా పరిష్కారం ఆలోచించండి.",
    en: "A problem appears. Think of a clever, funny solution, Tenali Rama style.",
    steps: [
      { te: "సమస్య చదవండి", en: "Read the problem" },
      { te: "వంతు వారు పరిష్కారం చెప్పండి", en: "The person whose turn it is gives a solution" },
      { te: "అందరూ నవ్వి మెచ్చుకోండి", en: "Everyone smiles and appreciates it" },
    ],
    end: { te: "ఎప్పుడైనా ముగించవచ్చు", en: "End any time" },
  },
  51: {
    te: "ఈ రోజు ఎవరికీ తెలియకుండా ఒక చిన్న మంచి పని చేయండి. చేశాక టిక్ పెట్టండి. ఎవరూ ఎవరినీ పోల్చరు.",
    en: "Do one small kind thing today without telling anyone. Tick it when done. No comparing.",
    steps: [
      { te: "ఒక ఆలోచన ఎంచుకోండి", en: "Pick an idea" },
      { te: "ఈ రోజే చేయండి", en: "Do it today" },
      { te: "చేశాక మనసులో ఆనందం గమనించండి", en: "Notice the good feeling afterwards" },
    ],
    end: { te: "ఎప్పుడైనా ముగించవచ్చు", en: "End any time" },
  },
  91: {
    te: "ఈ రోజు జరిగిన మూడు మంచి విషయాలు చెప్పండి. చిన్నవైనా సరే.",
    en: "Share three good things that happened today, however small.",
    steps: [
      { te: "పేర్లు రాయండి", en: "Enter names" },
      { te: "వంతు వారు ఒక మంచి విషయం చెప్పండి", en: "The person whose turn it is shares one good thing" },
      { te: "మూడు రౌండ్లు చేయండి", en: "Do three rounds" },
    ],
    end: { te: "మూడు రౌండ్ల తర్వాత ముగించండి", en: "Finish after three rounds" },
  },
};

export const DECKS: Record<number, Prompt[]> = {
  11: [
    { te: "ఒక జంతువులా శబ్దం చేయండి", en: "Make the sound of an animal" },
    { te: "ముఖం పెట్టి 'నేను చాలా గంభీరం' అని చెప్పండి", en: "Say 'I am very serious' with a funny face" },
    { te: "రెండు వింత పేర్లు కలిపి ఒక కొత్త పేరు చెప్పండి", en: "Mix two odd names into a new one" },
    { te: "ఇంట్లో ఒక వస్తువుతో మాట్లాడండి", en: "Have a chat with a household object" },
    { te: "మీ నడకను నెమ్మదిగా చూపించండి", en: "Show your walk in slow motion" },
    { te: "ఒక సరదా జోక్ చెప్పండి", en: "Tell a gentle joke" },
    { te: "అమ్మ పిలిచే స్వరాన్ని అనుకరించండి (ఆమె ఒప్పుకుంటే)", en: "Imitate how someone calls dinner (if they agree)" },
    { te: "ఒక పండు పేరు కోతిలా చెప్పండి", en: "Say a fruit's name like a monkey" },
  ],
  1: [
    { te: "నాకు ఇష్టమైన వంటకం ఏది?", en: "What is my favourite dish?" },
    { te: "నాకు ఇష్టమైన రంగు ఏది?", en: "What is my favourite colour?" },
    { te: "నా ఇష్టమైన పాట లేదా సినిమా?", en: "My favourite song or film?" },
    { te: "నాకు చిన్నప్పుడు భయం దేనికి?", en: "What scared me as a child?" },
    { te: "నాకు సెలవు రోజున ఇష్టమైన పని?", en: "My favourite thing on a holiday?" },
    { te: "నేను వెళ్లాలనుకునే ప్రదేశం?", en: "A place I would love to visit?" },
  ],
  2: [
    { te: "మీ చిన్నప్పుడు ఇష్టమైన ఆట ఏది?", en: "What was your favourite childhood game?" },
    { te: "మీ ఇంట్లో పండుగ ఎలా ఉండేది?", en: "What were festivals like in your home?" },
    { te: "బడికి ఎలా వెళ్ళేవారు?", en: "How did you go to school?" },
    { te: "మీకు ఇష్టమైన చిన్ననాటి తిండి?", en: "A favourite food from childhood?" },
    { te: "మీ స్నేహితుడితో ఒక సరదా సంఘటన చెప్పండి", en: "Tell a funny moment with a friend" },
    { te: "ఇప్పటి పిల్లలకు మీరు నేర్పాలనుకునే ఒక మాట?", en: "One thing you would teach children today?" },
  ],
  82: [
    { te: "ఒక పాట పాడండి", en: "Sing a song" },
    { te: "ఒక చిన్న నాట్యం చేయండి", en: "Do a little dance" },
    { te: "ఒక జోక్ లేదా కథ చెప్పండి", en: "Tell a joke or a short story" },
    { te: "ఒక పద్యం లేదా శ్లోకం చదవండి", en: "Recite a verse" },
    { te: "ఒక జంతువును నటించండి", en: "Act like an animal" },
    { te: "మీ ప్రతిభ ఏదైనా చూపించండి", en: "Show any talent you like" },
  ],
  20: [
    { te: "ఇంట్లో ఎలుక వచ్చింది. తెలివిగా ఎలా పంపాలి?", en: "A mouse is in the house. How to send it away cleverly?" },
    { te: "మామిడి చెట్టు కాయలు ఎక్కువ, తోటమాలి అలసిపోయాడు. సలహా ఇవ్వండి", en: "The mango tree has too many fruits and the gardener is tired. Advise him" },
    { te: "రాజు నిద్ర పోవడం లేదు. ఏం చేయాలి?", en: "The king cannot sleep. What can be done?" },
    { te: "ఇద్దరు పిల్లలు ఒకే బొమ్మ కావాలంటున్నారు. న్యాయంగా ఎలా?", en: "Two children want the same toy. How to be fair?" },
    { te: "వాన వచ్చి గొడుగు లేదు. ఎలా ఇల్లు చేరాలి?", en: "It rains and there is no umbrella. How to get home?" },
    { te: "చాలా మంది అతిథులు, భోజనం కొంచెం. ఏం చేద్దాం?", en: "Many guests and little food. What now?" },
  ],
  91: [
    { te: "ఈ రోజు నాకు నచ్చిన ఒక విషయం", en: "One thing I liked today" },
    { te: "ఈ రోజు నాకు సాయం చేసిన వారు", en: "Someone who helped me today" },
    { te: "ఈ రోజు నేను నేర్చుకున్నది", en: "Something I learned today" },
  ],
};

export const STORY_STARTS: Prompt[] = [
  { te: "ఒక ఊరిలో ఒక చిన్న పిట్ట ఉండేది...", en: "In a village there lived a little bird..." },
  { te: "ఒకరోజు ఉదయం ఆకాశంలో ఒక వింత మేఘం కనిపించింది...", en: "One morning a strange cloud appeared in the sky..." },
  { te: "తాతగారి పెట్టెలో ఒక పాత తాళం చెవి దొరికింది...", en: "An old key was found in grandfather's trunk..." },
];

export const HUNT_CLUES: Prompt[] = [
  { te: "ఎరుపు రంగులో ఒక వస్తువు", en: "Something red" },
  { te: "నీళ్లు తాగడానికి ఉపయోగించేది", en: "Something you drink water from" },
  { te: "కాగితంతో చేసినది", en: "Something made of paper" },
  { te: "గుండ్రంగా ఉన్నది", en: "Something round" },
  { te: "వంటింట్లో వాసన వచ్చేది", en: "Something in the kitchen with a smell" },
  { te: "పాతదైన, కథ ఉన్న వస్తువు", en: "Something old with a story" },
];

export const KIND_IDEAS: Prompt[] = [
  { te: "ఇంట్లో ఒకరి పని ఎవరికీ చెప్పకుండా చేయండి", en: "Quietly do someone's chore at home" },
  { te: "పక్షులకు నీరు పెట్టండి", en: "Put out water for birds" },
  { te: "పెద్దవారికి ఒక మంచి మాట చెప్పండి", en: "Say something kind to an elder" },
  { te: "ఎవరికైనా ఒక చిన్న ఉత్తరం రాయండి", en: "Write a short note to someone" },
  { te: "ఒకరికి టీ లేదా నీళ్లు తెచ్చి ఇవ్వండి", en: "Bring someone tea or water" },
  { te: "పొరుగువారికి నవ్వుతూ నమస్కారం చెప్పండి", en: "Greet a neighbour with a smile" },
];

export const PLAYER_COLORS = ["#b4443c", "#2f7bd8", "#2f8f6b", "#8e4aa8", "#d9693a", "#1f87a8"];

/** Invitation text for sharing the module (private rooms with their own links need a migration, shown to the owner first). */
export function inviteText(url: string): string {
  return `ఆనంద వేదికలో కలిసి ఆడుదాం · Let's play together on Ananda Vedika: ${url}`;
}
