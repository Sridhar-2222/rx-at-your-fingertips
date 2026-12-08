import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { featureIndex } from "@/lib/feature-index";
import { ReviewBoard } from "@/components/finish-verify-board";

const TITLE = "Finish and verify — Rx Fingertip";
const DESC = "Weekly mobile-first acceptance review for Rx Fingertip. Code and test notes are separate from real-phone verification.";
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
  ["V", "Business Bharose Store", "బిజినెస్ భరోసే స్టోర్"], ["F", "Foundation", "ప్రాథమిక పనులు"],
] as const;

function FeatureChecks() {
  const { t } = useLang();
  return <SiteShell><div className="mx-auto max-w-3xl space-y-4 px-3 py-5">
    <Link to="/apps" className="inline-flex min-h-12 items-center font-semibold underline">{t({ en: "All departments", te: "అన్ని విభాగాలు" })}</Link>
    <h1 className="text-2xl font-bold text-primary">{t({ en: "Finish and verify", te: "పూర్తి చేసి ధృవీకరించండి" })}</h1>
    <p className="rounded-xl border border-accent bg-accent/20 p-3 text-sm font-semibold">{t({ en: "Review statuses below use only the six acceptance stages. A route or code change does not count as live phone verification.", te: "క్రింది సమీక్షలో ఆరు అంగీకార స్థితులే వాడతాం. రూట్ లేదా కోడ్ మార్పు ఫోన్‌లో ప్రత్యక్ష ధృవీకరణ కాదు." })}</p>
    <ReviewBoard />
    <details className="rounded-xl border p-3">
      <summary className="min-h-12 cursor-pointer font-bold">Browse all existing feature routes and code notes / ఉన్న ఫీచర్ రూట్లు, కోడ్ గమనికలు</summary>
      <nav className="mt-3 flex flex-wrap gap-2">{roles.map(([id, en, te]) => <a key={id} href={"#role-" + id} className="inline-flex min-h-12 items-center rounded-xl border px-3 font-semibold">{t({ en, te })}</a>)}</nav>
    {roles.map(([role, en, te]) => <section key={role} id={"role-" + role} className="scroll-mt-24 space-y-2">
      <h2 className="text-xl font-bold text-primary">{t({ en, te })}</h2>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{featureIndex.filter((f) => f.role === role).map((f) => <li key={f.id} id={f.id} className="scroll-mt-24 space-y-1 rounded-xl border p-3">
        <p className="font-bold"><span className="text-primary">{f.id}</span> · {t(f.title)}</p>
        <p className="text-sm text-muted-foreground"><b>Code history note / కోడ్ చరిత్ర గమనిక:</b> {f.status}</p>
        {f.links.length === 0
          ? <p className="text-sm font-semibold">{t({ en: "No existing route recorded; treat as unbuilt until inspected.", te: "రూట్ నమోదు కాలేదు; తనిఖీ చేసే వరకు నిర్మించనిదిగా పరిగణించండి." })}</p>
          : <div className="flex flex-wrap gap-2">{f.links.map((l) => <Link key={l.to + JSON.stringify(l.search ?? {})} to={l.to} search={l.search as never} aria-label={f.id + " " + l.label} className="inline-flex min-h-12 items-center rounded-xl bg-primary px-3 font-bold text-primary-foreground">{f.links.length === 1 ? t({ en: "Open", te: "తెరవండి" }) : l.label}</Link>)}</div>}
      </li>)}</ul>
    </section>)}
      </details>
  </div></SiteShell>;
}
