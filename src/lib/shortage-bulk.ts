// Shortage list "Add many at once": turns a pasted list, a CSV/Excel sheet, or Meta AI's reply to a photo of a
// handwritten list into shortage lines the person checks before adding. Nothing is saved until they tap Add all.
export type ShortageLine = { name: string; qty: number; note: string };
export const MAX_BULK_LINES = 200;

const HEADER =
  /^(s\.?\s*no\.?|sl\.?\s*no\.?|#|medicine|medicines|(medicine |product |item )?name|product|item|items|qty|quantity|note|notes)$/i;
const HEADER_LINE = /^(medicine|product|item|drug)?\s*names?\b.*\b(qty|quantity)\b/i;
const isNumber = (s: string) => /^\d+(\.\d+)?$/.test(s.trim());
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

function make(name: string, qty: string | undefined, note = ""): ShortageLine | null {
  const n = tidy(name)
    .replace(/^[-–•*·]+\s*/, "")
    .slice(0, 200);
  if (!n || HEADER.test(n) || isNumber(n)) return null;
  const q = qty && isNumber(qty) ? Number(qty) : 1;
  return { name: n, qty: q > 0 && q <= 100000 ? q : 1, note: tidy(note).slice(0, 300) };
}

/** One line of text: "Dolo 650 | 10 | note", "Dolo 650, 10", "Dolo 650 - 10", "Dolo 650 x 10", "10 x Dolo 650" or just a name (qty 1). */
export function parseShortageLine(raw: string): ShortageLine | null {
  let line = tidy(raw)
    .replace(/^\(?\d{1,3}[).]\s+/, "")
    .replace(/^[-–•*·]+\s*/, "");
  if (!line || HEADER_LINE.test(line)) return null;
  if (/[|\t]/.test(line) || line.split(",").length >= 2) {
    const parts = line.split(/[|\t]|,(?![^(]*\))/).map(tidy);
    const qi = parts.findIndex(
      (p, i) => i > 0 && isNumber(p.replace(/\s*(strips?|tabs?|boxes?|nos?|pcs?)\.?$/i, "")),
    );
    if (qi > 0) {
      const qty = parts[qi]!.replace(/\s*(strips?|tabs?|boxes?|nos?|pcs?)\.?$/i, "");
      return make(parts.slice(0, qi).join(", "), qty, parts.slice(qi + 1).join(", "));
    }
    if (parts.length >= 2 && !/[|\t]/.test(line)) line = parts.join(", ");
    else return make(parts[0] ?? "", undefined, parts.slice(1).join(", "));
  }
  const unit = "(?:\\s*(?:strips?|tabs?|boxes?|nos?|pcs?)\\.?)?";
  const tail = line.match(
    new RegExp(
      `^(.+?)(?:\\s+[-–]\\s*|\\s*[:=]\\s*|\\s*(?:\\bx\\b|×|\\*)\\s*|\\s+qty\\s*)(\\d+(?:\\.\\d+)?)${unit}$`,
      "i",
    ),
  );
  if (tail) return make(tail[1]!, tail[2]);
  const lead = line.match(new RegExp(`^(\\d+(?:\\.\\d+)?)${unit}\\s*(?:x|×|\\*)\\s*(.+)$`, "i"));
  if (lead) return make(lead[2]!, lead[1]);
  return make(line, undefined);
}

/** Many lines of text (pasted, a .txt file, or Meta AI's reply). */
export function parseShortageText(text: string): ShortageLine[] {
  const out: ShortageLine[] = [];
  for (const raw of text.split(/\r?\n/)) {
    if (/^(here|sure|i |note:|```)/i.test(raw.trim())) continue;
    const l = parseShortageLine(raw.replace(/```/g, ""));
    if (l) out.push(l);
    if (out.length >= MAX_BULK_LINES) break;
  }
  return out;
}

/** Rows from a CSV or Excel sheet. Uses the header row when it names the columns, else name, qty, note in order. */
export function shortageRowsToLines(rows: unknown[][]): ShortageLine[] {
  const cells = rows.map((r) => (r ?? []).map((c) => (c == null ? "" : tidy(String(c)))));
  const head = cells[0] ?? [];
  const find = (re: RegExp) => head.findIndex((h) => re.test(h));
  let ni = find(/^(medicine|medicines|name|product|item|drug|description)/i);
  let qi = find(/^(qty|quantity|order qty|required|need)/i);
  let oi = find(/^(note|notes|remark|remarks)/i);
  const hasHeader = ni >= 0;
  if (!hasHeader) {
    ni = 0;
    qi = 1;
    oi = 2;
  }
  const out: ShortageLine[] = [];
  for (const r of cells.slice(hasHeader ? 1 : 0)) {
    const l = make(r[ni] ?? "", qi >= 0 ? r[qi] : undefined, oi >= 0 ? (r[oi] ?? "") : "");
    if (l) out.push(l);
    if (out.length >= MAX_BULK_LINES) break;
  }
  return out;
}

/** Fixed instruction sent with a photo of a handwritten shortage list to the Meta AI app. */
export const SHORTAGE_META_PROMPT = [
  "Read this handwritten medicine shortage list.",
  "Reply ONLY with one line per medicine in this exact format, with no other words:",
  "medicine name | quantity",
  "If the quantity is not written, write 1. Keep strengths like 650 or 500mg in the name.",
].join("\n");

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });
export const bulkUi = {
  title: p("Add many at once", "ఒకేసారి చాలా చేర్చండి"),
  photo: p("Photo of the list", "జాబితా ఫోటో"),
  file: p("Excel / CSV / text file", "Excel / CSV / టెక్స్ట్ ఫైల్"),
  photoHow: p(
    "Choose a photo from the gallery. It opens the Share list: pick Meta AI and send. Copy Meta AI's reply and paste it below.",
    "గ్యాలరీ నుండి ఫోటో ఎంచుకోండి. షేర్ జాబితా తెరుచుకుంటుంది: Meta AI ఎంచుకుని పంపండి. Meta AI జవాబు కాపీ చేసి కింద పేస్ట్ చేయండి.",
  ),
  noShare: p(
    "This phone cannot share from here. The instruction is copied: open the Meta AI app, paste it and attach the photo.",
    "ఈ ఫోన్ ఇక్కడి నుండి పంపలేదు. సూచన కాపీ అయింది: Meta AI యాప్ తెరిచి, పేస్ట్ చేసి, ఫోటో జత చేయండి.",
  ),
  paste: p(
    "Or paste / type the list (one medicine per line, e.g. Dolo 650 - 10)",
    "లేదా జాబితా పేస్ట్ / టైప్ చేయండి (ఒక్కో లైన్‌లో ఒక మందు, ఉదా. Dolo 650 - 10)",
  ),
  read: p("Show the list", "జాబితా చూపించండి"),
  check: p(
    "Check the list, remove wrong lines, then add.",
    "జాబితా చూడండి, తప్పు లైన్లు తీసివేసి, తర్వాత చేర్చండి.",
  ),
  addAll: p("Add all", "అన్నీ చేర్చండి"),
  added: p("Added to the shortage list.", "కొరత జాబితాలో చేర్చబడ్డాయి."),
  nothing: p(
    "No medicines found. Check the file or the pasted text.",
    "మందులు కనబడలేదు. ఫైల్ లేదా పేస్ట్ చేసిన టెక్స్ట్ చూడండి.",
  ),
  badFile: p(
    "This file cannot be read here. Use a photo, Excel (.xlsx), CSV or text file.",
    "ఈ ఫైల్ ఇక్కడ చదవలేము. ఫోటో, Excel (.xlsx), CSV లేదా టెక్స్ట్ ఫైల్ వాడండి.",
  ),
  remove: p("Remove", "తీసివేయండి"),
};
