import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ClaudeShares } from "@/components/claude-shares";
import { BusinessPlans } from "@/components/business-plans";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { REVIEW_FIELDS, REVIEW_STATES, noteProblem, reviewErrorText, reviewUi as u, shown, type ReviewState } from "@/lib/photo-review";

export const Route = createFileRoute("/_authenticated/photo-review")({ component: PhotoReviewPage });

type Photo = { path: string; side?: string; name?: string; type?: string };
type Row = {
  id: string; shop_name: string; submitter_name: string; own_submission: boolean; photos: Photo[];
  details: Record<string, unknown>; recorded_at: string; review_state: ReviewState; review_note: string | null;
  stock: Record<string, unknown> | null;
};

function PhotoReviewPage() {
  const { t } = useLang();
  const [state, setState] = useState<ReviewState>("pending_review");
  const list = useQuery({
    queryKey: ["photo-review", state],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_capture_reviews", { p_state: state });
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <p className="text-muted-foreground">{t(u.intro)}</p>
        <nav aria-label={t(u.title)} className="grid grid-cols-3 gap-2">
          {REVIEW_STATES.map((s) => (
            <Button key={s} variant={s === state ? "default" : "outline"} className="h-auto min-h-12 whitespace-normal" onClick={() => setState(s)}>
              {t(u.tabs[s])}
            </Button>
          ))}
        </nav>
        {list.isLoading ? <Loading /> : list.error ? <LoadFailed onRetry={() => void list.refetch()} /> : list.data?.length === 0 ? (
          <p className="rounded-lg border p-4">{t(u.empty)}</p>
        ) : (
          <ul className="space-y-4">{list.data?.map((r) => <ReviewCard key={r.id} row={r} onDone={() => list.refetch()} />)}</ul>
        )}
        <BusinessPlans />
        <ClaudeShares />
      </main>
    </SiteShell>
  );
}

function ReviewCard({ row, onDone }: { row: Row; onDone: () => Promise<unknown> }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = row.review_state === "pending_review";
  const ocrText = typeof row.details["ocr_text"] === "string" ? row.details["ocr_text"] : "";

  async function decide(approve: boolean) {
    const problem = noteProblem(approve, note);
    if (problem) { setError(t(reviewErrorText(problem))); return; }
    setBusy(true); setError("");
    try {
      const { error: e } = await supabase.rpc("review_chemist_capture", { p_id: row.id, p_approve: approve, p_note: note.trim() });
      if (e) throw e;
      await Promise.all([onDone(), qc.invalidateQueries({ queryKey: ["photo-review"] })]);
    } catch (e) {
      setError(t(reviewErrorText(e)));
      if (String((e as { message?: string })?.message ?? "").includes("not_pending")) await onDone();
    } finally { setBusy(false); }
  }

  return (
    <li className="space-y-3 rounded-2xl border-2 border-primary/15 bg-card p-4">
      <p className="font-semibold text-primary">{row.shop_name}</p>
      <p className="text-sm text-muted-foreground">
        {t(u.by)}: {row.submitter_name} · {t(u.submitted)}: {new Date(row.recorded_at).toLocaleString()}
      </p>
      <div className="grid grid-cols-2 gap-2">{row.photos.map((ph) => <SignedPhoto key={ph.path} photo={ph} />)}</div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {REVIEW_FIELDS.map((k) => {
          const now = row.stock?.[k];
          const differs = row.stock && k in row.stock && shown(now) !== shown(row.details[k]);
          return (
            <div key={k} className="contents">
              <dt className="font-semibold">{t(u.fields[k])}</dt>
              <dd className="min-w-0 break-words">
                {shown(row.details[k])}
                {differs && <span className="block text-primary">{t(u.inStockNow)}: {shown(now)}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
      {!row.stock && <p className="text-sm text-destructive">{t(u.notInStock)}</p>}
      {ocrText && (
        <details className="rounded-lg border p-3 text-sm">
          <summary className="cursor-pointer font-semibold">{t(u.readText)}</summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words font-sans">{ocrText}</pre>
        </details>
      )}
      {row.review_note && <p className="rounded-lg bg-muted p-3 text-sm"><b>{t(u.previousNote)}:</b> {row.review_note}</p>}
      {pending && (row.own_submission ? <p className="font-semibold">{t(u.own)}</p> : (
        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="font-semibold">{t(u.note)}</span>
            <Textarea value={note} maxLength={500} disabled={busy} onChange={(e) => { setNote(e.target.value); setError(""); }} />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button className="min-h-12" disabled={busy} onClick={() => void decide(true)}>{t(u.approve)}</Button>
            <Button className="min-h-12" variant="outline" disabled={busy} onClick={() => void decide(false)}>{t(u.sendBack)}</Button>
          </div>
        </div>
      ))}
      {error && <p role="alert" className="font-semibold text-destructive">{error}</p>}
    </li>
  );
}

function SignedPhoto({ photo }: { photo: Photo }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    supabase.storage.from("chemist-captures").createSignedUrl(photo.path, 300).then(({ data, error }) => {
      if (!active) return;
      setFailed(!!error || !data); setUrl(data?.signedUrl);
    });
    return () => { active = false; };
  }, [photo.path]);
  if (failed) return <p role="alert" className="text-sm">{t(u.photoMissing)}</p>;
  if (!url) return <Loading />;
  const isImage = !photo.type || photo.type.startsWith("image/");
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block">
      {isImage ? <img src={url} alt={photo.side ?? photo.name ?? ""} className="h-40 w-full rounded-lg border object-contain" /> : <span className="flex h-40 items-center justify-center border bg-muted">{photo.name}</span>}
    </a>
  );
}
