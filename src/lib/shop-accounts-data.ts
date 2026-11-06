import { supabase } from "@/integrations/supabase/client";
import { fetchAllExact } from "./paginate";
import { compressImage, DOCUMENT } from "./image-compress";
import { normalizeUpload, uploadExtension } from "./document-upload";

export type ChemistShop = { business_id: string; role: string; name: string };
export async function loadChemistShops(user: string): Promise<ChemistShop[]> {
  const { data, error } = await supabase.from("business_members").select("business_id,role,businesses(legal_name,kind)").eq("user_id", user);
  if (error) throw error;
  return (data ?? []).filter((r) => r.businesses?.kind === "chemist").map((r) => ({ business_id: r.business_id, role: r.role, name: r.businesses?.legal_name ?? "" }));
}
export const isAdminRole = (role: string | undefined) => role === "owner" || role === "admin";

export type Staff = { user_id: string; name: string; role: string };
export async function loadStaff(biz: string): Promise<Staff[]> {
  const { data, error } = await supabase.rpc("list_business_staff", { p_business: biz });
  if (error) throw error;
  return (data ?? []).map((s) => ({ user_id: s.user_id, role: s.role, name: s.full_name || s.email || s.user_id.slice(0, 8) }));
}

export async function loadEntries(biz: string, from: string, to: string) {
  return fetchAllExact("shop-account-entries", (a, b) =>
    supabase.from("shop_account_entries").select("*", { count: "exact" }).eq("business_id", biz).gte("entry_date", from).lte("entry_date", to).order("id").range(a, b));
}
export async function loadAllAdvances(biz: string) {
  return fetchAllExact("shop-advances", (a, b) =>
    supabase.from("shop_account_entries").select("*", { count: "exact" }).eq("business_id", biz).eq("column_key", "advances").order("id").range(a, b));
}
export async function loadRecoveries(biz: string) {
  return fetchAllExact("shop-recoveries", (a, b) => supabase.from("shop_advance_recoveries").select("*", { count: "exact" }).eq("business_id", biz).order("id").range(a, b));
}
export async function loadMarks(biz: string, from: string, to: string) {
  return fetchAllExact("attendance-marks", (a, b) =>
    supabase.from("staff_attendance_marks").select("*", { count: "exact" }).eq("business_id", biz).gte("day", from).lte("day", to).order("id").range(a, b));
}
export async function loadActivity(biz: string, from: string, to: string) {
  const { data, error } = await supabase.rpc("staff_billing_activity", { p_business: biz, p_from: from, p_to: to });
  if (error) throw error;
  return (data ?? []).map((r) => ({ user_id: r.user_id, day: r.day, bills: r.bills, first_at: r.first_at, last_at: r.last_at }));
}

export const BILL_ACCEPT = "image/*,application/pdf";
/** Upload one bill (photo compressed, or PDF) to the private account-bills folder of this shop. Returns its path. */
export async function uploadBill(biz: string, entryId: string, raw: File): Promise<string> {
  let file = normalizeUpload(raw);
  if (file.type !== "application/pdf" && !file.type.startsWith("image/")) throw new Error("type");
  if (file.type.startsWith("image/")) file = await compressImage(file, DOCUMENT);
  if (file.size > 20 * 1024 * 1024) throw new Error("size");
  const path = `${biz}/${entryId}.${uploadExtension(file.type)}`;
  const { error } = await supabase.storage.from("account-bills").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}
export async function openBill(path: string) {
  const { data, error } = await supabase.storage.from("account-bills").createSignedUrl(path, 60);
  if (error || !data) throw error ?? new Error("link");
  window.open(data.signedUrl, "_blank", "noopener,noreferrer");
}
export const monthOf = (day: string) => day.slice(0, 7);
export const monthEnd = (month: string) => { const [y, m] = month.split("-").map(Number); return `${month}-${String(new Date(Date.UTC(y!, m!, 0)).getUTCDate()).padStart(2, "0")}`; };
