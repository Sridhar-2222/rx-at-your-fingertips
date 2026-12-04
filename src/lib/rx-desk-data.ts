// Rx Desk data: always as the signed-in person (RLS + the checked rxd_* functions of
// supabase/migrations/20261204180240_rx_desk_delegation.sql). Tables are not in the generated types yet, so a loosely
// typed client is used here only. Until the owner says "apply", the rxd_* functions do not exist: every call then
// throws SetupMissing and the screens say so instead of pretending.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, DOCUMENT } from "./image-compress";
import { buildList } from "./morning-list";
import { loadInputs } from "./morning-list-data";
import {
  benefitTotals, buildBriefing, type BenefitKind, type BenefitRow, type CheckResult, type Evidence, type StaffMember,
  type TaskKind, type TaskRow,
} from "./rx-desk";

const db = () => supabase as unknown as SupabaseClient;

export class SetupMissing extends Error { constructor() { super("setup_missing"); } }
export function isSetupMissing(e: unknown): boolean {
  const x = e as { code?: string; message?: string } | null;
  if (x instanceof SetupMissing) return true;
  return x?.code === "PGRST202" || x?.code === "PGRST205" || x?.code === "42883" || x?.code === "42P01"
    || /could not find the (function|table).*rxd_|rxd_[a-z_]+.*does not exist/i.test(x?.message ?? "");
}
async function call<R>(fn: string, args: Record<string, unknown>): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw isSetupMissing(error) ? new SetupMissing() : new Error(error.message);
  return data as R;
}
/** Database error words → the short code the screen translates (not_allowed, needs_pharmacist, …). */
export const errorCode = (e: unknown) => {
  if (isSetupMissing(e)) return "setup_missing";
  const m = e instanceof Error ? e.message : String(e);
  return m.match(/(not_allowed|not_member|needs_pharmacist|bad_due|too_many|bad_state|own_task|reason_needed|bad_photo|bad_evidence|task_not_verified|already_recorded|bad_kind)/)?.[1] ?? "error";
};

// ---------- staff ----------
type StaffRow = { user_id: string; email: string | null; full_name: string | null; role: string; pharmacist: boolean };
export async function loadStaff(business: string): Promise<StaffMember[]> {
  const rows = await call<StaffRow[]>("rxd_list_staff", { p_business: business });
  return (rows ?? []).map((r) => ({ user_id: r.user_id, role: r.role, pharmacist: !!r.pharmacist, name: (r.full_name || r.email?.split("@")[0] || "Staff").trim() }));
}
export const setPharmacist = (business: string, user: string, on: boolean) => call<string>("rxd_set_staff", { p_business: business, p_user: user, p_pharmacist: on });
/** Existing staff RPC (owner/admin): the person must already have signed in once with this email. */
export async function addStaffByEmail(business: string, email: string) {
  const { error } = await supabase.rpc("add_business_member", { p_business: business, p_email: email.trim().toLowerCase(), p_role: "staff" });
  if (error) throw new Error(error.message);
}

// ---------- tasks ----------
const TASK_COLS = "id, business_id, kind, title, note, assigned_to, created_by, due_at, status, evidence, photos, check_result, submitted_at, reviewed_at, review_note, sent_back, completed_at";
export async function loadTasks(business: string): Promise<TaskRow[]> {
  // RLS: owner/admin get the shop's tasks, staff only their own.
  const { data, error } = await db().from("rxd_tasks").select(TASK_COLS).eq("business_id", business).order("due_at", { ascending: true }).limit(500);
  if (error) throw isSetupMissing(error) ? new SetupMissing() : new Error(error.message);
  return (data ?? []) as TaskRow[];
}
export const createTask = (business: string, kind: TaskKind, title: string, note: string, assignee: string, due: string) =>
  call<string>("rxd_create_task", { p_business: business, p_kind: kind, p_title: title, p_note: note, p_assignee: assignee, p_due: due });
