// Rx Desk AI (owner job card "RX DESK: ADVANCED CHEMIST AI DEVELOPMENT", 5 Dec 2026). Pure rules, no AI call, no
// database: the screens load the shop's own records (RLS) and these functions turn them into answers.
// Principles: one input, many uses (a product saved once answers "where", "price", "same composition", "should I buy");
// answers come only from saved records — what is not recorded is said to be unknown, never guessed; a composition counts
// only after a person checked it against the pack (database: rxd_verify_product).
// Mirrors of the database rules (keep in step with supabase/migrations/20261205100000_rxd_shop_ai.sql):
// ingredientsProblem ~ rxd_ingredients_ok, compositionKey ~ rxd_composition_key, ruleProblem ~ rxd_rule_params_ok.
import { reachAreasFor } from "./reach-home";

export type L = "en" | "te";
export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

// ---------- composition ----------
export const UNITS = ["mg", "mcg", "g", "ml", "iu", "%", "mg/ml", "mg/5ml", "mcg/ml", "iu/ml", "mcg/dose", "mg/g"] as const;
export type Unit = (typeof UNITS)[number];
export type Ingredient = { name: string; strength?: number | null; unit?: Unit | null };

export const FORMS = ["tablet", "capsule", "syrup", "suspension", "drops", "injection", "cream", "ointment", "gel", "inhaler", "powder", "sachet", "spray", "patch", "solution", "suppository", "other"] as const;
export const ROUTES = ["oral", "topical", "injection", "inhalation", "eye", "ear", "nasal", "rectal", "vaginal", "other"] as const;
export const RELEASES = ["ir", "sr", "er", "cr", "dr", "mr", "od"] as const;
export type Form = (typeof FORMS)[number];
export type Route = (typeof ROUTES)[number];
export type Release = (typeof RELEASES)[number];

export const FORM_TEXT: Record<Form, T> = {
  tablet: p("Tablet", "టాబ్లెట్"), capsule: p("Capsule", "క్యాప్సూల్"), syrup: p("Syrup", "సిరప్"), suspension: p("Suspension", "సస్పెన్షన్"),
  drops: p("Drops", "చుక్కలు"), injection: p("Injection", "ఇంజెక్షన్"), cream: p("Cream", "క్రీమ్"), ointment: p("Ointment", "ఆయింట్‌మెంట్"),
  gel: p("Gel", "జెల్"), inhaler: p("Inhaler", "ఇన్‌హేలర్"), powder: p("Powder", "పౌడర్"), sachet: p("Sachet", "సాషే"), spray: p("Spray", "స్ప్రే"),
  patch: p("Patch", "ప్యాచ్"), solution: p("Solution", "సొల్యూషన్"), suppository: p("Suppository", "సపోజిటరీ"), other: p("Other", "ఇతర"),
};
export const ROUTE_TEXT: Record<Route, T> = {
  oral: p("By mouth", "నోటి ద్వారా"), topical: p("On skin", "చర్మంపై"), injection: p("Injection", "ఇంజెక్షన్"), inhalation: p("Inhaled", "పీల్చడం"),
  eye: p("Eye", "కంటికి"), ear: p("Ear", "చెవికి"), nasal: p("Nose", "ముక్కుకు"), rectal: p("Rectal", "మల ద్వారా"), vaginal: p("Vaginal", "యోని ద్వారా"), other: p("Other", "ఇతర"),
};
export const RELEASE_TEXT: Record<Release, T> = {
  ir: p("Normal (IR)", "సాధారణ (IR)"), sr: p("Slow release (SR)", "నెమ్మదిగా (SR)"), er: p("Extended release (ER/XR)", "ఎక్కువసేపు (ER/XR)"),
  cr: p("Controlled release (CR)", "నియంత్రిత (CR)"), dr: p("Delayed release (DR/EC)", "ఆలస్యంగా (DR/EC)"), mr: p("Modified release (MR)", "మార్చిన (MR)"), od: p("Once daily (OD)", "రోజుకు ఒకసారి (OD)"),
};

const NAME_RE = /^[a-z0-9][a-z0-9 ()+,./-]{1,79}$/;
export const cleanName = (s: string) => s.toLowerCase().normalize("NFKC").replace(/\s+/g, " ").trim();

/** null when the list is acceptable to the database, else a short reason code. */
export function ingredientsProblem(list: Ingredient[]): string | null {
  if (!Array.isArray(list) || list.length > 8) return "too_many";
  for (const i of list) {
    if (!NAME_RE.test(i.name)) return "bad_name";
    const hasS = i.strength !== undefined && i.strength !== null;
    if (hasS) {
      if (!(typeof i.strength === "number" && i.strength > 0 && i.strength <= 1_000_000)) return "bad_strength";
      if (!i.unit || !(UNITS as readonly string[]).includes(i.unit)) return "bad_unit";
    } else if (i.unit) return "unit_without_strength";
  }
  return null;
}

/** Same as rxd_composition_key: sorted by name, "name strength unit" joined by " + ". */
export function compositionKey(list: Ingredient[]): string {
  return [...list]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : (a.strength ?? 0) - (b.strength ?? 0)))
    .map((i) => (i.strength != null && i.unit ? `${i.name.trim()} ${Number(i.strength)} ${i.unit}` : i.name.trim()))
    .join(" + ");
}

/** Ingredient names only (strength ignored), for "same medicine, different strength". */
export const ingredientNames = (list: Ingredient[]) => [...new Set(list.map((i) => i.name.trim()))].sort().join(" + ");

const UNIT_ALIASES: Record<string, Unit> = {
  mg: "mg", mgs: "mg", milligram: "mg", milligrams: "mg", mcg: "mcg", µg: "mcg", ug: "mcg", microgram: "mcg", g: "g", gm: "g", gram: "g", grams: "g",
  ml: "ml", iu: "iu", "%": "%", "%w/w": "%", "%w/v": "%", "mg/ml": "mg/ml", "mg/5ml": "mg/5ml", "mcg/ml": "mcg/ml", "iu/ml": "iu/ml", "mcg/dose": "mcg/dose", "mg/g": "mg/g",
};

/**
 * What the person typed or read from the pack ("Paracetamol 650 mg + Caffeine 50mg", "Amoxycillin 500mg, Clavulanic acid 125 mg")
 * → ingredients. This only splits the person's own words; it never adds an ingredient that was not written.
 */
