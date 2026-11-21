import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { useMyShops, ShopPicker } from "@/hooks/use-my-shops";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { loadProductDrafts } from "@/lib/product-drafts";
import { applyReading, blankDetails, type CaptureDetails, type CapturePhoto, type ReadFields } from "@/lib/chemist-capture";
import { MetaAiBatch } from "@/components/chemist-capture/meta-ai-batch";
import { metaUi } from "@/lib/meta-ai-reading";
import { COMPARE_READERS, compareUi, normal, percent, perMinute, scoreReaders, secondsEach, type Readings } from "@/lib/reader-compare";
import { gemmaErrors } from "@/lib/gemma-content";
import { onReaderEvent, onReaderState, startReading } from "@/lib/label-reader";
import type { GemmaErrorCode } from "@/lib/gemma-core";
import { batchUi, READER_CHOICE_KEY, readerChoiceFrom } from "@/lib/photo-batch";
import {
  aiStatusOf, canConfirm, checkUi as u, READ_LANES, READ_PAUSE_MS, retryQuietly, sectionOf, queuedMark, TABLE_FIELDS,
  type AiMark, type AiStatus, type Reader, type RowFields,
} from "@/lib/photo-check";

export const Route = createFileRoute("/_authenticated/photo-check")({
  validateSearch: (search: Record<string, unknown>): { shop?: string } =>
    typeof search["shop"] === "string" ? { shop: search["shop"] } : {},
  component: PhotoCheckPage,
});

type Details = CaptureDetails & { ai?: AiMark; readings?: Readings };
type Row = { id: string; photos: CapturePhoto[]; details: Details; status: AiStatus; saving: boolean; error: string };

function PhotoCheckPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const { session, ready } = useSession();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const { shop } = Route.useSearch();
  const selected = picked ?? shop;
  const biz = list.find((member) => member.business_id === selected)?.business_id ?? list[0]?.business_id;
  const user = session?.user.id;
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {!ready || shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} /> : !biz || !user ? (
          <NotMember message={batchUi.noShop} />
        ) : (
          <>
            <ShopPicker list={list} value={biz} onChange={setPicked} />
            <Table key={`${user}:${biz}`} biz={biz} user={user} />
          </>
        )}
      </main>
    </SiteShell>
  );
}

/** Expiry as printed on strips: 2027-08-31 -> 08/2027. */
const expiryShown = (v: string) => { const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(v); return m ? `${m[2]}/${m[1]}` : v || "—"; };