export const startTask = (id: string) => call<string>("rxd_start_task", { p_task: id });
export const submitTask = (id: string, ev: Evidence, photos: string[]) => call<CheckResult>("rxd_submit_task", { p_task: id, p_evidence: ev, p_photos: photos });
export const reviewTask = (id: string, decision: "verify" | "send_back", note: string) => call<string>("rxd_review_task", { p_task: id, p_decision: decision, p_note: note });
export const completeTask = (id: string) => call<string>("rxd_complete_task", { p_task: id });
export const cancelTask = (id: string, note: string) => call<string>("rxd_cancel_task", { p_task: id, p_note: note });

/** One evidence photo (or PDF) for a task: photos are shrunk on the phone first. Returns the stored path. */
export async function uploadEvidence(task: TaskRow, file: File): Promise<string> {
  const isPdf = file.type === "application/pdf";
  const body = isPdf ? file : await compressImage(file, DOCUMENT);
  const ext = isPdf ? "pdf" : body.type === "image/png" ? "png" : body.type === "image/webp" ? "webp" : "jpg";
  const path = `${task.business_id}/${task.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("rxd-evidence").upload(path, body, { contentType: isPdf ? "application/pdf" : body.type || "image/jpeg", upsert: false });
  if (error) throw new Error(error.message);
  return path;
}
export async function evidenceUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from("rxd-evidence").createSignedUrl(path, 300);
  return data?.signedUrl ?? null;
}

// ---------- benefits ----------
export async function loadBenefits(business: string): Promise<BenefitRow[]> {
  const { data, error } = await db().from("rxd_benefits").select("id, kind, basis, amount_paise, minutes, task_id, note, created_at").eq("business_id", business).order("created_at", { ascending: false }).limit(1000);
  if (error) throw isSetupMissing(error) ? new SetupMissing() : new Error(error.message);
  return (data ?? []) as BenefitRow[];
}
export const recordBenefit = (business: string, kind: BenefitKind, basis: "estimated" | "realised", amountPaise: number | null, minutes: number | null, task: string | null, note: string) =>
  call<string>("rxd_record_benefit", { p_business: business, p_kind: kind, p_basis: basis, p_amount_paise: amountPaise, p_minutes: minutes, p_task: task, p_note: note });
export const deleteBenefit = (id: string) => call<string>("rxd_delete_benefit", { p_id: id });

// ---------- briefing ----------
async function safe<R>(f: () => Promise<R>): Promise<R | null> { try { return await f(); } catch { return null; } }

/** Everything for the owner's one-screen briefing; each source loads on its own and a failure becomes "could not read". */
export async function loadBriefing(business: string, shop: string, isAdmin: boolean) {
  const [inputs, tasks, shortagesOpen, returnsPending, benefits] = await Promise.all([
    safe(() => loadInputs(business, "chemist")),
    safe(() => loadTasks(business)),
    safe(async () => {
      const { count, error } = await supabase.from("shortage_items").select("id", { count: "exact", head: true }).eq("business_id", business).eq("status", "open");
      if (error) throw error;
      return count ?? 0;
    }),
    safe(async () => {
      const { data, error } = await supabase.from("stock_returns").select("status, credit_amount").eq("chemist_id", business).in("status", ["sent", "accepted"]).limit(1000);
      if (error) throw error;
      const rows = data ?? [];
      return { n: rows.filter((r) => r.status === "sent").length, credit: rows.filter((r) => r.status === "accepted").reduce((s, r) => s + Number(r.credit_amount ?? 0), 0) };
    }),
    isAdmin ? safe(async () => benefitTotals(await loadBenefits(business))) : Promise.resolve(null),
  ]);
  const morning = inputs ? buildList(inputs) : null;
  return { ...buildBriefing({ shop, morning, tasks, shortagesOpen, returnsPending, benefits }), tasks, benefits };
}
