// Free photo reading through the chemist's OWN Meta AI (owner requests 5 and 7 Nov 2026): the Meta AI app on the
// phone screen first, WhatsApp's Meta AI chat as a fallback. Meta offers no API for the consumer Meta AI, so the
// app hands over instead: it shares the saved photos plus a fixed instruction through the phone's share list, the
// person picks the Meta AI app (or WhatsApp → Meta AI), sends, copies the reply and pastes it here.
// The reply is parsed strictly; "?" or anything unclear becomes an empty field to check. Results only fill EMPTY
// fields (applyReading) and nothing is saved until the person confirms, exactly like the other readers.
// Only for product labels and purchase bills: sales slips and prescriptions can carry patient names.
import type { ReadFields } from "./chemist-capture";
import { parseExpiry } from "./label-reading";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type MetaKind = "product" | "purchase";

export const META_PROMPT: Record<MetaKind, string> = {
  product: [
    "Read the medicine label in this photo.",
    "Reply ONLY in this exact format, with no other words:",
    "PRODUCT: <name with strength>",
    "PACK: <pack size>",
    "BATCH: <batch number>",
    "EXPIRY: <MM/YYYY>",
    "MRP: <number only>",
    "Write ? for anything you cannot read clearly. Do not guess.",
  ].join("\n"),
  purchase: [
    "Read this medicine purchase invoice photo.",
    "Reply ONLY in this exact format, with no other words:",
    "SUPPLIER: <supplier name>",
    "INVOICE: <invoice number>",
    "DATE: <DD/MM/YYYY>",
    "ITEMS:",
    "<product name with strength> | <pack> | <batch> | <expiry MM/YYYY> | <quantity> | <rate per unit> | <MRP>",
    "Write one line per item. Count free quantity separately only if printed. Write ? for anything you cannot read clearly. Do not guess.",
  ].join("\n"),
};

const clean = (s: string) =>
  s
    .replace(/[*_`]+/g, "")
    .replace(/^\s*(?:[-•–]|\d+[.)])\s+/, "")
    .trim();
const blank = (v: string | undefined) => {
  const t = (v ?? "").trim();
  return !t ||
    /^[?]+$/.test(t) ||
    /^(n\/?a|nil|none|unknown|not (?:visible|clear|readable))$/i.test(t)
    ? ""
    : t;
};
const number = (v: string | undefined): string => {
  const t = blank(v)
    .replace(/₹|rs\.?|inr|,/gi, "")
    .trim();
  return /^\d+(\.\d+)?$/.test(t) ? t : "";
};
/** DD/MM/YYYY, DD-MM-YY, YYYY-MM-DD → ISO date; anything else → "". */
export function bill_date(v: string | undefined): string {
  const t = blank(v);
  let y: number, m: number, d: number;
  let r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (r) [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(t))) {
    [d, m, y] = [Number(r[1]), Number(r[2]), Number(r[3])];
    if (y < 100) y += 2000;
  } else return "";
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
    ? dt.toISOString().slice(0, 10)
    : "";
}
const expiry = (v: string | undefined) => {
  const t = blank(v);
  return t ? (parseExpiry(t) ?? "") : "";
};

export type MetaParse = { fields: ReadFields; items: number; unclear: string[]; ok: boolean };

/** Reads a pasted Meta AI reply. ok=false when nothing usable was found (wrong message pasted). */
export function parseMetaReply(kind: MetaKind, text: string): MetaParse {
  const lines = text.replace(/\r/g, "").split("\n").map(clean).filter(Boolean);
  const keyed = new Map<string, string>();
  const rows: string[][] = [];
  for (const l of lines) {
    if (l.includes("|")) {
      const cells = l.split("|").map((c) => c.trim());
      if (cells[0] === "") cells.shift();
      if (cells.at(-1) === "") cells.pop();
      if (cells.length >= 5 && !/^product/i.test(cells[0]!) && !/^-+$/.test(cells[0]!))
        rows.push(cells);
      continue;
    }
    const m = /^([A-Za-z ]{2,20}):\s*(.*)$/.exec(l);
    if (m) keyed.set(m[1]!.trim().toUpperCase(), m[2]!.trim());
  }
  const unclear: string[] = [];
  const need = (label: string, raw: string | undefined, value: string) => {
    if (raw !== undefined && !value) unclear.push(label);
    return value;
  };
  if (kind === "product") {
    const name = need("product", keyed.get("PRODUCT"), blank(keyed.get("PRODUCT")));
    const fields: ReadFields = {
      product_name: name,
      pack: need("pack", keyed.get("PACK"), blank(keyed.get("PACK"))),
      batch: need("batch", keyed.get("BATCH"), blank(keyed.get("BATCH"))),
      expiry_date: need("expiry", keyed.get("EXPIRY"), expiry(keyed.get("EXPIRY"))),
      mrp: need("MRP", keyed.get("MRP"), number(keyed.get("MRP"))),
    };
    const ok = [fields.product_name, fields.batch, fields.expiry_date, fields.mrp].some(Boolean);
    return { fields, items: ok ? 1 : 0, unclear, ok };
  }
  const items = rows
    .slice(0, 60)
    .map((c, i) => {
      const [name, pack, batch, exp, qty, rate, mrp] = c;
      const line = {
        product_name: blank(name),
        pack: blank(pack),
        batch: blank(batch),
        expiry_date: expiry(exp),
        quantity: number(qty),
        rate: number(rate),
        mrp: number(mrp),
      };
      const missing = (
        ["product_name", "batch", "expiry_date", "quantity", "rate"] as const
      ).filter((k) => !line[k]);
      if (missing.length)
        unclear.push(
          `${i + 1}: ${missing.map((k) => k.replace("_date", "").replace("_name", "")).join(", ")}`,
        );
      return line;
    })
    .filter((l) => l.product_name || l.quantity);
  const fields: ReadFields = {
    supplier: need("supplier", keyed.get("SUPPLIER"), blank(keyed.get("SUPPLIER"))),
    invoice: need("invoice", keyed.get("INVOICE"), blank(keyed.get("INVOICE"))),
    date: need("date", keyed.get("DATE"), bill_date(keyed.get("DATE"))),
    lines: items,
  };
  return {
    fields,
    items: items.length,
    unclear,
    ok: items.length > 0 || !!fields.supplier || !!fields.invoice,
  };
}

/** Products sent to Meta AI in one go (one label photo each). Kept small so the reply stays in order and readable. */
export const META_BATCH_MAX = 10; // owner checked on a real phone, 7 Nov 2026: the Meta AI app takes 10 photos at once

/** One instruction for several label photos; the reply comes back as numbered blocks #1, #2, … */
export function metaBatchPrompt(n: number): string {
  return [
    `I am sending ${n} photos of medicine labels, one medicine per photo, in order 1 to ${n}.`,
    "For EACH photo reply with its number and these lines, in exactly this format and with no other words:",
    "#1",
    "PRODUCT: <name with strength>",
    "PACK: <pack size>",
    "BATCH: <batch number>",
    "EXPIRY: <MM/YYYY>",
    "MRP: <number only>",
    `Then #2, and so on up to #${n}. Write ? for anything you cannot read clearly. Do not guess.`,
  ].join("\n");
}