export function parseComposition(text: string): { list: Ingredient[]; unclear: string[] } {
  const parts = text.split(/\s*(?:\+|,|;|\band\b|&|\n)\s*/i).map((x) => x.trim()).filter(Boolean);
  const list: Ingredient[] = [];
  const unclear: string[] = [];
  for (const part of parts) {
    const m = part.match(/^(.*?)\s*(?:i\.?p\.?|b\.?p\.?|u\.?s\.?p\.?)?\s*(\d+(?:\.\d+)?)\s*(mg\/5\s?ml|mg\/ml|mcg\/ml|iu\/ml|mcg\/dose|mg\/g|%\s?w\/[wv]|mg|mgs|mcg|µg|ug|gm|g|ml|iu|%)\.?\s*$/i);
    const name = cleanName((m ? m[1]! : part).replace(/\b(i\.?p\.?|b\.?p\.?|u\.?s\.?p\.?)\b\.?/gi, "").replace(/\s+/g, " "));
    if (!NAME_RE.test(name)) { unclear.push(part); continue; }
    if (m) {
      const unit = UNIT_ALIASES[m[3]!.toLowerCase().replace(/\s/g, "")];
      const strength = Number(m[2]);
      if (!unit || !(strength > 0)) { unclear.push(part); continue; }
      list.push({ name, strength, unit });
    } else list.push({ name });
  }
  return { list, unclear };
}

export type LibraryProduct = {
  id: string;
  product_name: string;
  manufacturer?: string | null;
  form?: Form | null;
  route?: Route | null;
  release?: Release | null;
  ingredients: Ingredient[];
  composition_key: string;
  composition_verified: boolean;
  mrp_paise?: number | null;
  purchase_price_paise?: number | null;
  rack?: string | null;
  distributor?: string | null;
  stock_entry_id?: string | null;
};
export type StockEntry = {
  id: string;
  product_name: string;
  quantity: number;
  mrp?: number | null;
  batch?: string | null;
  expiry_date?: string | null;
  bin?: string | null;
  verified_at?: string | null;
};

export type Match = {
  product: LibraryProduct;
  /** "same" = same ingredients, strengths, form, route and release; "strength" = same ingredients, other strength/form. */
  level: "same" | "strength";
  qty: number | null;      // from the linked stock entry; null = not linked to stock (unknown)
  counted: boolean;        // the linked stock row was verified (physically checked)
  mrp: number | null;      // rupees
  rack: string | null;
};

/**
 * Products in the shop's own library with the same verified composition as the target. Never uses an unverified
 * composition (neither the target's nor a candidate's). Matching composition ≠ therapeutic equivalence (shown on screen).
 */
export function compositionMatches(target: LibraryProduct, library: LibraryProduct[], stock: StockEntry[]): { same: Match[]; strength: Match[] } {
  if (!target.composition_verified || !target.ingredients.length) return { same: [], strength: [] };
  const byId = new Map(stock.map((s) => [s.id, s]));
  const same: Match[] = [];
  const strength: Match[] = [];
  const names = ingredientNames(target.ingredients);
  for (const c of library) {
    if (c.id === target.id || !c.composition_verified || !c.ingredients.length) continue;
    const s = c.stock_entry_id ? byId.get(c.stock_entry_id) : undefined;
    const m: Omit<Match, "level"> = {
      product: c,
      qty: s ? Number(s.quantity) : null,
      counted: !!s?.verified_at,
      mrp: c.mrp_paise != null ? c.mrp_paise / 100 : s?.mrp ?? null,
      rack: c.rack ?? s?.bin ?? null,
    };
    const sameRelease = (c.release ?? "ir") === (target.release ?? "ir");
    if (c.composition_key === target.composition_key && c.form === target.form && c.route === target.route && sameRelease) same.push({ ...m, level: "same" });
    else if (ingredientNames(c.ingredients) === names) strength.push({ ...m, level: "strength" });
  }
  const order = (a: Match, b: Match) => (b.qty ?? -1) - (a.qty ?? -1) || a.product.product_name.localeCompare(b.product.product_name);
  return { same: same.sort(order), strength: strength.sort(order) };
}

export const SUBSTITUTION_NOTE = p(
  "Same composition does not mean the same medicine for every patient, and it is not permission to change a prescription. Only a registered pharmacist decides, following the prescription and the law (Drugs and Cosmetics Rules); ask the prescriber when in doubt.",
  "ఒకే కూర్పు అంటే ప్రతి రోగికి ఒకే మందు అని కాదు; ప్రిస్క్రిప్షన్ మార్చడానికి అనుమతి కూడా కాదు. ప్రిస్క్రిప్షన్, చట్టం (డ్రగ్స్ అండ్ కాస్మెటిక్స్ రూల్స్) ప్రకారం రిజిస్టర్డ్ ఫార్మసిస్ట్ మాత్రమే నిర్ణయిస్తారు; సందేహం ఉంటే డాక్టర్‌ను అడగండి.",
);

// ---------- name matching ----------
const words = (s: string) => cleanName(s).replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ").split(" ").filter(Boolean);

/** 0..1 how well a spoken/typed phrase names a product (all product words present = 1). */
export function nameScore(query: string, name: string): number {
  const q = new Set(words(query));
  const n = words(name);
  if (!n.length || !q.size) return 0;
  const hit = n.filter((w) => q.has(w) || [...q].some((x) => x.length >= 4 && (w.startsWith(x) || x.startsWith(w)))).length;
  return hit / n.length;
}

export function bestNamed<X extends { product_name: string }>(query: string, rows: X[], min = 0.5): X[] {
  const scored = rows.map((r) => ({ r, s: nameScore(query, r.product_name) })).filter((x) => x.s >= min);
  const top = Math.max(0, ...scored.map((x) => x.s));
  return scored.filter((x) => x.s === top).map((x) => x.r);
}

// ---------- voice / typed product entry ----------
export type SpokenProduct = { name: string; qty: number | null; rack: string | null; mrp: number | null; batch: string | null; expiry: string | null };

const TE_NUM: Record<string, number> = { ఒకటి: 1, ఒక: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, ఇరవై: 20, ముప్పై: 30, యాభై: 50, వంద: 100 };
const EN_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, fifty: 50, hundred: 100 };

