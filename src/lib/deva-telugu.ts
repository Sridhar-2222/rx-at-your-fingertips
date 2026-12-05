// Sanskrit written in Devanagari → the same sounds in Telugu script. Mechanical, letter by letter: the two Unicode blocks
// share one layout (Telugu = Devanagari + 0x300), so this changes the script only, never a word. Used by the Sanatana
// knowledge library so a devotee reads the original verse in Telugu letters. Not a translation.
const SHIFT = 0x0c00 - 0x0900;

// Devanagari code points whose shifted position is a real Telugu letter with the same sound.
const SAME = (c: number) =>
  (c >= 0x0901 && c <= 0x0903) || // candrabindu, anusvara, visarga
  (c >= 0x0905 && c <= 0x090c) || // a … vocalic l
  c === 0x090f ||
  c === 0x0910 ||
  c === 0x0913 ||
  c === 0x0914 || // e ai o au (Sanskrit e and o are long)
  (c >= 0x0915 && c <= 0x0928) || // ka … na
  (c >= 0x092a && c <= 0x0930) || // pa … ra
  c === 0x0932 ||
  c === 0x0933 || // la, lla
  (c >= 0x0935 && c <= 0x0939) || // va … ha
  c === 0x093d || // avagraha
  (c >= 0x093e && c <= 0x0944) || // vowel signs aa … vocalic rr
  c === 0x0947 ||
  c === 0x0948 ||
  c === 0x094b ||
  c === 0x094c ||
  c === 0x094d || // e ai o au signs, virama
  c === 0x0960 ||
  c === 0x0961 || // vocalic rr, ll
  (c >= 0x0966 && c <= 0x096f); // digits

const SPECIAL: Record<number, string> = {
  0x0950: "ఓం", // om sign has no single Telugu letter
  0x0964: "।", // danda and double danda are kept: Telugu printing of Sanskrit verses uses them too
  0x0965: "॥",
  0x093c: "", // nukta is not a Sanskrit sound; in verse text it is a typing slip, so it is dropped (and reported)
};

export type Converted = { text: string; unmapped: string[]; dropped: number };

export function devaToTelugu(input: string): Converted {
  let text = "";
  const unmapped = new Set<string>();
  let dropped = 0;
  for (const ch of input) {
    const c = ch.codePointAt(0)!;
    if (c < 0x0900 || c > 0x097f) text += ch;
    else if (SAME(c)) text += String.fromCodePoint(c + SHIFT);
    else if (c in SPECIAL) {
      text += SPECIAL[c];
      if (c === 0x093c) dropped++;
    } else {
      text += ch; // left as it is, and named, so a person can decide
      unmapped.add(ch);
    }
  }
  return { text, unmapped: [...unmapped], dropped };
}
