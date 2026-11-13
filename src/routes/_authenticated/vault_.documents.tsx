// Generic Vault — My documents (Phase 1, 13 Nov 2026). Saves a batch of up to 20 bills, receipts, photos and
// PDFs to the existing device shelf, warns about a document that is already there, and searches what is saved.
// Originals stay on this phone; nothing is deleted. Totals are not shown here until OCR fields are verified.
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { addPapers, isBlockedFile, listPapers, shelfFor, sizeText, type PaperInfo } from "@/lib/phone-papers";
import { checkBatch, contentKey, docUi, fileKey, MAX_BATCH } from "@/lib/vault/doc-workflow";

export const Route = createFileRoute("/_authenticated/vault_/documents")({
  head: () => ({ meta: [{ title: "My documents — Fingertip Vault" }, { name: "robots", content: "noindex" }] }),
  component: DocumentsPage,
});

const SHELF_SCOPE = "vault-documents";

function DocumentsPage() {
  const { t } = useLang();
  const { session } = useSession();
  const userId = session?.user?.id ?? "";
  const shelf = useMemo(() => (userId ? shelfFor(userId, SHELF_SCOPE) : ""), [userId]);
  const [papers, setPapers] = useState<PaperInfo[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState<number | null>(null);
  const [refused, setRefused] = useState<{ name: string; reason: string }[]>([]);
  const [dups, setDups] = useState<string[]>([]);

  async function load() {
    if (shelf) setPapers(await listPapers(shelf));
  }
  useEffect(() => {
    void load();
  }, [shelf]);

  async function onPick(files: File[]) {
    if (!files.length || !shelf) return;
    setBusy(true);
    setKept(null);
    setRefused([]);
    setDups([]);
    try {
      const { accepted, refused: bad } = checkBatch(files);
      const problems: { name: string; reason: string }[] = bad.map((b) => ({ name: b.file.name, reason: b.reason }));
      // A file already saved (same name, size and type) is not saved again.
      const existing = new Set(papers.map((p) => fileKey({ name: p.name, size: p.size, type: p.type })));
      const fresh: File[] = [];
      const repeated: string[] = [];
      const inBatch = new Set<string>();
      for (const f of accepted) {
        const k = fileKey(f);
        if (existing.has(k) || inBatch.has(k)) repeated.push(f.name);
        else {
          inBatch.add(k);
          fresh.push(f);
        }
      }
      // Same bytes under a different name are the same document too.
      const keys = await Promise.all(fresh.map((f) => contentKey(f).catch(() => "")));
      const seen = new Set<string>();
      const unique: File[] = [];
      keys.forEach((k, i) => {
        if (k && seen.has(k)) repeated.push(fresh[i]!.name);
        else {
          if (k) seen.add(k);
          unique.push(fresh[i]!);
        }
      });
      let saved = 0;
      if (unique.length) {
        const r = await addPapers(shelf, unique, { category: "document" });
        saved = r.kept;
        for (const n of r.refused) problems.push({ name: n, reason: "unsupported" });
      }
      setKept(saved);
      setDups(repeated);
      setRefused(problems);
      await load();
    } finally {
      setBusy(false);
    }
  }

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = [...papers].sort((a, b) => b.added - a.added);
    if (!needle) return list;
    return list.filter((p) =>
      `${p.name} ${p.category ?? ""} ${p.note ?? ""} ${new Date(p.added).toISOString().slice(0, 10)}`.toLowerCase().includes(needle),
    );
  }, [papers, q]);

  return (
    <SiteShell brand={VAULT_BRAND}>
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(docUi.title)}</h1>
        <p className="text-sm text-muted-foreground">{t(docUi.intro)}</p>

        <label className={`flex min-h-14 cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground ${busy ? "opacity-60" : ""}`}>
          {busy ? "…" : t(docUi.pick)}
          <input
            type="file"
            multiple
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length > MAX_BATCH) {
                // Keep the first 20 and tell the person the rest go in the next batch.
              }
              void onPick(files);
            }}
          />
        </label>

        {kept !== null && (
          <p className="rounded-lg bg-secondary p-3 text-sm">
            {kept > 0 ? `${t({ en: "Saved", te: "భద్రపరచబడింది" })}: ${kept}` : null}
            {dups.length > 0 && <span className="block">⚠ {t(docUi.duplicate)}: {dups.join(", ")}</span>}
            {kept === 0 && dups.length === 0 && refused.length === 0 && <span className="block">{t(docUi.empty)}</span>}
          </p>
        )}

        {refused.length > 0 && (
          <div className="rounded-lg border-2 border-destructive/40 p-3 text-sm">
            <p className="font-semibold text-destructive">{t(docUi.refused)}</p>
            <ul className="mt-1 space-y-1">
              {refused.map((r) => (
                <li key={`${r.name}-${r.reason}`}>{r.name} — {t(docUi.reasons[r.reason as keyof typeof docUi.reasons] ?? docUi.reasons.unsupported)} · {t(docUi.retry)}</li>
              ))}
            </ul>
          </div>
        )}

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(docUi.search)}
          aria-label={t(docUi.search)}
          className="min-h-12 w-full rounded-xl border-2 border-primary/30 bg-card px-3"
        />

        {shown.length === 0 ? (
          <p className="rounded-lg bg-secondary p-3 text-sm">{papers.length ? t(docUi.none) : t(docUi.empty)}</p>
        ) : (
          <ul className="space-y-2">
            {shown.map((p) => (
              <li key={p.id} className="rounded-xl border-2 border-primary/20 bg-card p-3">
                <p className="break-words font-semibold">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {sizeText(p.size)} · {new Date(p.added).toLocaleDateString()}
                  {isBlockedFile(p) ? ` · ${t(docUi.refused)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </SiteShell>
  );
}
