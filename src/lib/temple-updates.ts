// Sanatani AI · SX batch 3 (7 Dec 2026). Temple updates (crowd/wait, stay, food, transport, notes), corrections and
// repeating programmes. Pure rules here; calls at the bottom.
// - Updates use the live temple_space_reports (20261204090000): a temple admin's update is "official" and shows at once
//   (24 h); a devotee's is "visitor", waits for the admin (temple_space_report_queue, 20261207140000) and lasts 6 h.
// - A correction is a help request (topic 'other') whose text starts with CORRECTION_MARK, so no new table is needed.
// - Repeating programmes (temple_space_repeats, 20261207140000): weekly on a day or monthly on a date (1–28), India time.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type ReportKind = "crowd" | "event" | "stay" | "food" | "transport" | "note";
export type Report = {
  id: string;
  kind: ReportKind;
  source?: "official" | "visitor";
  body: string;
  wait_minutes: number | null;
  at: string;
  expires_at: string;
};
export type Repeat = {
  id: string;
  title: string;
  place: string | null;
  rule: "weekly" | "monthly";
  weekday: number | null;
  monthday: number | null;
  at_time: string; // HH:MM India time
  until_on: string | null;
};

export const REPORT_KINDS: Array<{ id: ReportKind; icon: string; te: string }> = [
  { id: "crowd", icon: "👥", te: "రద్దీ / వేచి ఉండే సమయం" },
  { id: "event", icon: "🪔", te: "ఈరోజు జరుగుతున్నది" },
  { id: "stay", icon: "🛏️", te: "వసతి" },
  { id: "food", icon: "🍛", te: "అన్నదానం / భోజనం" },
  { id: "transport", icon: "🚌", te: "రవాణా / పార్కింగ్" },
  { id: "note", icon: "📝", te: "ఇతర సమాచారం" },
];
export const kindOf = (k: string) => REPORT_KINDS.find((x) => x.id === k) ?? REPORT_KINDS[5]!;

export const WEEKDAYS_TE = [
  "ఆదివారం",
  "సోమవారం",
  "మంగళవారం",
  "బుధవారం",
  "గురువారం",
  "శుక్రవారం",
  "శనివారం",
];

export const CORRECTION_MARK = "✏️ సవరణ:";
/** Help-queue text for a correction. Null when too short/long (the queue takes 5–300 characters). */
export function correctionBody(text: string): string | null {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length < 5) return null;
  return `${CORRECTION_MARK} ${t}`.slice(0, 300);
}

/** A wait in minutes from what was typed: "45", "1.5 గంటలు", "2 hours", "1 గంట". Null = not given / not clear. */
export function waitFrom(s: string): number | null {
  const m = s.replace(",", ".").match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = Number(m[1]);
  const hours = /గంట|hour|hr|घंट/i.test(s);
  const min = Math.round(hours ? n * 60 : n);
  return min >= 0 && min <= 600 ? min : null;
}

export const waitText = (m: number) =>
  m < 60
    ? `సుమారు ${m} నిమిషాలు`
    : `సుమారు ${Math.floor(m / 60)} గం${m % 60 ? ` ${m % 60} ని` : ""}`;

/** Minutes ago, in Telugu, for "how fresh is this update". */
export function agoText(iso: string, now = new Date()): string {
  const m = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "ఇప్పుడే";
  if (m < 60) return `${m} నిమిషాల క్రితం`;
  return `${Math.floor(m / 60)} గంటల క్రితం`;
}

const IST = 330; // minutes
/** The next time a repeating programme happens (as a real instant), from `now`. Null if it has ended. */
export function nextRepeat(r: Repeat, now = new Date()): Date | null {
  const [hh, mm] = r.at_time.split(":").map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  const ist = new Date(now.getTime() + IST * 60000); // fields of this Date in UTC = India wall clock
  for (let d = 0; d <= 62; d++) {
    const day = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + d));
    const hit =
      r.rule === "weekly" ? day.getUTCDay() === r.weekday : day.getUTCDate() === r.monthday;
    if (!hit) continue;
    const at = new Date(day.getTime() + ((hh as number) * 60 + (mm as number) - IST) * 60000);
    if (at.getTime() < now.getTime()) continue;
    if (r.until_on && day.toISOString().slice(0, 10) > r.until_on) return null;
    return at;
  }
  return null;
}

