import { RoleFeatureTools } from '@/components/role-feature-tools';
import { ChemistMorningCoach } from "@/components/chemist-morning-coach";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Lock } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { isRoleId, ROLE_IDS, roles } from "@/lib/content";
import { demoFor, demoTasks, demoUi } from "@/lib/demo-content";
import { useLang } from "@/lib/i18n";
import { safeNext } from "@/lib/auth-content";

export const Route = createFileRoute("/demo/$role")({
  validateSearch: (search: Record<string, unknown>) => ({ coach: search.coach === true || search.coach === "true" }),
  beforeLoad: ({ params }) => {
    if (!isRoleId(params.role)) throw notFound();
  },
  head: ({ params }) => ({
    meta: [
      { title: `Guest demo: ${params.role} — Rx Fingertip` },
      { name: "description", content: `Sample ${params.role} dashboard in Rx Fingertip with synthetic data. No sign-in needed.` },
      { property: "og:title", content: `Rx Fingertip ${params.role} demo` },
      { property: "og:description", content: "Synthetic sample dashboard — nothing is saved." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemoRole,
});

function DemoRole() {
  const { role } = Route.useParams();
  const { coach } = Route.useSearch();
  const { t } = useLang();
  if (!isRoleId(role)) return null;
  const d = demoFor(role);
  if (coach && role === "chemist") {
    return (
      <SiteShell>
        <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
          <Link to="/demo/$role" params={{ role: "chemist" }} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {t(demoUi.back)}
          </Link>
          <ChemistMorningCoach />
        </main>
      </SiteShell>
    );
  }
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-6">
        <Link to="/demo" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {t(demoUi.back)}
        </Link>
        <p role="status" className="mt-2 rounded-xl border-2 border-accent bg-accent/20 p-3 text-sm font-semibold">
          {t(demoUi.banner)}
        </p>
        <h1 className="mt-4 text-2xl font-bold text-primary">{t(roles[role].name)}</h1>

        <RoleFeatureTools role={role} />
        {role === "chemist" && (
          <Link
            to="/demo/$role"
            params={{ role: "chemist" }}
            search={{ coach: true }}
            className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 text-center text-lg font-bold text-primary-foreground"
          >
            {t({ en: "Open morning coach — no sign-in", te: "ఉదయపు కోచ్ తెరవండి — సైన్ ఇన్ అవసరం లేదు" })}
          </Link>
        )}

        <ul className="mt-4 grid grid-cols-3 gap-2">
          {d.stats.map((s) => (
            <li key={s.label.en} className="rounded-xl border bg-card p-3">
              <span className="block text-xl font-bold">{s.value}</span>
              <span className="block text-xs text-muted-foreground">{t(s.label)}</span>
            </li>
          ))}
        </ul>

        <h2 className="mt-6 text-lg font-bold">{t(demoUi.sample)}</h2>
        <ul className="mt-2 space-y-2">
          {d.rows.map((r) => (
            <li key={r.title.en} className="rounded-xl border bg-card p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-muted px-1.5 text-xs font-bold">{t(demoUi.demoTag)}</span>
                <span className="font-semibold">{t(r.title)}</span>
                {r.badge && <span className="rounded-full bg-secondary px-2 text-xs">{t(r.badge)}</span>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t(r.detail)}</p>
            </li>
          ))}
        </ul>

        <h2 className="mt-6 text-lg font-bold">{t(demoUi.tasks)}</h2>
        <p className="text-sm text-muted-foreground">{t(demoUi.tasksNote)}</p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {demoTasks(role).map((task) => (
            <li key={task.to}>
              <Link
                {...(safeNext(task.to) ? { to: "/auth", search: { next: task.to } as never } : { to: task.to })}
                className="flex min-h-14 items-center gap-3 rounded-xl border-2 bg-card p-3 hover:border-primary"
              >
                <Lock className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                <span className="flex-1">
                  <span className="block font-semibold">{t(task.title)}</span>
                  <span className="block text-xs text-muted-foreground">{t(demoUi.signInToSave)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-6 text-lg font-bold">{t(demoUi.otherRoles)}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {ROLE_IDS.filter((r) => r !== role).map((r) => (
            <Link key={r} to="/demo/$role" params={{ role: r }} className="min-h-11 rounded-full border px-4 py-2 text-sm font-semibold">
              {t(roles[r].name)}
            </Link>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