/** "06/27", "6-2027", "june 2027" → "2027-06-30" (end of month, as packs print month/year). */
export function expiryFrom(s: string): string | null {
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  let mm: number | null = null;
  let yy: number | null = null;
  const a = s.match(/\b(\d{1,2})\s*[/.-]\s*(\d{2}|\d{4})\b/);
  if (a) { mm = Number(a[1]); yy = Number(a[2]); }
  else {
    const b = s.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*[-/ ]?\s*(\d{2}|\d{4})\b/);
    if (b) { mm = months.indexOf(b[1]!) + 1; yy = Number(b[2]); }
  }
  if (!mm || !yy || mm < 1 || mm > 12) return null;
  if (yy < 100) yy += 2000;
  if (yy < 2000 || yy > 2100) return null;
  const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  return `${yy}-${String(mm).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}

/**
 * One spoken or typed line → a stock row to check: "Dolo 650 10 strips rack A3 MRP 32 batch DL123 expiry 06/27",
 * "డోలో 650 పది స్ట్రిప్స్ ర్యాక్ A3 ఎమ్మార్పీ 32". Fields not said stay empty (never guessed).
 */
export function parseSpokenProduct(text: string): SpokenProduct | null {
  let s = ` ${text.replace(/\s+/g, " ").trim()} `;
  const take = (re: RegExp): string | null => {
    const m = s.match(re);
    if (!m) return null;
    s = s.replace(m[0], " ");
    return m[1]!.trim();
  };
  const expiryRaw = take(/\s(?:exp(?:iry)?\.?|ఎక్స్‌పైరీ|ఎక్స్పైరీ|గడువు)\s*((?:\d{1,2}\s*[/.-]\s*\d{2,4})|(?:[a-z]{3,9}\s*\d{2,4}))/i);
  const batch = take(/\s(?:batch|b\.?\s?no\.?|బ్యాచ్)\s*([a-z0-9-]{2,20})/i);
  const mrpRaw = take(/\s(?:mrp|m\.r\.p\.?|ఎమ్మార్పీ|ఎంఆర్పీ|ధర|price|rate)\s*(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)/i);
  const rack = take(/\s(?:rack|shelf|bin|ర్యాక్|అర|షెల్ఫ్)\s*(?:no\.?)?\s*([a-z0-9-]{1,10})/i);
  const unitWords = "strips?|tabs?|tablets?|bottles?|boxes?|packs?|pcs|pieces|vials?|tubes?|nos|స్ట్రిప్స్|స్ట్రిప్|బాటిల్స్|బాటిల్|బాక్స్|ప్యాక్";
  let qty: number | null = null;
  const qm = s.match(new RegExp(`\\s(\\d{1,5}|${Object.keys(EN_NUM).join("|")}|${Object.keys(TE_NUM).join("|")})\\s*(?:${unitWords})(?=\\s)`, "i"));
  if (qm) {
    const w = qm[1]!.toLowerCase();
    qty = /^\d+$/.test(w) ? Number(w) : EN_NUM[w] ?? TE_NUM[qm[1]!] ?? null;
    s = s.replace(qm[0], " ");
  } else {
    const qq = s.match(/\s(?:qty|quantity|stock|పరిమాణం)\s*(\d{1,5})(?=\s)/i);
    if (qq) { qty = Number(qq[1]); s = s.replace(qq[0], " "); }
  }
  const name = s.replace(/\s+/g, " ").trim();
  if (name.length < 2) return null;
  return { name, qty, rack, mrp: mrpRaw ? Number(mrpRaw) : null, batch: batch ? batch.toUpperCase() : null, expiry: expiryRaw ? expiryFrom(expiryRaw) : null };
}

// ---------- questions about the shop (owner and staff) ----------
export type AskIntent = "where" | "price" | "stock" | "expiry" | "composition" | "same" | "unknown";

export function askIntent(q: string): AskIntent {
  const s = q.toLowerCase();
  if (/same composition|substitute|alternative|instead|బదులు|ప్రత్యామ్నాయ|అదే కూర్పు|అదే సాల్ట్/.test(s)) return "same";
  if (/composition|salt|contains|generic|కూర్పు|సాల్ట్|ఏ మందు ఉంది/.test(s)) return "composition";
  if (/where|rack|shelf|bin|ఎక్కడ|ర్యాక్|అర/.test(s)) return "where";
  if (/price|mrp|rate|cost|ధర|రేటు|ఎంత/.test(s)) return "price";
  if (/expiry|expire|గడువు|ఎక్స్‌పైరీ|ఎక్స్పైరీ/.test(s)) return "expiry";
  if (/stock|available|have|how many|ఉందా|ఉన్నాయా|ఎన్ని|స్టాక్/.test(s)) return "stock";
  return "unknown";
}

const FILLER_PHRASES = /\b(how many|do we have|is there|same composition)\b/gi;
const FILLER = new Set(["where", "is", "the", "rack", "shelf", "of", "for", "price", "mrp", "rate", "what", "have", "stock", "available", "expiry", "composition",
  "salt", "same", "substitute", "alternative", "instead", "in", "my", "shop", "please", "a", "an", "we", "any", "its", "it's", "kept",
  "ఎక్కడ", "ఉంది", "ఉందా", "ఉన్నాయా", "ధర", "ఎంత", "ఎన్ని", "గడువు", "కూర్పు", "బదులు", "మన", "షాప్", "షాప్‌లో", "లో", "స్టాక్", "ర్యాక్", "ఎమ్మార్పీ", "ఏ", "అదే", "పెట్టాం", "పెట్టారు"]);
export const askSubject = (q: string) =>
  q.replace(FILLER_PHRASES, " ").replace(/[?.,!]/g, " ").split(/\s+/).filter((w) => w && !FILLER.has(w.toLowerCase())).join(" ").trim();

export type Answer = { text: T; source: T; found: boolean; productId?: string | undefined };
const src = {
  stock: p("From your stock records", "మీ స్టాక్ రికార్డుల నుండి"),
  stockUnchecked: p("From your stock records (not yet physically checked)", "మీ స్టాక్ రికార్డుల నుండి (ఇంకా లెక్కించలేదు)"),
  library: p("From your verified product library", "మీ ధృవీకరించిన ఉత్పత్తి జాబితా నుండి"),
  none: p("Not in your records", "మీ రికార్డుల్లో లేదు"),
};
const rs = (n: number) => `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
const fmtDate = (d: string) => d.slice(0, 7);

