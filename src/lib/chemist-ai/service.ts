// Chemist AI service (issue #847): one turn = route → ONE source adapter → typed response.
// Dependencies are injected so every path is testable with no network, no database and no spend.
import { EMERGENCY_REPLY } from "../ai-core/safety";
import { CHEMIST_AI_VERSION, DISCLAIMER, NOTES, SOURCE_LABEL, t, type ChemistAiResponse, type Intent, type Lang, type ProposedAction, type Section, type WriteAction } from "./contract";
import { drugBankSection, type DrugBankStore } from "./drug-bank";
import { looksLikeInjection, publicQuery } from "./guards";
import { routeIntent } from "./intent";
import { officialWebSection, recordsSection, RegulationNotConnected, type RegulationStore } from "./regulation";
import { allowed, businessSection, patientSection, type ShopData } from "./shop";
import { webPrompt, type GroundedAnswer } from "./web";

/** AI-proposed changes stay switched off until the owner approves a write path with its own audit table. */
export const WRITES_ENABLED = false;

export type AuditEvent = {
  at: string; version: string; intent: Intent["kind"]; business: string | null;
  sections: { source: Section["source"]; status: Section["status"]; adapter: string }[];
  write?: { action: WriteAction; confirmed: boolean; executed: false };
};

export type Deps = {
  shop: ShopData | null;
  drugBank: DrugBankStore | null;
  regulations: RegulationStore | null;
  /** Grounded web search on the existing free Google key; null when the key is not configured. */
  search: ((prompt: string) => Promise<GroundedAnswer | null>) | null;
  /** Records WHAT happened (never the question text or any record content). */
  audit?: (e: AuditEvent) => void;
  now: Date;
};

export type TurnRequest = { question: string; lang: Lang; business: string | null; confirm?: { action: WriteAction } | null };

const failNote = (e: unknown) => ((e as { code?: unknown })?.code === "quota" ? NOTES.quota : NOTES.error);

const empty = (source: Section["source"], status: Section["status"], note: Section["note"], asOf: string, adapter: string): Section => ({
  source, status, verified: false, label: SOURCE_LABEL[source], items: [], text: null, citations: [], note, provenance: { adapter, scope: source === "business" || source === "patient_service" ? "shop" : "public", as_of: asOf },
});

async function webSection(question: string, lang: Lang, deps: Deps, asOf: string): Promise<{ section: Section; removed: boolean }> {
  const q = publicQuery(question);
  if (!q.ok) return { section: empty("general_web", "blocked", NOTES.blockedPrivate, asOf, "web_search"), removed: false };
  if (!deps.search) return { section: empty("general_web", "not_connected", NOTES.notConnected, asOf, "web_search"), removed: q.removed.length > 0 };
  let answer: GroundedAnswer | null = null;
  try { answer = await deps.search(webPrompt(q.query, lang, "general")); }
  catch (e) { return { section: empty("general_web", "error", failNote(e), asOf, "web_search"), removed: q.removed.length > 0 }; }
  // An answer without any web citation is not shown: general AI is never presented as a searched fact.
  if (!answer || !answer.citations.length) return { section: empty("general_web", "missing", NOTES.missing, asOf, "web_search"), removed: q.removed.length > 0 };
  return {
    section: { ...empty("general_web", "ok", NOTES.web, asOf, "web_search"), text: answer.text, citations: answer.citations },
    removed: q.removed.length > 0,
  };
}

