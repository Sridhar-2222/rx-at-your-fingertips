import { useLocation } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { pendingHow, pendingItems, pendingWho, pendingUi as ui } from "@/lib/page-pending-content";
import { pendingForPath, pendingSource, type PendingId } from "@/lib/page-pending";
import { pageRemedies, remedyUi } from '@/lib/page-remediation';

export const REMEDIATION_URL = 'https://github.com/Sridhar-2222/rx-at-your-fingertips/blob/main/docs/handover/2026-11-02-page-remediation.md';

export function PagePending() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { t } = useLang();
  const ids = pendingForPath(pathname);
  const rows = (items: readonly PendingId[]) => (
    <ul className="space-y-3">
      {items.map((id) => {
        const item = pendingItems[id];
        const remedy = id in pageRemedies ? pageRemedies[id as keyof typeof pageRemedies] : undefined;
        const guidance = pendingHow[id];
        return (
          <li key={id} className="space-y-1 text-sm leading-relaxed">
            <span className="mr-2 inline-block rounded-md bg-muted px-2 py-1 text-xs font-semibold">
              {t(remedy ? remedyUi[remedy.state] : ui[item.status])}
            </span>
            <details>
              <summary className="min-h-12 cursor-pointer py-2 font-semibold">{t(item.text)}</summary>
              {remedy && <dl className="space-y-3 border-l-2 border-accent pl-3">
                {(['diagnosis', 'solution', 'next'] as const).map(field => <div key={field}>
                  <dt className="font-semibold">{t(remedyUi[field])}</dt>
                  <dd>{t(remedy[field])}</dd>
                </div>)}
              </dl>}
            <a
              href={remedy?.state === 'source' ? REMEDIATION_URL + '#' + id.toLowerCase() : pendingSource(id)}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-2 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
            >
              {t('pr' in item && remedy?.state !== 'source' ? remedyUi.proposed : remedyUi.technical)}
            </a>
            </details>
            <details>
              <summary className="min-h-12 cursor-pointer py-3 font-semibold text-primary">{t(ui.how)}</summary>
              <div className="space-y-3 pb-3">
                <ul aria-label={t(ui.how)} className="flex flex-wrap gap-2">
                  {guidance.who.map(who => <li key={who} className="max-w-full break-words rounded-md border border-border bg-muted px-2 py-1 text-xs font-semibold">{t(pendingWho[who])}</li>)}
                </ul>
                <p className="break-words">{t(guidance.how)}</p>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
  return (
    <aside
      key={pathname}
      aria-label={t(remedyUi.title)}
      className="mx-auto w-full max-w-3xl px-4 pb-6 print:hidden"
      data-page-pending
    >
      <div className="space-y-3 rounded-xl border-2 border-accent bg-card p-4">
        <h2 className="text-lg font-bold text-primary">{t(remedyUi.title)}</h2>
        <p className="text-xs text-muted-foreground">{t(ui.checked)}</p>
        <p className="text-xs text-muted-foreground">{t(remedyUi.note)}</p>
        <p className="text-sm">{t(ui.intro)}</p>
        {ids.length ? rows(ids.slice(0, 3)) : <p className="text-sm">{t(ui.none)}</p>}
        {ids.length > 3 && (
          <details key={pathname}>
            <summary className="min-h-12 cursor-pointer py-3 font-semibold text-primary">
              {t(ui.more)} ({ids.length - 3})
            </summary>
            {rows(ids.slice(3))}
          </details>
        )}
        <a
          href={REMEDIATION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
        >
          {t(remedyUi.plan)}
        </a>
      </div>
    </aside>
  );
}
