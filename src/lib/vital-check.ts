export type VitalMetric = 'steps' | 'pulse' | 'breathing' | 'temperature' | 'spo2' | 'bp' | 'glucose' | 'sleep';
export type VitalMethod = 'measured' | 'estimated' | 'manual';
export type VitalSource = 'health_connect' | 'healthkit' | 'camera' | 'breath_taps' | 'thermometer_entry' | 'thermometer_display' | 'oximeter_display' | 'bp_monitor_display' | 'glucometer_display' | 'sleep_log';
export interface VitalReading { id: string; metric: VitalMetric; value: number; method: VitalMethod; source: VitalSource; observed_at: string; unit: string;
  origin?: 'device' | 'phone_camera_estimate' | 'patient_count' | 'manual';
  channel?: 'native_import' | 'bluetooth' | 'photo_ocr' | 'typed' | 'camera_estimate' | 'tap_count';
  review_status?: 'not_required' | 'confirmed'; original_value?: number; original_unit?: string;
  value_secondary?: number; device_label?: string; external_id?: string;
}
export const vitalDay = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
export function temperatureC(value: number, unit: 'C' | 'F') { return unit === 'F' ? (value - 32) * 5 / 9 : value; }
export function validReading(r: Omit<VitalReading, 'id'>) {
  if (r.metric === 'sleep') {
    const observed = Date.parse(r.observed_at), now = Date.now();
    return r.source === 'sleep_log' && r.method === 'manual' && r.unit === 'min' && r.origin === 'manual' && r.channel === 'typed' && Number.isInteger(r.value) && r.value >= 30 && r.value <= 1080 && Number.isFinite(observed) && observed <= now + 60_000 && observed >= now - 2 * 86_400_000;
  }
  if (r.channel === 'photo_ocr') {
    if (r.origin !== 'device' || r.method !== 'measured' || r.review_status !== 'confirmed' || !Number.isFinite(r.original_value) || !Number.isFinite(r.value) || !Number.isFinite(Date.parse(r.observed_at)) || Date.parse(r.observed_at) > Date.now() + 60_000) return false;
    if (r.metric === 'temperature') return r.source === 'thermometer_display' && r.unit === 'C' && (r.original_unit === 'C' || r.original_unit === 'F') && r.value >= 30 && r.value <= 45;
    if (r.metric === 'spo2') return r.source === 'oximeter_display' && r.unit === '%' && r.original_unit === '%' && r.value >= 50 && r.value <= 100;
    if (r.metric === 'pulse') return r.source === 'oximeter_display' && r.unit === 'bpm' && r.original_unit === 'bpm' && r.value >= 30 && r.value <= 250;
    if (r.metric === 'bp') return r.source === 'bp_monitor_display' && r.unit === 'mmHg' && r.original_unit === 'mmHg' && r.value >= 50 && r.value <= 300 && r.value_secondary !== undefined && Number.isFinite(r.value_secondary) && r.value_secondary >= 30 && r.value_secondary <= 200 && r.value > r.value_secondary;
    if (r.metric === 'glucose') return r.source === 'glucometer_display' && r.original_unit === r.unit && (r.unit === 'mg/dL' ? r.value >= 10 && r.value <= 1000 : r.unit === 'mmol/L' && r.value >= 0.5 && r.value <= 55);
    return false;
  }
  if (r.metric === 'spo2' || r.metric === 'bp' || r.metric === 'glucose') return false;
  if (!Number.isFinite(r.value) || !Number.isFinite(Date.parse(r.observed_at)) || Date.parse(r.observed_at) > Date.now() + 60_000) return false;
  const device = r.source === 'health_connect' || r.source === 'healthkit';
  if (r.metric === 'steps') return device && r.method === 'measured' && r.unit === 'steps' && Number.isInteger(r.value) && r.value >= 0 && r.value <= 200_000;
  if (r.metric === 'pulse') return r.source === 'camera' && r.method === 'estimated' && r.unit === 'bpm' && r.value >= 40 && r.value <= 200;
  if (r.metric === 'breathing') return r.source === 'breath_taps' && r.method === 'estimated' && r.unit === 'breaths/min' && r.value >= 1 && r.value <= 80;
  return r.metric === 'temperature' && r.source === 'thermometer_entry' && r.method === 'manual' && r.unit === 'C' && r.value >= 30 && r.value <= 45;
}
// Camera samples never leave the device. Reject short, clipped, flat or irregular signals.
export function estimatePulse(samples: { t: number; red: number }[]): number | null {
  if (samples.length < 400) return null;
  const duration = (samples.at(-1)!.t - samples[0]!.t) / 1000;
  if (duration < 28 || duration > 40) return null;
  if (samples.some((s, i) => !Number.isFinite(s.red) || s.red < 20 || s.red > 250 || (i > 0 && (s.t <= samples[i-1]!.t || s.t-samples[i-1]!.t > 300)))) return null;
  function rate(part: typeof samples): number | null {
    const mean = part.reduce((a, s) => a + s.red, 0) / part.length;
    const variance = part.reduce((a, s) => a + (s.red - mean) ** 2, 0) / part.length;
    if (variance < 0.05 || variance > 100) return null;
    let best = 0, bpm = 0;
    // Least-squares sinusoid score using actual timestamps (no assumed frame rate).
    for (let n = 40; n <= 200; n++) {
      let re = 0, im = 0;
      for (const s of part) { const a = 2 * Math.PI * n / 60 * (s.t - part[0]!.t) / 1000; re += (s.red - mean) * Math.cos(a); im += (s.red - mean) * Math.sin(a); }
      const score = 2 * (re * re + im * im) / (part.length ** 2 * variance);
      if (score > best) { best = score; bpm = n; }
    }
    return best >= 0.55 ? bpm : null;
  }
  const first = rate(samples.slice(0, Math.floor(samples.length / 2))), second = rate(samples.slice(Math.floor(samples.length / 2))), all = rate(samples);
  return first !== null && second !== null && all !== null && Math.abs(first-second) <= 5 && Math.abs(all-first) <= 5 ? all : null;
}
export interface HealthBridge {
  available(): Promise<{ platform: 'health_connect' | 'healthkit'; available: boolean }>;
  // Native implementation must check READ_STEPS permission on every call, use aggregate
  // totals (not overlapping raw records), exclude user-entered records, and never write health data.
  requestSteps(): Promise<void>;
  todaySteps(): Promise<{ value: number; observedAt: string; source: 'health_connect' | 'healthkit' }>;
  disconnect(): Promise<void>;
}
declare global { interface Window { FingertipHealth?: HealthBridge } }
export function healthBridge(): HealthBridge | undefined { return typeof window === 'undefined' ? undefined : window.FingertipHealth; }
