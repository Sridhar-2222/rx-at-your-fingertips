import { useLocation } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { pendingItems, pendingUi as ui } from "@/lib/page-pending-content";
import { AUDIT_URL, pendingForPath, pendingSource, type PendingId } from "@/lib/page-pending";

export function PagePending() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { t } = useLang();
  const ids = pendingForPath(pathname);
  const rows = (items: readonly PendingId[]) => (
    <ul className="space-y-3">
      {items.map((id) => {
        const item = pendingItems[id];
        return (
          <li key={id} className="space-y-1 text-sm leading-relaxed">
            <span className="mr-2 inline-block rounded-md bg-muted px-2 py-1 text-xs font-semibold">
              {t(ui[item.status])}
            </span>
            <span>{t(item.text)}</span>
            <a
              href={pendingSource(id)}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-2 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
            >
              {t(ui.source)}
            </a>
          </li>
        );
      })}
    </ul>
  );
  return (
    <aside
      key={pathname}
      aria-label={t(ui.title)}
      className="mx-auto w-full max-w-3xl px-4 pb-6 print:hidden"
      data-page-pending
    >
      <div className="space-y-3 rounded-xl border-2 border-accent bg-card p-4">
        <h2 className="text-lg font-bold text-primary">{t(ui.title)}</h2>
        <p className="text-xs text-muted-foreground">{t(ui.checked)}</p>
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
          href={AUDIT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
        >
          {t(ui.source)}
        </a>
      </div>
    </aside>
  );
}
