import { useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { captureId, captureReference, openListText, reconcilePurchase, remaining, SPECIAL_CATEGORIES, specialCategory, validatePurchase, validateWatch, type OpenPurchase } from "@/lib/special-drugs";
import { specialCategoryLabels, specialUi as ui } from "@/lib/special-drug-content";
import { loadOpenPurchases, loadWatchItems, loadWatchPurchases, type WatchPurchase } from "@/lib/special-drug-data";
import { fetchAllExact } from "@/lib/paginate";
import { todayIst } from "@/lib/iso-date";

const field = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-base";
export function SpecialDrugRecords({ biz, user }: { biz: string; user: string }) {
  const { t, lang } = useLang(); const client = useQueryClient();
  const [name, setName] = useState(""), [category, setCategory] = useState("schedule_h");
  const [item, setItem] = useState(""), [invoice, setInvoice] = useState(""), [supplier, setSupplier] = useState(""), [date, setDate] = useState(todayIst()), [qty, setQty] = useState("");
  const [attachment, setAttachment] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [saved, setSaved] = useState(false);
  const [action, setAction] = useState<{ row: OpenPurchase; kind: "billed" | "returned"; all: boolean } | null>(null), [entered, setEntered] = useState("");
  const purchaseId = useRef(crypto.randomUUID()); const lock = useRef(false);
  const query = useQuery({ queryKey: ["special-records", user, biz], queryFn: async () => {
    const [items, open, purchases] = await Promise.all([loadWatchItems(biz), loadOpenPurchases(biz), loadWatchPurchases(biz)]);
    return { items, open, purchases };
  } });
  const captures = useQuery({ queryKey: ["special-invoice-captures", user, biz], queryFn: () => fetchAllExact("purchase-invoice-captures", (from, to) => supabase.from("chemist_capture_drafts").select("id,photos,details", { count: "exact" }).eq("business_id", biz).eq("created_by", user).eq("operation", "purchase").order("id").range(from, to)) });
  async function refresh() { await Promise.all([client.invalidateQueries({ queryKey: ["special-records", user, biz] }), client.invalidateQueries({ queryKey: ["special-open", user, biz] })]); }
  async function run(fn: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true); setError(null); setSaved(false);
    try { await fn(); setSaved(true); await refresh(); }
    catch (e) { setError(e instanceof Error && ["changed", "removeBlocked", "over", "invalid"].includes(e.message) ? e.message : "failed"); }
    finally { lock.current = false; setBusy(false); }
  }
  async function addWatch(event: FormEvent) {
    event.preventDefault(); if (!validateWatch(name, category)) { setError("invalid"); return; }
    await run(async () => {
      const { error } = await supabase.from("special_watch_items").upsert({ business_id: biz, product_name: name.trim(), category, active: true }, { onConflict: "business_id,product_name" });
      if (error) throw error; setName("");
    });
  }
  async function addPurchase(event: FormEvent) {
    event.preventDefault(); if (!validatePurchase({ item, invoice, supplier, date, qty }) || !query.data?.items.some((r) => r.id === item && r.active)) { setError("invalid"); return; }
    await run(async () => {
      const value = Number(qty), id = purchaseId.current;
      // Reconcile a lost insert response with this stable UUID rather than creating another purchase.
      const previous = await supabase.from("special_watch_purchases").select("id,item_id,invoice_no,supplier,bought_on,qty_bought,note").eq("business_id", biz).eq("id", id).maybeSingle();
      if (previous.error) throw previous.error;
      const note = attachment ? captureReference(attachment) : null;
      if (previous.data && (previous.data.item_id !== item || previous.data.invoice_no !== invoice.trim() || previous.data.supplier !== supplier.trim() || previous.data.bought_on !== date || Number(previous.data.qty_bought) !== value || previous.data.note !== note)) throw new Error("changed");
      if (!previous.data) {
        const { error } = await supabase.from("special_watch_purchases").insert({ id, business_id: biz, item_id: item, invoice_no: invoice.trim(), supplier: supplier.trim(), bought_on: date, qty_bought: value, note });
        if (error) throw error;
      }
      purchaseId.current = crypto.randomUUID(); setInvoice(""); setSupplier(""); setQty(""); setAttachment("");
    });
  }
  async function remove(id: string) {
    await run(async () => {
      const pending = await supabase.from("special_watch_purchases").select("id").eq("business_id", biz).eq("item_id", id).eq("status", "open").limit(1);
      if (pending.error) throw pending.error; if (pending.data.length) throw new Error("removeBlocked");
      const { error } = await supabase.from("special_watch_items").update({ active: false }).eq("business_id", biz).eq("id", id); if (error) throw error;
    });
  }
  async function confirm(event: FormEvent) {
    event.preventDefault(); if (!action) return;
    const row = action.row; const next = reconcilePurchase(row, action.kind, entered); if (!next) { setError("over"); return; }
    await run(async () => {
      const { data, error } = await supabase.from("special_watch_purchases").update({ ...next, settled_at: next.status === "settled" ? new Date().toISOString() : null })
        .eq("business_id", biz).eq("id", row.id).eq("status", "open").eq("qty_bought", row.qty_bought).eq("qty_billed", row.qty_billed).eq("qty_returned", row.qty_returned).select("id");
      if (error) throw error; if (data.length !== 1) throw new Error("changed"); setAction(null); setEntered("");
    });
  }
  async function openAttachment(purchase: WatchPurchase) {
    const id = captureId(purchase.note); if (!id) return;
    const tab = window.open("about:blank", "_blank"); if (tab) tab.opener = null;
    try {
      const { data, error } = await supabase.from("chemist_capture_drafts").select("photos").eq("id", id).eq("business_id", biz).eq("operation", "purchase").single();
      if (error || !Array.isArray(data.photos)) throw new Error("failed");
      const photo = data.photos[0]; if (!photo || typeof photo !== "object" || Array.isArray(photo) || typeof photo["path"] !== "string") throw new Error("failed");
      const signed = await supabase.storage.from("chemist-captures").createSignedUrl(photo["path"], 60);
      if (signed.error || !signed.data) throw new Error("failed");
      if (tab) tab.location.href = signed.data.signedUrl; else window.location.assign(signed.data.signedUrl);
    } catch { tab?.close(); setError("failed"); }
  }
  if (query.isPending) return <Loading />;
  if (query.error || !query.data) return <LoadFailed onRetry={() => query.refetch()} />;
  const data = query.data;
  const active = data.items.filter((row) => row.active);
  const attachmentOptions = captures.data?.filter((row) => Array.isArray(row.photos) && row.photos.length > 0) ?? [];
  return <div className="space-y-6">
    <p className="text-sm">{t(ui.manual)}</p>
    {error && <p role="alert" className="text-sm font-semibold text-destructive">{t(ui[error as "failed" | "over" | "invalid" | "changed" | "removeBlocked"])}</p>}
    {saved && <p role="status" className="text-sm font-semibold">{t(ui.saved)}</p>}
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t(ui.watch)}</h2>
      <form onSubmit={addWatch} className="space-y-3">
        <label className="block space-y-1"><span>{t(ui.product)}</span><input className={field} required maxLength={120} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block space-y-1"><span>{t(ui.category)}</span><select className={field} value={category} disabled={busy} onChange={(e) => setCategory(e.target.value)}>{SPECIAL_CATEGORIES.map((c) => <option key={c} value={c}>{t(specialCategoryLabels[c])}</option>)}</select></label>
        <Button type="submit" disabled={busy} className="min-h-12 h-auto whitespace-normal">{t(ui.add)}</Button>
      </form>
      <ul className="space-y-2">{active.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><span className="min-w-0 break-words font-semibold">{row.product_name} <span className="inline-block rounded border px-2 py-1 text-sm">{t(specialCategoryLabels[specialCategory(row.category) ? row.category : "other"])}</span></span><Button type="button" variant="outline" disabled={busy} onClick={() => void remove(row.id)} className="min-h-12 h-auto whitespace-normal">{t(ui.remove)}</Button></li>)}</ul>
    </section>
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t(ui.purchase)}</h2>
      <form onSubmit={addPurchase} className="space-y-3">
        <label className="block space-y-1"><span>{t(ui.product)}</span><select className={field} value={item} required disabled={busy} onChange={(e) => setItem(e.target.value)}><option value="">—</option>{active.map((row) => <option key={row.id} value={row.id}>{row.product_name}</option>)}</select></label>
        <label className="block space-y-1"><span>{t(ui.invoice)}</span><input className={field} required maxLength={60} value={invoice} disabled={busy} onChange={(e) => setInvoice(e.target.value)} /></label>
        <label className="block space-y-1"><span>{t(ui.supplier)}</span><input className={field} required maxLength={120} value={supplier} disabled={busy} onChange={(e) => setSupplier(e.target.value)} /></label>
        <label className="block space-y-1"><span>{t(ui.date)}</span><input className={field} required type="date" max={todayIst()} value={date} disabled={busy} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="block space-y-1"><span>{t(ui.qty)}</span><input className={field} required type="number" inputMode="decimal" min="0.001" max="100000" step="0.001" value={qty} disabled={busy} onChange={(e) => setQty(e.target.value)} /></label>
        <details className="rounded-lg border p-3"><summary className="flex min-h-12 cursor-pointer items-center font-semibold">{t(ui.attachment)}</summary><div className="space-y-2 pt-2"><p className="text-sm">{t(ui.attachNote)}</p>
          {captures.error ? <LoadFailed onRetry={() => captures.refetch()} /> : <select aria-label={t(ui.attachment)} className={field} value={attachment} disabled={busy} onChange={(e) => setAttachment(e.target.value)}><option value="">{t(ui.noAttachment)}</option>{attachmentOptions.map((row) => <option key={row.id} value={row.id}>{typeof row.details === "object" && row.details && !Array.isArray(row.details) && typeof row.details["invoice"] === "string" ? row.details["invoice"] : row.id}</option>)}</select>}
          <Button asChild variant="link" className="min-h-12 h-auto whitespace-normal"><Link to="/purchase-invoice">{t(ui.upload)}</Link></Button>
        </div></details>
        <Button type="submit" disabled={busy} className="min-h-12 h-auto whitespace-normal">{t(busy ? ui.saving : ui.save)}</Button>
      </form>
    </section>
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t(ui.open)}</h2>
      {!data.open.length && <p>{t(ui.empty)}</p>}
      {data.open.length > 0 && <Button asChild variant="outline" className="min-h-12 h-auto whitespace-normal"><a href={`https://wa.me/?text=${encodeURIComponent(openListText(data.open, lang))}`} target="_blank" rel="noopener noreferrer">{t(ui.share)}</a></Button>}
      <ul className="space-y-3">{data.open.map((row) => <li key={row.id} className="space-y-3 rounded-lg border p-3">
        <h3 className="break-words text-lg font-bold">{row.product_name}</h3><p className="break-words text-sm">{row.invoice_no} · {row.supplier} · {row.bought_on}</p>
        <dl className="grid grid-cols-2 gap-2">{([[ui.bought, row.qty_bought], [ui.billed, row.qty_billed], [ui.returned, row.qty_returned], [ui.unaccounted, remaining(row)]] as const).map(([label, value]) => <div key={label.en}><dt className="text-sm">{t(label)}</dt><dd className="font-bold">{value}</dd></div>)}</dl>
        <div className="flex flex-wrap gap-2">{(["billed", "returned"] as const).map((kind) => <Button key={kind} type="button" variant="outline" disabled={busy} className="min-h-12 h-auto flex-1 whitespace-normal" onClick={() => { setAction({ row, kind, all: false }); setEntered(""); setError(null); }}>{t(kind === "billed" ? ui.markBilled : ui.markReturned)}</Button>)}
        <Button type="button" variant="outline" disabled={busy} className="min-h-12 h-auto whitespace-normal" onClick={() => { setAction({ row, kind: "billed", all: true }); setEntered(String(remaining(row))); setError(null); }}>{t(ui.all)}</Button></div>
        {data.purchases.find((p) => p.id === row.id && captureId(p.note)) && <Button variant="link" type="button" className="min-h-12 h-auto whitespace-normal" onClick={() => { const purchase = data.purchases.find((p) => p.id === row.id); if (purchase) void openAttachment(purchase); }}>{t(ui.view)}</Button>}
        {action?.row.id === row.id && <form onSubmit={confirm} className="space-y-2 border-t pt-3"><p className="text-sm">{t(action.all ? ui.allConfirm : ui.manual)}</p><label className="block space-y-1"><span>{t(ui.enter)}</span><input className={field} type="number" min="0.001" step="0.001" value={entered} required disabled={busy} onChange={(e) => setEntered(e.target.value)} /></label><div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy} className="min-h-12 h-auto whitespace-normal">{t(ui.confirm)}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => setAction(null)} className="min-h-12 h-auto whitespace-normal">{t(ui.cancel)}</Button></div>{error && <p role="alert" className="text-sm font-semibold text-destructive">{t(ui[error as "over" | "failed" | "changed"])}</p>}</form>}
      </li>)}</ul>
    </section>
    <details className="border-t pt-3"><summary className="flex min-h-12 cursor-pointer items-center font-semibold">{t(ui.history)}</summary><ul className="space-y-2 pt-2">{data.purchases.filter((row) => row.status === "settled").map((row) => <li key={row.id} className="space-y-1 rounded-lg border p-3"><p className="break-words font-semibold">{data.items.find((i) => i.id === row.item_id)?.product_name} · {row.invoice_no}</p><p className="text-sm">{t(ui.bought)} {row.qty_bought} · {t(ui.billed)} {row.qty_billed} · {t(ui.returned)} {row.qty_returned}</p>{captureId(row.note) && <Button type="button" variant="link" onClick={() => void openAttachment(row)} className="min-h-12 h-auto whitespace-normal">{t(ui.view)}</Button>}</li>)}</ul></details>
    <p className="border-t pt-4 text-sm">{t(ui.disclaimer)}</p>
  </div>;
}