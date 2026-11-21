// A medicine list said in one go (owner, 21 Nov 2026: "try the same with the chemist feature" — one sentence,
// the app divides it). "Dolo 650 10 strips Pan 40 5 strips and Telma 40 two" → three lines with quantities.
// Rules only, English + Telugu (+ common Hindi) number words, no AI. Used for the shortage list and the
// distributor order. How a line ends: a comma, "and"/"మరియు", a number + unit ("10 strips"), or two numbers in a
// row ("Pan 40 5"). Quantity: the number with a unit; else a number said before the name ("10 Dolo"); else the
// last of two numbers after the name; else 1 (one number after a name is its strength: "Dolo 650").
export type SpokenLine = { name: string; qty: number };
export const MAX_SPOKEN_LINES = 50;

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
  "ఒకటి": 1, "ఒక": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "అయిదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9,
  "పది": 10, "పదిహేను": 15, "ఇరవై": 20, "ముప్పై": 30, "నలభై": 40, "యాభై": 50, "వంద": 100,
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "दस": 10, "बीस": 20,
};
const UNIT = /^(strips?|tabs?|tablets?|boxes|box|bottles?|nos?|pcs?|pieces?|packs?|packets?|units?|vials?|tubes?|స్ట్రిప్స్|స్ట్రిప్|స్ట్రిప్పులు|పెట్టెలు|పెట్టె|బాటిల్స్|బాటిల్|సీసాలు|అట్టలు|అట్ట)$/;
const SEP = /^(and|plus|also|then|మరియు|ఇంకా|और)$/;
const LEAD = /^(shortage|shortages|order|orders|need|needed|send|please|add|కావాలి|ఆర్డర్|షార్టేజ్|తక్కువ|పంపండి)$/;

type Tok = { k: "w" | "n" | "u"; s: string; n?: number };
const num = (w: string): number | null => (/^\d{1,5}$/.test(w) ? Number(w) : WORDS[w] ?? null);

function lineOf(g: Tok[]): SpokenLine | null {
  const names = g.filter((t) => t.k === "w");
  if (!names.length) return null;
  const firstWord = g.findIndex((t) => t.k === "w");
  let qtyAt = g.findIndex((t, i) => t.k === "n" && g[i + 1]?.k === "u");
  if (qtyAt < 0 && firstWord > 0 && g[0]!.k === "n") qtyAt = 0;
  if (qtyAt < 0) {
    const tail = g.slice(firstWord).map((t, i) => ({ t, i: i + firstWord })).filter((x) => x.t.k === "n");
    if (tail.length >= 2) qtyAt = tail[tail.length - 1]!.i;
  }
  const qty = qtyAt >= 0 ? g[qtyAt]!.n! : 1;
  const name = g.filter((t, i) => i !== qtyAt && t.k !== "u").map((t) => t.s).join(" ").slice(0, 200).trim();
  return name ? { name, qty: qty > 0 && qty <= 100000 ? qty : 1 } : null;
}

export function parseSpokenList(raw: string): SpokenLine[] {
  const words = raw.normalize("NFC").toLowerCase()
    .replace(/(\d)\s*(strips?|tabs?|boxes|box|nos?|pcs?)\b/g, "$1 $2")
    .replace(/[×x*]\s*(\d)/g, " $1")
    .replace(/(\d)\s*[×x*](?=\s)/g, "$1")
    .replace(/:(?!\d)/g, " ")
    .replace(/[,;\n](?!\d)|\.(?!\d)/g, " , ")
    .split(/\s+/).filter(Boolean);
  const groups: Tok[][] = [];
  let cur: Tok[] = [];
  const end = () => { if (cur.length) groups.push(cur); cur = []; };
  // A group is finished when it already has a name and then a quantity ("10 strips" or two numbers in a row).
  const finished = () => {
    if (!cur.some((t) => t.k === "w")) return false;
    const last = cur[cur.length - 1], prev = cur[cur.length - 2];
    return last?.k === "u" || (last?.k === "n" && prev?.k === "n");
  };
  for (const w of words) {
    if (w === "," || SEP.test(w)) { end(); continue; }
    if (!cur.length && LEAD.test(w)) continue;
    const n = num(w);
    if (n !== null) { cur.push({ k: "n", s: w, n }); continue; }
    if (UNIT.test(w)) { if (cur[cur.length - 1]?.k === "n") cur.push({ k: "u", s: w }); continue; }
    if (finished()) end();
    cur.push({ k: "w", s: w });
  }
  end();
  return groups.map(lineOf).filter((x): x is SpokenLine => !!x).slice(0, MAX_SPOKEN_LINES);
}
