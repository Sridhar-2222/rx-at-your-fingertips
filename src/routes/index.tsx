import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Pill, Stethoscope, Truck, User } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { ROLE_IDS, roles, ui, type RoleId } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { demoUi } from "@/lib/demo-content";
import { WebSearch } from "@/components/web-search";
import { invitedRole, parseInvitation } from "@/lib/pilot-sharing";
import { authUi } from "@/lib/auth-content";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => parseInvitation(search),
  head: () => ({
    meta: [
      { title: "Rx Fingertip — medicines for chemists, distributors & patients" },
      { name: "description", content: "Rx Fingertip: a mobile-first app for Indian chemists, distributors, patients, hospitals and doctors. Telugu and English." },
      { property: "og:title", content: "Rx Fingertip" },
      { property: "og:description", content: "Medicines, stock and care — at your fingertips. Early preview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

export const roleIcons: Record<RoleId, typeof Pill> = {
  chemist: Pill,
  distributor: Truck,
  patient: User,
  hospital: Building2,
  doctor: Stethoscope,
};

function Index() {
  const { t } = useLang();
  const invitation = Route.useSearch();
  return (
    <SiteShell>
      {invitation.role && <section className="border-b bg-secondary">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="font-semibold">{t(invitedRole[invitation.role])}</p>
          <Link to="/auth" search={invitation} className="inline-flex min-h-12 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground">{t(authUi.codeEnter)} →</Link>
        </div>
      </section>}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-5xl px-4 pb-12 pt-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-accent">Rx Fingertip</p>
          <h1 className="mt-2 text-balance text-3xl font-bold leading-tight sm:text-5xl">{t(ui.tagline)}</h1>
          <p className="mt-4 max-w-xl text-base opacity-90 sm:text-lg">{t(ui.heroBody)}</p>
          <WebSearch />
          <a
            href="#roles"
            className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-base font-bold text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            {t(ui.cta)} <ArrowRight className="h-5 w-5" aria-hidden />
          </a>
          <Link
            to="/demo"
            className="ml-2 mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-accent px-5 text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {t(demoUi.enter)}
          </Link>
        </div>
      </section>

      <section id="roles" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-10">
        <h2 className="text-2xl font-bold text-primary">{t(ui.chooseRole)}</h2>
        <p className="mt-1 text-muted-foreground">{t(ui.chooseRoleBody)}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROLE_IDS.map((id) => {
            const Icon = roleIcons[id];
            return (
              <li key={id}>
                <Link
                  to="/roles/$role"
                  params={{ role: id }}
                  className="flex h-full min-h-24 gap-4 rounded-2xl border-2 bg-card p-4 shadow-card transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-accent">
                    <Icon className="h-6 w-6" aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block text-lg font-bold">{t(roles[id].name)}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{t(roles[id].summary)}</span>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      {t(ui.viewFeatures)} <ArrowRight className="h-4 w-4" aria-hidden />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 rounded-xl border-l-4 border-accent bg-muted p-4 text-sm">{t(ui.stageNote)}</p>
      </section>

      <section className="bg-secondary">
        <div className="mx-auto max-w-5xl px-4 py-10">
          <h2 className="text-2xl font-bold text-primary">{t(ui.whyTitle)}</h2>
          <ul className="mt-4 space-y-3">
            {[ui.why1, ui.why2, ui.why3].map((s) => (
              <li key={s.en} className="flex gap-3">
                <span aria-hidden className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
                <span>{t(s)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </SiteShell>
  );
}
