// Page flip (owner, 22 Nov 2026): "once a button is clicked, the page flips and only that one opens — nothing more,
// nothing else; back to the menu if the next feature is not required".
// No ?job= → the menu: one big button per job, nothing else. With ?job= → only "← Back" and that job's title;
// the page shows that job alone. The choice lives in the address, so the phone's Back button works too.
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useLang } from "@/lib/i18n";

export type Job<T extends string> = { id: T; label: { en: string; te: string }; badge?: number };

export function JobTabs<T extends string>({ to, jobs, current, title }: { to: string; jobs: Job<T>[]; current: T | undefined; title?: { en: string; te: string } }) {
  const { t } = useLang();
  const open = jobs.find((j) => j.id === current);
  if (open) {
    return (
      <div className="space-y-3">
        <Link to={to} search={{} as never} className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary px-4 font-bold text-primary">
          <ArrowLeft aria-hidden className="h-5 w-5" /> {t({ en: "Back", te: "వెనక్కి" })}
        </Link>
        <h1 className="text-3xl font-bold text-primary">{t(open.label)}</h1>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {title && <h1 className="text-3xl font-bold text-primary">{t(title)}</h1>}
      <nav aria-label="jobs" className="grid gap-3">
        {jobs.map((j) => (
          <Link key={j.id} to={to} search={{ job: j.id } as never}
            className="flex min-h-16 items-center justify-between rounded-2xl border-2 border-primary bg-card px-5 text-xl font-bold text-primary">
            <span>{t(j.label)}{j.badge ? ` (${j.badge})` : ""}</span><span aria-hidden>→</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Owner, 22 Nov 2026: each opened page has "← Back" on top and "Next →" at the bottom (the next job alone). */
export function JobNext<T extends string>({ to, jobs, current }: { to: string; jobs: Job<T>[]; current: T | undefined }) {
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

/** Reads ?job= safely: only a known job id, else undefined (= show the menu). */
export const jobFrom = <T extends string>(ids: readonly T[]) => (s: Record<string, unknown>): { job?: T } => {
  const v = s["job"];
  return typeof v === "string" && (ids as readonly string[]).includes(v) ? { job: v as T } : {};
};