const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  const hh = h as number;
  const part = hh < 12 ? "ఉదయం" : hh < 16 ? "మధ్యాహ్నం" : hh < 19 ? "సాయంత్రం" : "రాత్రి";
  return `${part} ${hh % 12 || 12}:${String(m).padStart(2, "0")}`;
};

/** "ప్రతి శనివారం సాయంత్రం 6:00" / "ప్రతి నెల 11వ తేదీ ఉదయం 7:30". */
export function repeatText(r: Pick<Repeat, "rule" | "weekday" | "monthday" | "at_time">): string {
  const when =
    r.rule === "weekly" ? `ప్రతి ${WEEKDAYS_TE[r.weekday ?? 0]}` : `ప్రతి నెల ${r.monthday}వ తేదీ`;
  return `${when} ${clock(r.at_time)}`;
}

/** What the Pujari typed, checked the same way the database checks it. Null = fine, else a Telugu problem. */
export function repeatProblem(f: {
  title: string;
  rule: string;
  weekday: string;
  monthday: string;
  at_time: string;
}): string | null {
  if (f.title.trim().length < 3 || f.title.trim().length > 80)
    return "కార్యక్రమం పేరు 3–80 అక్షరాలు";
  if (!/^\d{1,2}:\d{2}$/.test(f.at_time)) return "సమయం ఇవ్వండి";
  if (f.rule === "weekly" && !/^[0-6]$/.test(f.weekday)) return "వారం రోజు ఎంచుకోండి";
  if (f.rule === "monthly" && !(Number(f.monthday) >= 1 && Number(f.monthday) <= 28))
    return "తేదీ 1–28 మధ్య";
  if (f.rule !== "weekly" && f.rule !== "monthly") return "ప్రతి వారమా, ప్రతి నెలా ఎంచుకోండి";
  return null;
}

// ---------- calls (same database and device key as the rest of the temple space) ----------
const db = () => supabase as unknown as SupabaseClient;
async function call<R>(fn: string, args: Record<string, unknown>): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as R;
}
export const templeReports = (temple: string) =>
  call<Report[]>("temple_space_reports", { p_temple: temple });
export const addReport = (
  key: string,
  temple: string,
  kind: ReportKind,
  body: string,
  wait: number | null,
) =>
  call<{ ok: boolean; live: boolean }>("temple_space_report_add", {
    p_token: key,
    p_temple: temple,
    p_kind: kind,
    p_body: body,
    p_wait: wait,
  });
export const reportQueue = (key: string, temple: string) =>
  call<Report[]>("temple_space_report_queue", { p_token: key, p_temple: temple });
export const moderateReport = (key: string, id: string, op: "approve" | "hide") =>
  call<{ ok: boolean }>("temple_space_report_mod", { p_token: key, p_id: id, p_op: op });
/** Repeating programmes; null when the 20261207140000 migration is not applied yet (the screen then hides them). */
export async function templeRepeats(temple: string): Promise<Repeat[] | null> {
  try {
    return (await call<Repeat[] | null>("temple_space_repeats", { p_temple: temple })) ?? [];
  } catch {
    return null;
  }
}
export const repeatDo = (
  key: string,
  op: "add" | "del",
  temple: string,
  args: Record<string, unknown>,
) =>
  call<{ id?: string; ok?: boolean }>("temple_space_repeat_do", {
    p_token: key,
    p_op: op,
    p_temple: temple,
    p_args: args,
  });

export function updatesErr(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  if (/not_signed_in/.test(m)) return "ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి";
  if (/not_admin|not_pujari/.test(m)) return "ఇది ఆలయ నిర్వాహకులకు మాత్రమే";
  if (/bad_text|no_links/.test(m)) return "అక్షరాలు మాత్రమే — లింకులు, ఫోన్ నంబర్లు వద్దు";
  if (/too_many/.test(m)) return "ఈ రోజుకు చాలు / పరిమితి దాటింది";
  if (/bad_time/.test(m)) return "రోజు, సమయం సరిగా ఇవ్వండి";
  if (/Could not find|does not exist/.test(m)) return "ఇది ఇంకా ప్రారంభం కాలేదు";
  return "కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి";
}
