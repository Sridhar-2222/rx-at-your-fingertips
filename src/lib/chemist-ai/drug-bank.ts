// Drug Bank adapter (issue #847): verified price records of Indian brands with the SAME formulation
// (ingredients + strength + form + release). Price information only — never an automatic substitution.
// Reuses the Rx Desk composition rules (rxd-ai.ts). Never falls back to general AI: no record = "missing".
import { compositionKey, parseComposition, SUBSTITUTION_NOTE, type Ingredient } from "../rxd-ai";
import { isOfficialHost, hostOf } from "./guards";
import { NOTES, SOURCE_LABEL, t, type Cell, type Citation, type Section } from "./contract";

export type DrugBankRecord = {
  id: string;
  brand: string;
  company: string | null;
  ingredients: Ingredient[];
  composition_key: string;
  form: string | null;
  release: string | null; // null = immediate release
  pack: string | null;
  mrp: number | null; // rupees; null = pending
  mrp_date: string | null; // YYYY-MM-DD the MRP was seen
  source_url: string | null;
  status: "verified" | "needs_check";
  verified_at: string | null;
};

/** Read-only access to the Drug Bank. Throws DrugBankNotConnected when its table/data is not set up. */
export interface DrugBankStore {
  byComposition(key: string): Promise<DrugBankRecord[]>;
  byBrand(name: string): Promise<DrugBankRecord[]>;
}
export class DrugBankNotConnected extends Error { constructor() { super("drug_bank_not_connected"); } }

const FORM_WORDS: Record<string, string> = {
  tablet: "tablet", tablets: "tablet", tab: "tablet", capsule: "capsule", capsules: "capsule", cap: "capsule", syrup: "syrup", suspension: "suspension",
  drops: "drops", injection: "injection", inj: "injection", cream: "cream", ointment: "ointment", gel: "gel", inhaler: "inhaler", sachet: "sachet",
  "టాబ్లెట్": "tablet", "క్యాప్సూల్": "capsule", "సిరప్": "syrup", "ఇంజెక్షన్": "injection",
};
const RELEASE_WORDS: Record<string, string> = { sr: "sr", er: "er", xr: "er", cr: "cr", dr: "dr", mr: "mr", od: "od", ir: "ir" };
const DROP = /\b(substitutes?|alternatives?|same (composition|salt)|cheaper|low(er)? (mrp|price)|brands?|mrp|price|compare|generic|of|for|to|the|what|is|are|show|list|me|please)\b/gi;
const DROP_TE = /(ప్రత్యామ్నాయ(ాలు|ం)?|అదే కూర్పు|అదే సాల్ట్|తక్కువ ధర|బదులు|బ్రాండ్లు|చూపించు|ఏవి)/g;

export type DrugBankQuery = { ingredients: Ingredient[] | null; brand: string | null; form: string | null; release: string };

export function parseDrugBankQuery(text: string): DrugBankQuery {
  let s = text.toLowerCase().replace(DROP, " ").replace(DROP_TE, " ");
  let form: string | null = null;
  let release = "ir";
  s = s.split(/\s+/).filter((w) => {
    const k = w.replace(/[?.,!]/g, "");
    if (FORM_WORDS[k]) { form = FORM_WORDS[k]!; return false; }
    if (RELEASE_WORDS[k]) { release = RELEASE_WORDS[k]!; return false; }
    return true;
  }).join(" ").replace(/[?!]/g, " ").replace(/\s+/g, " ").trim();
  const { list, unclear } = parseComposition(s);
  if (list.length && !unclear.length && list.every((i) => i.strength != null)) return { ingredients: list, brand: null, form, release };
  return { ingredients: null, brand: s.slice(0, 60) || null, form, release };
}

const rel = (r: string | null) => (r ?? "ir").toLowerCase();
const byPrice = (a: DrugBankRecord, b: DrugBankRecord) =>
  Number(b.status === "verified") - Number(a.status === "verified") || (a.mrp ?? Infinity) - (b.mrp ?? Infinity) || a.brand.localeCompare(b.brand);

function row(r: DrugBankRecord, role: "reference" | "same_formulation"): Record<string, Cell> {
  return {
    role, brand: r.brand, company: r.company, composition: r.composition_key, form: r.form, release: rel(r.release), pack: r.pack,
    mrp: r.mrp, mrp_text: r.mrp == null ? "pending" : `₹${r.mrp}`, mrp_date: r.mrp_date,
    verified: r.status === "verified", flag: r.status === "verified" ? null : "?", source_url: r.source_url,
  };
}

/** Exact formulation match only: same composition key, same form (when known) and same release type. */
export function sameFormulation(target: { composition_key: string; form: string | null; release: string | null }, rows: DrugBankRecord[]): DrugBankRecord[] {
  return rows.filter((r) => r.composition_key === target.composition_key && rel(r.release) === rel(target.release) && (!target.form || r.form === target.form));
}

export async function drugBankSection(text: string, store: DrugBankStore | null, asOf: string): Promise<Section> {
  const base = { source: "drug_bank" as const, label: SOURCE_LABEL.drug_bank, text: null, provenance: { adapter: "drug_bank_records", scope: "public" as const, as_of: asOf } };
  if (!store) return { ...base, status: "not_connected", verified: false, items: [], citations: [], note: NOTES.notConnected };
  const q = parseDrugBankQuery(text);
  try {
    let reference: DrugBankRecord | null = null;
    let target: { composition_key: string; form: string | null; release: string | null };
    if (q.ingredients) target = { composition_key: compositionKey(q.ingredients), form: q.form, release: q.release };
    else if (q.brand) {
      const refs = (await store.byBrand(q.brand)).filter((r) => r.status === "verified" && (!q.form || r.form === q.form));
      if (refs.length !== 1) {
        // 0 = unknown brand; >1 = several strengths/forms: ask for the exact one instead of picking.
        const note = refs.length ? t("Several strengths or forms found. Say the exact strength and form.", "చాలా బలాలు లేదా రూపాలు ఉన్నాయి. సరైన బలం, రూపం చెప్పండి.") : NOTES.missing;
        return { ...base, status: "missing", verified: false, items: refs.slice(0, 6).map((r) => row(r, "reference")), citations: [], note };
      }
      reference = refs[0]!;
      target = { composition_key: reference.composition_key, form: reference.form, release: reference.release };
    } else return { ...base, status: "missing", verified: false, items: [], citations: [], note: NOTES.missing };

    const same = sameFormulation(target, await store.byComposition(target.composition_key)).filter((r) => r.id !== reference?.id).sort(byPrice).slice(0, 12);
    const items = [...(reference ? [row(reference, "reference")] : []), ...same.map((r) => row(r, "same_formulation"))];
    if (!same.length) return { ...base, status: "missing", verified: !!reference, items, citations: [], note: NOTES.missing };
    const urls = [...new Set(items.map((i) => i["source_url"]).filter((u): u is string => typeof u === "string" && !!hostOf(u)))].slice(0, 8);
    const citations: Citation[] = urls.map((url) => ({ title: hostOf(url)!, url, official: isOfficialHost(hostOf(url)) }));
    return { ...base, status: "ok", verified: items.every((i) => i["verified"] === true), items, citations, note: SUBSTITUTION_NOTE };
  } catch (e) {
    if (e instanceof DrugBankNotConnected) return { ...base, status: "not_connected", verified: false, items: [], citations: [], note: NOTES.notConnected };
    return { ...base, status: "error", verified: false, items: [], citations: [], note: NOTES.error };
  }
}
