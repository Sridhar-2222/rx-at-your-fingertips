// One screen, one job (owner, 22 Nov 2026). A page with several jobs shows only big job buttons on top and the
// one chosen job below; the choice lives in the address (?job=) so Back works and a link can open one job.
import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";

export type Job<T extends string> = { id: T; label: { en: string; te: string }; badge?: number };

export function JobTabs<T extends string>({ to, jobs, current }: { to: string; jobs: Job<T>[]; current: T }) {
  const { t } = useLang();
  return (
    <nav aria-label="jobs" className={`grid gap-2 ${jobs.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {jobs.map((j) => (
        <Link key={j.id} to={to} search={{ job: j.id } as never} replace aria-current={current === j.id ? "page" : undefined}
          className={`flex min-h-14 items-center justify-center rounded-xl border-2 border-primary px-2 py-2 text-center font-bold ${current === j.id ? "bg-primary text-primary-foreground" : "bg-card text-primary"}`}>
          {t(j.label)}{j.badge ? ` (${j.badge})` : ""}
        </Link>
      ))}
    </nav>
  );
}

/** Reads ?job= safely: only a known job id, else undefined (the page picks its own default). */
export const jobFrom = <T extends string>(ids: readonly T[]) => (s: Record<string, unknown>): { job?: T } => {
  const v = s["job"];
  return typeof v === "string" && (ids as readonly string[]).includes(v) ? { job: v as T } : {};
};

/** Page by page: a big "Next →" at the bottom that opens the following job; nothing after the last one. */
export function JobNext<T extends string>({ to, jobs, current }: { to: string; jobs: Job<T>[]; current: T }) {
  const { t } = useLang();
  const i = jobs.findIndex((j) => j.id === current);
  const next = i >= 0 ? jobs[i + 1] : undefined;
  if (!next) return null;
  return (
    <Link to={to} search={{ job: next.id } as never} onClick={() => window.scrollTo({ top: 0 })}
      className="flex min-h-14 w-full items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">
      {t({ en: "Next", te: "తర్వాత" })}: {t(next.label)} →
    </Link>
  );
}
