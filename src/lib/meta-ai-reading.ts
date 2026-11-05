// Free photo reading through the chemist's OWN Meta AI in WhatsApp (owner request, 5 Nov 2026).
// Meta offers no API for the consumer Meta AI, so the app hands over instead: it shares the saved photo plus a
// fixed instruction to WhatsApp, the person sends it to the Meta AI chat, copies the reply and pastes it here.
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

/** Opens WhatsApp with the instruction typed in (the person then attaches the photo and picks Meta AI). */
export function whatsappTextLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export const metaUi = {
  title: p("Read free with Meta AI (WhatsApp)", "Meta AI (వాట్సాప్)తో ఉచితంగా చదవండి"),
  how: p(
    "1. Tap Send: choose WhatsApp, then the Meta AI chat, and send.  2. Copy Meta AI's reply.  3. Paste it below and tap Fill.",
    "1. పంపండి నొక్కి: వాట్సాప్, తర్వాత Meta AI చాట్ ఎంచుకుని పంపండి.  2. Meta AI జవాబు కాపీ చేయండి.  3. కింద పేస్ట్ చేసి నింపండి నొక్కండి.",
  ),
  privacy: p(
    "The photo goes to Meta from your own WhatsApp. Use it only for medicine labels and supplier bills, never for patient papers.",
    "ఫోటో మీ స్వంత వాట్సాప్ నుండి Metaకు వెళ్తుంది. మందుల లేబుళ్ళు, సరఫరాదారు బిల్లులకు మాత్రమే వాడండి, పేషెంట్ పత్రాలకు ఎప్పుడూ వద్దు.",
  ),
  send: p("Send photo to WhatsApp", "ఫోటోను వాట్సాప్‌కు పంపండి"),
  preparing: p("Preparing photo…", "ఫోటో సిద్ధం చేస్తోంది…"),
  copyPrompt: p("Copy instruction only", "సూచన మాత్రమే కాపీ చేయండి"),
  copied: p(
    "Instruction copied. In WhatsApp open Meta AI, paste it and attach the bill photo.",
    "సూచన కాపీ అయింది. వాట్సాప్‌లో Meta AI తెరిచి, పేస్ట్ చేసి, బిల్లు ఫోటో జత చేయండి.",
  ),
  noShare: p(
    "This phone cannot share the photo directly. WhatsApp opens with the instruction: choose Meta AI and attach the photo from your gallery.",
    "ఈ ఫోన్ ఫోటోను నేరుగా పంపలేదు. వాట్సాప్ సూచనతో తెరుచుకుంటుంది: Meta AI ఎంచుకుని గ్యాలరీ నుండి ఫోటో జత చేయండి.",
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
  onlyEmpty: p(
    "Only empty fields are filled; what you typed is kept.",
    "ఖాళీ ఫీల్డ్‌లు మాత్రమే నింపుతాం; మీరు టైప్ చేసినవి అలాగే ఉంటాయి.",
  ),
};
