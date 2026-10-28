import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { emptyForm, fieldErrText, ssUi, validateStock, type FieldErr, type StockForm } from "@/lib/shop-stock";

export const Route = createFileRoute("/_authenticated/shop-stock")({
  head: () => ({
    meta: [
      { title: "Shop stock — Rx Fingertip" },
      { name: "description", content: "Enter and find your pharmacy's stock: medicine, batch, expiry, MRP, quantity and bin." },
      { property: "og:title", content: "Shop stock — Rx Fingertip" },
      { property: "og:description", content: "Pharmacy stock entry for shop members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShopStockPage,
});

type Entry = { id: string; product_name: string; pack: string | null; batch: string | null; expiry_date: string | null; mrp: number | null; quantity: number; bin: string | null; note: string | null; updated_at: string };

function ShopStockPage() {
  const { t } = useLang();
  const shops = useQuery({
    queryKey: ["my-shops"],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_members").select("business_id, businesses(legal_name)");
      if (error) throw error;
      return data ?? [];
    },
  });
  const [picked, setPicked] = useState<string | null>(null);
  if (shops.isLoading) return <SiteShell><p className="p-8">…</p></SiteShell>;
  if (shops.error) return <SiteShell><p role="alert" className="p-8 text-destructive">{t(ssUi.loadFailed)}</p></SiteShell>;
  const list = shops.data!;
  const biz = picked ?? list[0]?.business_id;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(ssUi.title)}</h1>
        {!biz ? (
          <p role="status" className="rounded-xl border-2 border-accent bg-accent/15 p-4">{t(ssUi.noShop)}</p>
        ) : (
          <>
            {list.length > 1 ? (
              <select aria-label="Pharmacy" value={biz} onChange={(e) => setPicked(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 font-semibold">
                {list.map((s) => <option key={s.business_id} value={s.business_id}>{s.businesses?.legal_name}</option>)}
              </select>
            ) : (
              <p className="text-lg font-semibold">{list[0]?.businesses?.legal_name}</p>
            )}
            <StockWorkspace key={biz} businessId={biz} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function StockWorkspace({ businessId }: { businessId: string }) {
  const { t } = useLang();
  const [editing, setEditing] = useState<Entry | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [search, setSearch] = useState("");
  const entries = useQuery({
    queryKey: ["shop-stock", businessId],
    queryFn: async () => {
      const { data, error } = await supabase.from("shop_stock_entries")
        .select("id, product_name, pack, batch, expiry_date, mrp, quantity, bin, note, updated_at")
        .eq("business_id", businessId).order("updated_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return data as Entry[];
    },
  });
  const q = search.trim().toLowerCase();
  const shown = (entries.data ?? []).filter((e) => !q || [e.product_name, e.batch, e.bin, e.pack].some((v) => v?.toLowerCase().includes(q)));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <EntryForm key={editing?.id ?? `new-${formKey}`} businessId={businessId} entry={editing} onDone={() => { setEditing(null); setFormKey((k) => k + 1); }} />
      <p className="text-sm text-muted-foreground">{t(ssUi.photoLater)}</p>
      <section className="space-y-3">
        <input type="search" aria-label={t(ssUi.search)} placeholder={t(ssUi.search)} value={search} onChange={(e) => setSearch(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" />
        {entries.error && <p role="alert" className="text-destructive">{t(ssUi.loadFailed)}</p>}
        {entries.data && entries.data.length === 0 && <p>{t(ssUi.empty)}</p>}
        {entries.data && entries.data.length > 0 && shown.length === 0 && <p>{t(ssUi.noMatch)}</p>}
        <ul className="space-y-2" aria-label={t(ssUi.title)}>
          {shown.map((e) => (
            <li key={e.id}>
              <button onClick={() => { setEditing(e); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="w-full rounded-xl border bg-card p-3 text-left hover:border-primary">
                <p className="font-bold">{e.product_name}{e.pack ? <span className="font-normal text-muted-foreground"> · {e.pack}</span> : null}</p>
                <p className="text-sm">
                  {t(ssUi.qty)}: <strong>{e.quantity}</strong>
                  {e.mrp != null && <> · MRP ₹{e.mrp}</>}
                  {e.batch && <> · {e.batch}</>}
                  {e.expiry_date && <> · {t(ssUi.exp)} {e.expiry_date}</>}
                  {e.bin && <> · {e.bin}</>}
                </p>
                {e.expiry_date && e.expiry_date < today && <span className="mt-1 inline-block rounded bg-destructive px-2 text-xs font-bold text-destructive-foreground">{t(ssUi.expired)}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const FIELDS: { k: keyof StockForm; type?: string; mode?: "decimal" | "numeric" }[] = [
  { k: "product_name" }, { k: "pack" }, { k: "batch" }, { k: "expiry_date", type: "date" },
  { k: "mrp", mode: "decimal" }, { k: "quantity", mode: "decimal" }, { k: "bin" }, { k: "note" },
];

function EntryForm({ businessId, entry, onDone }: { businessId: string; entry: Entry | null; onDone: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState<StockForm>(entry ? {
    product_name: entry.product_name, pack: entry.pack ?? "", batch: entry.batch ?? "", expiry_date: entry.expiry_date ?? "",
    mrp: entry.mrp?.toString() ?? "", quantity: entry.quantity.toString(), bin: entry.bin ?? "", note: entry.note ?? "",
  } : emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof StockForm, FieldErr>>>({});
  const [msg, setMsg] = useState<"saved" | "failed" | null>(null);
  const save = useMutation({
    mutationFn: async (row: ReturnType<typeof validateStock> & { ok: true }) => {
      const r = entry
        ? await supabase.from("shop_stock_entries").update(row.row).eq("id", entry.id).select("id").single()
        : await supabase.from("shop_stock_entries").insert({ ...row.row, business_id: businessId }).select("id").single();
      if (r.error) throw r.error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["shop-stock", businessId] }); setMsg("saved"); setTimeout(onDone, 600); },
    onError: () => setMsg("failed"),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const v = validateStock(f);
    if (!v.ok) { setErrors(v.errors); return; }
    setErrors({});
    save.mutate(v);
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-3 rounded-xl border-2 border-primary bg-card p-4">
      <h2 className="text-xl font-bold">{t(entry ? ssUi.edit : ssUi.add)}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(({ k, type, mode }) => (
          <label key={k} className={k === "product_name" || k === "note" ? "sm:col-span-2" : ""}>
            <span className="mb-1 block text-sm font-semibold">{t(ssUi[k])}</span>
            <input
              name={k} type={type ?? "text"} inputMode={mode} value={f[k]} aria-invalid={!!errors[k]}
              onChange={(e) => { setF({ ...f, [k]: e.target.value }); setMsg(null); }}
              className={`min-h-12 w-full rounded-lg border-2 bg-background px-3 ${errors[k] ? "border-destructive" : "border-input"}`}
            />
            {errors[k] && <span role="alert" className="text-sm font-semibold text-destructive">{t(fieldErrText[errors[k]!])}</span>}
          </label>
        ))}
      </div>
      {msg === "failed" && <p role="alert" className="font-semibold text-destructive">{t(ssUi.saveFailed)}</p>}
      {msg === "saved" && <p role="status" className="font-semibold text-primary">✓ {t(ssUi.saved)}</p>}
      <div className="flex gap-2">
        <button disabled={save.isPending} className="min-h-12 flex-1 rounded-lg bg-primary px-5 font-bold text-primary-foreground disabled:opacity-60">{t(save.isPending ? ssUi.saving : ssUi.save)}</button>
        {entry && <button type="button" onClick={onDone} className="min-h-12 rounded-lg border-2 border-primary px-5 font-bold text-primary">{t(ssUi.cancel)}</button>}
      </div>
    </form>
  );
}
