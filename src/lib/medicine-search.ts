import { googleSearchUrl } from './web-search';

export const medicineSearchUi = {
  title: { en: 'Medicine search', te: 'మందు వెతకండి' },
  label: { en: 'Medicine name or composition', te: 'మందు పేరు లేదా కాంపోజిషన్' },
  google: { en: 'Google Search', te: 'Googleలో వెతకండి' },
  stock: { en: 'Find in my stock', te: 'నా స్టాక్‌లో వెతకండి' },
  prescription: { en: 'Open prescription', te: 'ప్రిస్క్రిప్షన్ తెరవండి' },
  note: { en: 'Google opens in another tab. Search one medicine name; do not enter patient details. Web results do not confirm shop stock.', te: 'Google వేరే ట్యాబ్‌లో తెరుచుకుంటుంది. ఒక మందు పేరుతో వెతకండి; రోగి వివరాలు నమోదు చేయవద్దు. వెబ్ ఫలితాలు షాప్ స్టాక్‌ను నిర్ధారించవు.' },
  confirmed: { en: 'Confirm the medicine name above to search it.', te: 'వెతకడానికి ముందు పైన మందు పేరును నిర్ధారించండి.' },
  lineNote: { en: 'Google receives only this confirmed medicine name and strength, not the prescription or patient details.', te: 'Googleకు నిర్ధారించిన ఈ మందు పేరు, బలం మాత్రమే వెళ్తాయి; ప్రిస్క్రిప్షన్ లేదా రోగి వివరాలు వెళ్లవు.' },
  videos: { en: 'Published videos', te: 'ప్రచురించిన వీడియోలు' },
};

export function medicineQuery(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
}

/** Only the two selected medicine fields can enter a web search; never raw prescription text. */
export function confirmedMedicineQuery(line: { medicine_name: string | null; strength: string | null; verify_status: string }): string | null {
  const name = medicineQuery(line.medicine_name);
  if (line.verify_status !== 'confirmed' || !name) return null;
  return medicineQuery([name, medicineQuery(line.strength)].filter(Boolean).join(' '));
}

export function medicineGoogleUrl(query: string): string | null {
  return googleSearchUrl(medicineQuery(query), 'medicine');
}

export function stockMedicineSearch(search: Record<string, unknown>): { q?: string; shop?: string } {
  const q = medicineQuery(search['q']);
  const shop = typeof search['shop'] === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search['shop']) ? search['shop'] : undefined;
  return { ...(q ? { q } : {}), ...(shop ? { shop } : {}) };
}

