import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { ROLE_IDS, roles } from "@/lib/content";
import { demoUi } from "@/lib/demo-content";
import { useLang } from "@/lib/i18n";
import { roleIcons } from "./index";

export const Route = createFileRoute("/demo/")({
  head: () => ({
    meta: [
      { title: "Guest demo — Rx Fingertip" },
      { name: "description", content: "Try Rx Fingertip as a chemist, distributor, patient, hospital or doctor with sample data. No sign-in." },
      { property: "og:title", content: "Rx Fingertip guest demo" },
      { property: "og:description", content: "Explore every role with synthetic sample data, no login needed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemoIndex,
});

function DemoIndex() {
  const { t } = useLang();
  return (
    <SiteShell>
      <section className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-primary">{t(demoUi.title)}</h1>
        <p className="mt-2 text-muted-foreground">{t(demoUi.body)}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {ROLE_IDS.map((id) => {
            const Icon = roleIcons[id];
            return (
              <li key={id}>
                <Link
                  to="/demo/$role"
                  params={{ role: id }}
                  className="flex min-h-16 items-center gap-4 rounded-2xl border-2 bg-card p-4 shadow-card hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-accent">
                    <Icon className="h-6 w-6" aria-hidden />
                  </span>
                  <span className="flex-1 text-lg font-bold">{t(roles[id].name)}</span>
                  <ArrowRight className="h-5 w-5 text-primary" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </SiteShell>
  );
}
