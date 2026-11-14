import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { sliceGroups } from "@/lib/job-slices";
import { VERTICALS, verticalKind, verticalPath } from "@/lib/verticals";

export const Route = createFileRoute("/jobs/$group")({
  head: () => ({ meta: [{ title: "Choose a job — Rx Fingertip" }] }),
  component: JobsPage,
});

// This public page contains menu labels only. Each work screen retains its own access gate.
function JobsPage() {
  const { group: id } = Route.useParams();
  const { t } = useLang();
  const match = VERTICALS.flatMap((v) =>
    sliceGroups(verticalKind[v] ?? "patient").map((group) => ({ v, group })),
  ).find(({ group }) => group.id === id);
  const home = match ? verticalPath(match.v) : "/apps";
  const ready = match?.group.jobs.filter((job) => job.to) ?? [];
  const planned = match?.group.jobs.filter((job) => !job.to) ?? [];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <Link to={home} className="inline-flex min-h-11 items-center font-semibold text-primary underline">
          {t({ en: "Back to menu", te: "మెనూకి తిరిగి వెళ్ళండి" })}
        </Link>
        <h1 className="text-3xl font-bold text-primary">
          {match ? t(match.group.title) : t({ en: "Page not found", te: "పేజీ కనిపించలేదు" })}
        </h1>
        <ul className="grid grid-cols-1 gap-3">
          {ready.map((job) => (
            <li key={job.id}>
              <Link to={job.to!} search={job.search}
                className="flex min-h-16 items-center rounded-xl border-2 border-primary/20 bg-card px-4 py-3 text-lg font-semibold text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {t(job.title)}
              </Link>
            </li>
          ))}
        </ul>
        {planned.length > 0 && <details className="rounded-xl border p-3 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">
            {t({ en: "Planned jobs", te: "తరువాత సిద్ధం చేసే పనులు" })} ({planned.length})
          </summary>
          <ul className="space-y-2">{planned.map((job) => <li key={job.id}>
            {t(job.title)} · {t({ en: "Not built yet", te: "ఇంకా సిద్ధం కాలేదు" })}
          </li>)}</ul>
        </details>}
      </div>
    </SiteShell>
  );
}
