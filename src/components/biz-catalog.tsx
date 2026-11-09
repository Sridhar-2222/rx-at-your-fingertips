// Business vault → Catalog: the business adds items (photo, price, short video or YouTube / Instagram link) and
// shares them on WhatsApp / Instagram from its own phone; joined customers see the catalog and order from it.
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ImagePlus, Minus, Play, Plus, Share2, Video } from "lucide-react";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { waNumber, type Business, type Joined } from "@/lib/biz-app";
import { myOrders, orderMessage, orderUi, parseRupees, placeOrder } from "@/lib/biz-orders";
import {
  basketLines, catalogError, catalogText, catUi as u, cleanLink, deleteItem, itemText, linkSource, listCatalog, mediaLinks,
  priceText, removeFile, saveItem, uploadPhoto, uploadVideo, type CatalogItem,
} from "@/lib/biz-catalog";

type T = { en: string; te: string };
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const btn = "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-2 text-sm font-semibold text-primary";

function useLinks(items: CatalogItem[] | undefined) {
  const paths = useMemo(() => (items ?? []).flatMap((i) => [i.photo_path, i.video_path]).filter((x): x is string => !!x).sort(), [items]);
  return useQuery({ queryKey: ["catalog-links", paths.join(",")], queryFn: () => mediaLinks(paths), enabled: paths.length > 0, staleTime: 50 * 60_000 });
}

/** Share one item: its photo (when the phone can share files) with the text, else the text alone. */
async function shareItem(i: CatalogItem, photoUrl: string | undefined, text: string) {
  if (photoUrl && typeof navigator !== "undefined" && typeof navigator.canShare === "function") {
    try {
      const blob = await (await fetch(photoUrl)).blob();
      const file = new File([blob], `${i.name.replace(/[^\w-]+/g, "_").slice(0, 40) || "item"}.jpg`, { type: blob.type || "image/jpeg" });
      if (navigator.canShare({ files: [file], text })) { await navigator.share({ files: [file], text }); return; }
    } catch (e) { if ((e as Error)?.name === "AbortError") return; }
  }
  await shareText(text);
}

