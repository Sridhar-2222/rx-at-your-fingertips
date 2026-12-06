// Save to Vault (owner, 9 Nov 2026): what the phone's Share menu sent (WhatsApp, Instagram, YouTube, Gallery, Files)
// arrives here via the service worker (POST /vault-save; Bharose AI Store's share target). The person picks a category, adds a note and saves:
// links and text go to their own Vault as small text (owner only); files stay on this phone.
import { VAULT_BRAND } from "@/lib/vault-hub";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { useAppManifest } from "@/components/app-install";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { addPapers, isBlockedFile, shelfFor, sizeText } from "@/lib/phone-papers";
import { WhatsAppImport } from "@/components/whatsapp-import";
import { SocialImport } from "@/components/social-import";
import { collect, readExportFiles, type Found } from "@/lib/social-import";
import { readWhatsAppExport, waImportUi, type WhatsAppExport } from "@/lib/whatsapp-export";
import { addSaved, CATEGORIES, clearPendingShares, extractUrl, readPendingShare, saveUi as u, shareFromQuery, type ShareQuery, sourceOf, titleFrom, type PendingShare } from "@/lib/vault-save";

export const Route = createFileRoute("/_authenticated/vault_/save")({
  head: () => ({ meta: [{ title: "Save to Bharose Store — Bharose Store" }, { name: "robots", content: "noindex" }] }),
  // Words of a share that reached the server instead of the phone (routes/vault-save.ts).
  validateSearch: (s: Record<string, unknown>): ShareQuery => ({
    t: typeof s["t"] === "string" ? s["t"] : undefined, x: typeof s["x"] === "string" ? s["x"] : undefined,
    u: typeof s["u"] === "string" ? s["u"] : undefined, f: typeof s["f"] === "number" ? s["f"] : Number(s["f"]) || undefined,
  }),
  component: SavePage,
});

function SavePage() {
  const { t } = useLang();
  useAppManifest("/apps/vault.webmanifest");
  const { session } = useSession();
  const navigate = useNavigate();
  const fromServer = Route.useSearch();
  const [share, setShare] = useState<PendingShare | null | undefined>(undefined);
  const [category, setCategory] = useState<string>("Other");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ en: string; te: string } | string | null>(null);
  // A WhatsApp "Export chat" share is recognised and imported as a whole (links, photos, videos, chat text).
  const [exp, setExp] = useState<WhatsAppExport | null | undefined>(undefined);
  // An Instagram / Google Takeout export shared from the Files app is recognised too (links only).
  const [social, setSocial] = useState<{ found: Found; skippedBig: number } | null>(null);
  useEffect(() => {
    readPendingShare().catch(() => null).then((s) => s ?? shareFromQuery(fromServer)).then(async (s) => {
      const e = s && s.files.length ? await readWhatsAppExport(s.files).catch(() => null) : null;
      setExp(e ? { ...e, dropped: e.dropped + (s?.dropped ?? 0) } : null);
      if (!e && s && s.files.some((f) => /\.(zip|json|csv|html?)$/i.test(f.name))) {
        const r = await readExportFiles(s.files).catch(() => null);
        const found = r ? collect(r.entries) : null;
        if (found?.items.length) setSocial({ found, skippedBig: r!.skippedBig });
      }
      setShare(s);
    }).catch(() => { setExp(null); setShare(null); });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read once, like the phone's own share
  }, []);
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
      if (files.length) await addPapers(shelfFor(session.user.id, "vault"), files, { category, note: [title, note].filter(Boolean).join(" — ") });
      await clearPendingShares();
      void navigate({ to: "/vault/saved", replace: true });
    } catch (e) {
      setErr((e as Error).message === "saved_limit" ? u.limit : u.failed);
    } finally { setBusy(false); }
  }

  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-md space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {share === undefined || exp === undefined ? (<><Loading /><p className="text-sm text-muted-foreground">{t(waImportUi.reading)}</p></>) : exp && session ? (
          <WhatsAppImport exp={exp} shelf={shelfFor(session.user.id, "vault")} onDone={() => { void clearPendingShares().finally(() => navigate({ to: "/vault/saved", replace: true })); }} />
        ) : social ? (
          <SocialImport initial={social} onDone={() => { void clearPendingShares().finally(() => navigate({ to: "/vault/saved", replace: true })); }} />
        ) : !share ? (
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