/** Answer a staff/owner question from the shop's saved records only. */
export function answerShopQuestion(q: string, stock: StockEntry[], library: LibraryProduct[], today: string): Answer {
  const intent = askIntent(q);
  const subject = askSubject(q) || q;
  const rows = bestNamed(subject, stock);
  const prods = bestNamed(subject, library);
  if (!rows.length && !prods.length) {
    return { found: false, source: src.none, text: p(`“${subject}” is not in your stock records or product library. Add it with “Bring my shop in”, or ask the owner.`, `“${subject}” మీ స్టాక్ రికార్డుల్లో లేదా ఉత్పత్తి జాబితాలో లేదు. “నా షాప్‌ను తీసుకురండి”తో చేర్చండి లేదా యజమానిని అడగండి.`) };
  }
  const name = rows[0]?.product_name ?? prods[0]!.product_name;
  const qty = rows.reduce((a, r) => a + Number(r.quantity || 0), 0);
  const counted = rows.length > 0 && rows.every((r) => r.verified_at);
  const stockSrc = counted ? src.stock : src.stockUnchecked;
  const prod = prods[0];
  if (intent === "where") {
    const racks = [...new Set([...rows.map((r) => r.bin), ...prods.map((x) => x.rack)].filter(Boolean))] as string[];
    if (!racks.length) return { found: false, source: stockSrc, productId: prod?.id, text: p(`${name}: rack not recorded yet.`, `${name}: ర్యాక్ ఇంకా నమోదు కాలేదు.`) };
    return { found: true, source: stockSrc, productId: prod?.id, text: p(`${name}: rack ${racks.join(", ")}.`, `${name}: ర్యాక్ ${racks.join(", ")}.`) };
  }
  if (intent === "price") {
    const mrps = [...new Set([...rows.map((r) => r.mrp), ...prods.map((x) => (x.mrp_paise != null ? x.mrp_paise / 100 : null))].filter((x): x is number => x != null))];
    if (!mrps.length) return { found: false, source: stockSrc, productId: prod?.id, text: p(`${name}: MRP not recorded yet.`, `${name}: ఎమ్మార్పీ ఇంకా నమోదు కాలేదు.`) };
    return { found: true, source: stockSrc, productId: prod?.id, text: p(`${name}: MRP ${mrps.map(rs).join(" / ")}${mrps.length > 1 ? " (different batches)" : ""}.`, `${name}: ఎమ్మార్పీ ${mrps.map(rs).join(" / ")}${mrps.length > 1 ? " (వేర్వేరు బ్యాచ్‌లు)" : ""}.`) };
  }
  if (intent === "expiry") {
    const dated = rows.filter((r) => r.expiry_date).sort((a, b) => a.expiry_date!.localeCompare(b.expiry_date!));
    if (!dated.length) return { found: false, source: stockSrc, productId: prod?.id, text: p(`${name}: expiry not recorded yet.`, `${name}: గడువు ఇంకా నమోదు కాలేదు.`) };
    const first = dated[0]!;
    const gone = first.expiry_date! < today;
    return { found: true, source: stockSrc, productId: prod?.id, text: p(`${name}: earliest expiry ${fmtDate(first.expiry_date!)}${first.batch ? ` (batch ${first.batch})` : ""}${gone ? " — already expired, keep it aside." : "."}`, `${name}: మొదటి గడువు ${fmtDate(first.expiry_date!)}${first.batch ? ` (బ్యాచ్ ${first.batch})` : ""}${gone ? " — ఇప్పటికే గడువు దాటింది, పక్కన పెట్టండి." : "."}`) };
  }
  if (intent === "composition" || intent === "same") {
    const v = prods.find((x) => x.composition_verified);
    if (!v) return { found: false, source: src.none, productId: prod?.id, text: p(`${name}: composition not verified in your library yet. Read it from the pack and save it; we never guess it from the name.`, `${name}: కూర్పు మీ జాబితాలో ఇంకా ధృవీకరించలేదు. ప్యాక్ మీద చదివి సేవ్ చేయండి; పేరు చూసి మేము ఊహించము.`) };
    return { found: true, source: src.library, productId: v.id, text: p(`${v.product_name}: ${v.composition_key}${v.form ? ` · ${FORM_TEXT[v.form].en}` : ""}${v.release && v.release !== "ir" ? ` · ${RELEASE_TEXT[v.release].en}` : ""}.`, `${v.product_name}: ${v.composition_key}${v.form ? ` · ${FORM_TEXT[v.form].te}` : ""}${v.release && v.release !== "ir" ? ` · ${RELEASE_TEXT[v.release].te}` : ""}.`) };
  }
  if (!rows.length) return { found: false, source: src.library, productId: prod?.id, text: p(`${name}: in your product library but not linked to stock, so the quantity is unknown.`, `${name}: మీ ఉత్పత్తి జాబితాలో ఉంది కానీ స్టాక్‌తో కలపలేదు, కాబట్టి పరిమాణం తెలియదు.`) };
  return { found: true, source: stockSrc, productId: prod?.id, text: qty > 0
    ? p(`${name}: ${qty} in stock${counted ? "" : " (as entered, not yet counted)"}.`, `${name}: స్టాక్‌లో ${qty}${counted ? "" : " (నమోదు చేసినట్టు, ఇంకా లెక్కించలేదు)"}.`)
    : p(`${name}: none in stock by your records.`, `${name}: మీ రికార్డుల ప్రకారం స్టాక్ లేదు.`) };
}

// ---------- owner's standing instructions ----------
export type RuleKind = "needs_approval" | "purchase_limit" | "weekly_check" | "remind_staff" | "note";
export type RuleParams = { product?: string; rupees?: number; weekday?: number; what?: string };
export type OwnerRule = { id: string; kind: RuleKind; text: string; params: RuleParams; active: boolean; created_at?: string; revoked_at?: string | null };

export const RULE_KIND_TEXT: Record<RuleKind, T> = {
  needs_approval: p("Ask me before ordering", "ఆర్డర్ ముందు నన్ను అడగాలి"),
  purchase_limit: p("Tell me above an amount", "ఈ మొత్తం దాటితే చెప్పాలి"),
  weekly_check: p("Weekly check", "వారానికి ఒకసారి తనిఖీ"),
  remind_staff: p("Remind staff", "సిబ్బందికి గుర్తు చేయాలి"),
  note: p("Other instruction", "ఇతర సూచన"),
};
export const WEEKDAYS: T[] = [p("Sunday", "ఆదివారం"), p("Monday", "సోమవారం"), p("Tuesday", "మంగళవారం"), p("Wednesday", "బుధవారం"), p("Thursday", "గురువారం"), p("Friday", "శుక్రవారం"), p("Saturday", "శనివారం")];

/** Mirror of rxd_rule_params_ok. */
export function ruleProblem(kind: RuleKind, params: RuleParams): string | null {
  const keys = Object.keys(params);
  const only = (...k: string[]) => keys.every((x) => k.includes(x));
  const wd = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 6;
  switch (kind) {
    case "needs_approval": return only("product") && typeof params.product === "string" && params.product.trim().length >= 2 && params.product.trim().length <= 120 ? null : "bad_product";
    case "purchase_limit": return only("rupees") && typeof params.rupees === "number" && params.rupees >= 1 && params.rupees <= 10_000_000 ? null : "bad_amount";
    case "weekly_check": return only("weekday", "what") && wd(params.weekday) && ["expiry", "stock", "returns", "dues"].includes(params.what ?? "") ? null : "bad_weekly";
    case "remind_staff": return only("what", "weekday") && ["returns", "expiry", "shortage", "closing", "other"].includes(params.what ?? "") && (params.weekday === undefined || wd(params.weekday)) ? null : "bad_remind";
    case "note": return keys.length === 0 ? null : "bad_note";
  }
}

