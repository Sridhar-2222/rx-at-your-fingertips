// Generic Vault home (assignment 13 Nov 2026): one sign-in, two modes — My Personal Vault and My Business Vault —
// and twelve benefit buttons. Each working button opens an existing screen; planned buttons stay visible but
// closed and say "Coming soon", so nothing is claimed that does not work.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { buttonsFor, homeUi, isReady, VAULT_MODES, type VaultMode } from "@/lib/vault/generic-home";

export const Route = createFileRoute("/_authenticated/vault_/home")({
  head: () => ({ meta: [{ title: "My Bharose Store — Bharose Store" }, { name: "robots", content: "noindex" }] }),
  component: VaultHomePage,
});

function VaultHomePage() {
  const { t } = useLang();
  const [mode, setMode] = useState<VaultMode>("personal");
  const buttons = buttonsFor(mode);
  return (
    <SiteShell brand={VAULT_BRAND}>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <Link to="/vault/customer" className="flex min-h-16 items-center gap-3 rounded-2xl border-2 border-primary bg-primary/10 px-4 text-lg font-bold text-primary">
          <span aria-hidden>🤝</span>{t({ en: "Bharose Customer", te: "భరోసే కస్టమర్" })}
        </Link>
        <h1 className="text-3xl font-bold text-primary">{t(homeUi.title)}</h1>
        <p className="text-sm text-muted-foreground">{t(homeUi.intro)}</p>

        <div>
          <p className="mb-2 font-semibold">{t(homeUi.mode)}</p>
          <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={t(homeUi.mode)}>
            {VAULT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`min-h-20 rounded-2xl border-2 p-3 text-left ${mode === m.id ? "border-primary bg-primary/10" : "border-primary/30 bg-card"}`}
              >
                <span className="block text-lg font-bold text-primary">{t(m.label)}</span>
                <span className="block text-sm text-muted-foreground">{t(m.note)}</span>
              </button>
            ))}
          </div>
        </div>

        <ul className="space-y-3">
          {buttons.map((b) => {
            const inner = (
              <>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 font-bold text-primary">{b.n}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold text-primary">{t(b.label)}</span>
                  <span className="block text-sm text-muted-foreground">{t(b.hint)}</span>
                </span>
              </>
            );
            return (
              <li key={b.id}>
                {isReady(b) ? (
                  <Link to={b.to} className="flex min-h-20 items-center gap-3 rounded-2xl border-2 border-primary/30 bg-card p-3 hover:border-primary">
                    {inner}
                    <ChevronRight aria-hidden className="h-6 w-6 shrink-0 text-primary" />
                  </Link>
                ) : (
                  <div aria-disabled="true" className="flex min-h-20 items-center gap-3 rounded-2xl border-2 border-dashed border-muted-foreground/40 p-3 opacity-80">
                    {inner}
                    <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{t(homeUi.coming)}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-muted-foreground">{t(homeUi.plannedNote)}</p>
      </div>
    </SiteShell>
  );
}