function Table({ biz, user }: { biz: string; user: string }) {
  const { t } = useLang();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [stopped, setStopped] = useState<GemmaErrorCode | null>(null);
  const [note, setNote] = useState<{ en: string; te: string } | null>(null);
  const rowsRef = useRef<Row[]>([]);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const alive = useRef(true);
  useEffect(() => { rowsRef.current = rows ?? []; }, [rows]);
  // Set on every mount (React may mount twice), cleared on unmount, so late answers are never dropped while open.
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const load = useCallback(async () => {
    setLoadError(false);
    let data;
    try { data = await loadProductDrafts(supabase, biz, user); }
    catch { setLoadError(true); return; }
    if (!alive.current) return;
    const next: Row[] = (data ?? [])
      .map((d) => ({ id: d.id, photos: (d.photos as unknown as CapturePhoto[]) ?? [], details: { ...blankDetails(), ...(d.details as object) } as Details }))
      .filter((d) => d.photos.length > 0)
      // Labels that could not be read are tried again quietly on each visit, up to MAX_AUTO_ATTEMPTS in all.
      .map((d) => ({ ...d, status: retryQuietly(d.details.ai) ? ("queued" as AiStatus) : aiStatusOf(d.details as unknown as Record<string, unknown>), saving: false, error: "" }));
    setRows(next);
  }, [biz, user]);
  useEffect(() => { void load(); }, [load]);

  const patch = (id: string, f: (r: Row) => Row) => setRows((rs) => (rs ? rs.map((r) => (r.id === id ? f(r) : r)) : rs));

  async function saveDetails(row: Row, details: Details) {
    const { error } = await supabase.rpc("save_chemist_capture", {
      p_id: row.id, p_business: biz, p_operation: "product", p_photos: row.photos as never, p_details: JSON.parse(JSON.stringify(details)),
    });
    if (error) throw error;
  }

  // Reading itself runs in the shared background reader (lib/label-reader.ts), so it carries on on other screens.
  // This page starts it, and fills its cards as answers arrive. Answers fill only fields still empty here.
  useEffect(() => {
    startReading(user, biz);
    const offState = onReaderState((s) => setStopped(s.user === user && s.biz === biz ? s.paused : null));
    const offEvent = onReaderEvent((e) => {
      if (!alive.current) return;
      const current = rowsRef.current.find((r) => r.id === e.id);
      if (!current) { if (e.status === "reading") void load(); return; }
      // The page's copy must carry the reader answers too, or a later save here would drop them.
      const base: Details = e.readings ? { ...current.details, readings: e.readings } : current.details;
      if (e.fields) {
        const filled = applyReading("product", base, e.fields, []).details as Details;
        const details: Details = e.mark ? { ...filled, ai: e.mark } : filled;
        patch(e.id, (r) => ({ ...r, details, status: "done" }));
        // Keeps anything typed here that was not saved yet, together with the reading.
        void saveDetails(current, details).catch(() => undefined);
        return;
      }
      patch(e.id, (r) => ({ ...r, status: e.status, details: { ...r.details, ...(e.readings ? { readings: e.readings } : {}), ...(e.mark ? { ai: e.mark } : {}) } }));
    });
    return () => { offState(); offEvent(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, biz]);

  // An explicit tap is the person's consent to send that product's label photos to the reader.
  async function queue(ids: string[]) {
    setStopped(null);
    for (const id of ids) {
      const row = rowsRef.current.find((r) => r.id === id);
      if (!row) continue;
      // The reader this product was meant for; otherwise the one chosen on Batch photos (Gemma when none).
      let choice: Reader = "gemma";
      try { const c = readerChoiceFrom(localStorage.getItem(READER_CHOICE_KEY)); if (c === "openai" || c === "claude" || c === "gemma") choice = c; } catch { /* storage blocked */ }
      const prev = row.details.ai;
      const details: Details = { ...row.details, ai: { ...queuedMark(new Date(), prev?.reader ?? choice), ...(prev?.compare ? { compare: true } : {}) } };
      patch(id, (r) => ({ ...r, details, status: "queued" }));
      try { await saveDetails(row, details); } catch { /* the reader picks it up once the mark is saved */ }
    }
    startReading(user, biz);
  }

  // Answers pasted back from the person's own Meta AI app: fill only empty fields, and stop any cloud reading of it.
  function fillFromMeta(id: string, fields: ReadFields) {
    const row = rowsRef.current.find((r) => r.id === id);
    if (!row) return;
    if (row.details.ai?.compare) {
      // Comparison product: Meta AI's answer is kept as its own reading and scored; it fills nothing.
      const details: Details = { ...row.details, readings: { ...(row.details.readings ?? {}), meta_ai: { fields } } };
      patch(id, (r) => ({ ...r, details }));
      void saveDetails(row, details).catch(() => undefined);
      return;
    }
    const filled = applyReading("product", row.details, fields, []).details as Details;
    const details: Details = row.details.ai ? { ...filled, ai: { ...row.details.ai, status: "done", via: "meta_ai", at: new Date().toISOString() } } : filled;
    patch(id, (r) => ({ ...r, details, status: details.ai ? "done" : r.status }));
    void saveDetails(row, details).catch(() => undefined);
  }

  function edit(id: string, field: keyof RowFields, value: string) {
    patch(id, (r) => ({ ...r, details: { ...r.details, [field]: value }, error: "" }));
  }
  async function persist(id: string) {
    const row = rowsRef.current.find((r) => r.id === id);
    if (row) { try { await saveDetails(row, row.details); } catch { /* confirm saves again */ } }
  }

  async function confirm(id: string) {
    const row = rowsRef.current.find((r) => r.id === id);
    if (!row || row.saving) return;
    if (!canConfirm(row.details)) return;
    patch(id, (r) => ({ ...r, saving: true, error: "" }));
    const details: Details = { ...row.details, back_not_applicable: row.details.back_not_applicable || !row.photos.some((ph) => ph.side === "back") };
    const { error } = await supabase.rpc("confirm_chemist_capture", { p_id: id, p_details: JSON.parse(JSON.stringify(details)), p_verified: true });
    if (error) { patch(id, (r) => ({ ...r, saving: false, error: "save" })); return; }
    setRows((rs) => (rs ? rs.filter((r) => r.id !== id) : rs));
    setNote(u.confirmed);
  }

  if (loadError) return <LoadFailed onRetry={() => void load()} />;
  if (!rows) return <Loading />;
  if (!rows.length) {
    return (
      <div className="space-y-3">
        {note && <p role="status" className="rounded-lg border-2 border-primary bg-primary/5 p-3 font-semibold">{t(note)}</p>}
        <p className="rounded-lg border p-4">{t(u.empty)}</p>
        <Button asChild className="min-h-12 w-full"><Link to="/photo-batch" search={{ shop: biz }}>{t(u.toBatch)}</Link></Button>
        <CompareResults biz={biz} refresh={note} />
      </div>
    );
  }

  const ready = rows.filter((r) => sectionOf(r.status, r.details) === "ready");
  const reading = rows.filter((r) => sectionOf(r.status, r.details) === "reading");
  const aside = rows.filter((r) => sectionOf(r.status, r.details) === "aside");

  const card = (r: Row, editingDefault: boolean) => {
    const detailFields = TABLE_FIELDS.filter((f) => f !== "quantity");
    const filled = detailFields.some((f) => String(r.details[f] ?? "").trim());
    const editing = open.has(r.id) || editingDefault;
    const busyRow = r.saving || r.status === "reading";
    const complete = canConfirm(r.details);
    return (
      <li key={r.id} className="space-y-3 rounded-lg border-2 border-input p-3">
        <div className="flex items-start gap-3">
          <Thumb path={r.photos.find((ph) => ph.side === "front")?.path ?? r.photos[0]!.path} label={String(r.details.product_name || "")} />
          <div className="min-w-0 flex-1 space-y-1">
            {filled ? (
              <dl className="text-sm leading-snug">
                <dt className="sr-only">{t(u.fields.product_name)}</dt>
                <dd className="break-words text-base font-bold">{String(r.details.product_name || "—")}</dd>
                {(["strength", "batch", "expiry_date", "mrp"] as const).map((f) => (
                  <div key={f} className="flex gap-1">
                    <dt className="text-muted-foreground">{t(u.fields[f])}:</dt>
                    <dd className="min-w-0 break-words font-semibold">{f === "mrp" && r.details.mrp ? "₹" : ""}{f === "expiry_date" ? expiryShown(String(r.details[f] ?? "")) : String(r.details[f] || "—")}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {r.status === "done" && <p className="text-xs text-muted-foreground">{t(u.status.done)}</p>}
            {r.status === "reading" && <p role="status" className="text-sm font-semibold">⏳ {t({ en: "Reading…", te: "చదువుతోంది…" })}</p>}
            {r.status === "failed" && !filled && (
              <p role="alert" className="text-sm font-semibold text-destructive">
                ❌ {t({ en: "Couldn't read. Retake the photo or type the name.", te: "చదవలేకపోయింది. ఫోటో మళ్లీ తీయండి లేదా పేరు టైప్ చేయండి." })}
                {readReason(r.details.ai) && <span className="block text-xs font-normal text-muted-foreground">({readReason(r.details.ai)})</span>}
              </p>
            )}
            {r.details.ai?.compare && (
              <div className="space-y-1 rounded bg-muted/60 p-2 text-xs">
                <p className="text-muted-foreground">{t(compareUi.fairNote)}</p>
                {COMPARE_READERS.map((k) => {
                  const rd = r.details.readings?.[k];
                  if (!rd) return null;
                  const n = "fields" in rd ? normal(rd.fields) : null;
                  return (
                    <p key={k} className="break-words">
                      <span className="font-semibold">{t(compareUi.names[k])}:</span>{" "}
                      {"fields" in rd ? [String(rd.fields.product_name ?? "—"), String(rd.fields.strength ?? ""), rd.fields.batch ? `B ${String(rd.fields.batch)}` : "", n?.expiry ? expiryShown(`${n.expiry}-01`) : "", rd.fields.mrp ? `₹${String(rd.fields.mrp)}` : ""].filter(Boolean).join(" · ") : "failed" in rd ? t(compareUi.failedRead) : t(compareUi.notSetUp)}
                    </p>
                  );
                })}
              </div>
            )}
            {(r.status === "failed" || r.status === "none") && (
              <Button size="sm" variant="outline" onClick={() => void queue([r.id])}>{t(r.status === "none" ? { en: "Read with AI", te: "AIతో చదవండి" } : u.tryAgain)}</Button>
            )}
          </div>
        </div>
        {editing && (
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-2">
            {detailFields.map((f) => (
              <label key={f} className={`block min-w-0 text-sm ${f === "product_name" ? "col-span-2" : ""}`}>
                <span className="font-semibold">{t(u.fields[f])}</span>
                <input
                  className="min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2"
                  type={f === "expiry_date" ? "date" : f === "mrp" ? "number" : "text"}
                  inputMode={f === "mrp" ? "decimal" : undefined}
                  value={String(r.details[f] ?? "")}
                  disabled={busyRow}
                  onChange={(e) => edit(r.id, f, e.target.value)}
                  onBlur={() => void persist(r.id)}
                />
              </label>
            ))}
          </div>
        )}
        {!editingDefault && (
          <button type="button" className="text-sm font-semibold text-primary underline" onClick={() => toggle(r.id)}>
            {editing ? t(u.hideEdit) : t(u.edit)}
          </button>
        )}
        {r.error === "save" && <p role="alert" className="text-sm font-semibold text-destructive">{t(u.saveFailed)}</p>}
        <div className="flex items-end gap-2">
          <label className="block w-28 shrink-0 text-sm">
            <span className="font-semibold">{t(u.fields.quantity)}</span>
            <input
              className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-2 text-lg"
              type="number" inputMode="decimal" min="0"
              value={String(r.details.quantity ?? "")}
              disabled={busyRow}
              onChange={(e) => edit(r.id, "quantity", e.target.value)}
              onBlur={() => void persist(r.id)}
            />
          </label>
          <Button className="min-h-12 flex-1" disabled={busyRow || !complete} onClick={() => void confirm(r.id)}>{t(u.confirm)}</Button>
        </div>
        {!complete && <p className="text-xs text-muted-foreground">{t(u.confirmHint)}</p>}
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <dl className="divide-y rounded-lg border">
        {([[u.readyTitle, ready.length], [u.readingTitle, reading.length],
          [{ en: "Needs attention", te: "పరిశీలించాల్సినవి" }, aside.length]] as const).map(([label, count]) => (
          <div key={label.en} className="flex justify-between px-3 py-2">
            <dt>{t(label)}</dt><dd className="font-bold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <Button asChild variant="outline" className="min-h-12 w-full">
        <Link to="/photo-batch" search={{ shop: biz }}>{t(u.toBatch)}</Link>
      </Button>
      {note && <p role="status" className="rounded-lg border-2 border-primary bg-primary/5 p-3 text-sm font-semibold">{t(note)}</p>}
      {stopped && <p role="status" className="rounded-lg bg-muted p-3 text-sm">{t(u.paused)}: {t(u.pausedWhy[stopped] ?? gemmaErrors[stopped])}</p>}

      {(() => {
        // Products still without a name: kept-aside first, then never read, then waiting for the cloud reader.
        const order = (r: Row) => (r.status === "failed" ? 0 : r.status === "none" ? 1 : 2);
        // Comparison products stay listed until Meta AI's answer is pasted for them.
        const unread = rows.filter((r) => r.status !== "reading" && (r.details.ai?.compare ? !r.details.readings?.meta_ai : !String(r.details.product_name ?? "").trim())).sort((a, b) => order(a) - order(b));
        if (!unread.length) return null;
        return (
          <details className="rounded-lg border-2 border-dashed border-primary p-3">
            <summary className="min-h-11 cursor-pointer font-semibold text-primary">{t(metaUi.batchTitle)} ({unread.length})</summary>
            <MetaAiBatch items={unread.map((r) => ({ id: r.id, path: r.photos.find((ph) => ph.side === "front")?.path ?? r.photos[0]!.path }))} onFill={fillFromMeta} />
          </details>
        );
      })()}

      {reading.length > 0 && (
        <section aria-label={t(u.readingTitle)} className="space-y-2 rounded-lg bg-muted/60 p-3">
          <p className="font-semibold">{t(u.readingTitle)} ({reading.length})</p>
          <p className="text-sm text-muted-foreground">{t(u.readingHint)}</p>
          <div className="flex flex-wrap gap-2">
            {reading.map((r) => <Thumb key={r.id} small path={r.photos.find((ph) => ph.side === "front")?.path ?? r.photos[0]!.path} label="" />)}
          </div>
        </section>
      )}

      {ready.length > 0 && (
        <section aria-label={t(u.readyTitle)} className="space-y-3">
          <h2 className="text-xl font-bold">{t(u.readyTitle)} ({ready.length})</h2>
          <ol className="space-y-3">{ready.map((r) => card(r, false))}</ol>
        </section>
      )}

      {aside.length > 0 && (
        <details className="rounded-lg border-2 border-input p-3">
          <summary className="min-h-11 cursor-pointer font-semibold">{t(u.asideTitle)} ({aside.length})</summary>
          <p className="py-2 text-sm text-muted-foreground">{t(u.asideHint)}</p>
          <ol className="space-y-3">{aside.map((r) => card(r, true))}</ol>
        </details>
      )}

      <CompareResults biz={biz} refresh={note} />
      <p className="text-xs text-muted-foreground">{t(u.aiNote)}</p>
    </div>
  );
}

function Thumb({ path, label, small = false }: { path: string; label: string; small?: boolean }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let active = true;
    void supabase.storage.from("chemist-captures").createSignedUrl(path, 600).then(({ data }) => { if (active) setUrl(data?.signedUrl); });
    return () => { active = false; };
  }, [path]);
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" aria-label={`${t(u.openPhoto)} ${label}`} className="shrink-0">
      <img src={url} alt="" loading="lazy" className={`${small ? "h-14 w-14" : "h-24 w-24"} rounded border object-cover`} />
    </a>
  ) : <div className={`${small ? "h-14 w-14" : "h-24 w-24"} shrink-0 rounded border bg-muted`} />;
}

/** Scores of the comparison test so far, from this shop's confirmed comparison products. */
function CompareResults({ biz, refresh }: { biz: string; refresh: unknown }) {
  const { t } = useLang();
  const [scores, setScores] = useState<ReturnType<typeof scoreReaders> | null>(null);
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    void supabase.from("chemist_capture_drafts").select("details")
      .eq("business_id", biz).eq("operation", "product").eq("status", "recorded").eq("details->ai->>compare", "true")
      .order("recorded_at", { ascending: false }).limit(500)
      .then(({ data, error }) => {
        if (!active || error) return;
        const rows = (data ?? []).map((d) => ({ details: (d.details as Record<string, unknown>) ?? {} }));
        setCount(rows.length);
        setScores(scoreReaders(rows));
      });
    return () => { active = false; };
  }, [biz, refresh]);
  if (!scores || count === 0) return null;
  const ranked = COMPARE_READERS.filter((k) => scores[k].products > 0).sort((a, b) => percent(scores[b]) - percent(scores[a]));
  return (
    <section aria-label={t(compareUi.resultsTitle)} className="space-y-2 rounded-lg border-2 border-input p-3">
      <h2 className="text-xl font-bold">{t(compareUi.resultsTitle)}</h2>
      <p className="text-sm text-muted-foreground">{t(compareUi.resultsHint)}</p>
      <table className="w-full text-sm">
        <tbody>
          {ranked.map((k) => (
            <tr key={k} className="border-t">
              <th scope="row" className="py-2 text-left font-semibold">{t(compareUi.names[k])}</th>
              <td className="py-2 text-right text-lg font-bold">{percent(scores[k])}%</td>
              <td className="py-2 pl-2 text-right text-muted-foreground">
                {scores[k].right}/{scores[k].total} {t(compareUi.fieldsRight)} · {scores[k].products} {t(compareUi.products)}{scores[k].failed ? ` · ${scores[k].failed} ${t(compareUi.failures)}` : ""}
                <br />
                {k === "meta_ai" ? t(compareUi.byHand) : secondsEach(scores[k]) === null ? "—" : `${secondsEach(scores[k])} ${t(compareUi.secEach)} · ~${perMinute(scores[k], READ_LANES[k], READ_PAUSE_MS[k])} ${t(compareUi.perMin)}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {COMPARE_READERS.some((k) => scores[k].skipped > 0 && scores[k].products === 0) && (
        <p className="text-sm text-muted-foreground">
          {t(compareUi.notSetUp)}: {COMPARE_READERS.filter((k) => scores[k].skipped > 0 && scores[k].products === 0).map((k) => t(compareUi.names[k])).join(", ")}
        </p>
      )}
    </section>
  );
}

/** The reader's own reason, shown small so the owner can tell a blurry photo from a reader/key problem. */
function readReason(ai: { error?: string; first_error?: string } | undefined): string {
  const x = ai as { error?: string; first_error?: string } | undefined;
  return [x?.error, x?.first_error].filter(Boolean).join(" · ");
}
