import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ui } from "@/lib/content";
import { stockUi } from "@/lib/stock-content";
import { dashUi } from "@/lib/dashboard-content";
import { useLang } from "@/lib/i18n";

export function SiteShell({ children }: { children: ReactNode }) {
  const { t, toggle, lang } = useLang();
  return (
    <div lang={lang} className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex min-h-11 items-center gap-2 font-display text-xl font-bold">
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground">Rx</span>
            Rx Fingertip
          </Link>
          <div className="flex items-center gap-2">
            <AccountButton />
            <button
              type="button"
              onClick={toggle}
              aria-label={t(ui.langAria)}
              className="min-h-11 rounded-full border-2 border-accent px-4 text-sm font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t(ui.langLabel)}
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <nav className="flex flex-wrap gap-2">
            {([
              ["/dashboards", dashUi.navDash],
              ["/stock", stockUi.navStock],
              ["/about", ui.navAbout],
              ["/contact", ui.navContact],
              ["/privacy", ui.navPrivacy],
              ["/terms", ui.navTerms],
            ] as const).map(([to, label]) => (
              <Link key={to} to={to} className="inline-flex min-h-11 items-center rounded-md px-3 underline-offset-4 hover:underline">
                {t(label)}
              </Link>
            ))}
          </nav>
          <p className="mt-3 px-3 text-sm opacity-80">{t(ui.footer)}</p>
        </div>
      </footer>
    </div>
  );
}

export function SoonBadge() {
  const { t } = useLang();
  return (
    <span className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
      {t(ui.comingSoon)}
    </span>
  );
}

export function DocPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SiteShell>
      <article className="mx-auto max-w-2xl space-y-4 px-4 py-8 leading-relaxed">
        <h1 className="text-3xl font-bold text-primary">{title}</h1>
        {children}
      </article>
    </SiteShell>
  );
}
