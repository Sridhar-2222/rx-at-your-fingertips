import { useId, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useLang } from '@/lib/i18n';
import { medicineGoogleUrl, medicineQuery, medicineSearchUi as u } from '@/lib/medicine-search';

/** Key-free web search is explicit, with a normal link that also works on mobile browsers. */
export function MedicineSearch() {
  const { t } = useLang();
  const inputId = useId();
  const [query, setQuery] = useState('');
  const q = medicineQuery(query);
  const url = medicineGoogleUrl(q);
  const button = 'inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-primary px-3 font-semibold text-primary';
  return <section aria-label={t(u.title)} className="space-y-3 rounded-xl border-2 bg-card p-4">
    <h2 className="text-xl font-bold text-primary">{t(u.title)}</h2>
    <label className="block space-y-1" htmlFor={inputId}><span className="font-semibold">{t(u.label)}</span>
      <input id={inputId} type="search" maxLength={160} value={query} onChange={e => setQuery(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" />
    </label>
    <div className="grid gap-2 sm:grid-cols-2">
      <a className={button} href={url ?? 'https://www.google.com/'} target="_blank" rel="noopener noreferrer">{t(u.google)} ↗</a>
      <Link className={button} to="/stock-records" search={{ q }}>{t(u.stock)} →</Link>
      <Link className={button} to="/rx-reading">{t(u.prescription)} →</Link>
      <Link className={button} to="/learn">{t(u.videos)} →</Link>
    </div>
    <p className="text-sm text-muted-foreground">{t(u.note)}</p>
  </section>;
}

