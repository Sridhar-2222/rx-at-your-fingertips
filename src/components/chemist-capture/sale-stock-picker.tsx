import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useLang } from '@/lib/i18n';
import { matchingSaleStock, saleUi, type SaleStock } from '@/lib/sale-entry';

export function SaleStockPicker({ rows, value, disabled, onChange }: {
  rows: SaleStock[]; value: string; disabled: boolean; onChange: (id: string) => void;
}) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const matches = matchingSaleStock(rows, query);
  const selected = rows.find(r => r.id === value);
  // Filtering must never silently clear or replace the selected batch.
  const options = selected && !matches.includes(selected) ? [selected, ...matches] : matches;
  const input = 'min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3';
  if (!rows.length) return <p role="status">{t(saleUi.empty)} <Link to="/shop-stock" className="underline text-primary">{t({en:'Add stock',te:'స్టాక్ చేర్చండి'})}</Link></p>;
  return <div className="space-y-2">
    {!disabled && <label className="block">{t(saleUi.search)}<input type="search" className={input} value={query} onChange={e => setQuery(e.target.value)} /></label>}
    <label className="block">{t(saleUi.choose)}<select className={input} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
      <option value="">{t(saleUi.choose)}</option>
      {options.map(r => <option key={r.id} value={r.id}>{r.product_name}{r.batch ? ` · ${r.batch}` : ''} ({r.quantity})</option>)}
    </select></label>
    {!matches.length && <p role="status">{t(saleUi.none)}</p>}
  </div>;
}
