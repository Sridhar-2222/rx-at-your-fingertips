import { useLocation } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { productPhotoService as service } from "@/lib/service-register";

/** Pilot first. Do not extend coverage until its live acceptance is recorded. */
export function ServiceRegister() {
  const path = useLocation({ select: location => location.pathname });
  const { t } = useLang();
  if (path !== service.route) return null;
  return <aside className="mx-auto w-full max-w-3xl px-4 pb-6 print:hidden" aria-label="Service status, capabilities and improvement register">
    <details className="rounded-xl border-2 border-accent bg-card p-4">
      <summary className="min-h-12 cursor-pointer font-bold text-primary">{t({ en: "SERVICE STATUS, CAPABILITIES AND IMPROVEMENT REGISTER", te: "సేవ స్థితి, సామర్థ్యాలు మరియు మెరుగుదల రిజిస్టర్" })}</summary>
      <div className="space-y-5 pt-4">
        <h2 className="text-xl font-bold">{t(service.department)} · {t(service.name)}</h2>
        <p>{t(service.purpose)}</p><p className="font-semibold">{service.status}</p><p className="text-sm">{t(service.evidence)}</p>
        <section><h3 className="font-bold">Existing operational functions</h3><ul className="space-y-3 pt-2">{service.functions.map(([name, description]) => <li key={name}><strong>{name}</strong><p>{description}</p><p className="text-sm text-muted-foreground">Source inspected; live workflow test pending.</p></li>)}</ul></section>
        <section><h3 className="font-bold">Dependencies</h3><ul className="list-disc pl-5">{service.dependencies.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section><h3 className="font-bold">Pending work and responsibilities</h3>{service.pending.map(item => <details key={item.task} className="border-b py-2"><summary className="min-h-12 cursor-pointer font-semibold">{item.task}</summary><dl className="space-y-2 pb-3 text-sm">{Object.entries({ "Why pending": item.reason, "Type": item.category, "AI coding agent": item.ai, "Owner": item.owner, "External service": item.external, "Current limitation": item.limitation }).map(([label, value]) => <div key={label}><dt className="font-semibold">{label}</dt><dd>{value}</dd></div>)}</dl></details>)}</section>
        <p className="text-sm">{t({ en: "Use Owner’s observations below to report a problem or request a change. Signed-in notes are private and appear in the improvement register.", te: "సమస్య లేదా మార్పు కోసం కింద యజమాని పరిశీలనలు వాడండి. సైన్ ఇన్ చేసిన నోట్లు ప్రైవేట్‌గా మెరుగుదల రిజిస్టర్‌లో కనిపిస్తాయి." })}</p>
      </div>
    </details>
  </aside>;
}
