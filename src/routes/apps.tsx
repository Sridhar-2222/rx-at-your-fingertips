import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { ForwardApp } from "@/components/vertical-app";
import { useLang } from "@/lib/i18n";
import { VERTICALS, verticalBlurb, verticalName, verticalUi as u } from "@/lib/verticals";

// All separate apps on one page, each with Forward (owner, 8 Nov 2026: "forward each vertical for separate operation").
export const Route = createFileRoute("/apps")({
  head: () => ({ meta: [{ title: "Separate apps — Rx Fingertip" }] }),
  component: AppsPage,
});

function AppsPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.appsTitle)}</h1>
        <p>{t(u.appsIntro)}</p>
        <Link to="/feature-checks" className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 font-bold text-primary-foreground">{t({ en: "Test each small feature", te: "ఒక్కో చిన్న పని తనిఖీ చేయండి" })}</Link>
        {VERTICALS.map((v) => (
          <section key={v} className="space-y-3 rounded-xl border-2 bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-primary">{t(verticalName[v])}</h2>
                <p className="text-sm">{t(verticalBlurb[v])}</p>
                <p className="mt-1 break-all font-mono text-sm">rx-fingertip.lovable.app/{v}</p>
              </div>
              <Link
                to={`/${v}`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-lg border-2 border-primary px-3 font-semibold text-primary"
              >
                {t(u.open)}
              </Link>
            </div>
            <ForwardApp v={v} />
          </section>
        ))}
      </div>
    </SiteShell>
  );
}
