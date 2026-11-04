import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import { FEATURE_ROLES, featureUi, featuresFor, roleName } from "@/lib/features";

export const Route = createFileRoute("/_authenticated/features")({
  head: () => ({
    meta: [
      { title: "All features — Rx Fingertip" },
      { name: "description", content: "Every feature of every role on its own page, for pilot checks and notes." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FeaturesPage,
});

function FeaturesPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <BackHome />
        <header className="space-y-2">
          <h1 className="text-3xl font-extrabold text-primary">{t(featureUi.allTitle)}</h1>
          <p className="text-muted-foreground">{t(featureUi.allIntro)}</p>
        </header>
        {FEATURE_ROLES.map((role) => {
          const list = featuresFor(role);
          const ready = list.filter((f) => f.to).length;
          return (
            <details key={role} className="group rounded-xl border-2 border-border bg-card p-3" open={role === "chemist"}>
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                <span className="text-xl font-extrabold text-primary">{t(roleName[role])}</span>
                <span className="text-sm font-semibold text-muted-foreground">
                  {ready}/{list.length} {t(featureUi.ready)}
                </span>
              </summary>
              <ul className="mt-2 divide-y divide-border">
                {list.map((f) => (
                  <li key={f.id}>
                    <Link
                      to="/feature/$role/$id"
                      params={{ role: f.role, id: f.id }}
                      className="flex min-h-14 items-center gap-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold leading-snug">{t(f.title)}</span>
                        <span className="block text-sm text-muted-foreground">
                          {f.menuTitle ? `${t(f.menuTitle)} · ` : ""}
                          {t(f.to ? featureUi.working : featureUi.notBuilt)}
                        </span>
                      </span>
                      <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </SiteShell>
  );
}
