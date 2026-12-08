// Ask my Vault: question -> matching saved items (phone-side word match) -> free Gemma answer with sources,
// only after the person switched consent on (remembered per account on this phone). AI off or failing = the
// matching items are still shown, so there is never a dead end. Rules: src/lib/vault/ask.ts.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { listSaved } from "@/lib/vault-save";
import { listPapers, shelfFor } from "@/lib/phone-papers";
import { postGemma } from "@/lib/gemma-content";
import { askUi as u, pickContext, ASK_MAX_QUESTION, type AskItem } from "@/lib/vault/ask";

export const Route = createFileRoute("/_authenticated/vault_/ask")({
  head: () => ({ meta: [{ title: "Ask my Bharose Store — Bharose Store" }, { name: "robots", content: "noindex" }] }),
  component: AskPage,
});

type Hit = AskItem & { title: string; url: string | null; where: "saved" | "phone" };
const consentKey = (uid: string) => `rxf-vault-ask-consent:${uid}`;

function AskPage() {
  const { t, lang } = useLang();
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const [consent, setConsent] = useState(false);
  const [all, setAll] = useState<Hit[] | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ hits: Hit[]; answer?: string; sources?: string[]; note?: string } | null>(null);

  useEffect(() => {
    if (!uid) return;
    try { setConsent(localStorage.getItem(consentKey(uid)) === "yes"); } catch { /* storage blocked: stays off */ }
    void (async () => {
      const out: Hit[] = [];
      try {
        for (const s of await listSaved()) {
          const title = s.title || s.url || s.note || s.category;
          out.push({ id: `s:${s.id}`, title, url: s.url, where: "saved", text: [s.title, s.note, s.category, s.url, s.created_at.slice(0, 10)].filter(Boolean).join(" · ") });
        }
      } catch { /* offline: phone files still searchable */ }
      for (const scope of ["vault-documents", "vault"]) {
        try {
          for (const f of await listPapers(shelfFor(uid, scope))) {
            out.push({ id: `p:${f.id}`, title: f.name, url: null, where: "phone", text: [f.name, f.note, f.category, new Date(f.added).toISOString().slice(0, 10)].filter(Boolean).join(" · ") });
          }
        } catch { /* no files on this phone */ }
      }
      setAll(out);
    })();
  }, [uid]);

  function toggleConsent(on: boolean) {
    setConsent(on);
    try { localStorage.setItem(consentKey(uid), on ? "yes" : "no"); } catch { /* remembered for this visit only */ }
  }

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const question = q.trim();
    if (!question || !all) return;
    const ctx = pickContext(question, all);
    const hits = ctx.map((c) => all.find((a) => a.id === c.id)!);
    if (!hits.length) { setRes({ hits, note: t(u.noMatch) }); return; }
    if (!consent) { setRes({ hits, note: t(u.consentOff) }); return; }
    setBusy(true);
    const r = await postGemma<{ answer: string; sources: string[] }>("/api/vault-ask", { consent: true, question, items: ctx, lang });
    setBusy(false);
    if (!r.ok) { setRes({ hits, note: t(u.aiFailed) }); return; }
    setRes({ hits, answer: r.data.answer || t(u.notFound), sources: r.data.sources });
  }

  const byId = new Map((all ?? []).map((a) => [a.id, a]));
  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <Link to="/vault/home" className="min-h-11 font-semibold text-primary underline">← {t({ en: "My Bharose Store", te: "నా భరోసే స్టోర్" })}</Link>
          <BackHome />
        </div>
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <label className="flex items-start gap-3 rounded-2xl border-2 border-primary/30 bg-card p-3">
          <input type="checkbox" className="mt-1 h-6 w-6" checked={consent} onChange={(e) => toggleConsent(e.target.checked)} />
          <span className="font-semibold">{t(u.consent)}</span>
        </label>
        <form onSubmit={ask} className="space-y-3">
          <input aria-label={t(u.question)} placeholder={t(u.question)} value={q} maxLength={ASK_MAX_QUESTION} onChange={(e) => setQ(e.target.value)}
            className="min-h-14 w-full rounded-2xl border-2 border-input bg-background px-4 text-lg" />
          <button disabled={busy || !all || !q.trim()} className="min-h-14 w-full rounded-2xl bg-primary text-xl font-bold text-primary-foreground disabled:opacity-60">
            {busy ? t(u.thinking) : t(u.ask)}
          </button>
        </form>
        {res && (
          <section aria-live="polite" className="space-y-3">
            {res.answer && (
              <div className="space-y-2 rounded-2xl bg-primary/10 p-4">
                <p className="text-lg font-semibold">{res.answer}</p>
                {!!res.sources?.length && <p className="text-sm">{t(u.from)}: {res.sources.map((s) => byId.get(s)?.title).filter(Boolean).join(" · ")}</p>}
                <p className="text-xs text-muted-foreground">{t(u.check)}</p>
              </div>
            )}
            {res.note && <p role="status" className="rounded-xl bg-secondary p-3 font-semibold">{res.note}</p>}
            {res.hits.length > 0 && (
              <>
                <h2 className="font-bold">{t(u.matches)}</h2>
                <ul className="space-y-2">
                  {res.hits.map((h) => (
                    <li key={h.id} className="rounded-xl border p-3">
                      {h.url ? <a href={h.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">{h.title}</a>
                        : <Link to={h.where === "phone" ? "/vault/documents" : "/vault/saved"} className="font-semibold text-primary underline">{h.title}</Link>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </main>
    </SiteShell>
  );
}
