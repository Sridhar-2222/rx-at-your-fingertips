// Device-display scan: turns OCR text from a thermometer / oximeter / BP monitor / glucometer
// screen into a CANDIDATE reading. Never saves, never guesses units, never fixes missing decimals.
// The patient must review and confirm; mirrors the DB check vital_readings_check.
export type Instrument = 'thermometer' | 'oximeter' | 'bp' | 'glucose';
export type DisplayUnit = 'C' | 'F' | '%' | 'bpm' | 'mmHg' | 'mg/dL' | 'mmol/L';
export interface Candidate {
  instrument: Instrument;
  primary: number;              // temperature, SpO2, systolic, or glucose as displayed
  secondary?: number;           // diastolic (bp)
  pulse?: number;               // pulse shown on oximeter / bp monitor, kept separate
  unit: DisplayUnit | null;     // null = unit not visible; patient must choose, never assumed
  needsUnit: boolean;
}
export interface ParseResult { candidate: Candidate | null; issues: string[] }
const num = (s: string) => Number(s.replace(',', '.'));
const clean = (t: string) => t.replace(/[Oo](?=\d)|(?<=\d)[Oo]/g, '0').replace(/\s+/g, ' ').trim();
const fail = (...issues: string[]): ParseResult => ({ candidate: null, issues });

export function parseDisplay(instrument: Instrument, raw: string): ParseResult {
  const t = clean(raw);
  if (!t) return fail('empty');
  if (instrument === 'thermometer') return parseTemp(t);
  if (instrument === 'oximeter') return parseOximeter(t);
  if (instrument === 'bp') return parseBp(t);
  return parseGlucose(t);
}
function parseTemp(t: string): ParseResult {
  const nums = [...t.matchAll(/(?<![\d.,])(\d{2,3}[.,]\d)(?![\d])/g)].map(m => num(m[1] ?? ''));
  const distinct = [...new Set(nums)];
  if (distinct.length === 0) return fail(/\d{3}/.test(t) ? 'decimal_point_not_seen' : 'no_reading');
  if (distinct.length > 1) return fail('ambiguous_multiple_values');
  const v = distinct[0];
  if (v === undefined) return fail('no_reading');
  const hasC = /°?\s*C\b/i.test(t), hasF = /°?\s*F\b/i.test(t);
  if (hasC && hasF) return fail('ambiguous_unit');
  const unit: 'C' | 'F' | null = hasC ? 'C' : hasF ? 'F' : null;
  const inC = v >= 30 && v <= 45, inF = v >= 86 && v <= 113;
  if (unit === 'C' && !inC) return fail('implausible');
  if (unit === 'F' && !inF) return fail('implausible');
  if (unit === null && !inC && !inF) return fail('implausible');
  return { candidate: { instrument: 'thermometer', primary: v, unit, needsUnit: unit === null }, issues: unit ? [] : ['unit_not_visible'] };
}
function parseOximeter(t: string): ParseResult {
  const spo = [...t.matchAll(/(?<![\d.])(\d{2,3})\s*%/g)].map(m => num(m[1] ?? ''))
    .concat([...t.matchAll(/SpO2?\s*[:=]?\s*(\d{2,3})/gi)].map(m => num(m[1] ?? '')));
  const pr = [...t.matchAll(/(?:PR|PRbpm|pulse)\s*[:=]?\s*(\d{2,3})/gi)].map(m => num(m[1] ?? ''))
    .concat([...t.matchAll(/(?<![\d.])(\d{2,3})\s*bpm/gi)].map(m => num(m[1] ?? '')));
  const s = [...new Set(spo)], p = [...new Set(pr)];
  if (s.length === 0) return fail('spo2_not_identified');   // never guess which number is SpO2
  if (s.length > 1 || p.length > 1) return fail('ambiguous_multiple_values');
  const primary = s[0];
  if (primary === undefined) return fail('spo2_not_identified');
  if (primary < 50 || primary > 100) return fail('implausible');
  if (p[0] !== undefined && (p[0] < 30 || p[0] > 250)) return fail('implausible');
  return { candidate: { instrument: 'oximeter', primary, ...(p[0] === undefined ? {} : { pulse: p[0] }), unit: '%', needsUnit: false }, issues: [] };
}
function parseBp(t: string): ParseResult {
  const lab = (re: RegExp) => { const m = t.match(re); return m ? num(m[1] ?? '') : undefined; };
  let sys = lab(/SYS\w*\s*[:=]?\s*(\d{2,3})/i), dia = lab(/DIA\w*\s*[:=]?\s*(\d{2,3})/i);
  const pul = lab(/(?:PUL\w*|PR|pulse)\s*[:=]?\s*(\d{2,3})/i);
  if (sys === undefined || dia === undefined) {
    // Unlabelled: accept only exactly 2 (or 3, last = pulse) plain numbers, or a "120/80" pair.
    const pair = t.match(/(?<!\d)(\d{2,3})\s*\/\s*(\d{2,3})(?!\d)/);
    if (pair) { sys = num(pair[1] ?? ''); dia = num(pair[2] ?? ''); }
    else {
      const ns = [...t.matchAll(/(?<![\d.])(\d{2,3})(?![\d.])/g)].map(m => num(m[1] ?? ''));
      if (ns.length < 2 || ns.length > 3) return fail('ambiguous_multiple_values');
      sys = ns[0]; dia = ns[1];
    }
  }
  if (sys === undefined || dia === undefined) return fail('bp_not_identified');
  if (!(sys > dia) || sys < 50 || sys > 300 || dia < 30 || dia > 200) return fail('implausible');
  return { candidate: { instrument: 'bp', primary: sys, secondary: dia, ...(pul === undefined ? {} : { pulse: pul }), unit: 'mmHg', needsUnit: false }, issues: [] };
}
function parseGlucose(t: string): ParseResult {
  const mg = /mg\s*\/?\s*dl/i.test(t), mm = /mmol\s*\/?\s*l/i.test(t);
  if (mg && mm) return fail('ambiguous_unit');
  const nums = [...new Set([...t.matchAll(/(?<![\d.,])(\d{1,4}(?:[.,]\d)?)(?![\d])/g)].map(m => num(m[1] ?? '')))];
  if (nums.length === 0) return fail('no_reading');
  if (nums.length > 1) return fail('ambiguous_multiple_values');
  const v = nums[0], unit: 'mg/dL' | 'mmol/L' | null = mg ? 'mg/dL' : mm ? 'mmol/L' : null;
  if (v === undefined) return fail('no_reading');
  if (unit === 'mg/dL' && (v < 10 || v > 1000)) return fail('implausible');
  if (unit === 'mmol/L' && (v < 0.5 || v > 55)) return fail('implausible');
  if (unit === null && (v < 0.5 || v > 1000)) return fail('implausible');
  return { candidate: { instrument: 'glucose', primary: v, unit, needsUnit: unit === null }, issues: unit ? [] : ['unit_not_visible'] };
}

