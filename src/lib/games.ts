// Light games for drivers (only when parked), youngsters, job seekers and families. Pass-and-play on one phone, no
// server, no money, no betting, no chat with strangers. Pure rules here; tests: games.test.ts.

export type Cell = "X" | "O" | null;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** Tic-tac-toe result: "X" / "O" wins, "draw" when the board is full, null while still playing. */
export function tttWinner(b: Cell[]): "X" | "O" | "draw" | null {
  for (const [a, c, d] of LINES) if (b[a!] && b[a!] === b[c!] && b[a!] === b[d!]) return b[a!]!;
  return b.every(Boolean) ? "draw" : null;
}

/** Memory cards: each symbol twice, shuffled with the given random source. */
export function memoryDeck(symbols: string[], rnd: () => number = Math.random): string[] {
  const deck = [...symbols, ...symbols];
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j]!, deck[i]!]; }
  return deck;
}
export const MEMORY_SYMBOLS = ["అ", "ఆ", "ఇ", "ఈ", "ఉ", "ఊ"]; // Telugu vowels: learning while playing

export type Q = { q: string; options: [string, string, string]; answer: 0 | 1 | 2 };

// Telugu words → meaning. Simple, checked everyday words.
export const TELUGU_QUIZ: Q[] = [
  { q: "'నీరు' అంటే? · 'neeru' means?", options: ["Water", "Fire", "Tree"], answer: 0 },
  { q: "'ఆకాశం' అంటే? · 'aakaasam' means?", options: ["Earth", "Sky", "River"], answer: 1 },
  { q: "'ఏడు' ఏ సంఖ్య? · 'edu' is which number?", options: ["5", "9", "7"], answer: 2 },
  { q: "'ఆదివారం' అంటే? · 'aadivaaram' means?", options: ["Sunday", "Monday", "Friday"], answer: 0 },
  { q: "'ఎరుపు' ఏ రంగు? · 'erupu' is which colour?", options: ["Green", "Red", "Blue"], answer: 1 },
  { q: "'పుస్తకం' అంటే? · 'pustakam' means?", options: ["Pen", "Bag", "Book"], answer: 2 },
  { q: "'చెట్టు' అంటే? · 'chettu' means?", options: ["Tree", "Stone", "Road"], answer: 0 },
  { q: "'ఇల్లు' అంటే? · 'illu' means?", options: ["School", "House", "Shop"], answer: 1 },
  { q: "'పది' ఏ సంఖ్య? · 'padi' is which number?", options: ["100", "2", "10"], answer: 2 },
  { q: "'పండు' అంటే? · 'pandu' means?", options: ["Fruit", "Flower", "Leaf"], answer: 0 },
];

// Telangana facts (state symbols and well-known places), each checked against official/state sources.
export const LOCAL_QUIZ: Q[] = [
  { q: "తెలంగాణ రాష్ట్రం ఏర్పడిన రోజు? · Telangana was formed on?", options: ["2 June 2014", "15 August 1947", "1 November 1956"], answer: 0 },
  { q: "తెలంగాణ రాష్ట్ర పక్షి? · State bird of Telangana?", options: ["Peacock", "Palapitta (Indian roller)", "Parrot"], answer: 1 },
  { q: "తెలంగాణ రాష్ట్ర పుష్పం? · State flower?", options: ["Lotus", "Rose", "Tangedu"], answer: 2 },
  { q: "తెలంగాణ రాష్ట్ర పండుగ? · State festival?", options: ["Bathukamma", "Onam", "Pongal"], answer: 0 },
  { q: "రామప్ప దేవాలయం ఏ జిల్లాలో ఉంది? · Ramappa temple is in?", options: ["Karimnagar", "Mulugu", "Nizamabad"], answer: 1 },
  { q: "తెలంగాణలో అతి పెద్ద నది? · Biggest river in Telangana?", options: ["Krishna", "Musi", "Godavari"], answer: 2 },
  { q: "తెలంగాణ రాష్ట్ర జంతువు? · State animal?", options: ["Jinka (spotted deer)", "Tiger", "Elephant"], answer: 0 },
  { q: "చార్మినార్ ఏ నగరంలో ఉంది? · Charminar is in?", options: ["Warangal", "Hyderabad", "Karimnagar"], answer: 1 },
  { q: "తెలంగాణ రాష్ట్ర చెట్టు? · State tree?", options: ["Banyan", "Neem", "Jammi"], answer: 2 },
  { q: "లోయర్ మానేరు డ్యామ్ ఏ పట్టణం దగ్గర ఉంది? · Lower Manair Dam is near?", options: ["Karimnagar", "Adilabad", "Khammam"], answer: 0 },
];

/** A fresh round: n questions picked without repeats. */
export function quizRound(bank: Q[], n = 5, rnd: () => number = Math.random): Q[] {
  const idx = bank.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j]!, idx[i]!]; }
  return idx.slice(0, Math.min(n, bank.length)).map((i) => bank[i]!);
}

/** Driver games open only when the auto is safely parked: the driver said so, is not online or on a ride, and the
 *  phone is not moving (speed over ~7 km/h locks again). */
export function parkedOk(s: { saidParked: boolean; online: boolean; onRide: boolean; speedMs: number | null }): boolean {
  return s.saidParked && !s.online && !s.onRide && (s.speedMs === null || s.speedMs < 2);
}
