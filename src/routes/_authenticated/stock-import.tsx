import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { buildImport, fieldLabel, guessMapping, IMPORT_FIELDS, mUi, parseCsv, problemText, sha256Hex, TEMPLATE_CSV, type ImportField } from "@/lib/modules";
import { classifyStockFreshness, formatStockTimestamp, type StockFreshness } from "@/lib/stock-freshness";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";

export const Route = createFileRoute("/_authenticated/stock-import")({
  head: () => ({
    meta: [
      { title: "Stock file import — Rx Fingertip" },
      { name: "description", content: "Distributors import CSV or Excel stock files with column matching, checks and duplicate merging." },
      { property: "og:title", content: "Stock file import — Rx Fingertip" },
      { property: "og:description", content: "Distributor stock import." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ImportPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

function ImportPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "distributor" && (s.role === "owner" || s.role === "admin"));
  const biz = picked ?? list[0]?.business_id;
  const tmpl = `data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE_CSV)}`;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(mUi.impTitle)}</h1>
        <p>{t(mUi.impIntro)}</p>
        <a href={tmpl} download="rx-fingertip-stock-template.csv" className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary px-4 font-bold text-primary">{t(mUi.template)}</a>
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed message={mUi.loadFailed} onRetry={() => shops.refetch()} /> : !biz ? (
          <NotMember message={mUi.noDist} />
        ) : (
          <>
            <ShopPicker list={list} value={biz} onChange={setPicked} />
            <Importer key={biz} biz={biz} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Importer({ biz }: { biz: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [file, setFile] = useState<{ name: string; sha: string; rows: unknown[][] } | null>(null);
  const [map, setMap] = useState<Partial<Record<ImportField, number>>>({});
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState(false);
  const hist = useQuery({
    queryKey: ["uploads", biz],
    queryFn: async () => {
      const { data, error } = await supabase.from("stock_uploads").select("id, file_name, status, uploaded_at").eq("distributor_id", biz).order("uploaded_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });
  const onFile = async (f: File | undefined) => {
    setErr(null); setOk(false); setFile(null);
    if (!f) return;
    try {
      const buf = await f.arrayBuffer();
      let rows: unknown[][];
      if (/\.xlsx$/i.test(f.name)) { const { default: readXlsx } = await import("read-excel-file/browser"); rows = ((await readXlsx(f))[0]?.data ?? []) as unknown[][]; }
      else rows = parseCsv(new TextDecoder().decode(buf));
      if (rows.length < 2) throw new Error("empty");
      setFile({ name: f.name, sha: await sha256Hex(buf), rows });
      setMap(guessMapping((rows[0] ?? []).map(String)));
    } catch { setErr(t(mUi.saveFailed)); }
  };
  const result = useMemo(() => (file ? buildImport(file.rows, map) : null), [file, map]);
  const pub = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("import_distributor_stock", { p_distributor: biz, p_file_name: file!.name, p_sha: file!.sha, p_rows: result!.rows });
      if (error) throw error;
    },
    onSuccess: () => { setOk(true); setFile(null); qc.invalidateQueries({ queryKey: ["uploads", biz] }); },
    onError: (e) => { const m = (e as Error).message ?? ""; setErr(t(m.includes("duplicate_file") ? mUi.dupFile : m.includes("import_conflicts_with_reservations") ? mUi.importHeld : m.includes("not_allowed") ? mUi.notAdmin : mUi.saveFailed)); },
  });
  const headers = (file?.rows[0] ?? []).map(String);
  const latestPublished = hist.data?.find((row) => row.status === "published") ?? null;
  const freshness = latestPublished ? classifyStockFreshness(latestPublished.uploaded_at) : null;
  const freshnessCopy: Record<StockFreshness, { en: string; te: string }> = {
    fresh: mUi.snapshotFresh,
    needs_update: mUi.snapshotNeedsUpdate,
    stale: mUi.snapshotStale,
  };
  return (
    <section className="space-y-4">
      <label className="block font-semibold">{t(mUi.chooseFile)}
        <input type="file" accept=".csv,.xlsx,text/csv" onChange={(e) => onFile(e.target.files?.[0])} className="mt-1 block w-full min-w-0 text-sm" />
      </label>
      {err && <p role="alert" className="text-destructive">{err}</p>}
      {ok && <p role="status" className="rounded-xl bg-secondary p-3 font-semibold">{t(mUi.published)}</p>}
      {file && result && (
        <div className="space-y-3 rounded-2xl border-2 bg-card p-4">
          {IMPORT_FIELDS.map((f) => (
            <label key={f} className="block text-sm font-semibold">{t(fieldLabel[f])}
              <select value={map[f] ?? ""} onChange={(e) => setMap((m) => ({ ...m, [f]: e.target.value === "" ? undefined : Number(e.target.value) }))} className={input}>
                <option value="">{t(mUi.none)}</option>
                {headers.map((h, i) => <option key={i} value={i}>{h || `#${i + 1}`}</option>)}
              </select>
            </label>
          ))}
          <p className="font-bold">{result.rows.length} {t(mUi.rowsOk)} · {result.merged} {t(mUi.merged)} · {result.problems.length} {t(mUi.rowsBad)}</p>
          {result.problems.length > 0 && (
            <ul className="max-h-40 overflow-y-auto text-sm text-destructive">
              {result.problems.slice(0, 50).map((p) => <li key={p.line}>#{p.line}: {t(problemText[p.reason])}</li>)}
            </ul>
          )}
          <ul className="text-sm text-muted-foreground">
            {result.rows.slice(0, 5).map((r, i) => <li key={i} className="break-words">{r.name} · {r.batch} · {r.expiry ?? "—"} · {r.qty}</li>)}
          </ul>
          <button type="button" disabled={!result.rows.length || pub.isPending} onClick={() => pub.mutate()} className="min-h-12 w-full rounded-xl bg-accent font-bold text-accent-foreground disabled:opacity-50">{t(mUi.publish)}</button>
        </div>
      )}
      <section className="space-y-2 rounded-xl border bg-card p-4" aria-labelledby="snapshot-h">
        <h2 id="snapshot-h" className="text-xl font-bold text-primary">{t(mUi.snapshotTitle)}</h2>
        {hist.isLoading && <Loading />}
        {hist.error && <LoadFailed message={mUi.loadFailed} onRetry={() => hist.refetch()} />}
        {latestPublished && freshness && <p className="text-sm">
          <span className="rounded-full bg-muted px-2 py-1 font-bold">{t(freshnessCopy[freshness])}</span>
          <span className="ml-2 text-muted-foreground">{t(mUi.snapshotReportedAt)} · {formatStockTimestamp(latestPublished.uploaded_at) ?? "—"}</span>
        </p>}
        {!hist.isLoading && !hist.error && !latestPublished && <p>{t(mUi.snapshotNone)}</p>}
        <p className="text-sm text-muted-foreground">{t(mUi.snapshotWarning)}</p>
      </section>
      <h2 className="text-xl font-bold text-primary">{t(mUi.history)}</h2>
      {hist.data?.length === 0 && <p>{t(mUi.empty)}</p>}
      <ul className="space-y-1 text-sm">
        {hist.data?.map((h) => <li key={h.id} className="break-words rounded-lg border p-2">{h.file_name} · {h.status} · {new Date(h.uploaded_at).toLocaleString()}</li>)}
      </ul>
    </section>
  );
}