// ---------------------------------------------------------------- Business side
export function BusinessCatalog({ biz, joinUrl }: { biz: Business; joinUrl: string | null }) {
  const { t, lang } = useLang();
  const items = useQuery({ queryKey: ["catalog", biz.id], queryFn: () => listCatalog(biz.id) });
  const links = useLinks(items.data);
  const [editing, setEditing] = useState<CatalogItem | "new" | null>(null);
  const manager = biz.role === "owner" || biz.role === "admin";
  const l2 = lang === "te" ? "te" : "en";
  if (editing) return <ItemForm biz={biz} item={editing === "new" ? null : editing} manager={manager} photoUrl={editing !== "new" && editing.photo_path ? links.data?.get(editing.photo_path) : undefined} onDone={() => setEditing(null)} />;
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-primary">{t(u.title)} {items.data ? `(${items.data.length})` : ""}</h2>
      <button type="button" onClick={() => setEditing("new")} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground">{t(u.add)}</button>
      {!!items.data?.length && (
        <button type="button" onClick={() => void shareText(catalogText(biz.name, items.data!, joinUrl, l2))} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-white">
          <Share2 aria-hidden className="h-5 w-5" /> {t(u.shareAll)}
        </button>
      )}
      <p className="text-sm text-muted-foreground">{t(u.who)}</p>
      {items.isLoading ? <Loading /> : items.error ? <LoadFailed onRetry={() => void items.refetch()} /> : !items.data?.length ? (
        <p className="text-muted-foreground">{t(u.empty)}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {items.data.map((i) => {
            const photo = i.photo_path ? links.data?.get(i.photo_path) : undefined;
            return (
              <li key={i.id} className={`overflow-hidden rounded-2xl border-2 bg-card ${i.in_stock ? "" : "opacity-60"}`}>
                <button type="button" onClick={() => setEditing(i)} aria-label={`${t(u.edit)}: ${i.name}`} className="block w-full text-left">
                  <div className="relative aspect-square bg-secondary">
                    {photo ? <img src={photo} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="grid h-full w-full place-items-center text-4xl font-bold text-primary/40">{i.name.slice(0, 1).toUpperCase()}</span>}
                    {(i.video_path || i.video_url) && <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"><Play aria-hidden className="h-4 w-4" /></span>}
                  </div>
                  <span className="block px-2 pt-2 font-bold leading-tight">{i.name}</span>
                  <span className="block px-2 text-sm">{priceText(i) ?? "—"}</span>
                  {!i.in_stock && <span className="block px-2 text-xs font-semibold text-destructive">{t(u.outOfStock)}</span>}
                </button>
                <button type="button" onClick={() => void shareItem(i, photo, itemText(biz.name, i, joinUrl, l2))} className="flex min-h-11 w-full items-center justify-center gap-1 border-t text-sm font-semibold text-primary">
                  <Share2 aria-hidden className="h-4 w-4" /> {t(u.share)}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ItemForm({ biz, item, manager, photoUrl, onDone }: { biz: Business; item: CatalogItem | null; manager: boolean; photoUrl: string | undefined; onDone: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState(item?.name ?? "");
  const [price, setPrice] = useState(item?.price_paise != null ? String(item.price_paise / 100) : "");
  const [unit, setUnit] = useState(item?.unit ?? "");
  const [about, setAbout] = useState(item?.description ?? "");
  const [inStock, setInStock] = useState(item?.in_stock ?? true);
  const [photo, setPhoto] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [keepPhoto, setKeepPhoto] = useState(!!item?.photo_path);
  const [keepVideo, setKeepVideo] = useState(!!item?.video_path);
  const [link, setLink] = useState(item?.video_url ?? "");
  const [err, setErr] = useState<T | null>(null);
  const [ask, setAsk] = useState(false);
  const [stage, setStage] = useState<"uploading" | "saving" | null>(null);
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  const videoPreview = useMemo(() => (video ? URL.createObjectURL(video) : null), [video]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => { if (videoPreview) URL.revokeObjectURL(videoPreview); }, [videoPreview]);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["catalog", biz.id] });
  const priceOk = price.trim() === "" || parseRupees(price) != null;
  const linkOk = cleanLink(link) != null;

  const save = useMutation({
    mutationFn: async () => {
      const made: string[] = [];
      try {
        setStage("uploading");
        const photoPath = photo ? (made.push(await uploadPhoto(biz.id, photo)), made[made.length - 1]!) : keepPhoto ? item?.photo_path ?? null : null;
        const videoPath = video ? (made.push(await uploadVideo(biz.id, video)), made[made.length - 1]!) : keepVideo ? item?.video_path ?? null : null;
        setStage("saving");
        await saveItem(biz.id, item?.id ?? null, { name, price_paise: price.trim() ? parseRupees(price) : null, unit, description: about, photo_path: photoPath, video_path: videoPath, video_url: cleanLink(link) ?? "", in_stock: inStock });
        // Old files replaced or removed: delete them (best effort; a leftover file is harmless and private).
        if (item?.photo_path && item.photo_path !== photoPath) await removeFile(item.photo_path).catch(() => {});
        if (item?.video_path && item.video_path !== videoPath) await removeFile(item.video_path).catch(() => {});
      } catch (e) {
        for (const m of made) await removeFile(m).catch(() => {});
        throw e;
      } finally { setStage(null); }
    },
    onSuccess: () => { refresh(); onDone(); },
    onError: (e) => setErr(catalogError((e as Error).message)),
  });
  const del = useMutation({ mutationFn: () => deleteItem(item!.id), onSuccess: () => { refresh(); onDone(); }, onError: (e) => setErr(catalogError((e as Error).message)) });
  const pick = (kind: "photo" | "video") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ""; setErr(null);
    if (!f) return;
    if (kind === "photo") setPhoto(f); else setVideo(f);
  };
  const shownPhoto = preview ?? (keepPhoto ? photoUrl : undefined);
  return (
    <form onSubmit={(e) => { e.preventDefault(); setErr(null); save.mutate(); }} className="space-y-4 rounded-2xl border-2 bg-card p-4">
      <h2 className="text-xl font-bold text-primary">{item ? item.name : t(u.add).replace(/^\+\s*/, "")}</h2>
      <label className="block font-semibold">{t(u.name)}<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} className={input} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block font-semibold">{t(u.price)}<input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" maxLength={12} aria-invalid={!priceOk} className={input} /></label>
        <label className="block font-semibold">{t(u.unit)}<input value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={20} className={input} /></label>
      </div>
      <label className="block font-semibold">{t(u.description)}<textarea value={about} onChange={(e) => setAbout(e.target.value)} maxLength={500} rows={2} className={`${input} py-2`} /></label>

      <fieldset className="space-y-2">
        <legend className="font-semibold">{t(u.photo)}</legend>
        {shownPhoto && <img src={shownPhoto} alt="" className="max-h-64 w-full rounded-lg object-contain" />}
        <div className="grid grid-cols-2 gap-2">
          <label className={btn}><Camera aria-hidden size={18} /> {t(u.takePhoto)}<input type="file" accept="image/*" capture="environment" className="sr-only" aria-label={t(u.takePhoto)} onChange={pick("photo")} /></label>
          <label className={btn}><ImagePlus aria-hidden size={18} /> {t(u.pickPhoto)}<input type="file" accept="image/*" className="sr-only" aria-label={t(u.pickPhoto)} onChange={pick("photo")} /></label>
        </div>
        {shownPhoto && <button type="button" onClick={() => { setPhoto(null); setKeepPhoto(false); }} className="min-h-11 text-sm underline">{t(u.remove)}</button>}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="font-semibold">{t(u.video)}</legend>
        {videoPreview && <video src={videoPreview} controls playsInline preload="metadata" className="max-h-64 w-full rounded-lg bg-black" />}
        {!video && keepVideo && <p className="text-sm">🎬 {t(u.watch)} ✓</p>}
        <div className="grid grid-cols-2 gap-2">
          <label className={btn}><Video aria-hidden size={18} /> {t(u.recordVideo)}<input type="file" accept="video/*" capture="environment" className="sr-only" aria-label={t(u.recordVideo)} onChange={pick("video")} /></label>
          <label className={btn}><ImagePlus aria-hidden size={18} /> {t(u.pickVideo)}<input type="file" accept="video/*" className="sr-only" aria-label={t(u.pickVideo)} onChange={pick("video")} /></label>
        </div>
        {(video || keepVideo) && <button type="button" onClick={() => { setVideo(null); setKeepVideo(false); }} className="min-h-11 text-sm underline">{t(u.remove)}</button>}
        <label className="block text-sm font-semibold">{t(u.videoLink)}<input value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" placeholder="https://youtu.be/…" maxLength={500} aria-invalid={!linkOk} className={input} /></label>
      </fieldset>

      <label className="flex min-h-12 items-center gap-3 rounded-lg border-2 border-input px-3 font-semibold">
        <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="h-5 w-5" /> {t(u.inStock)}
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onDone} className="min-h-12 rounded-xl border-2 font-bold">✕</button>
        <button disabled={save.isPending || !name.trim() || !priceOk || !linkOk} className="min-h-12 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">
          {stage === "uploading" ? t(u.uploading) : stage === "saving" ? t(u.saving) : t(u.save)}
        </button>
      </div>
      {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
      {item && manager && (ask ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary p-2">
          <p className="col-span-2 text-sm font-semibold">{t(u.deleteAsk)}</p>
          <button type="button" onClick={() => del.mutate()} className="min-h-11 rounded-lg bg-destructive font-bold text-white">{t(u.yes)}</button>
          <button type="button" onClick={() => setAsk(false)} className="min-h-11 rounded-lg border font-bold">{t(u.no)}</button>
        </div>
      ) : <button type="button" onClick={() => setAsk(true)} className="min-h-11 text-sm text-destructive underline">{t(u.delete)}</button>)}
    </form>
  );
}

// ---------------------------------------------------------------- Customer side
export function CustomerCatalog({ biz, onDone }: { biz: Joined; onDone: () => void }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const items = useQuery({ queryKey: ["catalog", biz.id], queryFn: () => listCatalog(biz.id) });
  const links = useLinks(items.data);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState<T | null>(null);
  const [sent, setSent] = useState<{ number: number; lines: ReturnType<typeof basketLines> } | null>(null);
  const lines = basketLines(items.data ?? [], qty);
  const order = useMutation({
    mutationFn: async () => {
      const id = await placeOrder(biz.id, lines, "");
      void qc.invalidateQueries({ queryKey: ["my-orders"] });
      const o = (await myOrders()).find((x) => x.id === id);
      return { number: o?.number ?? 0, lines };
    },
    onSuccess: (s) => { setErr(null); setSent(s); setQty({}); },
    onError: () => setErr({ en: "Could not send the order. Check the internet and try again.", te: "ఆర్డర్ పంపలేకపోయాం. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి." }),
  });
  const step = (id: string, d: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(999, (q[id] ?? 0) + d)) }));
  if (sent) {
    return (
      <div className="space-y-2 rounded-xl bg-secondary p-3">
        <p role="status" className="font-semibold">✓ {t(orderUi.orderSent)}</p>
        {biz.phone && <button type="button" onClick={() => window.open(`https://wa.me/${waNumber(biz.phone)}?text=${encodeURIComponent(orderMessage({ number: sent.number, lines: sent.lines, note: null }, biz.name, lang === "te" ? "te" : "en", window.location.origin))}`, "_blank", "noopener")} className="min-h-12 w-full rounded-xl bg-[#25D366] font-bold text-white">{t(orderUi.tellShop)}</button>}
        <button type="button" onClick={onDone} className="min-h-12 w-full rounded-xl border-2 bg-card font-bold">OK</button>
      </div>
    );
  }
  return (
    <div className="space-y-3 rounded-xl bg-secondary p-3">
      <h3 className="text-lg font-bold">{t(u.title)} — {biz.name}</h3>
      {items.isLoading ? <Loading /> : items.error ? <LoadFailed onRetry={() => void items.refetch()} /> : !items.data?.length ? (
        <p className="text-muted-foreground">{t(u.customerEmpty)}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {items.data.map((i) => {
            const photo = i.photo_path ? links.data?.get(i.photo_path) : undefined;
            const vid = i.video_path ? links.data?.get(i.video_path) : undefined;
            const n = qty[i.id] ?? 0;
            return (
              <li key={i.id} className={`overflow-hidden rounded-2xl border-2 bg-card ${i.in_stock ? "" : "opacity-60"} ${n ? "border-primary" : ""}`}>
                {open === i.id && vid ? (
                  <video src={vid} controls autoPlay playsInline className="aspect-square w-full bg-black object-contain" />
                ) : (
                  <div className="relative aspect-square bg-secondary">
                    {photo ? <img src={photo} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="grid h-full w-full place-items-center text-4xl font-bold text-primary/40">{i.name.slice(0, 1).toUpperCase()}</span>}
                    {vid && <button type="button" onClick={() => setOpen(i.id)} aria-label={`${t(u.watch)}: ${i.name}`} className="absolute inset-0 grid place-items-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-black/60 text-white"><Play aria-hidden className="h-7 w-7" /></span></button>}
                  </div>
                )}
                <div className="space-y-1 p-2">
                  <p className="font-bold leading-tight">{i.name}</p>
                  <p className="text-sm">{priceText(i) ?? ""}</p>
                  {i.description && <p className="text-xs text-muted-foreground">{i.description}</p>}
                  {i.video_url && <a href={i.video_url} target="_blank" rel="noopener noreferrer" className="block text-sm font-semibold text-primary underline">▶ {linkSource(i.video_url)}</a>}
                  {!i.in_stock ? <p className="text-xs font-semibold text-destructive">{t(u.outOfStock)}</p> : (
                    <div className="flex items-center justify-between gap-1">
                      <button type="button" aria-label={`${t(u.less)}: ${i.name}`} disabled={!n} onClick={() => step(i.id, -1)} className="grid h-11 w-11 place-items-center rounded-lg border-2 disabled:opacity-40"><Minus aria-hidden className="h-4 w-4" /></button>
                      <span className="min-w-6 text-center font-bold tabular-nums" aria-live="polite">{n}</span>
                      <button type="button" aria-label={`${t(u.more)}: ${i.name}`} onClick={() => step(i.id, 1)} className="grid h-11 w-11 place-items-center rounded-lg border-2 border-primary text-primary"><Plus aria-hidden className="h-4 w-4" /></button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onDone} className="min-h-12 rounded-xl border-2 bg-card font-bold">✕</button>
        <button type="button" disabled={!lines.length || order.isPending} onClick={() => order.mutate()} className="min-h-12 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50">
          {t(u.orderThese)}{lines.length ? ` (${lines.length})` : ""}
        </button>
      </div>
      {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
    </div>
  );
}
