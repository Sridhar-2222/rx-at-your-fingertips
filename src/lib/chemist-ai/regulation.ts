// Official drug rules (issue #847). Two layers, never mixed into one answer:
// 1) owner-verified rule records (RegulationStore; table proposed in supabase/pending, not applied) → verified;
// 2) otherwise a search limited to OFFICIAL government pages; points without an official citation are not shown.
import { parseRuleLines, type GroundedAnswer } from "./web";
import { NOTES, SOURCE_LABEL, type Jurisdiction, type Section } from "./contract";
import { hostOf, isOfficialHost } from "./guards";

export type RegulationRecord = {
  id: string;
  jurisdiction: Exclude<Jurisdiction, "unknown">;
  title: string;
  rule_text: string;
  effective_date: string | null;
  source_url: string;
  verified_at: string;
};
export interface RegulationStore { search(query: string, jurisdiction: Jurisdiction): Promise<RegulationRecord[]> }
export class RegulationNotConnected extends Error { constructor() { super("regulation_not_connected"); } }

export function recordsSection(records: RegulationRecord[], asOf: string): Section {
  const ok = records.filter((r) => isOfficialHost(hostOf(r.source_url))).slice(0, 8);
  return {
    source: "regulation", status: ok.length ? "ok" : "missing", verified: ok.length > 0, label: SOURCE_LABEL.regulation, text: null,
    items: ok.map((r) => ({ title: r.title, rule: r.rule_text, jurisdiction: r.jurisdiction, effective_date: r.effective_date ?? "not stated", source_url: r.source_url, verified_at: r.verified_at })),
    citations: ok.map((r) => ({ title: r.title, url: r.source_url, official: true })),
    note: ok.length ? NOTES.shop : NOTES.missing,
    provenance: { adapter: "regulation_records", scope: "public", as_of: asOf },
  };
}

/** Official-pages answer. Any non-official citation is removed; with none left, nothing from the model is shown. */
export function officialWebSection(answer: GroundedAnswer | null, asOf: string): Section {
  const base = { source: "regulation" as const, verified: false, label: SOURCE_LABEL.regulation, provenance: { adapter: "official_web_search", scope: "public" as const, as_of: asOf } };
  const official = (answer?.citations ?? []).filter((c) => c.official);
  if (!answer || !official.length) return { ...base, status: "missing", items: [], text: null, citations: [], note: NOTES.missing };
  const points = parseRuleLines(answer.text);
  return { ...base, status: "ok", items: points, text: points.length ? null : answer.text, citations: official, note: NOTES.regulationWeb };
}
