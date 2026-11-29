import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Instagram, Youtube } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { addSavedMany, CATEGORIES, listSaved, SAVED_LIMIT, saveUi } from "@/lib/vault-save";
import { collect, IG_DOWNLOAD_URL, onByDefault, readExportFiles, socialUi as u, TAKEOUT_URL, toSaved, type Found } from "@/lib/social-import";

type Result = { saved: number; duplicates: number; overLimit: number };

/**
 * Instagram "Download your information" / Google Takeout (YouTube) import. The export is read on this phone;
 * only the links found go to the person's own Bharose AI Store → Saved. `files` = a share that is already in hand.
 */
export function SocialImport({ initial, onDone }: { initial?: { found: Found; skippedBig: number }; onDone?: () => void }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const existing = useQuery({ queryKey: ["vault-saved"], queryFn: listSaved });
  const [state, setState] = useState<"idle" | "reading" | "none" | "found">("idle");
  const [found, setFound] = useState<Found | null>(null);
  const [skippedBig, setSkippedBig] = useState(0);
  const [on, setOn] = useState<Set<string>>(new Set());
  const [category, setCategory] = useState<string>("Other");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState<{ en: string; te: string } | null>(null);
  const [done, setDone] = useState<Result | null>(null);

  async function read(list: File[]) {
    setState("reading"); setDone(null); setErr(null);
    const r = await readExportFiles(list).catch(() => ({ entries: [], skippedBig: 0 }));
    const f = collect(r.entries);
    setSkippedBig(r.skippedBig);
    if (!f.items.length) { setState("none"); return; }
    setFound(f);
    setOn(new Set(f.groups.filter((g) => onByDefault(g.group)).map((g) => g.group)));
    setState("found");
  }
  useEffect(() => {
    if (!initial) return;
    setFound(initial.found); setSkippedBig(initial.skippedBig);
    setOn(new Set(initial.found.groups.filter((g) => onByDefault(g.group)).map((g) => g.group)));
    setState("found");
  }, [initial]);

  const urls = useMemo(() => new Set((existing.data ?? []).map((s) => s.url).filter((x): x is string => Boolean(x))), [existing.data]);
  const room = SAVED_LIMIT - (existing.data?.length ?? 0);
  const plan = useMemo(() => (found ? toSaved(found.items, on, urls, category, room) : null), [found, on, urls, category, room]);

  async function run() {
    if (!plan) return;
    setBusy(true); setErr(null); setProgress(0);
    let saved = 0;
    try {
      saved = await addSavedMany(plan.rows, (n) => { saved = n; setProgress(n); });
      setDone({ saved, duplicates: plan.duplicates, overLimit: plan.overLimit });
    } catch (e) {
      setErr((e as Error).message === "saved_limit" ? saveUi.limit : saveUi.failed);
      if (saved) setDone({ saved, duplicates: plan.duplicates, overLimit: plan.overLimit });
    } finally {
      setBusy(false);
      void qc.invalidateQueries({ queryKey: ["vault-saved"] });
    }
  }

  const Icon = ({ s }: { s: string }) => (s === "Instagram" ? <Instagram aria-hidden className="h-5 w-5 shrink-0 text-[#C13584]" /> : <Youtube aria-hidden className="h-5 w-5 shrink-0 text-[#FF0000]" />);
  return (
    <section className="space-y-3 rounded-xl border-2 border-primary/30 p-3">
      {state !== "found" && !initial && (
        <>
          <p className="text-sm">{t(u.igHow)}</p>
          <a href={IG_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 font-semibold text-primary underline">
            <Instagram aria-hidden className="h-5 w-5 text-[#C13584]" /> {t(u.openIg)} <ExternalLink aria-hidden className="h-4 w-4" />
          </a>
          <p className="text-sm">{t(u.ytHow)}</p>
          <a href={TAKEOUT_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 font-semibold text-primary underline">
            <Youtube aria-hidden className="h-5 w-5 text-[#FF0000]" /> {t(u.openYt)} <ExternalLink aria-hidden className="h-4 w-4" />
          </a>
          <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg bg-primary px-3 text-center font-bold text-primary-foreground">
            {t(u.choose)}
            <input type="file" multiple accept=".zip,.json,.csv,.html,.htm,application/zip,application/json,text/csv,text/html" className="sr-only" aria-label={t(u.choose)}
              onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) void read(f); }} />
          </label>
        </>
      )}
      {state === "reading" && <p role="status" className="text-sm font-semibold">{t(u.reading)}</p>}
      {state === "none" && <p role="alert" className="text-sm font-semibold text-destructive">{t(u.none)}</p>}
      {skippedBig > 0 && <p className="text-sm text-destructive">{skippedBig} {t(u.tooBig)}</p>}
      {state === "found" && found && plan && (
        done ? (
          <div role="status" className="space-y-2 rounded-xl bg-secondary p-3">
            <p className="text-lg font-bold">✓ {t(u.done)}: {done.saved} {t(u.links)}</p>
            {done.duplicates > 0 && <p className="text-sm">{done.duplicates} {t(u.already)}</p>}
            {done.overLimit > 0 && <p className="text-sm font-semibold text-destructive">{done.overLimit} {t(u.over)}</p>}
            {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
            {onDone && <button type="button" onClick={onDone} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(saveUi.saved)} →</button>}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="font-semibold">{t(u.found)}:</p>
            <ul className="space-y-2">
              {found.groups.map((g) => (
                <li key={g.group}>
                  <label className="flex min-h-12 items-center gap-3 rounded-lg border-2 border-input bg-background px-3">
                    <input type="checkbox" className="h-5 w-5" checked={on.has(g.group)} onChange={(e) => { const n = new Set(on); if (e.target.checked) n.add(g.group); else n.delete(g.group); setOn(n); }} />
                    <Icon s={g.source} />
                    <span className="min-w-0 flex-1 break-words font-semibold">{g.group}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{g.count}</span>
                  </label>
                </li>
              ))}
            </ul>
            <label className="block font-semibold">{t(saveUi.category)}
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 min-h-12 w-full rounded-lg border-2 border-input bg-background px-2">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <p className="text-sm text-muted-foreground">
              {plan.rows.length} {t(u.links)} · {t(u.room)} {Math.max(0, room)} {t(u.more)}
              {plan.duplicates > 0 && <> · {plan.duplicates} {t(u.already)}</>}
            </p>
            {plan.overLimit > 0 && <p className="text-sm font-semibold text-destructive">{plan.overLimit} {t(u.over)}</p>}
            <p className="text-xs text-muted-foreground">{t(u.privacy)}</p>
            <button type="button" onClick={() => void run()} disabled={busy || existing.isLoading || !plan.rows.length}
              className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">
              {busy ? `${t(u.working)} ${progress}/${plan.rows.length}` : `${t(u.import)} (${plan.rows.length})`}
            </button>
            {err && <p role="alert" className="font-semibold text-destructive">{t(err)}</p>}
          </div>
        )
      )}
    </section>
  );
}
