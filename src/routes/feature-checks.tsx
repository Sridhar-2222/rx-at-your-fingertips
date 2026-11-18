import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { featureIndex } from "@/lib/feature-index";

const TITLE = "All features — Rx Fingertip";
const DESC = "Every Rx Fingertip feature by role, with its tracker status. Statuses come from code history, not live tests.";
export const Route = createFileRoute("/feature-checks")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://rx-fingertip.lovable.app/feature-checks" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://rx-fingertip.lovable.app/feature-checks" }],
  }),
  component: FeatureChecks,
});

const roles = [
  ["C", "Chemist", "కెమిస్ట్"], ["D", "Distributor", "డిస్ట్రిబ్యూటర్"],
  ["P", "Patient", "పేషెంట్"], ["R", "Doctor", "డాక్టర్"],
  ["H", "Hospital", "ఆసుపత్రి"], ["O", "Owner / Admin", "యజమాని / అడ్మిన్"],
  ["V", "Business vault", "బిజినెస్ వాల్ట్"], ["F", "Foundation", "ప్రాథమిక పనులు"],
] as const;

function FeatureChecks() {
  const { t } = useLang();
  return <SiteShell><div className="mx-auto max-w-3xl space-y-4 px-3 py-5">
    <Link to="/apps" className="inline-flex min-h-12 items-center font-semibold underline">{t({ en: "All departments", te: "అన్ని విభాగాలు" })}</Link>
    <h1 className="text-2xl font-bold text-primary">{t({ en: "All features", te: "అన్ని పనులు" })}</h1>
    <p className="rounded-xl border border-accent bg-accent/20 p-3 text-sm font-semibold">{t({ en: "All statuses come from code history only and are not live-verified.", te: "అన్ని స్థితులు కోడ్ చరిత్ర నుండి మాత్రమే; ప్రత్యక్షంగా తనిఖీ చేయలేదు." })}</p>
    <nav className="flex flex-wrap gap-2">{roles.map(([id, en, te]) => <a key={id} href={"#role-" + id} className="inline-flex min-h-12 items-center rounded-xl border px-3 font-semibold">{t({ en, te })}</a>)}</nav>
    {roles.map(([role, en, te]) => <section key={role} id={"role-" + role} className="scroll-mt-24 space-y-2">
      <h2 className="text-xl font-bold text-primary">{t({ en, te })}</h2>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{featureIndex.filter((f) => f.role === role).map((f) => <li key={f.id} id={f.id} className="scroll-mt-24 space-y-1 rounded-xl border p-3">
        <p className="font-bold"><span className="text-primary">{f.id}</span> · {t(f.title)}</p>
        <p className="text-sm text-muted-foreground">{f.status}</p>
        {f.links.length === 0
          ? <p className="text-sm font-semibold">{t({ en: "Coming soon", te: "త్వరలో" })}</p>
          : <div className="flex flex-wrap gap-2">{f.links.map((l) => <Link key={l.to + JSON.stringify(l.search ?? {})} to={l.to} search={l.search as never} aria-label={f.id + " " + l.label} className="inline-flex min-h-12 items-center rounded-xl bg-primary px-3 font-bold text-primary-foreground">{f.links.length === 1 ? t({ en: "Open", te: "తెరవండి" }) : l.label}</Link>)}</div>}
      </li>)}</ul>
    </section>)}
  </div></SiteShell>;
}
