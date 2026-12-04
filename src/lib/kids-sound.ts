// Sounds for Kids' Corner made on the phone itself (Web Audio): no sound files, no downloads, nothing sent anywhere.
// Each pad is a short tone shaped like its instrument; the drum also keeps the beat for freeze dance.

export type Pad = { id: string; icon: string; en: string; te: string; play: (ctx: AudioContext, at: number) => void };

let shared: AudioContext | null = null;
/** The phone's audio output, started on the first tap (browsers allow sound only after a touch). Null when unsupported. */
export function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    shared ??= new Ctor();
    if (shared.state === "suspended") void shared.resume();
    return shared;
  } catch {
    return null;
  }
}

function tone(ctx: AudioContext, at: number, o: { type: OscillatorType; from: number; to?: number; len: number; peak: number; attack?: number }) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.from, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.len);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(o.peak, at + (o.attack ?? 0.01));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + o.len);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + o.len + 0.05);
}

export const drum = (ctx: AudioContext, at: number) => tone(ctx, at, { type: "sine", from: 170, to: 55, len: 0.28, peak: 0.9 });
const tap = (ctx: AudioContext, at: number) => tone(ctx, at, { type: "triangle", from: 420, to: 260, len: 0.12, peak: 0.5 });
const note = (hz: number, type: OscillatorType, len: number, attack: number) => (ctx: AudioContext, at: number) => tone(ctx, at, { type, from: hz, len, peak: 0.35, attack });
const bell = (hz: number) => (ctx: AudioContext, at: number) => { tone(ctx, at, { type: "sine", from: hz, len: 0.9, peak: 0.4 }); tone(ctx, at, { type: "sine", from: hz * 2.76, len: 0.5, peak: 0.12 }); };

/** Sa Re Ga Ma Pa (C major from middle C), so any taps sound nice together. */
export const PADS: Pad[] = [
  { id: "drum", icon: "🥁", en: "Drum", te: "డోలు", play: drum },
  { id: "tabla", icon: "🪘", en: "Tabla", te: "తబలా", play: tap },
  { id: "flute-sa", icon: "🪈", en: "Flute", te: "పిల్లనగ్రోవి", play: note(523.25, "sine", 0.6, 0.06) },
  { id: "flute-ga", icon: "🪈", en: "Flute", te: "పిల్లనగ్రోవి", play: note(659.25, "sine", 0.6, 0.06) },
  { id: "violin-re", icon: "🎻", en: "Violin", te: "వయొలిన్", play: note(293.66, "sawtooth", 0.7, 0.08) },
  { id: "violin-pa", icon: "🎻", en: "Violin", te: "వయొలిన్", play: note(392, "sawtooth", 0.7, 0.08) },
  { id: "bell-ma", icon: "🔔", en: "Bell", te: "గంట", play: bell(698.46) },
  { id: "bell-sa", icon: "🔔", en: "Bell", te: "గంట", play: bell(1046.5) },
];

/** Freeze dance: beats for a while, then silence. Lengths come from a fixed pattern so tests can check them. */
export const FREEZE_ROUNDS: { dance: number; freeze: number }[] = [
  { dance: 8, freeze: 4 }, { dance: 5, freeze: 3 }, { dance: 11, freeze: 5 }, { dance: 6, freeze: 3 }, { dance: 9, freeze: 4 },
];
/** Schedules the drum beat for one dance stretch (two beats a second). */
export function beatFor(ctx: AudioContext, seconds: number) {
  const start = ctx.currentTime + 0.05;
  for (let i = 0; i < seconds * 2; i++) (i % 4 === 2 ? tap : drum)(ctx, start + i * 0.5);
}

/** Reads a line aloud with the phone's own voice (free, nothing sent anywhere). Silent when the phone has no voice. */
export function say(text: string, lang: "en" | "te") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}/gu, ""));
    u.lang = lang === "te" ? "te-IN" : "en-IN";
    u.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    /* no voice on this phone: the words are on the screen */
  }
}
export function hush() {
  try { window.speechSynthesis?.cancel(); } catch { /* nothing to stop */ }
}