const WEEKDAY_WORDS: [RegExp, number][] = [
  [/sunday|ఆదివారం/i, 0], [/monday|సోమవారం/i, 1], [/tuesday|మంగళవారం/i, 2], [/wednesday|బుధవారం/i, 3],
  [/thursday|గురువారం/i, 4], [/friday|శుక్రవారం/i, 5], [/saturday|శనివారం/i, 6],
];
const whatOf = (s: string): string | null =>
  /expir|గడువు|ఎక్స్‌పైరీ|ఎక్స్పైరీ/i.test(s) ? "expiry" : /return|రిటర్న్|తిరిగి/i.test(s) ? "returns" : /due|payment|బాకీ|చెల్లింపు/i.test(s) ? "dues"
    : /shortage|కొరత/i.test(s) ? "shortage" : /closing|cash|ముగింపు|క్యాష్/i.test(s) ? "closing" : /stock|count|స్టాక్|లెక్క/i.test(s) ? "stock" : null;

/** The owner says or types an instruction; the app proposes a rule (always shown back before saving). */
export function parseRule(text: string): { kind: RuleKind; params: RuleParams; text: string } {
  const t = text.trim();
  const amount = t.match(/(?:₹|rs\.?|rupees?)?\s*(\d[\d,]*)\s*(?:rupees?|రూపాయ|₹)?/i);
  const wd = WEEKDAY_WORDS.find(([re]) => re.test(t))?.[1];
  const what = whatOf(t);
  if (/staff|employee|boys?|సిబ్బంది|ఉద్యోగ|పని వాళ్ళ/i.test(t) && /remind|tell|గుర్తు|చెప్ప/i.test(t)) {
    return { kind: "remind_staff", text: t, params: { what: what && ["returns", "expiry", "shortage", "closing"].includes(what) ? what : "other", ...(wd !== undefined ? { weekday: wd } : {}) } };
  }
  if (wd !== undefined && what && ["expiry", "stock", "returns", "dues"].includes(what)) return { kind: "weekly_check", text: t, params: { weekday: wd, what } };
  if (/(above|more than|over|exceed|దాటి|మించి|పైన)/i.test(t) && amount && Number(amount[1]!.replace(/,/g, "")) >= 1) {
    return { kind: "purchase_limit", text: t, params: { rupees: Number(amount[1]!.replace(/,/g, "")) } };
  }
  const appr = t.match(/(?:don'?t|do not|never)\s+(?:order|buy|purchase)\s+(.+?)\s+(?:without|unless)/i)
    ?? t.match(/^(.+?)\s+(?:నా అనుమతి లేకుండా|అనుమతి లేకుండా)/);
  if (appr && appr[1]!.trim().length >= 2) return { kind: "needs_approval", text: t, params: { product: appr[1]!.trim().slice(0, 120) } };
  return { kind: "note", text: t, params: {} };
}

// ---------- purchase assistant ----------
export type PurchaseInput = {
  product: string;
  plannedQty: number | null;
  plannedRate: number | null;     // rupees per unit the person expects to pay
  stock: StockEntry[];            // matching stock rows (this product)
  purchases: { qty: number; rate: number | null; party: string | null; moved_on: string }[]; // last 180 days, this product
  sales30: number | null;         // units sold in the last 30 days (null = could not read)
  pendingOrders: number | null;   // open distributor orders naming this product (null = could not read)
  shortageOpen: boolean | null;
  alternatives: Match[];          // verified same-composition products in the shop
  rules: OwnerRule[];
  creditDays: number | null;      // the distributor's credit days if the shop recorded them
  today: string;
};
export type Reason = { level: "stop" | "warn" | "ok" | "info"; text: T };
export type PurchaseAdvice = { verdict: "ok" | "clear" | "check" | "wait"; reasons: Reason[]; unknown: T[]; amount: number | null };

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000);

/** Why a purchase may be needed or not, from the shop's own records only. Missing numbers are listed, never filled in. */
export function purchaseCheck(i: PurchaseInput): PurchaseAdvice {
  const reasons: Reason[] = [];
  const unknown: T[] = [];
  const amount = i.plannedQty != null && i.plannedRate != null ? Math.round(i.plannedQty * i.plannedRate * 100) / 100 : null;

  for (const r of i.rules.filter((x) => x.active)) {
    if (r.kind === "needs_approval" && r.params.product && nameScore(r.params.product, i.product) >= 0.5) {
      reasons.push({ level: "stop", text: p(`Owner's instruction: “${r.text}”. Get the owner's approval first.`, `యజమాని సూచన: “${r.text}”. ముందు యజమాని అనుమతి తీసుకోండి.`) });
    }
    if (r.kind === "purchase_limit" && r.params.rupees != null) {
      if (amount == null) unknown.push(p(`Amount (owner asked to be told above ₹${r.params.rupees})`, `మొత్తం (₹${r.params.rupees} దాటితే చెప్పమని యజమాని చెప్పారు)`));
      else if (amount > r.params.rupees) reasons.push({ level: "stop", text: p(`₹${amount} is above the owner's limit of ₹${r.params.rupees}. Tell the owner first.`, `₹${amount}, యజమాని పరిమితి ₹${r.params.rupees} దాటింది. ముందు యజమానికి చెప్పండి.`) });
    }
  }

  const qty = i.stock.reduce((a, s) => a + Number(s.quantity || 0), 0);
  const counted = i.stock.length > 0 && i.stock.every((s) => s.verified_at);
  if (!i.stock.length) unknown.push(p("Current stock (this product is not in your stock records)", "ప్రస్తుత స్టాక్ (ఈ ఉత్పత్తి స్టాక్ రికార్డుల్లో లేదు)"));
  else if (!counted) reasons.push({ level: "info", text: p(`Records show ${qty} in stock, but not all rows are physically counted.`, `రికార్డుల్లో ${qty} ఉంది, కానీ అన్నీ లెక్కించలేదు.`) });

  const near = i.stock.filter((s) => s.expiry_date && daysBetween(i.today, s.expiry_date) <= 90 && Number(s.quantity) > 0);
  const nearQty = near.reduce((a, s) => a + Number(s.quantity), 0);
  if (nearQty > 0) reasons.push({ level: "warn", text: p(`${nearQty} already in stock expire within 90 days — sell or return those first.`, `స్టాక్‌లో ${nearQty} 90 రోజుల్లో గడువు ముగుస్తాయి — ముందు వాటిని అమ్మండి లేదా తిరిగి ఇవ్వండి.`) });

  if (i.sales30 == null) unknown.push(p("Sales in the last 30 days", "గత 30 రోజుల అమ్మకాలు"));
  else if (i.stock.length) {
    const perDay = i.sales30 / 30;
    if (i.sales30 === 0 && qty > 0) reasons.push({ level: "warn", text: p(`No sales recorded in 30 days and ${qty} in stock — this may not be needed now.`, `30 రోజుల్లో అమ్మకాలు నమోదు కాలేదు, స్టాక్‌లో ${qty} ఉంది — ఇప్పుడు అవసరం లేకపోవచ్చు.`) });
    else if (perDay > 0) {
      const days = Math.round(qty / perDay);
      if (days > 45) reasons.push({ level: "warn", text: p(`Stock covers about ${days} days of sales (${i.sales30} sold in 30 days).`, `స్టాక్ సుమారు ${days} రోజుల అమ్మకాలకు సరిపోతుంది (30 రోజుల్లో ${i.sales30} అమ్ముడయ్యాయి).`) });
      else if (days <= 7) reasons.push({ level: "ok", text: p(`Only about ${days} days of stock left (${i.sales30} sold in 30 days).`, `సుమారు ${days} రోజుల స్టాక్ మాత్రమే మిగిలింది (30 రోజుల్లో ${i.sales30} అమ్ముడయ్యాయి).`) });
      else reasons.push({ level: "info", text: p(`Stock covers about ${days} days of sales (${i.sales30} sold in 30 days).`, `స్టాక్ సుమారు ${days} రోజుల అమ్మకాలకు సరిపోతుంది (30 రోజుల్లో ${i.sales30} అమ్ముడయ్యాయి).`) });
      if (i.plannedQty != null && perDay > 0) {
        const cover = Math.round((qty + i.plannedQty) / perDay);
        if (i.creditDays != null && cover > i.creditDays + 15) reasons.push({ level: "warn", text: p(`After this order, stock lasts about ${cover} days but credit is ${i.creditDays} days — cash is tied up after the bill is due.`, `ఈ ఆర్డర్ తర్వాత స్టాక్ సుమారు ${cover} రోజులు, క్రెడిట్ ${i.creditDays} రోజులే — బిల్లు గడువు తర్వాత కూడా డబ్బు నిలిచిపోతుంది.`) });
      }
    }
  }
  if (i.creditDays == null && i.plannedQty != null) unknown.push(p("Distributor credit days", "డిస్ట్రిబ్యూటర్ క్రెడిట్ రోజులు"));

  if (i.pendingOrders == null) unknown.push(p("Open distributor orders", "తెరిచి ఉన్న డిస్ట్రిబ్యూటర్ ఆర్డర్లు"));
  else if (i.pendingOrders > 0) reasons.push({ level: "warn", text: p(`Already on ${i.pendingOrders} open distributor order(s) — check before ordering again.`, `ఇప్పటికే ${i.pendingOrders} తెరిచిన ఆర్డర్(ల)లో ఉంది — మళ్లీ ఆర్డర్ చేసే ముందు చూడండి.`) });

  const recent = [...i.purchases].sort((a, b) => b.moved_on.localeCompare(a.moved_on))[0];
  if (recent) {
    const ago = daysBetween(recent.moved_on, i.today);
    reasons.push({ level: ago <= 7 ? "warn" : "info", text: p(`Last bought ${ago} day(s) ago: ${recent.qty}${recent.rate != null ? ` at ₹${recent.rate}` : ""}${recent.party ? ` from ${recent.party}` : ""}.`, `చివరిగా ${ago} రోజుల క్రితం కొన్నారు: ${recent.qty}${recent.rate != null ? ` ₹${recent.rate} చొప్పున` : ""}${recent.party ? ` ${recent.party} నుండి` : ""}.`) });
    if (i.plannedRate != null && recent.rate != null && i.plannedRate > recent.rate * 1.05) {
      reasons.push({ level: "warn", text: p(`The expected rate ₹${i.plannedRate} is higher than last time (₹${recent.rate}).`, `ఆశించిన రేటు ₹${i.plannedRate}, గతసారి (₹${recent.rate}) కంటే ఎక్కువ.`) });
    }
  }

  const altInStock = i.alternatives.filter((a) => (a.qty ?? 0) > 0);
  if (altInStock.length) {
    reasons.push({ level: "info", text: p(`Same verified composition already in stock: ${altInStock.slice(0, 3).map((a) => `${a.product.product_name} (${a.qty})`).join(", ")}. Composition match is not permission to substitute.`, `అదే ధృవీకరించిన కూర్పు స్టాక్‌లో ఉంది: ${altInStock.slice(0, 3).map((a) => `${a.product.product_name} (${a.qty})`).join(", ")}. కూర్పు సరిపోవడం మార్పుకు అనుమతి కాదు.`) });
  }
  if (i.shortageOpen) reasons.push({ level: "ok", text: p("It is on your open shortage list.", "ఇది మీ కొరత జాబితాలో ఉంది.") });

  // "ok" only when the records show a need (low stock, on the shortage list); otherwise "clear" = no warning, the person decides.
  const verdict: PurchaseAdvice["verdict"] = reasons.some((r) => r.level === "stop") ? "wait"
    : reasons.some((r) => r.level === "warn") || unknown.length > 2 ? "check" : reasons.some((r) => r.level === "ok") ? "ok" : "clear";
  return { verdict, reasons, unknown, amount };
}

// ---------- proactive watch list ----------
export type WatchItem = { id: string; level: "must" | "should" | "info"; text: T; to?: string };
export type WatchInput = {
  today: string;            // YYYY-MM-DD (India date)
  weekday: number;          // 0 = Sunday
  rules: OwnerRule[] | null;
  stock: StockEntry[] | null;
  library: LibraryProduct[] | null;
  openQuestions: number | null;
  requestsUpdated: number | null; // feature requests with a new step this week
  overdueTasks: number | null;
};

/** What the AI points out without being asked. Each source that could not be read is skipped, never assumed fine. */
export function shopWatch(i: WatchInput): { items: WatchItem[]; unread: T[] } {
  const items: WatchItem[] = [];
  const unread: T[] = [];
  if (i.rules == null) unread.push(p("Owner instructions", "యజమాని సూచనలు"));
  for (const r of (i.rules ?? []).filter((x) => x.active)) {
    if ((r.kind === "weekly_check" || r.kind === "remind_staff") && r.params.weekday === i.weekday) {
      const to = r.params.what === "expiry" ? "/rx-desk/tasks?say=expiry check" : r.params.what === "returns" ? "/orders?task=returns" : r.params.what === "dues" ? "/orders?task=dues" : r.params.what === "stock" ? "/rx-desk/tasks?say=stock count" : "/rx-desk/tasks";
      items.push({ id: `rule-${r.id}`, level: "must", to, text: p(`Today: ${r.text}`, `ఈరోజు: ${r.text}`) });
    }
  }
  if (i.stock == null) unread.push(p("Stock records", "స్టాక్ రికార్డులు"));
  else {
    const s = i.stock;
    const noExpiry = s.filter((x) => !x.expiry_date && Number(x.quantity) > 0).length;
    const noMrp = s.filter((x) => x.mrp == null).length;
    const noRack = s.filter((x) => !x.bin).length;
    const unchecked = s.filter((x) => !x.verified_at).length;
    const expired = s.filter((x) => x.expiry_date && x.expiry_date < i.today && Number(x.quantity) > 0);
    if (expired.length) items.push({ id: "expired", level: "must", to: "/stock-records", text: p(`${expired.length} stock row(s) are past expiry and still counted as stock.`, `${expired.length} స్టాక్ వరుసలు గడువు దాటినా స్టాక్‌గా లెక్కలో ఉన్నాయి.`) });
    if (noExpiry) items.push({ id: "no-expiry", level: "should", to: "/stock-records", text: p(`${noExpiry} product(s) in stock have no expiry date recorded.`, `స్టాక్‌లోని ${noExpiry} ఉత్పత్తులకు గడువు తేదీ నమోదు కాలేదు.`) });
    if (noMrp) items.push({ id: "no-mrp", level: "should", to: "/stock-records", text: p(`${noMrp} product(s) have no MRP recorded.`, `${noMrp} ఉత్పత్తులకు ఎమ్మార్పీ నమోదు కాలేదు.`) });
    if (noRack) items.push({ id: "no-rack", level: "info", to: "/rx-desk/products", text: p(`${noRack} product(s) have no rack — staff cannot find them by asking.`, `${noRack} ఉత్పత్తులకు ర్యాక్ లేదు — సిబ్బంది అడిగి కనుగొనలేరు.`) });
    if (unchecked) items.push({ id: "unchecked", level: "info", to: "/stock-review", text: p(`${unchecked} stock row(s) not yet physically checked.`, `${unchecked} స్టాక్ వరుసలు ఇంకా లెక్కించలేదు.`) });
    // contradictions: same product + batch saved with different MRP or expiry
    const groups = new Map<string, StockEntry[]>();
    for (const x of s) if (x.batch) {
      const k = `${cleanName(x.product_name)}|${x.batch.toUpperCase()}`;
      groups.set(k, [...(groups.get(k) ?? []), x]);
    }
    const clash = [...groups.values()].filter((g) => new Set(g.map((x) => x.mrp ?? "")).size > 1 || new Set(g.map((x) => x.expiry_date ?? "")).size > 1);
    if (clash.length) items.push({ id: "clash", level: "should", to: "/stock-records", text: p(`${clash.length} batch(es) are saved twice with different MRP or expiry: ${clash.slice(0, 3).map((g) => `${g[0]!.product_name} ${g[0]!.batch}`).join(", ")}.`, `${clash.length} బ్యాచ్‌లు వేర్వేరు ఎమ్మార్పీ లేదా గడువుతో రెండుసార్లు సేవ్ అయ్యాయి: ${clash.slice(0, 3).map((g) => `${g[0]!.product_name} ${g[0]!.batch}`).join(", ")}.`) });
  }
  if (i.library == null) unread.push(p("Product library", "ఉత్పత్తి జాబితా"));
  else {
    const unverified = i.library.filter((x) => x.ingredients.length && !x.composition_verified).length;
    if (unverified) items.push({ id: "comp-unverified", level: "should", to: "/rx-desk/products?filter=unverified", text: p(`${unverified} composition(s) waiting for a pharmacist's check.`, `${unverified} కూర్పులు ఫార్మసిస్ట్ తనిఖీ కోసం వేచి ఉన్నాయి.`) });
  }
  if (i.openQuestions == null) unread.push(p("Staff questions", "సిబ్బంది ప్రశ్నలు"));
  else if (i.openQuestions > 0) items.push({ id: "questions", level: "must", to: "/rx-desk/shop-ai?tab=questions", text: p(`${i.openQuestions} staff question(s) waiting for your answer.`, `${i.openQuestions} సిబ్బంది ప్రశ్నలు మీ సమాధానం కోసం.`) });
  if (i.overdueTasks != null && i.overdueTasks > 0) items.push({ id: "overdue", level: "should", to: "/rx-desk/tasks", text: p(`${i.overdueTasks} staff task(s) overdue.`, `${i.overdueTasks} సిబ్బంది పనులు ఆలస్యం.`) });
  if (i.requestsUpdated != null && i.requestsUpdated > 0) items.push({ id: "requests", level: "info", to: "/rx-desk/i-want", text: p(`${i.requestsUpdated} of your feature requests moved forward.`, `మీ ${i.requestsUpdated} కొత్త సదుపాయం అభ్యర్థనలు ముందుకు కదిలాయి.`) });
  const rank = { must: 0, should: 1, info: 2 } as const;
  return { items: items.sort((a, b) => rank[a.level] - rank[b.level]), unread };
}

// ---------- "నాకు కావాలి": requests, pipeline, matching existing features ----------
export const REQUEST_STEPS = ["received", "understood", "existing_found", "spec_ready", "building", "testing", "security_check", "awaiting_approval", "active", "declined", "rolled_back"] as const;
export type RequestStep = (typeof REQUEST_STEPS)[number];
export const STEP_TEXT: Record<RequestStep, T> = {
  received: p("Received", "అందింది"), understood: p("Problem understood", "సమస్య అర్థమైంది"), existing_found: p("Already possible — see the screen", "ఇప్పటికే ఉంది — స్క్రీన్ చూడండి"),
  spec_ready: p("Plan written", "ప్రణాళిక సిద్ధం"), building: p("Being built", "నిర్మాణంలో ఉంది"), testing: p("Being tested", "పరీక్షలో ఉంది"),
  security_check: p("Security and privacy check", "భద్రత, గోప్యత తనిఖీ"), awaiting_approval: p("Waiting for approval", "అనుమతి కోసం"),
  active: p("Switched on for your shop", "మీ షాప్‌కు ప్రారంభించాం"), declined: p("Not possible now", "ఇప్పుడు సాధ్యం కాదు"), rolled_back: p("Switched back", "వెనక్కి మార్చాం"),
};
/** The main path a request walks (declined / rolled_back / existing_found are side exits). */
export const PIPELINE: RequestStep[] = ["received", "understood", "spec_ready", "building", "testing", "security_check", "awaiting_approval", "active"];

export type FeatureHit = { id: string; to: string; title: T; score: number };

const SYN: [RegExp, string][] = [
  [/credit|udhaar|ఉద్దెర|అప్పు|khata|ఖాతా/i, "khata dues credit"], [/expir|గడువు|ఎక్స్‌పైరీ/i, "expiry"], [/gst|tax|పన్ను/i, "gst"],
  [/order|ఆర్డర్/i, "order"], [/stock|స్టాక్|inventory/i, "stock"], [/report|రిపోర్ట్|నివేదిక/i, "report"], [/staff|employee|సిబ్బంది/i, "staff"],
  [/bill|invoice|బిల్లు/i, "bill invoice"], [/shortage|కొరత/i, "shortage"], [/return|రిటర్న్/i, "return"], [/patient|రోగి|customer|కస్టమర్/i, "patient customer"],
  [/sale|అమ్మకం|sell/i, "sale sales"], [/purchase|కొనుగోలు|buy/i, "purchase buy"], [/money|డబ్బు|profit|లాభం/i, "money profit"],
];
const enWords = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((w) => w.length >= 3 && !STOP.has(w));
const STOP = new Set(["the", "and", "for", "want", "need", "with", "every", "each", "please", "can", "you", "app", "screen", "show", "give", "make", "from", "that", "this", "all", "my", "our", "shop"]);

/** Existing chemist screens that may already do what the person asked (shown first, before anything is built). */
export function existingFeatureMatches(request: string, max = 3): FeatureHit[] {
  const expanded = `${request} ${SYN.filter(([re]) => re.test(request)).map(([, w]) => w).join(" ")}`;
  const q = new Set(enWords(expanded));
  if (!q.size) return [];
  const seen = new Set<string>();
  const hits: FeatureHit[] = [];
  for (const a of reachAreasFor("chemist")) for (const it of a.items) {
    if (!it.to) continue;
    const path = it.to.split("?")[0]!;
    const id = (path.replace(/^\//, "") || "home").replace(/[^a-z0-9_-]+/g, "-").slice(0, 60);
    if (seen.has(id + it.title.en)) continue;
    seen.add(id + it.title.en);
    const w = enWords(`${it.title.en} ${it.hint.en}`);
    const score = w.filter((x) => q.has(x) || [...q].some((y) => y.length >= 5 && (x.startsWith(y) || y.startsWith(x)))).length;
    if (score > 0) hits.push({ id, to: it.to, title: it.title, score });
  }
  return hits.sort((a, b) => b.score - a.score).filter((h, i, all) => all.findIndex((x) => x.id === h.id) === i).slice(0, max);
}

// ---------- scientific assistant (server route /api/drug-science) ----------
/** Sources the model may cite; it can only pick these ids, so links on screen are never invented. */
export const SCIENCE_SOURCES = {
  nfi: { name: "National Formulary of India (IPC)", url: "https://www.ipc.gov.in/" },
  ip: { name: "Indian Pharmacopoeia (IPC)", url: "https://www.ipc.gov.in/" },
  cdsco: { name: "CDSCO (approved drugs, banned FDCs)", url: "https://cdsco.gov.in/" },
  dca: { name: "Drugs and Cosmetics Act 1940 & Rules 1945", url: "https://cdsco.gov.in/opencms/opencms/en/Acts-and-rules/" },
  nppa: { name: "NPPA (ceiling prices, DPCO)", url: "https://www.nppaindia.nic.in/" },
  label: { name: "The product's own package insert / label", url: "" },
  dailymed: { name: "DailyMed (US prescribing information)", url: "https://dailymed.nlm.nih.gov/" },
  who_eml: { name: "WHO Model List of Essential Medicines", url: "https://www.who.int/groups/expert-committee-on-selection-and-use-of-essential-medicines" },
  medlineplus: { name: "MedlinePlus Drug Information", url: "https://medlineplus.gov/druginformation.html" },
} as const;
export type SourceId = keyof typeof SCIENCE_SOURCES;
export const SCIENCE_TOPICS = ["pharmacology", "class", "brand_generic", "composition", "mechanism", "pharmacokinetics", "interactions", "contraindications", "adverse_effects", "formulation", "regulation", "other"] as const;
export const SCIENCE_MAX = 500;

export function sciencePrompt(question: string, lang: L): string {
  return [
    "You are a pharmacology reference assistant for licensed retail pharmacists and pharmacy staff in India.",
    "Answer ONLY the question below. It is professional reference information, not advice for a specific patient.",
    "Rules: be accurate and brief (at most 8 short points). If you are not sure, say so and set certainty to \"uncertain\".",
    "Never invent brand-to-composition mappings: if the question names a brand and you are not certain of its exact composition in India, say the composition must be read from the pack.",
    "Do not tell anyone to start, stop or change a patient's medicine; for a specific patient say to follow the prescriber.",
    "Indian regulations: mention schedules (H, H1, X, G) only when certain.",
    `Answer language: ${lang === "te" ? "Telugu (simple words; keep drug names in English)" : "simple English"}.`,
    `Pick sources only from these ids: ${Object.keys(SCIENCE_SOURCES).join(", ")}.`,
    `Topic ids: ${SCIENCE_TOPICS.join(", ")}.`,
    'Reply with JSON only: {"topic":"<topic id>","summary":"<one or two sentences>","points":["..."],"certainty":"general|uncertain","sources":["<source id>"],"caution":"<one line, or empty>"}',
    `Question: ${question}`,
  ].join("\n");
}

export type ScienceAnswer = { topic: (typeof SCIENCE_TOPICS)[number]; summary: string; points: string[]; certainty: "general" | "uncertain"; sources: SourceId[]; caution: string };

/** Strict clean-up of the model's reply; anything malformed → null (the screen says it could not answer). */
export function toScienceAnswer(x: unknown): ScienceAnswer | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const summary = str(o["summary"], 600);
  if (!summary) return null;
  const points = Array.isArray(o["points"]) ? o["points"].map((v) => str(v, 400)).filter(Boolean).slice(0, 8) : [];
  const topic = (SCIENCE_TOPICS as readonly string[]).includes(o["topic"] as string) ? (o["topic"] as ScienceAnswer["topic"]) : "other";
  const sources = Array.isArray(o["sources"]) ? [...new Set(o["sources"].filter((s): s is SourceId => typeof s === "string" && s in SCIENCE_SOURCES))].slice(0, 4) : [];
  if (!sources.includes("label")) sources.push("label");
  const certainty = o["certainty"] === "general" && sources.length > 1 ? "general" : "uncertain";
  return { topic, summary, points, certainty, sources, caution: str(o["caution"], 300) };
}

/** Only the question text goes to the model: refuse anything that looks like a phone number, email or record id. */
export function scienceQuestionProblem(q: string): string | null {
  const s = q.trim();
  if (s.length < 3) return "too_short";
  if (s.length > SCIENCE_MAX) return "too_long";
  if (/\b\d{10}\b|\+91|@[a-z0-9-]+\.[a-z]/i.test(s)) return "personal";
  return null;
}

export const SCIENCE_NOTE = p(
  "AI summary from a free model — not verified. Check the source and the pack insert before relying on it. Not advice for a specific patient.",
  "ఉచిత AI సారాంశం — ధృవీకరించలేదు. నమ్మే ముందు మూలం, ప్యాక్ ఇన్సర్ట్ చూడండి. ఒక రోగికి ప్రత్యేక సలహా కాదు.",
);