/**
 * Splits a numbered Meta AI reply into one strict product reading per photo (index 0 = photo 1).
 * A missing or unreadable block gives ok=false for that photo only; numbers outside 1..n are ignored.
 */
export function parseMetaBatch(text: string, n: number): MetaParse[] {
  const blocks = new Map<number, string[]>();
  let current: number | null = null;
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.replace(/[*_`]+/g, "").trim();
    // A block starts with "#2", "2.", "2", "Photo 2", or "2. PRODUCT: …" (number followed by a field).
    const head = /^(#|no\.?|photo|image|medicine)?\s*(\d{1,2})\s*[.):\-]?\s*(.*)$/i.exec(line);
    const k = head ? Number(head[2]) : 0;
    const looksLikeHead = !!head && (!!head[1] || head[3] === "" || /^[A-Za-z ]{2,20}:/.test(head[3]!));
    if (looksLikeHead && !(k >= 1 && k <= n)) { current = null; continue; } // e.g. "#7" when 5 were sent: ignore it
    if (looksLikeHead) {
      current = k;
      if (!blocks.has(k)) blocks.set(k, []);
      if (head![3]) blocks.get(k)!.push(head![3]);
      continue;
    }
    if (current !== null) blocks.get(current)!.push(line);
  }
  return Array.from({ length: n }, (_, i) => {
    const b = blocks.get(i + 1);
    return b ? parseMetaReply("product", b.join("\n")) : { fields: {}, items: 0, unclear: [], ok: false };
  });
}

/** Opens WhatsApp with the instruction typed in (the person then attaches the photo and picks Meta AI). */
export function whatsappTextLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export const metaUi = {
  title: p("Read free with Meta AI (app or WhatsApp)", "Meta AI (యాప్ లేదా వాట్సాప్)తో ఉచితంగా చదవండి"),
  how: p(
    "1. Tap Send: choose the Meta AI app (or WhatsApp, then the Meta AI chat) and send.  2. Copy Meta AI's reply.  3. Paste it below and tap Fill.",
    "1. పంపండి నొక్కి: Meta AI యాప్ (లేదా వాట్సాప్, తర్వాత Meta AI చాట్) ఎంచుకుని పంపండి.  2. Meta AI జవాబు కాపీ చేయండి.  3. కింద పేస్ట్ చేసి నింపండి నొక్కండి.",
  ),
  privacy: p(
    "The photo goes to Meta from your own Meta AI app or WhatsApp. Use it only for medicine labels and supplier bills, never for patient papers.",
    "ఫోటో మీ స్వంత Meta AI యాప్ లేదా వాట్సాప్ నుండి Metaకు వెళ్తుంది. మందుల లేబుళ్ళు, సరఫరాదారు బిల్లులకు మాత్రమే వాడండి, పేషెంట్ పత్రాలకు ఎప్పుడూ వద్దు.",
  ),
  send: p("Send photo to Meta AI", "ఫోటోను Meta AIకి పంపండి"),
  preparing: p("Preparing photo…", "ఫోటో సిద్ధం చేస్తోంది…"),
  copyPrompt: p("Copy instruction only", "సూచన మాత్రమే కాపీ చేయండి"),
  copied: p(
    "Instruction copied. In WhatsApp open Meta AI, paste it and attach the bill photo.",
    "సూచన కాపీ అయింది. వాట్సాప్‌లో Meta AI తెరిచి, పేస్ట్ చేసి, బిల్లు ఫోటో జత చేయండి.",
  ),
  noShare: p(
    "This phone cannot share the photo directly. The instruction is copied and WhatsApp opens: choose Meta AI and attach the photo from your gallery (or paste the instruction in the Meta AI app).",
    "ఈ ఫోన్ ఫోటోను నేరుగా పంపలేదు. సూచన కాపీ అయింది, వాట్సాప్ తెరుచుకుంటుంది: Meta AI ఎంచుకుని గ్యాలరీ నుండి ఫోటో జత చేయండి (లేదా Meta AI యాప్‌లో సూచన పేస్ట్ చేయండి).",
  ),
  savePhotosFirst: p(
    "Save the photos first, then send them.",
    "ముందు ఫోటోలు సేవ్ చేయండి, తర్వాత పంపండి.",
  ),
  reply: p("Paste Meta AI's reply here", "Meta AI జవాబును ఇక్కడ పేస్ట్ చేయండి"),
  fill: p("Fill the form", "ఫారం నింపండి"),
  filled: p(
    "Filled. Check every value against the photo before saving.",
    "నింపాం. సేవ్ చేసే ముందు ప్రతి విలువను ఫోటోతో సరిచూడండి.",
  ),
  items: p("items read", "వస్తువులు చదివాం"),
  unclear: p("Not clear — please type:", "స్పష్టంగా లేదు — దయచేసి టైప్ చేయండి:"),
  notReply: p(
    "This does not look like Meta AI's reply in the asked format. Copy the whole reply and paste again.",
    "ఇది అడిగిన ఆకారంలో Meta AI జవాబులా లేదు. పూర్తి జవాబు కాపీ చేసి మళ్ళీ పేస్ట్ చేయండి.",
  ),
  batchTitle: p("Read free with my Meta AI app", "నా Meta AI యాప్‌తో ఉచితంగా చదవండి"),
  batchHow: p(
    "Up to 10 products at a time. 1. Tap Send and pick the Meta AI app in the share list. 2. When it answers, copy the whole reply. 3. Paste it here and tap Fill. The numbers below match the photo order.",
    "ఒకసారి 10 ఉత్పత్తుల వరకు. 1. పంపండి నొక్కి షేర్ జాబితాలో Meta AI యాప్ ఎంచుకోండి. 2. జవాబు వచ్చాక పూర్తి జవాబు కాపీ చేయండి. 3. ఇక్కడ పేస్ట్ చేసి నింపండి నొక్కండి. కింది సంఖ్యలు ఫోటోల క్రమం.",
  ),
  batchSend: p("Send these photos to Meta AI", "ఈ ఫోటోలను Meta AIకి పంపండి"),
  batchCannotShare: p(
    "This phone cannot share several photos to another app. Use Claude or Gemma, or the Meta AI button on each product's page.",
    "ఈ ఫోన్ చాలా ఫోటోలను వేరే యాప్‌కు పంపలేదు. Claude లేదా Gemma వాడండి, లేదా ప్రతి ఉత్పత్తి పేజీలోని Meta AI బటన్ వాడండి.",
  ),
  batchFilled: p("Filled", "నింపాం"),
  batchOf: p("of", "లో"),
  batchMissing: p("No usable answer for photo", "ఈ ఫోటోకు సరైన జవాబు లేదు"),
  batchNext: p("Next 10 products", "తదుపరి 10 ఉత్పత్తులు"),
  onlyEmpty: p(
    "Only empty fields are filled; what you typed is kept.",
    "ఖాళీ ఫీల్డ్‌లు మాత్రమే నింపుతాం; మీరు టైప్ చేసినవి అలాగే ఉంటాయి.",
  ),
};
