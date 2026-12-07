// BX-2b live call: pure audio and message helpers for the Gemini Live socket (no browser APIs here, so it is testable).
// Microphone audio goes up as 16 kHz 16-bit PCM; the AI's voice comes back as 24 kHz 16-bit PCM.

export const IN_RATE = 16000;
export const OUT_RATE = 24000;

/** Average-down resampler (mic is usually 44.1 or 48 kHz). */
export function downsample(input: Float32Array, inRate: number, outRate = IN_RATE): Float32Array {
  if (outRate >= inRate) return input;
  const ratio = inRate / outRate;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const a = Math.floor(i * ratio),
      b = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = a; j < b; j++) sum += input[j] ?? 0;
    out[i] = b > a ? sum / (b - a) : 0;
  }
  return out;
}

export function floatToPcm16(f: Float32Array): Int16Array {
  const out = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) {
    const s = Math.max(-1, Math.min(1, f[i] ?? 0));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
}

export function pcm16ToFloat(p: Int16Array): Float32Array {
  const out = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) out[i] = (p[i] ?? 0) / 0x8000;
  return out;
}

export function pcm16ToBase64(p: Int16Array): string {
  const bytes = new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function base64ToPcm16(b64: string): Int16Array {
  const s = atob(b64);
  const n = s.length - (s.length % 2);
  const buf = new ArrayBuffer(n);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < n; i++) bytes[i] = s.charCodeAt(i);
  return new Int16Array(buf);
}

/** First message on the socket. The token already locks the instructions; only the model (and a resume handle) is sent. */
export const setupMsg = (model: string, handle?: string) =>
  JSON.stringify({ setup: { model, sessionResumption: handle ? { handle } : {} } });

export const audioMsg = (b64: string) =>
  JSON.stringify({
    realtimeInput: { audio: { data: b64, mimeType: `audio/pcm;rate=${IN_RATE}` } },
  });

export type ServerEvent = {
  setupDone: boolean;
  audio: string[];
  interrupted: boolean;
  turnComplete: boolean;
  goAway: boolean;
  handle: string | null;
};

/** Reads one server message; unknown shapes give an empty event (never throws). */
export function parseServer(raw: string): ServerEvent {
  const ev: ServerEvent = {
    setupDone: false,
    audio: [],
    interrupted: false,
    turnComplete: false,
    goAway: false,
    handle: null,
  };
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return ev;
  }
  if (!m || typeof m !== "object") return ev;
  if ("setupComplete" in m) ev.setupDone = true;
  if ("goAway" in m) ev.goAway = true;
  const sru = m["sessionResumptionUpdate"] as
    { newHandle?: unknown; resumable?: unknown } | undefined;
  if (sru && typeof sru.newHandle === "string" && sru.resumable !== false)
    ev.handle = sru.newHandle;
  const sc = m["serverContent"] as
    { modelTurn?: { parts?: unknown }; interrupted?: unknown; turnComplete?: unknown } | undefined;
  if (sc) {
    ev.interrupted = sc.interrupted === true;
    ev.turnComplete = sc.turnComplete === true;
    const parts = Array.isArray(sc.modelTurn?.parts) ? (sc.modelTurn.parts as unknown[]) : [];
    for (const p of parts) {
      const d = (p as { inlineData?: { mimeType?: unknown; data?: unknown } })?.inlineData;
      if (
        d &&
        typeof d.data === "string" &&
        typeof d.mimeType === "string" &&
        d.mimeType.startsWith("audio/pcm")
      )
        ev.audio.push(d.data);
    }
  }
  return ev;
}

export type LiveWhy =
  | "off"
  | "not_set_up"
  | "bad_word"
  | "no_business"
  | "not_allowed"
  | "cap"
  | "provider"
  | "server"
  | "mic"
  | "network"
  | "ended";

/** Short Telugu / English line for each way a call can fail or end. */
export function whyText(why: LiveWhy, te: boolean): string {
  switch (why) {
    case "off":
    case "not_set_up":
    case "not_allowed":
      return te
        ? "లైవ్ కాల్ ఇంకా ఆన్ కాలేదు. పై మైక్ వాడండి."
        : "Live call is not on yet. Please use the mic.";
    case "cap":
      return te
        ? "ఈరోజు కాల్స్ పూర్తయ్యాయి. కాల్ బ్యాక్ అడగండి."
        : "Calls are full for today. Please ask for a callback.";
    case "mic":
      return te ? "మైక్ అనుమతి ఇవ్వండి." : "Please allow the microphone.";
    case "ended":
      return te ? "కాల్ ముగిసింది." : "The call has ended.";
    default:
      return te ? "కనెక్ట్ కాలేదు. మళ్లీ ప్రయత్నించండి." : "Could not connect. Please try again.";
  }
}
