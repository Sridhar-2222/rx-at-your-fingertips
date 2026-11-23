// Customer vaults opened by a business: data calls (database 20261123023313, rules in lib/biz-vault-core.ts).
// Clients only SELECT through RLS; every change goes through the checked customer_vault functions.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { isBlockedFile } from "@/lib/phone-papers";
import { extFor, fileProblem, type ClaimStatus, type VaultStatus } from "@/lib/biz-vault-core";

const db = () => (supabase as unknown as SupabaseClient).schema("customer_vault");
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const BUCKET = "customer-vault";

export type BizVault = {
  id: string; customer_id: string | null; label: string; phone: string | null; status: VaultStatus; customer_name: string | null;
  items: number | null; code_expires_at: string | null; created_at: string; updated_at: string;
};
export type MyVault = { id: string; business_id: string; business_name: string; logo: string | null; status: VaultStatus; items: number; updated_at: string };
export type VaultItem = { id: string; vault_id: string; kind: "file" | "note"; title: string; note: string | null; file_path: string | null; mime: string | null; size_bytes: number | null; created_at: string };

// ---- Business side ----
export async function openByPhone(business: string, phone: string, label: string): Promise<{ vault_id: string; code: string }> {
  const rows = await rpc<{ vault_id: string; code: string }[]>("open_biz_vault", { p_business: business, p_phone: phone, p_label: label.trim() || null });
  if (!rows?.[0]) throw new Error("failed");
  return rows[0];
}
export const newCode = (vault: string) => rpc<string>("biz_vault_new_code", { p_vault: vault });
export async function listVaults(business: string): Promise<BizVault[]> {
  const rows = await rpc<BizVault[]>("list_biz_vaults", { p_business: business });
  return (rows ?? []).map((r) => ({ ...r, items: r.items == null ? null : Number(r.items) }));
}
export const startVault = (business: string, customer: string) => rpc<string>("start_biz_vault", { p_business: business, p_customer: customer });
export const setVault = (vault: string, on: boolean) => rpc<string>("set_biz_vault", { p_vault: vault, p_on: on });
export const addNote = (vault: string, title: string, note: string) => rpc<string>("add_biz_vault_note", { p_vault: vault, p_title: title.trim(), p_note: note.trim() });

/** Photos are shrunk like other documents; only photos and PDF are kept. Returns the reason when refused. */
export async function addFile(vault: string, picked: File, title: string): Promise<"ok" | "type" | "big" | "empty"> {
  if (isBlockedFile(picked)) return "type";
  const file = picked.type.startsWith("image/") && picked.type !== "image/heic" && picked.type !== "image/heif" ? await compressImage(picked, DOCUMENT) : picked;
  const problem = fileProblem(file);
  if (problem) return problem;
  const path = `bv/${vault}/${crypto.randomUUID()}.${extFor(file.type)}`;
  const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw new Error(up.error.message);
  await rpc<string>("add_biz_vault_file", { p_vault: vault, p_title: title, p_file_path: path, p_mime: file.type, p_size: file.size });
  return "ok";
}

// ---- Both sides ----
export async function vaultItems(vault: string): Promise<VaultItem[]> {
  const { data, error } = await db().from("biz_vault_items").select("id, vault_id, kind, title, note, file_path, mime, size_bytes, created_at")
    .eq("vault_id", vault).order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as VaultItem[];
}
/** Opens a file through a 60-second signed link. The tab is opened during the tap (phones block later pop-ups). */
export async function viewItem(item: VaultItem): Promise<void> {
  if (!item.file_path) return;
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(item.file_path, 60);
    if (error || !data) throw error ?? new Error("no_link");
    if (tab) tab.location.href = data.signedUrl; else window.location.assign(data.signedUrl);
  } catch (e) { tab?.close(); throw e; }
}

// ---- Customer side ----
export type ClaimResult = { status: ClaimStatus; vault_id?: string; business_name?: string };
export const claimVault = (code: string) => rpc<ClaimResult>("claim_biz_vault", { p_code: code });
export const joinWithVault = (joinCode: string) => rpc<string>("link_business_with_vault", { p_code: joinCode, p_consent: true });
export async function myVaults(): Promise<MyVault[]> {
  const rows = await rpc<MyVault[]>("my_biz_vaults");
  return (rows ?? []).map((r) => ({ ...r, items: Number(r.items) }));
}
export const stopVault = (vault: string) => rpc<null>("end_biz_vault", { p_vault: vault });
