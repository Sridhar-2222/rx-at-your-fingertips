import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SiteShell, SoonBadge } from "@/components/site-shell";
import { ROLE_IDS, roles, ui, isRoleId } from "@/lib/content";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/roles/$role")({
  loader: ({ params }) => {
    if (!isRoleId(params.role)) throw notFound();
    return { role: params.role };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Unavailable — Rx Fingertip" }, { name: "robots", content: "noindex" }] };
    const r = roles[loaderData.role];
    const title = `Rx Fingertip for ${r.name.en}s`;
    return {
      meta: [
        { title },
        { name: "description", content: r.summary.en },
        { property: "og:title", content: title },
        { property: "og:description", content: r.summary.en },
      ],
    };
  },
  component: RolePage,
});

function RolePage() {
  const { role } = Route.useLoaderData();
  const { t } = useLang();
  const r = roles[role];
  return (
    <SiteShell>
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-3xl px-4 py-8">
          <Link to="/" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {t(ui.backHome)}
          </Link>
          <h1 className="mt-2 text-3xl font-bold">{t(r.name)}</h1>
          <p className="mt-2 opacity-90">{t(r.summary)}</p>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 py-8">
        <h2 className="text-xl font-bold text-primary">{t(ui.plannedFeatures)}</h2>
        <ul className="mt-4 space-y-3">
          {r.features.map((f) => (
            <li key={f.title.en} className="rounded-2xl border-2 bg-card p-4 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{t(f.title)}</h3>
                <SoonBadge />
              </div>
              <p className="mt-1 text-muted-foreground">{t(f.desc)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 rounded-xl border-l-4 border-accent bg-muted p-4 text-sm">{t(ui.stageNote)}</p>
        <h2 className="mt-8 text-lg font-bold text-primary">{t(ui.otherRoles)}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {ROLE_IDS.filter((id) => id !== role).map((id) => (
            <Link key={id} to="/roles/$role" params={{ role: id }} className="inline-flex min-h-11 items-center rounded-full border-2 border-primary px-4 font-semibold text-primary">
              {t(roles[id].name)}
            </Link>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
