import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, Share2, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { usePatientGuidance } from "@/hooks/use-patient-guidance";
import { audioUiFor, type AudioTarget } from "@/lib/patient-audio-content";
import { locationUi } from "@/lib/patient-location-content";
import { createAudioCapture, type ClipRecorder } from "@/lib/patient-audio";

export function PatientAudioMessage({ to = "chemist" }: { to?: AudioTarget }) {
  const { t } = useLang(), guide = usePatientGuidance(), ui = audioUiFor(to);
  const [notice, setNotice] = useState<keyof typeof ui | "idle" | "speechUnsupported">("idle");
  const [clip, setClip] = useState<File | null>(null), [url, setUrl] = useState("");
  const [confirmed, setConfirmed] = useState(false), [sharing, setSharing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const controller = useRef<ReturnType<typeof createAudioCapture> | null>(null);
  const alive = useRef(true), shareGeneration = useRef(0);
  const microphone = notice === "recording" || notice === "requesting";
  useEffect(() => {
    alive.current = true;
    controller.current = createAudioCapture({
      request: () => navigator.mediaDevices.getUserMedia({ audio: true }),
      recorder: stream => {
        const preferred = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find(type => MediaRecorder.isTypeSupported(type));
        return new MediaRecorder(stream as MediaStream, preferred ? { mimeType: preferred, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 }) as unknown as ClipRecorder;
      }, schedule: (fn, ms) => setTimeout(fn, ms), unschedule: id => clearTimeout(id),
      notice: value => { if (alive.current) setNotice(value); },
      clip: file => { if (alive.current) { setClip(file); setConfirmed(false); } },
    });
    return () => { alive.current = false; shareGeneration.current++; controller.current?.dispose(); };
  }, []);
  useEffect(() => {
    if (!clip) { setUrl(""); return; }
    const objectUrl = URL.createObjectURL(clip); setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [clip]);
  useEffect(() => {
    if (notice !== "recording") return;
    setSeconds(0); const timer = setInterval(() => setSeconds(s => Math.min(60, s + 1)), 1000);
    return () => clearInterval(timer);
  }, [notice]);
  useEffect(() => { if (!microphone && notice !== "idle") guide.say(notice === "speechUnsupported" ? t(locationUi.speechUnsupported) : t(ui[notice])); }, [notice, microphone]);
  function discard() { shareGeneration.current++; guide.cancel(); controller.current?.discard(); setSharing(false); setConfirmed(false); }
  function record() {
    guide.cancel(); shareGeneration.current++; setConfirmed(false);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setNotice("unsupported"); return; }
    void controller.current?.start();
  }
  function share() {
    if (!clip || !confirmed || sharing) return; guide.cancel();
    try { if (!navigator.share || !navigator.canShare?.({ files: [clip] })) { setNotice("shareUnsupported"); return; } } catch { setNotice("shareUnsupported"); return; }
    const run = ++shareGeneration.current; setSharing(true);
    try {
      const pending = navigator.share({ files: [clip] }); setNotice("opened");
      pending.then(() => { if (alive.current && run === shareGeneration.current) { setSharing(false); setConfirmed(false); setNotice("opened"); } }).catch(error => { if (alive.current && run === shareGeneration.current) { setSharing(false); setConfirmed(false); setNotice(error instanceof Error && error.name === "AbortError" ? "cancelled" : "shareFailed"); } });
    } catch { setSharing(false); setNotice("shareFailed"); }
  }
  function download() {
    if (!clip || !url || !confirmed) return;
    const link = document.createElement("a"); link.href = url; link.download = clip.name; document.body.appendChild(link); link.click(); link.remove(); setNotice("downloaded"); setConfirmed(false);
  }
  return <section className="space-y-3 border-y py-4" aria-label={t(ui.voice)}>
    <h2 className="text-xl font-bold">{t(ui.voice)}</h2><p className="text-sm text-muted-foreground">{t(ui.privacy)}</p>
    <Button variant="outline" disabled={microphone} onClick={() => { if (guide.enabled) guide.stop(); else if (!guide.start(t(ui.guide))) setNotice("speechUnsupported"); }} className="h-auto min-h-12 w-full whitespace-normal"><Volume2 />{t(guide.enabled ? ui.stopGuide : ui.instructions)}</Button>
    {!clip && <Button disabled={notice === "requesting"} onClick={() => notice === "recording" ? controller.current?.stop() : record()} className="h-auto min-h-16 w-full whitespace-normal text-lg font-bold">{notice === "recording" ? <Square /> : <Mic />}{t(notice === "recording" ? ui.stop : ui.record)}</Button>}
    {notice === "recording" && <p role="timer">{t(ui.recording)} · {seconds} / 60 s</p>}
    {clip && url && <><audio controls src={url} aria-label={t(ui.playback)} className="w-full" /><label className="flex items-start gap-3"><input type="checkbox" checked={confirmed} disabled={sharing} onChange={e => setConfirmed(e.target.checked)} className="mt-1 size-6 shrink-0" />{t(ui.confirm)}</label><Button disabled={!confirmed || sharing} onClick={share} className="h-auto min-h-14 w-full whitespace-normal"><Share2 />{t(ui.share)}</Button><Button variant="outline" disabled={!confirmed || sharing} onClick={download} className="h-auto min-h-12 w-full whitespace-normal"><Download />{t(ui.download)}</Button></>}
    {notice !== "idle" && notice !== "recording" && <p role="status">{notice === "speechUnsupported" ? t(locationUi.speechUnsupported) : t(ui[notice])}</p>}
    <Button variant="ghost" onClick={discard} className="min-h-12 w-full"><X />{t(ui.discard)}</Button>
  </section>;
}