// ---- Rows ready for vital_readings (patient has reviewed; confirmed must be true) ----
export interface DeviceRow {
  metric: 'temperature' | 'spo2' | 'pulse' | 'bp' | 'glucose'; value: number; value_secondary?: number;
  method: 'measured'; source: string; unit: string; observed_at: string;
  origin: 'device'; channel: 'photo_ocr'; review_status: 'confirmed';
  original_value: number; original_unit: string; device_label?: string;
}
export function toRows(c: Candidate, o: { unit?: DisplayUnit; confirmed: boolean; observedAt: Date; deviceLabel?: string; now?: Date }): DeviceRow[] {
  if (!o.confirmed) throw new Error('confirmation_required');
  const unit = c.unit ?? o.unit;
  if (!unit) throw new Error('unit_required');
  const now = o.now ?? new Date(), t = o.observedAt.getTime();
  if (!Number.isFinite(t) || t > now.getTime() + 60_000 || t < now.getTime() - 2 * 86_400_000) throw new Error('time_out_of_range');
  const base = { method: 'measured' as const, observed_at: o.observedAt.toISOString(), origin: 'device' as const, channel: 'photo_ocr' as const, review_status: 'confirmed' as const, ...(o.deviceLabel ? { device_label: o.deviceLabel.slice(0, 80) } : {}) };
  const rows: DeviceRow[] = [];
  if (c.instrument === 'thermometer') {
    if (unit !== 'C' && unit !== 'F') throw new Error('bad_unit');
    const inC = unit === 'F' ? Math.round(((c.primary - 32) * 5 / 9) * 10) / 10 : c.primary;
    if (inC < 30 || inC > 45) throw new Error('implausible');
    rows.push({ ...base, metric: 'temperature', value: inC, source: 'thermometer_display', unit: 'C', original_value: c.primary, original_unit: unit });
  } else if (c.instrument === 'oximeter') {
    rows.push({ ...base, metric: 'spo2', value: c.primary, source: 'oximeter_display', unit: '%', original_value: c.primary, original_unit: '%' });
    if (c.pulse !== undefined) rows.push({ ...base, metric: 'pulse', value: c.pulse, source: 'oximeter_display', unit: 'bpm', original_value: c.pulse, original_unit: 'bpm' });
  } else if (c.instrument === 'bp') {
    if (c.secondary === undefined || !(c.primary > c.secondary)) throw new Error('implausible');
    rows.push({ ...base, metric: 'bp', value: c.primary, value_secondary: c.secondary, source: 'bp_monitor_display', unit: 'mmHg', original_value: c.primary, original_unit: 'mmHg' });
  } else {
    if (unit !== 'mg/dL' && unit !== 'mmol/L') throw new Error('bad_unit');
    if (unit === 'mg/dL' ? (c.primary < 10 || c.primary > 1000) : (c.primary < 0.5 || c.primary > 55)) throw new Error('implausible');
    rows.push({ ...base, metric: 'glucose', value: c.primary, source: 'glucometer_display', unit, original_value: c.primary, original_unit: unit });
  }
  return rows;
}