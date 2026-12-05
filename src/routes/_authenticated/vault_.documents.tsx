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
import { addPapers, getPaper, isBlockedFile, listPapers, safeOpenType, shelfFor, sizeText, type PaperInfo } from "@/lib/phone-papers";
import { PaperViewer, viewableInline } from "@/components/paper-viewer";
import { checkBatch, contentKey, docUi, fileKey, MAX_BATCH, manualDoc, verifiedTotals, type VaultDoc } from "@/lib/vault/doc-workflow";

export const Route = createFileRoute("/_authenticated/vault_/documents")({
  head: () => ({ meta: [{ title: "My documents — Bharose AI Store" }, { name: "robots", content: "noindex" }] }),
  component: DocumentsPage,
});

const SHELF_SCOPE = "vault-documents";
const docsKey = (userId: string) => `rxf-vault-docs:${userId}`;

function readDocs(userId: string): VaultDoc[] {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(docsKey(userId));
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? (list as VaultDoc[]) : [];
  } catch {
    return [];
  }
}

function writeDocs(userId: string, docs: VaultDoc[]) {
  try {
    window.localStorage.setItem(docsKey(userId), JSON.stringify(docs.slice(0, 2000)));
  } catch {
    /* storage full or blocked: the entries stay in memory for this visit */
  }
}

/** "1,234.50" or "₹ 99" → paise; anything else → null. */
function rupeesToPaise(text: string): number | null {
  const clean = text.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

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
  const [docs, setDocs] = useState<VaultDoc[]>([]);
  const [amountFor, setAmountFor] = useState<string | null>(null);
  const [amountText, setAmountText] = useState("");
  const [amountErr, setAmountErr] = useState(false);
  const [view, setView] = useState<string | null>(null);
  const [openFailed, setOpenFailed] = useState<string | null>(null);

  // Open a saved document again (owner, 5 Dec 2026: "reopen it after restarting the app"). Photos show right here;
  // a PDF or text opens as a re-typed copy in a new tab; any other type is never opened inside this site.
  async function openPaper(p: PaperInfo) {
    setOpenFailed(null);
    if (viewableInline(p)) { setView(view === p.id ? null : p.id); return; }
    const f = await getPaper(p.id).catch(() => undefined);
    const type = f ? safeOpenType(f) : null;
    if (!f || !type) { setOpenFailed(p.id); return; }
    const url = URL.createObjectURL(new Blob([f.blob], { type }));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  useEffect(() => {
    setDocs(readDocs(userId));
  }, [userId]);

  const totals = useMemo(() => verifiedTotals(docs), [docs]);
  const docByPaper = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);

  function saveAmount(paper: PaperInfo) {
    const paise = rupeesToPaise(amountText);
    if (paise === null || paise <= 0) {
      setAmountErr(true);
      return;
    }
    const next = [
      ...docs.filter((d) => d.id !== paper.id),
      manualDoc({ id: paper.id, key: paper.id, name: paper.name, savedAt: paper.added, amountPaise: paise, category: paper.category ?? "bills" }),
    ];
    setDocs(next);
    writeDocs(userId, next);
    setAmountFor(null);
    setAmountText("");
    setAmountErr(false);
  }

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
                {!isBlockedFile(p) && (
                  <button type="button" onClick={() => void openPaper(p)} aria-expanded={viewableInline(p) ? view === p.id : undefined}
                    className="mt-2 mr-2 min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
                    {view === p.id ? t({ en: "Close", te: "మూసివేయండి" }) : t({ en: "View", te: "చూడండి" })}
                  </button>
                )}
                {view === p.id && <div className="mt-2"><PaperViewer id={p.id} name={p.name} /></div>}
                {openFailed === p.id && <p className="mt-1 text-sm text-destructive">{t({ en: "This phone could not open it here. Open it from the phone's Files.", te: "ఈ ఫోన్ ఇక్కడ తెరవలేకపోయింది. ఫోన్ ఫైల్స్‌లో తెరవండి." })}</p>}
                {docByPaper.has(p.id) ? (
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {t(docUi.verified)}: ₹{(Number(docByPaper.get(p.id)?.corrected.amountPaise ?? docByPaper.get(p.id)?.extracted.amountPaise?.value ?? 0) / 100).toFixed(2)}
                  </p>
                ) : amountFor === p.id ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input
                      value={amountText}
                      onChange={(e) => {
                        setAmountText(e.target.value);
                        setAmountErr(false);
                      }}
                      inputMode="decimal"
                      placeholder="₹"
                      aria-label="amount"
                      className={`min-h-11 w-32 rounded-lg border-2 px-2 ${amountErr ? "border-destructive" : "border-primary/30"}`}
                    />
                    <button type="button" onClick={() => saveAmount(p)} className="min-h-11 rounded-lg bg-primary px-3 font-semibold text-primary-foreground">
                      {t(docUi.verified)}
                    </button>
                    <button type="button" onClick={() => { setAmountFor(null); setAmountErr(false); }} className="min-h-11 rounded-lg border-2 border-primary/30 px-3">
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAmountFor(p.id);
                      setAmountText("");
                      setAmountErr(false);
                    }}
                    className="mt-2 min-h-11 rounded-lg border-2 border-primary/40 px-3 text-sm font-semibold text-primary"
                  >
                    + {t({ en: "Amount on this bill", te: "ఈ బిల్లు మొత్తం" })}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {totals.counted.length > 0 && (
          <div className="rounded-xl border-2 border-primary/40 bg-primary/5 p-3">
            <p className="text-sm font-semibold">{t(docUi.verifiedTotal)}</p>
            <p className="text-2xl font-bold text-primary">₹{(totals.totalPaise / 100).toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">
              {t({ en: "Documents counted", te: "లెక్కించిన పత్రాలు" })}: {totals.counted.length}
              {totals.skippedDuplicate.length > 0 ? ` · ${t(docUi.duplicate)}: ${totals.skippedDuplicate.length}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">{t(docUi.notCounted)}</p>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
