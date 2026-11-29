// The Vault's data inside Rx Fingertip. Everything goes to the Store's own schema (customer_vault) through its
// checked functions, as the signed-in person; RLS and the functions decide access (supabase/AGENTS.md, Customer Vault).
// A Fingertip shop IS its Vault business (open_fingertip_business); staff and roles come from Fingertip.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { GstRow, Total } from "./reports";

/** The same signed-in client, pointed at the Vault's schema (not in the generated Fingertip types). */
export const vaultDb = () => (supabase as unknown as SupabaseClient).schema("customer_vault");

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await vaultDb().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export type VaultBook = { businessId: string; bookId: string; gstin: string | null };

/** The shop's Vault business and its book (the owner or an admin creates them on first open). */
export async function openVaultBook(shopId: string): Promise<VaultBook> {
  const businessId = await rpc<string>("open_fingertip_business", { p_fingertip: shopId });
  const bookId = await rpc<string>("business_book", { p_business: businessId });
  const { data, error } = await vaultDb()
    .from("businesses")
    .select("gstin")
    .eq("id", businessId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return { businessId, bookId, gstin: (data as { gstin: string | null } | null)?.gstin ?? null };
}

export const getTotals = (book: string, from: string, to: string) =>
  rpc<Total[]>("account_totals", { p_book: book, p_from: from, p_to: to });
export const getGst = (book: string, from: string, to: string) =>
  rpc<GstRow[]>("gst_summary", { p_book: book, p_from: from, p_to: to });
export const setGstin = (business: string, gstin: string) =>
  rpc<null>("set_business_gstin", { p_business: business, p_gstin: gstin });
/** source "ocr" = read from a bill photo: the database then posts it only with p_confirm (the "I checked" tick). */
export const saveInvoice = (book: string, payload: unknown, source: "manual" | "ocr" = "manual") =>
  rpc<string>("save_invoice", {
    p_book: book,
    p_invoice: payload,
    p_source: source,
    p_document: null,
    p_id: null,
  });
export const postInvoice = (id: string, confirm = false) =>
  rpc<string>("post_invoice", { p_invoice: id, p_confirm: confirm });
export const attachInvoiceFile = (invoice: string, file: string) =>
  rpc<null>("attach_invoice_file", { p_invoice: invoice, p_file: file });

/** Keeps a bill photo in the business's private Vault folder (b/<business>/...); returns its file id. */
export async function saveBillPhoto(businessId: string, file: Blob): Promise<string> {
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `b/${businessId}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from("customer-vault").upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });
  if (up.error) throw new Error("upload_failed");
  return rpc<string>("add_business_file", { p_business: businessId, p_file_path: path, p_mime: file.type || "image/jpeg", p_size: file.size });
}

export type InvoiceRow = {
  id: string;
  number: string;
  invoice_date: string;
  total_paise: number;
  status: string;
  issues: string[];
};
export async function recentInvoices(book: string, kind: "sale" | "purchase" = "sale"): Promise<InvoiceRow[]> {
  const { data, error } = await vaultDb()
    .from("invoices")
    .select("id, number, invoice_date, total_paise, status, issues")
    .eq("book_id", book)
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw new Error(error.message);
  return (data ?? []) as InvoiceRow[];
}

/** Which message to show for a Vault error. */
export type VaultErr = "ownerFirst" | "notAllowed" | "badGstin" | "hasIssues" | "confirmRequired" | "failed";
export function vaultErr(message: string): VaultErr {
  if (message.includes("owner_must_open_first")) return "ownerFirst";
  if (message.includes("not_allowed")) return "notAllowed";
  if (message.includes("bad_gstin")) return "badGstin";
  if (message.includes("has_issues")) return "hasIssues";
  if (message.includes("confirm_required")) return "confirmRequired";
  return "failed";
}
