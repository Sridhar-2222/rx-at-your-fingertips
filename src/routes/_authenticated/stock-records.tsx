import { stockMedicineSearch } from '@/lib/medicine-search';
import { createFileRoute, Link } from "@tanstack/react-router";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { lrUi, parseLabel } from "@/lib/label-reading";
import { useLang } from "@/lib/i18n";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { norm } from "@/lib/stock-say";
import {
  bandText, checkPhoto, checkResult, emptyForm, expiryBand, fieldErrText, photoErrText, photoPath, resultText, ss2, ssUi,
  UPLOAD_MAX_BYTES, validateStock, weekStart, type FieldErr, type PhotoErr, type StockForm,
} from "@/lib/shop-stock";

export const Route = createFileRoute("/_authenticated/stock-records")({
  validateSearch: stockMedicineSearch,
  head: () => ({
    meta: [
      { title: "Stock records — Rx Fingertip" },
      { name: "description", content: "Enter and find your pharmacy's stock with photos, expiry list and weekly counts." },
      { property: "og:title", content: "Stock records — Rx Fingertip" },
      { property: "og:description", content: "Pharmacy stock entry for shop members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShopStockPage,
});

type Entry = {
  id: string; product_name: string; pack: string | null; batch: string | null; expiry_date: string | null; mrp: number | null;
  quantity: number; bin: string | null; note: string | null; updated_at: string;
  front_photo_path: string | null; back_photo_path: string | null; review_status: string;
};
const COLS = "id, product_name, pack, batch, expiry_date, mrp, quantity, bin, note, updated_at, front_photo_path, back_photo_path, review_status";
const today = () => new Date().toISOString().slice(0, 10);

function ShopStockPage() {
  const requested = Route.useSearch();
  const { t } = useLang();
  const shops = useQuery({
    queryKey: ["my-shops"],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_members").select("business_id, businesses(legal_name, kind)");
      if (error) throw error;
      return (data ?? []).filter(s => s.businesses?.kind === "chemist");
    },
  });
  const [picked, setPicked] = useState<string | null>(null);
  if (shops.isLoading) return <SiteShell><Loading className="p-8" /></SiteShell>;
  if (shops.error) return <SiteShell><LoadFailed className="p-8" message={ssUi.loadFailed} onRetry={() => shops.refetch()} /></SiteShell>;
  const list = shops.data ?? [];
  const biz = picked ?? (requested.shop ? list.find(s => s.business_id === requested.shop)?.business_id : list[0]?.business_id);
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(ssUi.title)}</h1>
        {!biz ? (
          <NotMember message={ssUi.noShop} />
        ) : (
          <>
            {list.length > 1 ? (
              <select aria-label="Pharmacy" value={biz} onChange={(e) => setPicked(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 font-semibold">
                {list.map((s) => <option key={s.business_id} value={s.business_id}>{s.businesses?.legal_name}</option>)}
              </select>
            ) : (
              <p className="text-lg font-semibold">{list[0]?.businesses?.legal_name}</p>
            )}
            <StockWorkspace key={`${biz}:${requested.q}`} businessId={biz} initialSearch={requested.q ?? ''} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

type Tab = "stock" | "expiry" | "check";
function StockWorkspace({ businessId, initialSearch }: { businessId: string; initialSearch: string }) {
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>("stock");
  const entries = useQuery({
    queryKey: ["shop-stock", businessId],
    queryFn: async () => {
      const { data, error } = await supabase.from("shop_stock_entries").select(COLS)
        .eq("business_id", businessId).order("updated_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return data as Entry[];
    },
  });
  const tabs: [Tab, { en: string; te: string }][] = [["stock", ss2.tabStock], ["expiry", ss2.tabExpiry], ["check", ss2.tabCheck]];
  return (
    <>
      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`min-h-12 rounded-lg font-bold ${tab === id ? "bg-primary text-primary-foreground" : "text-primary"}`}>{t(label)}</button>
        ))}
      </div>
      {entries.data && tab !== "expiry" && <ExpirySoon entries={entries.data} onOpen={() => setTab("expiry")} />}
      {entries.isLoading && <Loading />}
      {entries.error && <LoadFailed message={ssUi.loadFailed} onRetry={() => entries.refetch()} />}
      {tab === "stock" && <StockTab businessId={businessId} entries={entries.data ?? []} loaded={!!entries.data} initialSearch={initialSearch} />}
      {tab === "expiry" && <ExpiryTab entries={entries.data ?? []} loaded={!!entries.data} />}
      {tab === "check" && <CheckTab businessId={businessId} entries={entries.data ?? []} loaded={!!entries.data} />}
    </>
  );
}

/** One line on top: how many are expired or expire within 30 days; one tap opens the list. */
function ExpirySoon({ entries, onOpen }: { entries: Entry[]; onOpen: () => void }) {
  const { t } = useLang();
  const d = today();
  const n = (b: string) => entries.filter((e) => e.quantity > 0 && e.expiry_date && expiryBand(e.expiry_date, d) === b).length;
  const gone = n("expired"), soon = n("d30");
  if (!gone && !soon) return null;
  return (
    <button type="button" onClick={onOpen} className="min-h-12 w-full rounded-xl bg-destructive/10 p-3 text-left font-bold text-destructive">
      ⚠️ {t({ en: `${gone} expired · ${soon} expire in 30 days — tap to see`, te: `${gone} గడువు దాటాయి · ${soon} 30 రోజుల్లో — చూడడానికి నొక్కండి` })}
    </button>
  );
}

function NoStockData() {
  const { t } = useLang();
  return (
    <div className="space-y-2 rounded-lg border-2 border-dashed p-4">
      <p>{t(ssUi.empty)}</p>
      <Link to="/shop-stock" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-bold text-primary-foreground">{t(ss2.addWithPhotos)}</Link>
    </div>
  );
}

function StockTab({ businessId, entries, loaded, initialSearch }: { businessId: string; entries: Entry[]; loaded: boolean; initialSearch: string }) {
  const { t } = useLang();
  const [editing, setEditing] = useState<Entry | null>(null);
  const [, setFormKey] = useState(0);
  const [search, setSearch] = useState(initialSearch);
  const [onlyReview, setOnlyReview] = useState(false);
  const { lang } = useLang();
  const v = useListen(lang === "te" ? "te" : "en", (said) => { if (said) setSearch(norm(said)); });
  const q = search.trim().toLowerCase();
  const shown = entries.filter((e) => (!onlyReview || e.review_status === "needs_review") && (!q || [e.product_name, e.batch, e.bin, e.pack].some((v) => v?.toLowerCase().includes(q))));
  const d = today();
  return (
    <>
      {editing && <EntryForm key={editing.id} businessId={businessId} entry={editing} onDone={() => { setEditing(null); setFormKey((k) => k + 1); }} />}
      <section className="space-y-3">
        <div className="flex gap-2">
          <input type="search" aria-label={t(ssUi.search)} placeholder={t(ssUi.search)} value={search} onChange={(e) => setSearch(e.target.value)} className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-3" />
          <button type="button" aria-label={t({ en: "Say the medicine name", te: "మందు పేరు చెప్పండి" })} onClick={v.listening ? v.stop : v.listen}
            className={`min-h-12 min-w-12 rounded-lg border-2 border-primary text-xl ${v.listening ? "bg-primary text-primary-foreground" : ""}`}>🎤</button>
        </div>
        <OnlineAsk v={v} />
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" className="h-5 w-5" checked={onlyReview} onChange={(e) => setOnlyReview(e.target.checked)} /> {t(ss2.onlyReview)}
        </label>
        {loaded && entries.length === 0 && <NoStockData />}
        {entries.length > 0 && shown.length === 0 && <p>{t(ssUi.noMatch)}</p>}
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
                  {(e.front_photo_path || e.back_photo_path) && <> · 📷</>}
                </p>
                <span className="mt-1 flex flex-wrap gap-1">
                  {e.review_status === "needs_review"
                    ? <span className="rounded bg-accent px-2 text-xs font-bold text-accent-foreground">{t(ss2.needsReview)}</span>
                    : <span className="rounded bg-secondary px-2 text-xs font-bold text-primary">✓ {t(ss2.verified)}</span>}
                  {e.expiry_date && e.expiry_date < d && <span className="rounded bg-destructive px-2 text-xs font-bold text-destructive-foreground">{t(ssUi.expired)}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ExpiryTab({ entries, loaded }: { entries: Entry[]; loaded: boolean }) {
  const { t } = useLang();
  if (!loaded) return null;
  if (entries.length === 0) return <NoStockData />;
  const d = today();
  const soon = entries.filter((e) => e.expiry_date && expiryBand(e.expiry_date, d) !== "later")
    .sort((a, b) => a.expiry_date!.localeCompare(b.expiry_date!));
  if (soon.length === 0) return <p>{t(ss2.noExpiry)}</p>;
  const bands = ["expired", "d30", "d60", "d90"] as const;
  return (
    <div className="space-y-4">
      {bands.map((b) => {
        const rows = soon.filter((e) => expiryBand(e.expiry_date!, d) === b);
        if (!rows.length) return null;
        return (
          <section key={b} className="space-y-2">
            <h2 className={`text-lg font-bold ${b === "expired" ? "text-destructive" : "text-primary"}`}>{t(bandText[b])} ({rows.length})</h2>
            <ul className="space-y-2">
              {rows.map((e) => (
                <li key={e.id} className="rounded-xl border bg-card p-3">
                  <p className="font-bold">{e.product_name}</p>
                  <p className="text-sm">{t(ssUi.exp)} {e.expiry_date} · {t(ssUi.qty)} {e.quantity}{e.batch && <> · {e.batch}</>}{e.bin && <> · {e.bin}</>}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function CheckTab({ businessId, entries, loaded }: { businessId: string; entries: Entry[]; loaded: boolean }) {
  const { t } = useLang();
  const week = weekStart(today());
  const checks = useQuery({
    queryKey: ["stock-checks", businessId, week],
    queryFn: async () => {
      const { data, error } = await supabase.from("stock_checks").select("entry_id, counted_qty, result").eq("business_id", businessId).eq("week_start", week);
      if (error) throw error;
      return data ?? [];
    },
  });
  const done = new Map((checks.data ?? []).map((c) => [c.entry_id, c]));
  const bins = [...new Set(entries.map((e) => e.bin || "—"))].sort();
  return (
    <div className="space-y-4">
      {loaded && entries.length > 0 && <p className="font-semibold">{t(ss2.week)} {week} · {done.size}/{entries.length} {t(ss2.progress)}</p>}
      {loaded && entries.length === 0 && <NoStockData />}
      {bins.map((bin) => (
        <section key={bin} className="space-y-2">
          <h2 className="text-lg font-bold text-primary">{t(ssUi.bin)}: {bin}</h2>
          {entries.filter((e) => (e.bin || "—") === bin).map((e) => (
            <CheckRow key={e.id} businessId={businessId} entry={e} week={week} done={done.get(e.id)} />
          ))}
        </section>
      ))}
    </div>
  );
}

function CheckRow({ businessId, entry, week, done }: { businessId: string; entry: Entry; week: string; done: { counted_qty: number; result: string } | undefined }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [count, setCount] = useState("");
  const [setQty, setSetQty] = useState(false);
  const [err, setErr] = useState(false);
  const save = useMutation({
    mutationFn: async () => {
      const n = Number(count);
      if (count.trim() === "" || !Number.isFinite(n) || n < 0) throw new Error("bad");
      const result = checkResult(entry.quantity, n, entry.expiry_date, today());
      const { error } = await supabase.from("stock_checks").insert({ business_id: businessId, entry_id: entry.id, week_start: week, expected_qty: entry.quantity, counted_qty: n, result });
      if (error) throw error;
      if (setQty && n !== entry.quantity) {
        const u = await supabase.from("shop_stock_entries").update({ quantity: n }).eq("id", entry.id);
        if (u.error) throw u.error;
      }
    },
    onSuccess: () => { setErr(false); qc.invalidateQueries({ queryKey: ["stock-checks", businessId, week] }); qc.invalidateQueries({ queryKey: ["shop-stock", businessId] }); },
    onError: () => setErr(true),
  });
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="font-bold">{entry.product_name}{entry.batch && <span className="font-normal"> · {entry.batch}</span>}</p>
      {done ? (
        <p className="text-sm font-semibold">✓ {t(ss2.done)}: {done.counted_qty} · {t(resultText[done.result as keyof typeof resultText] ?? ss2.done)}</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="mt-2 space-y-2">
          <div className="flex items-end gap-2">
            <p className="text-sm">{t(ss2.expected)}: <strong>{entry.quantity}</strong></p>
            <input aria-label={`${t(ss2.counted)} ${entry.product_name}`} placeholder={t(ss2.counted)} inputMode="decimal" value={count} onChange={(e) => setCount(e.target.value)} className="min-h-12 w-28 rounded-lg border-2 border-input bg-background px-3" />
            <button disabled={save.isPending} className="min-h-12 flex-1 rounded-lg bg-primary px-3 font-bold text-primary-foreground">{t(ss2.record)}</button>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={setQty} onChange={(e) => setSetQty(e.target.checked)} />{t(ss2.updateQty)}</label>
          {err && <p role="alert" className="text-sm font-semibold text-destructive">{t(ss2.checkFailed)}</p>}
        </form>
      )}
    </div>
  );
}

const FIELDS: { k: keyof StockForm; type?: string; mode?: "decimal" | "numeric" }[] = [
  { k: "product_name" }, { k: "pack" }, { k: "batch" }, { k: "expiry_date", type: "date" },
  { k: "mrp", mode: "decimal" }, { k: "quantity", mode: "decimal" }, { k: "bin" }, { k: "note" },
];

function PhotoPick({ label, file, existing, onPick, error }: { label: string; file: File | null; existing: string | null; onPick: (f: File | null) => void; error: PhotoErr | null }) {
  const { t } = useLang();
  const signed = useQuery({
    queryKey: ["photo-url", existing],
    enabled: !!existing && !file,
    staleTime: 240_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(existing?.split("/").length === 3 ? "chemist-captures" : "shop-photos").createSignedUrl(existing ?? "", 300);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const preview = file ? URL.createObjectURL(file) : signed.data;
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-semibold">{label}</span>
      {preview && <img src={preview} alt={label} className="h-32 w-full rounded-lg border object-contain" />}
      <span className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-primary px-3 font-semibold text-primary">
        📷 {t(preview ? ss2.replace : ss2.takePhoto)}
      </span>
      <input type="file" className="sr-only" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
      {error && <span role="alert" className="text-sm font-semibold text-destructive">{t(photoErrText[error])}</span>}
    </label>
  );
}

function EntryForm({ businessId, entry, onDone }: { businessId: string; entry: Entry | null; onDone: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState<StockForm>(entry ? {
    product_name: entry.product_name, pack: entry.pack ?? "", batch: entry.batch ?? "", expiry_date: entry.expiry_date ?? "",
    mrp: entry.mrp?.toString() ?? "", quantity: entry.quantity.toString(), bin: entry.bin ?? "", note: entry.note ?? "",
  } : emptyForm);
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [photoErr, setPhotoErr] = useState<{ front: PhotoErr | null; back: PhotoErr | null }>({ front: null, back: null });
  const [confirmed, setConfirmed] = useState(entry?.review_status === "verified");
  const [errors, setErrors] = useState<Partial<Record<keyof StockForm, FieldErr>>>({});
  const [msg, setMsg] = useState<"saved" | "ownerCheck" | "failed" | "upload" | null>(null);
  const save = useMutation({
    mutationFn: async (row: ReturnType<typeof validateStock> & { ok: true }) => {
      const id = entry?.id ?? crypto.randomUUID();
      const paths: { front_photo_path?: string; back_photo_path?: string } = {};
      for (const [side, file] of [["front", front], ["back", back]] as const) {
        if (!file) continue;
        const small = await compressImage(file, DOCUMENT);
        const path = photoPath(businessId, side, small.type, id);
        const up = await supabase.storage.from("shop-photos").upload(path, small, { upsert: true, contentType: small.type });
        if (up.error) throw Object.assign(new Error("upload"), { upload: true });
        paths[`${side}_photo_path`] = path;
      }
      const data = { ...row.row, ...paths, review_status: confirmed ? "verified" : "needs_review" };
      const write = (d: typeof data) => entry
        ? supabase.from("shop_stock_entries").update(d).eq("id", entry.id).select("id").single()
        : supabase.from("shop_stock_entries").insert({ ...d, id, business_id: businessId }).select("id").single();
      let r = await write(data);
      // Security fix 25 Nov 2026: only the owner/admin marks stock "checked". A staff tick saves it for the owner's check.
      if (r.error && /verify_needs_owner/.test(r.error.message ?? "")) {
        r = await write({ ...data, review_status: "needs_review" });
        if (r.error) throw r.error;
        return "ownerCheck" as const;
      }
      if (r.error) throw r.error;
      return "saved" as const;
    },
    onSuccess: async (how) => { await qc.invalidateQueries({ queryKey: ["shop-stock", businessId] }); setMsg(how); setTimeout(onDone, how === "saved" ? 600 : 2500); },
    onError: (e: Error & { upload?: boolean }) => setMsg(e.upload ? "upload" : "failed"),
  });
  // Shrink right away (2200 px keeps label text readable), so a big camera photo is never refused or held in memory.
  async function pick(side: "front" | "back", file: File | null) {
    const er = file ? checkPhoto(file) : null;
    const small = file && !er ? await compressImage(file, DOCUMENT) : null;
    const tooBig = small ? small.size > UPLOAD_MAX_BYTES : false;
    setPhotoErr((p) => ({ ...p, [side]: er ?? (tooBig ? "size" : null) }));
    (side === "front" ? setFront : setBack)(er || tooBig ? null : small);
    setMsg(null);
  }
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
        <PhotoPick label={t(ss2.front)} file={front} existing={entry?.front_photo_path ?? null} onPick={(x) => pick("front", x)} error={photoErr.front} />
        <PhotoPick label={t(ss2.back)} file={back} existing={entry?.back_photo_path ?? null} onPick={(x) => pick("back", x)} error={photoErr.back} />
      </div>
      <p className="rounded-lg bg-secondary p-3 text-sm">{t(ss2.ocrBlocked)}</p>
      <LabelReader onRead={(v) => { setF((cur) => ({ ...cur, ...v })); setConfirmed(false); setMsg(null); }} />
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
      <label className="flex min-h-12 items-center gap-3 rounded-lg border-2 border-accent p-3 font-semibold">
        <input type="checkbox" className="h-6 w-6" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        {t(ss2.confirm)}
      </label>
      {msg === "failed" && <p role="alert" className="font-semibold text-destructive">{t(ssUi.saveFailed)}</p>}
      {msg === "upload" && <p role="alert" className="font-semibold text-destructive">{t(ss2.uploadFailed)}</p>}
      {msg === "saved" && <p role="status" className="font-semibold text-primary">✓ {t(ssUi.saved)}</p>}
      {msg === "ownerCheck" && <p role="status" className="font-semibold text-primary">✓ {t({ en: "Saved. The owner will mark it checked.", te: "సేవ్ అయింది. యజమాని తనిఖీ చేసినట్లు గుర్తిస్తారు." })}</p>}
      <div className="flex gap-2">
        <button disabled={save.isPending} className="min-h-12 flex-1 rounded-lg bg-primary px-5 font-bold text-primary-foreground disabled:opacity-60">{t(save.isPending ? ((front || back) ? ss2.uploading : ssUi.saving) : ssUi.save)}</button>
        {entry && <button type="button" onClick={onDone} className="min-h-12 rounded-lg border-2 border-primary px-5 font-bold text-primary">{t(ssUi.cancel)}</button>}
      </div>
    </form>
  );
}

/** Typed label text -> suggested form values. Only values found are filled; the entry is never auto-verified. */
function LabelReader({ onRead }: { onRead: (v: Partial<StockForm>) => void }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const fill = () => {
    const l = parseLabel(text);
    const v: Partial<StockForm> = {};
    if (l.product_name) v.product_name = l.product_name;
    if (l.batch) v.batch = l.batch;
    if (l.expiry_date) v.expiry_date = l.expiry_date;
    if (l.mrp !== null) v.mrp = String(l.mrp);
    if (l.pack) v.pack = l.pack;
    onRead(v); setDone(true);
  };
  return (
    <details className="rounded-lg border-2 border-accent p-3">
      <summary className="min-h-11 cursor-pointer font-bold">{t(lrUi.labelTitle)}</summary>
      <p className="mt-2 text-sm">{t(lrUi.labelHelp)}</p>
      <textarea aria-label={t(lrUi.labelTitle)} value={text} onChange={(e) => { setText(e.target.value); setDone(false); }} rows={3} className="mt-2 w-full rounded-lg border-2 border-input bg-background p-2" />
      <button type="button" onClick={fill} disabled={!text.trim()} className="mt-2 min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary disabled:opacity-60">{t(lrUi.fill)}</button>
      {done && <p role="status" className="mt-2 text-sm font-semibold">{t(lrUi.filled)}</p>}
    </details>
  );
}
