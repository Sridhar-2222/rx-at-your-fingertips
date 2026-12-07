// BX-2b: continuous two-way voice call on /talk/<word> (Business Executive job card). Shown only when the build has
// VITE_BIZ_EXEC=on; the server route also stays off until the owner switches it on, so nothing is spent before that.
// The phone gets a one-use locked token from /api/live-token and talks to Gemini Live directly; nothing is recorded or
// stored by us. The caller can interrupt the AI at any time (the AI stops speaking when Gemini says "interrupted").
import { useEffect, useRef, useState } from "react";
import { TOKEN_USES } from "@/lib/biz-exec/live-voice";
import { PhoneCall, PhoneOff } from "lucide-react";
import {
  audioMsg,
  base64ToPcm16,
  downsample,
  floatToPcm16,
  type LiveWhy,
  OUT_RATE,
  parseServer,
  pcm16ToBase64,
  pcm16ToFloat,
  setupMsg,
  whyText,
} from "@/lib/biz-exec/live-audio";

const RECONNECTS = TOKEN_USES - 1; // the token allows this many automatic reconnects in one call

type State = { s: "idle" } | { s: "connecting" } | { s: "live" } | { s: "done"; why: LiveWhy };
type Token =
  | { ok: true; token: string; model: string; ws: string; endsAt: string }
  | { ok: false; why: LiveWhy };

