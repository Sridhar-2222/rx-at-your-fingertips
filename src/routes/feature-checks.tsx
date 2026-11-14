import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { featureChecks } from "@/lib/feature-checks";

export const Route = createFileRoute("/feature-checks")({
  head: () => ({ meta: [{ title: "Feature checks — Rx Fingertip" }] }),
  component: FeatureChecks,
});
const roles = [
  ["C", "Chemist", "కెమిస్ట్"], ["D", "Distributor", "డిస్ట్రిబ్యూటర్"],
  ["P", "Patient", "పేషెంట్"], ["R", "Doctor", "డాక్టర్"],
  ["H", "Hospital", "ఆసుపత్రి"], ["V", "Business Vault", "బిజినెస్ వాల్ట్"],
  ["O", "Owner / Admin", "యజమాని"], ["F", "Foundation", "ప్రాథమిక పనులు"],
] as const;
function FeatureChecks() {
  const { t } = useLang();
  return <SiteShell><div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
    <Link to="/apps" className="inline-flex min-h-12 items-center font-semibold underline">{t({en:"All departments",te:"అన్ని విభాగాలు"})}</Link>
    <h1 className="text-3xl font-bold text-primary">{t({en:"Check one feature at a time",te:"ఒక్కో పనిని తనిఖీ చేద్దాం"})}</h1>
    <p>{t({en:"81 checks. These links open existing screens; they do not certify that a feature works. Tell us the ID and what happened. Some jobs share a screen. No feature is marked finished until its saved result is verified.",te:"81 తనిఖీలు. లింకులు ఉన్న పేజీలను తెరుస్తాయి; పని పూర్తిగా పనిచేస్తుందని నిర్ధారణ కాదు. పని ID, ఏం జరిగిందో చెప్పండి. కొన్ని పనులు ఒకే పేజీలో ఉంటాయి. సేవ్ ఫలితం సరిచూసే వరకు పూర్తయిందని గుర్తించము."})}</p>
    <nav className="flex flex-wrap gap-2">{roles.map(([id,en,te])=><a key={id} href={"#role-"+id} className="inline-flex min-h-12 items-center rounded-xl border px-3 font-semibold">{t({en,te})}</a>)}</nav>
    {roles.map(([role,en,te])=><section key={role} id={"role-"+role} className="scroll-mt-24 space-y-3">
      <h2 className="text-2xl font-bold text-primary">{t({en,te})}</h2>
      <ul className="space-y-3">{featureChecks.filter(f=>f.role===role).map(f=><li key={f.id} id={f.id} className="scroll-mt-24 space-y-2 rounded-xl border p-4">
        <h3 className="text-lg font-bold">{f.id} · {f.title}</h3>
        <p className="text-sm font-semibold">{t(f.status==="not-built"?{en:"Not built",te:"ఇంకా నిర్మించలేదు"}:f.status==="blocked"?{en:"Setup or implementation needed",te:"సెటప్ లేదా నిర్మాణం అవసరం"}:{en:"Needs end-to-end verification",te:"పూర్తి పని తనిఖీ అవసరం"})}</p>
        <p className="text-sm text-muted-foreground">{f.note}</p>
        <div className="flex flex-wrap gap-2">{f.links.map(link=><a key={link.href} href={link.href} aria-label={f.id + " " + link.label} className="inline-flex min-h-12 items-center rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">{f.links.length===1?t({en:"Open feature",te:"పని తెరవండి"}):link.label}</a>)}</div>
      </li>)}</ul>
    </section>)}
  </div></SiteShell>;
}
