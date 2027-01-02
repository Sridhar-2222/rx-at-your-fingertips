// Chemist AI internal service contract (issue #847). Pure types and labels: no network, no database.
// Five sources are kept apart end to end: each answer section comes from exactly ONE source, carries its own
// provenance, and is never merged with another. General AI never stands in for a missing verified record.

export const CHEMIST_AI_VERSION = "chemist-ai-2026-12-17.1";

export type Lang = "en" | "te";
export type T = { en: string; te: string };
export const t = (en: string, te: string): T => ({ en, te });

/** The five kinds of knowledge. Order = how sections are listed in a response. */
export const SOURCES = ["business", "patient_service", "drug_bank", "regulation", "general_web"] as const;
export type Source = (typeof SOURCES)[number];

/** Read-only business tools over the shop's existing records (all run as the signed-in person, RLS applies). */
export const BUSINESS_TOOLS = ["stock", "expiry", "sales_totals", "shortage", "accounts"] as const;
export type BusinessTool = (typeof BUSINESS_TOOLS)[number];

/** Read-only, authorised patient/customer services. */
export const PATIENT_TOOLS = ["patient_lookup", "customer_orders"] as const;
export type PatientTool = (typeof PATIENT_TOOLS)[number];

/** Changes the AI may only PROPOSE. None runs without an explicit confirmation, and none is switched on yet. */
export const WRITE_ACTIONS = ["add_shortage", "record_sale", "record_payment", "change_stock"] as const;
export type WriteAction = (typeof WRITE_ACTIONS)[number];

export type Jurisdiction = "india" | "telangana" | "andhra_pradesh" | "unknown";
export type Period = { from: string; to: string; name: "today" | "yesterday" | "this_month" | "last_month" };

export type Intent =
  | { kind: "emergency" }
  | { kind: "write"; action: WriteAction; subject: string }
  | { kind: "business"; tool: BusinessTool; subject: string; period: Period }
  | { kind: "patient_service"; tool: PatientTool; subject: string }
  | { kind: "drug_bank"; query: string }
  | { kind: "regulation"; query: string; jurisdiction: Jurisdiction }
  | { kind: "general_web"; query: string }
  | { kind: "empty" };

export type Status =
  | "ok"             // answered from this source
  | "missing"        // source reachable, no record for this question (never guessed)
  | "not_connected"  // adapter or its data is not set up yet
  | "denied"         // the person is not allowed this data
  | "blocked"        // refused for safety/privacy (e.g. private details in a public web query)
  | "needs_confirmation"
  | "error";

export type Citation = { title: string; url: string; official: boolean };
export type Cell = string | number | boolean | null;

export type Section = {
  source: Source;
  status: Status;
  /** true only for records a person checked (Drug Bank verified rows, owner-verified rules, the shop's own records). */
  verified: boolean;
  label: T;
  items: Record<string, Cell>[];
  /** Free text, only for general_web / regulation summaries (always shown as "not verified"). */
  text: string | null;
  citations: Citation[];
  note: T;
  provenance: { adapter: string; scope: "public" | "shop"; as_of: string; business_id?: string };
};

export type ProposedAction = { action: WriteAction; subject: string; requires_confirmation: true; enabled: boolean; note: T };

export type ChemistAiResponse = {
  ok: true;
  version: string;
  lang: Lang;
  intent: Intent["kind"];
  emergency: boolean;
  /** A fixed line for emergencies, empty questions and blocked requests; null otherwise. */
  message: T | null;
  sections: Section[];
  proposed_action: ProposedAction | null;
  /** The owner's disclaimer (17 Dec 2026), sent with every answer. */
  disclaimer: T;
  /** Warnings that never change routing (e.g. instruction-like text was ignored). */
  flags: ("injection_ignored" | "private_details_removed")[];
};

/** Owner's disclaimer, Telugu exactly as the owner wrote it (17 Dec 2026), with a plain English version. */
export const DISCLAIMER: T = t(
  "Disclaimer: The information we give is not against any government or authority policy. If there are mistakes in updating it, we will keep correcting them from time to time.",
  "డిస్క్లైమర్, మేము ఇస్తున్న సమాచారం ఏది ప్రభుత్వ విధానాలకు, అథారిటీ విధానాలకు వ్యతిరేకమైనది కాదు. అప్డేట్ చేయడంలో లోపాలు ఉంటే పీరియాడికల్గా మేము మారుస్తూ ఉంటాం.",
);

export const SOURCE_LABEL: Record<Source, T> = {
  business: t("Your shop records", "మీ షాప్ రికార్డులు"),
  patient_service: t("Authorised patient / customer records", "అనుమతి ఉన్న రోగి / కస్టమర్ రికార్డులు"),
  drug_bank: t("Drug Bank (verified price records)", "డ్రగ్ బ్యాంక్ (నిర్ధారించిన ధరల రికార్డులు)"),
  regulation: t("Official drug rules", "అధికారిక ఔషధ నిబంధనలు"),
  general_web: t("General information from the web (not verified)", "వెబ్ నుంచి సాధారణ సమాచారం (నిర్ధారించలేదు)"),
};

export const NOTES = {
  missing: t("No record found for this. Nothing was guessed.", "దీనికి రికార్డు దొరకలేదు. ఏదీ ఊహించలేదు."),
  notConnected: t("This source is not connected yet.", "ఈ సమాచార వనరు ఇంకా అనుసంధానం కాలేదు."),
  denied: t("You do not have access to these records.", "ఈ రికార్డులు చూసే అనుమతి మీకు లేదు."),
  web: t("AI summary of public web pages. Check the linked pages before you rely on it.", "పబ్లిక్ వెబ్ పేజీల AI సారాంశం. నమ్మే ముందు లింక్ చేసిన పేజీలు చూడండి."),
  regulationWeb: t("AI summary of official pages only. Open the linked official page before acting.", "అధికారిక పేజీల AI సారాంశం మాత్రమే. చర్య తీసుకునే ముందు లింక్ చేసిన అధికారిక పేజీ తెరవండి."),
  shop: t("From your shop's own saved records.", "మీ షాప్‌లో సేవ్ చేసిన రికార్డుల నుంచి."),
  blockedPrivate: t("Private details (patient, customer, phone, ID numbers) are never sent to a web search. Ask without them.", "ప్రైవేట్ వివరాలు (రోగి, కస్టమర్, ఫోన్, ID నంబర్లు) వెబ్ సెర్చ్‌కు ఎప్పుడూ పంపము. అవి లేకుండా అడగండి."),
  confirm: t("This changes your records. It runs only after you confirm, and AI changes are not switched on yet.", "ఇది మీ రికార్డులను మారుస్తుంది. మీరు నిర్ధారించిన తర్వాతే జరుగుతుంది; AI ద్వారా మార్పులు ఇంకా ఆన్ చేయలేదు."),
  quota: t("Today's free search limit is used up. Try again tomorrow.", "ఈరోజు ఉచిత సెర్చ్ పరిమితి అయిపోయింది. రేపు మళ్లీ ప్రయత్నించండి."),
  error: t("Could not reach this source just now. Try again.", "ఈ వనరును ఇప్పుడు చేరలేకపోయాం. మళ్లీ ప్రయత్నించండి."),
} as const;
