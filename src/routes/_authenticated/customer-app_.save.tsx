// Save to Vault (owner, 9 Nov 2026): what the phone's Share menu sent (WhatsApp, Instagram, YouTube, Gallery, Files)
// arrives here via the service worker (POST /vault-save). The person picks a category, adds a note and saves:
// links and text go to their own Vault as small text (owner only); files stay on this phone.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { useAppManifest } from "@/components/app-install";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { addPapers, isBlockedFile, shelfFor, sizeText } from "@/lib/phone-papers";
import { addSaved, CATEGORIES, clearPendingShares, extractUrl, readPendingShare, saveUi as u, sourceOf, titleFrom, type PendingShare } from "@/lib/vault-save";

export const Route = createFileRoute("/_authenticated/customer-app_/save")({
  head: () => ({ meta: [{ title: "Save to Vault — Fingertip Customer" }, { name: "robots", content: "noindex" }] }),
  component: SavePage,
});

function SavePage() {
  const { t } = useLang();
  useAppManifest("/apps/customer.webmanifest");
  const { session } = useSession();
  const navigate = useNavigate();
  const [share, setShare] = useState<PendingShare | null | undefined>(undefined);
  const [category, setCategory] = useState<string>("Other");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ en: string; te: string } | string | null>(null);
  useEffect(() => { readPendingShare().then(setShare).catch(() => setShare(null)); }, []);
  const url = share ? share.url || extractUrl(share.text) : null;
  const title = share ? titleFrom(share) : null;
  const words = share ? share.text.replace(/https?:\/\/[^\s]+/gi, "").trim() : "";
  const blocked = (share?.files ?? []).filter(isBlockedFile);
  const files = (share?.files ?? []).filter((f) => !isBlockedFile(f));

  async function save() {
    if (!share || !session) return;
    setBusy(true); setErr(null);
    try {
      if (url || words || (!files.length && (note.trim() || title))) {
        await addSaved({ url, title, note: [words && !url ? words : "", note].filter(Boolean).join("\n").slice(0, 2000) || (url ? null : title), category, source: sourceOf(url) });
      }
      if (files.length) await addPapers(shelfFor(session.user.id, "customer"), files, { category, note: [title, note].filter(Boolean).join(" — ") });
      await clearPendingShares();
      void navigate({ to: "/customer-app", search: { saved: 1 } as never, replace: true });
    } catch (e) {
      setErr((e as Error).message === "saved_limit" ? u.limit : u.failed);
    } finally { setBusy(false); }
  }

  return (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {share === undefined ? <Loading /> : !share ? (
          <p className="rounded-xl bg-secondary p-4 font-semibold">{t(u.nothing)}</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="space-y-4 rounded-2xl border-2 bg-card p-4">
            {title && <p className="text-lg font-bold">{title}</p>}
            {url && <p className="break-all text-sm"><span className="font-semibold">{t(u.link)}{sourceOf(url) ? ` · ${sourceOf(url)}` : ""}: </span>{url}</p>}
            {words && url && <p className="text-sm text-muted-foreground">{words.slice(0, 300)}</p>}
            {files.length > 0 && (
              <div className="space-y-1">
                <p className="text-sm font-semibold">{t(u.files)}</p>
                <ul className="space-y-1 text-sm">{files.map((f, i) => <li key={i} className="truncate">• {f.name} · {sizeText(f.size)}</li>)}</ul>
              </div>
            )}
            {blocked.length > 0 && <p className="text-sm font-semibold text-destructive">✕ {blocked.map((f) => f.name).join(", ")}</p>}
            <div className="space-y-2">
              <p className="font-semibold">{t(u.category)}</p>
              <ul className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <li key={c}><button type="button" onClick={() => setCategory(c)} aria-pressed={category === c}
                    className={`min-h-10 rounded-full border-2 px-3 text-sm ${category === c ? "border-primary bg-primary font-bold text-primary-foreground" : "border-primary/30"}`}>{c}</button></li>
                ))}
              </ul>
            </div>
            <label className="block font-semibold">{t(u.note)}
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border-2 border-input bg-background p-2" />
            </label>
            <button disabled={busy || (!url && !words && !files.length && !note.trim() && !title)} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(u.save)}</button>
            {err && <p role="alert" className="font-semibold text-destructive">{typeof err === "string" ? err : t(err)}</p>}
          </form>
        )}
      </main>
    </SiteShell>
  );
}
