import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { homeUi, tasksFor } from "@/lib/role-home";
import { ChemistMenus } from "@/components/chemist-menus";
import { featuresFor, isFeatureRole } from "@/lib/features";

/** Big, thumb-sized task tiles for one workspace kind (or "patient"). Renders nothing for unknown kinds. */
export function RoleTasks({
  kind,
  heading = true,
}: {
  kind: string | null | undefined;
  heading?: boolean;
}) {
  const { t } = useLang();
  const tasks = tasksFor(kind);
  if (tasks.length === 0) return null;
  if (kind === "chemist") return <ChemistMenus />;
  if (!isFeatureRole(kind)) return null;
  const pages = featuresFor(kind);
  return (
    <nav aria-label={t(homeUi.whatToDo)} className="space-y-2">
      {heading && <h3 className="text-lg font-bold">{t(homeUi.whatToDo)}</h3>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {pages.map((x) => (
          <li key={x.id}>
            <Link
              to="/feature/$role/$id"
              params={{ role: x.role, id: x.id }}
              className="flex min-h-16 items-center gap-3 rounded-xl border-2 border-primary/30 bg-background p-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold leading-snug text-primary">
                  {t(x.title)}
                </span>
                <span className="block text-sm leading-snug text-muted-foreground">
                  {x.hint ? t(x.hint) : null}
                </span>
              </span>
              <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