export function LiveCall({
  word,
  te,
  onStart,
}: {
  word: string;
  te: boolean;
  onStart?: () => void;
}) {
  const [st, setSt] = useState<State>({ s: "idle" });
  const parts = useRef<{
    ws?: WebSocket;
    mic?: MediaStream;
    inCtx?: AudioContext;
    outCtx?: AudioContext;
    node?: ScriptProcessorNode;
    timer?: number;
    playing: AudioBufferSourceNode[];
    next: number;
    ready?: boolean;
  }>({ playing: [], next: 0 });

  function stopPlayback() {
    const p = parts.current;
    for (const src of p.playing) {
      try {
        src.stop();
      } catch {
        /* already stopped */
      }
    }
    p.playing = [];
    p.next = 0;
  }

  function hangUp(why: LiveWhy = "ended") {
    const p = parts.current;
    if (p.timer) window.clearTimeout(p.timer);
    p.node?.disconnect();
    p.mic?.getTracks().forEach((t) => t.stop());
    stopPlayback();
    if (p.ws && p.ws.readyState <= 1) p.ws.close();
    void p.inCtx?.close().catch(() => undefined);
    void p.outCtx?.close().catch(() => undefined);
    parts.current = { playing: [], next: 0 };
    setSt((cur) => (cur.s === "idle" && why === "ended" ? cur : { s: "done", why }));
  }

  useEffect(() => () => hangUp(), []); // eslint-disable-line react-hooks/exhaustive-deps

  function play(b64: string) {
    const ctx = parts.current.outCtx;
    if (!ctx) return;
    const f = pcm16ToFloat(base64ToPcm16(b64));
    if (!f.length) return;
    const buf = ctx.createBuffer(1, f.length, OUT_RATE);
    buf.getChannelData(0).set(f);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    const at = Math.max(ctx.currentTime + 0.02, parts.current.next);
    src.start(at);
    parts.current.next = at + buf.duration;
    parts.current.playing.push(src);
    src.onended = () => {
      parts.current.playing = parts.current.playing.filter((x) => x !== src);
    };
  }

  async function start() {
    onStart?.();
    setSt({ s: "connecting" });
    let t: Token;
    try {
      const r = await fetch("/api/live-token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ word }),
      });
      t = (await r.json()) as Token;
    } catch {
      setSt({ s: "done", why: "network" });
      return;
    }
    if (!t.ok) {
      setSt({ s: "done", why: t.why });
      return;
    }

    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setSt({ s: "done", why: "mic" });
      return;
    }

    const p = parts.current;
    p.mic = mic;
    p.inCtx = new AudioContext();
    p.outCtx = new AudioContext();
    const endsAt = Date.parse(t.endsAt);
    let handle: string | null = null; // Google's resume handle: a reconnect continues the same conversation
    let reconnects = 0;

    // The mic keeps sending to whichever connection is current, so a reconnect needs no new microphone.
    const inCtx = p.inCtx;
    const srcNode = inCtx.createMediaStreamSource(mic);
    const node = inCtx.createScriptProcessor(4096, 1, 1);
    node.onaudioprocess = (a) => {
      const cur = parts.current.ws;
      if (!cur || cur.readyState !== WebSocket.OPEN || !parts.current.ready) return;
      const pcm = floatToPcm16(downsample(a.inputBuffer.getChannelData(0), inCtx.sampleRate));
      cur.send(audioMsg(pcm16ToBase64(pcm)));
    };
    srcNode.connect(node);
    node.connect(inCtx.destination); // needed for the processor to run; it outputs silence
    p.node = node;

    const connect = () => {
      const ws = new WebSocket(`${t.ws}?access_token=${encodeURIComponent(t.token)}`);
      parts.current.ws = ws;
      parts.current.ready = false;
      let wasReady = false;
      const again = () => {
        // Reconnect while the call still has time, Google gave a resume handle and the token has uses left.
        if (parts.current.ws !== ws) return false;
        if (!handle || reconnects >= RECONNECTS || Date.now() > endsAt - 10_000) return false;
        reconnects++;
        stopPlayback();
        connect();
        return true;
      };
      ws.onopen = () => ws.send(setupMsg(t.model, handle ?? undefined));
      ws.onerror = () => {
        if (parts.current.ws === ws && !again()) hangUp("network");
      };
      ws.onclose = () => {
        if (parts.current.ws === ws && !again()) hangUp(wasReady ? "ended" : "provider");
      };
      ws.onmessage = async (e) => {
        const raw = typeof e.data === "string" ? e.data : await (e.data as Blob).text();
        const ev = parseServer(raw);
        if (ev.handle) handle = ev.handle;
        if (ev.setupDone && !wasReady) {
          wasReady = true;
          parts.current.ready = true;
          setSt({ s: "live" });
        }
        if (ev.interrupted) stopPlayback();
        for (const a of ev.audio) play(a);
        if (ev.goAway && parts.current.ws === ws && !again()) hangUp("ended");
      };
    };
    connect();
    const ms = Math.max(5_000, endsAt - Date.now() - 5_000);
    p.timer = window.setTimeout(() => hangUp("ended"), ms);
  }

  const busy = st.s === "connecting" || st.s === "live";
  return (
    <section className="flex flex-col items-center gap-2 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3">
      {busy ? (
        <button
          type="button"
          onClick={() => hangUp("ended")}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-lg font-semibold text-white"
        >
          <PhoneOff className="h-6 w-6" /> {te ? "కాల్ ముగించు" : "End call"}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void start()}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-lg font-semibold text-white"
        >
          <PhoneCall className="h-6 w-6" /> {te ? "లైవ్ కాల్" : "Live call"}
        </button>
      )}
      <p className="text-base">
        {st.s === "connecting"
          ? te
            ? "కలుపుతున్నాను…"
            : "Connecting…"
          : st.s === "live"
            ? te
              ? "మాట్లాడండి. మధ్యలో ఆపి అడగవచ్చు."
              : "Speak. You can interrupt any time."
            : st.s === "done"
              ? whyText(st.why, te)
              : ""}
      </p>
      <p className="text-center text-xs text-slate-600">
        {te
          ? "కాల్‌లో మీ మాటలు Google AI కి వెళ్తాయి. మేము ఏదీ రికార్డ్ చేయము."
          : "During the call your voice goes to Google's AI. We record nothing."}
      </p>
    </section>
  );
}
