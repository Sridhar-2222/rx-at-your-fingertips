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
import { applyReading, blankDetails, type CaptureDetails, type CapturePhoto, type ReadFields } from "@/lib/chemist-capture";
import { gemmaErrors, postGemma } from "@/lib/gemma-content";
import type { GemmaErrorCode } from "@/lib/gemma-core";
import { batchUi } from "@/lib/photo-batch";
import {
  aiStatusOf, BETWEEN_READS_MS, checkUi as u, missingToConfirm, planForError, queuedMark, readPaths, RETRY_WAIT_MS, TABLE_FIELDS,
  type AiMark, type AiStatus, type RowFields,
} from "@/lib/photo-check";

export const Route = createFileRoute("/_authenticated/photo-check")({ component: PhotoCheckPage });

type Details = CaptureDetails & { ai?: AiMark };
type Row = { id: string; photos: CapturePhoto[]; details: Details; status: AiStatus; tries: number; notBefore: number; saving: boolean; error: string };

function PhotoCheckPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const { session, ready } = useSession();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  const user = session?.user.id;
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <p className="text-muted-foreground">{t(u.intro)}</p>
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
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

function Table({ biz, user }: { biz: string; user: string }) {
  const { t } = useLang();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [stopped, setStopped] = useState<GemmaErrorCode | null>(null);
  const [note, setNote] = useState<{ en: string; te: string } | null>(null);
  const [tick, setTick] = useState(0);
  const rowsRef = useRef<Row[]>([]);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const running = useRef(false);
  const alive = useRef(true);
  useEffect(() => { rowsRef.current = rows ?? []; }, [rows]);
  // Set on every mount (React may mount twice), cleared on unmount, so late answers are never dropped while open.
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const load = useCallback(async () => {
    setLoadError(false);
    const { data, error } = await supabase
      .from("chemist_capture_drafts")
      .select("id, photos, details, created_at")
      .eq("business_id", biz).eq("operation", "product").eq("created_by", user).eq("status", "draft")
      .order("created_at", { ascending: true }).limit(200);
    if (error) { setLoadError(true); return; }
    const next: Row[] = (data ?? [])
      .map((d) => ({ id: d.id, photos: (d.photos as unknown as CapturePhoto[]) ?? [], details: { ...blankDetails(), ...(d.details as object) } as Details }))
      .filter((d) => d.photos.length > 0)
      .map((d) => ({ ...d, status: aiStatusOf(d.details as unknown as Record<string, unknown>), tries: 0, notBefore: 0, saving: false, error: "" }));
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

  // Reads queued products one at a time. Answers fill only empty fields of the row as it is now.
  async function readOne(row: Row) {
    patch(row.id, (r) => ({ ...r, status: "reading" }));
    const res = await postGemma<{ fields: ReadFields }>("/api/gemma-read", { draft: row.id, paths: readPaths(row.photos), consent: true });
    if (!alive.current) return;
    const current = rowsRef.current.find((r) => r.id === row.id) ?? row;
    if (res.ok) {
      const filled = applyReading("product", current.details, res.data.fields, []).details as Details;
      const details: Details = { ...filled, ai: { ...(current.details.ai ?? {}), status: "done", at: new Date().toISOString() } };
      patch(row.id, (r) => ({ ...r, details, status: "done" }));
      try { await saveDetails(current, details); } catch { /* kept on screen; saved again on confirm */ }
      return;
    }
    const plan = planForError(res.error);
    if (plan === "stop_all") { setStopped(res.error); patch(row.id, (r) => ({ ...r, status: "queued" })); return; }
    if (plan === "retry_later" && current.tries < RETRY_WAIT_MS.length) {
      const wait = RETRY_WAIT_MS[current.tries]!;
      patch(row.id, (r) => ({ ...r, status: "queued", tries: r.tries + 1, notBefore: Date.now() + wait }));
      setNote(u.retrying);
      setTimeout(() => alive.current && setTick((n) => n + 1), wait + 100);
      return;
    }
    const details: Details = { ...current.details, ai: { ...(current.details.ai ?? {}), status: "failed", at: new Date().toISOString(), error: res.error } };
    patch(row.id, (r) => ({ ...r, details, status: "failed" }));
    try { await saveDetails(current, details); } catch { /* shown as failed anyway */ }
  }

  useEffect(() => {
    if (!rows || stopped || running.current) return;
    const now = Date.now();
    const next = rows.find((r) => r.status === "queued" && r.notBefore <= now);
    if (!next) return;
    running.current = true;
    void (async () => {
      try { await readOne(next); await pause(BETWEEN_READS_MS); }
      finally { running.current = false; if (alive.current) setTick((n) => n + 1); }
    })();
    // readOne reads the latest rows through rowsRef; rerun on every change or tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, stopped, tick]);

  // An explicit tap is the person's consent to send that product's label photos to the reader.
  async function queue(ids: string[]) {
    setStopped(null);
    for (const id of ids) {
      const row = rowsRef.current.find((r) => r.id === id);
      if (!row) continue;
      const details: Details = { ...row.details, ai: queuedMark() };
      patch(id, (r) => ({ ...r, details, status: "queued", tries: 0, notBefore: 0 }));
      try { await saveDetails(row, details); } catch { /* still read now; mark saved with the result */ }
    }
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
    if (missingToConfirm(row.details).length) { patch(id, (r) => ({ ...r, error: "missing" })); return; }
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
        <Button asChild className="min-h-12 w-full"><Link to="/photo-batch">{t(u.toBatch)}</Link></Button>
      </div>
    );
  }

  const read = rows.filter((r) => r.status === "done").length;
  const pending = rows.filter((r) => r.status === "queued" || r.status === "reading").length;
  const unread = rows.filter((r) => r.status === "none" || r.status === "failed").map((r) => r.id);

  return (
    <div className="space-y-4">
      <p className="text-lg font-bold">{rows.length} {t(u.waiting)} · {t(u.progress)}: {read}/{rows.length}</p>
      {note && <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">{t(note)}</p>}
      {stopped && (
        <div role="alert" className="space-y-2 rounded-lg border-2 border-destructive p-3">
          <p className="font-semibold">{t(u.stopped)}: {t(gemmaErrors[stopped])}</p>
        </div>
      )}
      {unread.length > 0 && pending === 0 && (
        <Button variant="outline" className="h-auto min-h-12 w-full whitespace-normal" onClick={() => void queue(unread)}>{t(u.readAll)} ({unread.length})</Button>
      )}
      <p className="text-xs text-muted-foreground">{t(u.aiNote)}</p>
      <ol className="space-y-3">
        {rows.map((r, i) => {
          const missing = r.error === "missing" ? missingToConfirm(r.details) : [];
          const detailFields = TABLE_FIELDS.filter((f) => f !== "quantity");
          const filled = detailFields.some((f) => String(r.details[f] ?? "").trim());
          // Boxes stay hidden unless the person opens them, or there is nothing read to show.
          const editing = open.has(r.id) || ((r.status === "failed" || r.status === "none") && !filled) || missing.some((f) => f !== "quantity");
          const busyRow = r.saving || r.status === "reading";
          return (
            <li key={r.id} className="space-y-3 rounded-lg border-2 border-input p-3">
              <div className="flex items-start gap-3">
                <Thumb path={r.photos.find((ph) => ph.side === "front")?.path ?? r.photos[0]!.path} label={`${i + 1}`} />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-bold">#{i + 1}</span>
                    <span role="status" className={`text-sm font-semibold ${r.status === "failed" ? "text-destructive" : r.status === "done" ? "text-primary" : "text-muted-foreground"}`}>
                      {t(u.status[r.status])}
                    </span>
                  </p>
                  {r.status === "queued" || r.status === "reading" ? (
                    <div aria-hidden className="space-y-2 pt-1">
                      {[80, 60, 70].map((w) => <div key={w} className="h-3 animate-pulse rounded bg-muted" style={{ width: `${w}%` }} />)}
                    </div>
                  ) : filled ? (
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
                  {(r.status === "none" || r.status === "failed") && (
                    <Button size="sm" variant="outline" onClick={() => void queue([r.id])}>{t(u.readOne)}</Button>
                  )}
                </div>
              </div>
              {editing && (
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-2">
                  {detailFields.map((f) => (
                    <label key={f} className={`block min-w-0 text-sm ${f === "product_name" ? "col-span-2" : ""}`}>
                      <span className="font-semibold">{t(u.fields[f])}</span>
                      <input
                        className={`min-h-11 w-full min-w-0 rounded-lg border-2 bg-background px-2 ${missing.includes(f) ? "border-destructive" : "border-input"}`}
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
              {r.status !== "queued" && r.status !== "reading" && (
                <button type="button" className="text-sm font-semibold text-primary underline" onClick={() => toggle(r.id)}>
                  {editing ? t(u.hideEdit) : t(u.edit)}
                </button>
              )}
              {missing.length > 0 && <p role="alert" className="text-sm font-semibold text-destructive">{t(u.needs)}: {missing.map((f) => t(u.fields[f])).join(", ")}</p>}
              {r.error === "save" && <p role="alert" className="text-sm font-semibold text-destructive">{t(u.saveFailed)}</p>}
              <div className="flex items-end gap-2">
                <label className="block w-28 shrink-0 text-sm">
                  <span className="font-semibold">{t(u.fields.quantity)}</span>
                  <input
                    className={`min-h-12 w-full rounded-lg border-2 bg-background px-2 text-lg ${missing.includes("quantity") ? "border-destructive" : "border-input"}`}
                    type="number" inputMode="decimal" min="0"
                    value={String(r.details.quantity ?? "")}
                    disabled={busyRow}
                    onChange={(e) => edit(r.id, "quantity", e.target.value)}
                    onBlur={() => void persist(r.id)}
                  />
                </label>
                <Button className="min-h-12 flex-1" disabled={busyRow} onClick={() => void confirm(r.id)}>{t(u.confirm)}</Button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Thumb({ path, label }: { path: string; label: string }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let active = true;
    void supabase.storage.from("chemist-captures").createSignedUrl(path, 600).then(({ data }) => { if (active) setUrl(data?.signedUrl); });
    return () => { active = false; };
  }, [path]);
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" aria-label={`${t(u.openPhoto)} ${label}`} className="shrink-0">
      <img src={url} alt="" loading="lazy" className="h-24 w-24 rounded border object-cover" />
    </a>
  ) : <div className="h-24 w-24 shrink-0 rounded border bg-muted" />;
}