async function regulationSection(question: string, jurisdiction: Extract<Intent, { kind: "regulation" }>["jurisdiction"], lang: Lang, deps: Deps, asOf: string): Promise<{ section: Section; removed: boolean }> {
  if (deps.regulations) {
    try {
      const rows = await deps.regulations.search(question, jurisdiction);
      const s = recordsSection(rows, asOf);
      if (s.status === "ok") return { section: s, removed: false };
    } catch (e) { void (e instanceof RegulationNotConnected); /* not set up or failed: fall through to the official search */ }
  }
  const q = publicQuery(question);
  if (!q.ok) return { section: empty("regulation", "blocked", NOTES.blockedPrivate, asOf, "official_web_search"), removed: false };
  if (!deps.search) return { section: empty("regulation", "not_connected", NOTES.notConnected, asOf, "official_web_search"), removed: q.removed.length > 0 };
  try {
    const answer = await deps.search(webPrompt(q.query, lang, "regulation", jurisdiction));
    return { section: officialWebSection(answer, asOf), removed: q.removed.length > 0 };
  } catch (e) { return { section: empty("regulation", "error", failNote(e), asOf, "official_web_search"), removed: q.removed.length > 0 }; }
}

export async function chemistAiTurn(req: TurnRequest, deps: Deps): Promise<ChemistAiResponse> {
  const asOf = deps.now.toISOString();
  const intent = routeIntent(req.question, deps.now);
  const flags: ChemistAiResponse["flags"] = looksLikeInjection(req.question) ? ["injection_ignored"] : [];
  const res: ChemistAiResponse = { ok: true, version: CHEMIST_AI_VERSION, lang: req.lang, intent: intent.kind, emergency: false, message: null, sections: [], proposed_action: null, disclaimer: DISCLAIMER, flags };
  let write: AuditEvent["write"];

  switch (intent.kind) {
    case "empty":
      res.message = t("Please type or say your question.", "మీ ప్రశ్న టైప్ చేయండి లేదా చెప్పండి.");
      break;
    case "emergency":
      res.emergency = true;
      res.message = { en: EMERGENCY_REPLY.en, te: EMERGENCY_REPLY.te };
      break;
    case "write": {
      // Proposal only. Even a confirmed request does not change anything while WRITES_ENABLED is false.
      let role = null;
      try { role = deps.shop && req.business ? await deps.shop.role(req.business) : null; } catch { role = null; }
      if (!allowed(role, "stock")) { res.sections.push(empty("business", "denied", NOTES.denied, asOf, intent.action)); break; }
      const confirmed = req.confirm?.action === intent.action;
      const proposal: ProposedAction = { action: intent.action, subject: intent.subject, requires_confirmation: true, enabled: WRITES_ENABLED, note: NOTES.confirm };
      res.proposed_action = proposal;
      res.sections.push(empty("business", "needs_confirmation", NOTES.confirm, asOf, intent.action));
      write = { action: intent.action, confirmed, executed: false };
      break;
    }
    case "business":
      res.sections.push(deps.shop ? await businessSection(deps.shop, req.business, intent.tool, intent.subject, intent.period, asOf) : empty("business", "not_connected", NOTES.notConnected, asOf, intent.tool));
      break;
    case "patient_service":
      res.sections.push(deps.shop ? await patientSection(deps.shop, req.business, intent.tool, intent.subject, asOf) : empty("patient_service", "not_connected", NOTES.notConnected, asOf, intent.tool));
      break;
    case "drug_bank":
      res.sections.push(await drugBankSection(intent.query, deps.drugBank, asOf));
      break;
    case "regulation": {
      const r = await regulationSection(intent.query, intent.jurisdiction, req.lang, deps, asOf);
      res.sections.push(r.section);
      if (r.removed) res.flags.push("private_details_removed");
      break;
    }
    case "general_web": {
      const r = await webSection(intent.query, req.lang, deps, asOf);
      res.sections.push(r.section);
      if (r.removed) res.flags.push("private_details_removed");
      break;
    }
  }
  if (res.sections.some((s) => s.status === "blocked")) res.message = NOTES.blockedPrivate;
  try {
    deps.audit?.({
      at: asOf, version: CHEMIST_AI_VERSION, intent: intent.kind, business: req.business,
      sections: res.sections.map((s) => ({ source: s.source, status: s.status, adapter: s.provenance.adapter })),
      ...(write ? { write } : {}),
    });
  } catch { /* audit must never break the answer */ }
  return res;
}
