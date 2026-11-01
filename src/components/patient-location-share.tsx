import { useEffect, useRef, useState } from "react";
import { MapPin, Mic, Share2, Copy, Volume2, X, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { usePatientGuidance } from "@/hooks/use-patient-guidance";
import { locationUi as ui } from "@/lib/patient-location-content";
import { canConfirmShare, capturePin, createLocationRun, deliveryMessage, GPS_OPTIONS, gpsError, isLocationCommand, locationTime, mapsLink, POOR_ACCURACY_METRES, shareError, type LocationPin } from "@/lib/patient-location";

type LinkedShop = { business_id: string; shop_name: string; status: string };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start: () => void; abort: () => void;
};
type Notice = keyof typeof ui;

export function PatientLocationShare({ shops }: { shops: LinkedShop[] }) {
  const { session } = useSession();
  const active = shops.filter(s => s.status === "active");
  // A user or linked-shop change destroys all ephemeral location/address/permission state.
  return <LocationShare key={`${session?.user.id ?? "pending"}:${active.map(s => `${s.business_id}:${s.shop_name}`).join("|")}`} shops={active} />;
}

function LocationShare({ shops }: { shops: LinkedShop[] }) {
  const { t, lang } = useLang();
  const guide = usePatientGuidance();
  const [biz, setBiz] = useState(shops[0]?.business_id ?? "");
  const chosen = shops.find(s => s.business_id === biz);
  const [pin, setPin] = useState<LocationPin | null>(null);
  const [address, setAddress] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [listening, setListening] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const runs = useRef(createLocationRun());
  const voiceRuns = useRef(createLocationRun());
  const recognition = useRef<Recognition | null>(null);
  const message = deliveryMessage(chosen?.shop_name ?? "", address, pin, lang);
  const eligible = canConfirmShare(confirmed, true, pin, address) && !locating && !listening && !sharing;
  useEffect(() => { if (notice && !listening) guide.say(t(ui[notice])); }, [notice, listening]);

  function stopVoice() {
    voiceRuns.current.invalidate();
    recognition.current?.abort();
    recognition.current = null;
    setListening(false);
  }
  function reset() {
    runs.current.invalidate();
    stopVoice();
    guide.stop();
    window.speechSynthesis?.cancel();
    setPin(null); setAddress(""); setConfirmed(false); setLocating(false); setSharing(false); setNotice(null);
  }
  useEffect(() => {
    const gpsRun = runs.current;
    const voiceRun = voiceRuns.current;
    return () => {
      gpsRun.invalidate(); voiceRun.invalidate();
      recognition.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    voiceRuns.current.invalidate(); recognition.current?.abort(); setListening(false); setConfirmed(false);
    window.speechSynthesis?.cancel();
  }, [lang]);

  function getLocation() {
    stopVoice();
    window.speechSynthesis?.cancel();
    const run = runs.current.begin();
    setPin(null); setConfirmed(false); setNotice(null); setLocating(false);
    if (!window.isSecureContext) return setNotice("insecure");
    if (!navigator.geolocation) return setNotice("unsupported");
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(position => {
        if (!runs.current.accepts(run)) return;
        const result = capturePin(position);
        setPin(result); setLocating(false); setConfirmed(false);
        setNotice(result ? "captured" : "unavailable");
      }, error => {
        if (!runs.current.accepts(run)) return;
        setLocating(false); setNotice(gpsError(error.code));
      }, GPS_OPTIONS);
    } catch {
      if (runs.current.accepts(run)) { setLocating(false); setNotice("unavailable"); }
    }
  }

  function listen(mode: "command" | "address") {
    stopVoice();
    window.speechSynthesis?.cancel();
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const R = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!R) return setNotice("voiceUnsupported");
    const run = voiceRuns.current.begin();
    let heard = false;
    try {
      const r = new R();
      r.lang = lang === "te" ? "te-IN" : "en-IN";
      r.continuous = false; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = event => {
        if (!voiceRuns.current.accepts(run)) return;
        heard = true;
        const text = event.results[0]?.[0]?.transcript?.trim() ?? "";
        stopVoice();
        if (mode === "address") {
          setAddress(text.slice(0, 300)); setConfirmed(false);
          if (!text) setNotice("voiceFailed");
        } else if (isLocationCommand(text)) getLocation();
        else setNotice("commandUnknown");
      };
      r.onerror = () => {
        if (!voiceRuns.current.accepts(run)) return;
        heard = true; stopVoice(); setNotice("voiceFailed");
      };
      r.onend = () => {
        if (!voiceRuns.current.accepts(run)) return;
        setListening(false);
        if (!heard) setNotice("voiceFailed");
      };
      recognition.current = r;
      setNotice(null); setConfirmed(false); setListening(true);
      r.start();
    } catch { stopVoice(); setNotice("voiceFailed"); }
  }

  function readback() {
    stopVoice();
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return setNotice("speechUnsupported");
    window.speechSynthesis.cancel();
    // Read the descriptive fields, not the long coordinate URL.
    const utterance = new SpeechSynthesisUtterance(message.split("\n").filter(line => !line.startsWith("https://")).join(". "));
    utterance.lang = lang === "te" ? "te-IN" : "en-IN";
    window.speechSynthesis.speak(utterance);
  }

  function share() {
    if (!eligible) return;
    stopVoice(); window.speechSynthesis?.cancel();
    if (!navigator.share) return setNotice("shareUnsupported");
    const run = runs.current.begin();
    setNotice(null); setSharing(true);
    try {
      // Called directly from the confirmation button, retaining native user activation.
      const pending = navigator.share({ text: message });
      setNotice("opened");
      pending.then(() => {
        if (runs.current.accepts(run)) { setSharing(false); setNotice("opened"); setConfirmed(false); }
      }).catch(error => {
        if (runs.current.accepts(run)) { setSharing(false); setNotice(shareError(error)); setConfirmed(false); }
      });
    } catch (error) { setSharing(false); setNotice(shareError(error)); }
  }

  function copy() {
    if (!eligible) return;
    const run = runs.current.begin();
    if (!navigator.clipboard?.writeText) return setNotice("copyFailed");
    setSharing(true);
    try {
      navigator.clipboard.writeText(message).then(() => {
        if (runs.current.accepts(run)) { setNotice("copied"); setSharing(false); setConfirmed(false); }
      }).catch(() => {
        if (runs.current.accepts(run)) { setNotice("copyFailed"); setSharing(false); }
      });
    } catch { setNotice("copyFailed"); setSharing(false); }
  }

  return <section aria-labelledby="patient-location-heading" className="space-y-4 border-y-2 border-primary/20 py-6">
    <h2 id="patient-location-heading" className="text-2xl font-bold text-primary">{t(ui.title)}</h2>
    {shops.length > 0 ? <label className="block space-y-1 font-semibold">{t(ui.chemist)}
      <select aria-label={t(ui.chemist)} value={biz} disabled={sharing} onChange={e => { reset(); setBiz(e.target.value); }} className="min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-base">
        {shops.map(s => <option key={s.business_id} value={s.business_id}>{s.shop_name}</option>)}
      </select>
    </label> : <p className="text-sm font-semibold">{t(ui.noShop)}</p>}
    <Button variant="outline" onClick={() => { if (guide.enabled) guide.stop(); else { stopVoice(); if (!guide.start(t(ui.guide))) setNotice("speechUnsupported"); } }} className="h-auto min-h-12 w-full whitespace-normal py-3"><Volume2 />{t(guide.enabled ? ui.stopGuide : ui.instructions)}</Button>
    <p className="text-sm text-muted-foreground">{t(ui.privacy)}</p>
    <Button type="button" onClick={getLocation} disabled={locating || sharing} className="h-auto min-h-16 w-full whitespace-normal px-4 py-3 text-lg font-bold"><MapPin aria-hidden />{t(pin ? ui.retry : ui.capture)}</Button>
    <Button type="button" variant="secondary" onClick={() => listening ? stopVoice() : listen("command")} disabled={locating || sharing} aria-pressed={listening} className="h-auto min-h-12 w-full whitespace-normal py-3"><Mic aria-hidden />{t(listening ? ui.stop : ui.mic)}</Button>
    <p className="text-sm text-muted-foreground">{t(ui.voiceHint)}</p>
    {(locating || listening) && <p role="status">{t(locating ? ui.locating : ui.listening)}</p>}
    <label className="block space-y-1 font-semibold">{t(ui.address)}
      <textarea value={address} maxLength={300} rows={2} disabled={sharing} onChange={e => { stopVoice(); window.speechSynthesis?.cancel(); setAddress(e.target.value); setConfirmed(false); setNotice(null); }} className="w-full min-w-0 rounded-lg border-2 border-input bg-background p-3 text-base" />
    </label>
    <p className="text-sm text-muted-foreground">{t(ui.manual)}</p>
    <Button type="button" variant="outline" onClick={() => listening ? stopVoice() : listen("address")} disabled={locating || sharing} className="h-auto min-h-12 w-full whitespace-normal py-3"><Mic aria-hidden />{t(listening ? ui.stop : ui.speakAddress)}</Button>
    {pin && <div className="space-y-2 border-l-4 border-accent pl-3">
      <a href={mapsLink(pin)} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-2 font-bold text-primary underline"><MapPin aria-hidden className="h-5 w-5 shrink-0" />{t(ui.preview)}</a>
      <p>{t(ui.accuracy)}: {Math.ceil(pin.accuracy)} m</p>
      <p className="break-words">{t(ui.time)}: {locationTime(pin, lang)}</p>
      {pin.accuracy > POOR_ACCURACY_METRES && <p role="note" className="font-semibold text-destructive">{t(ui.poor)}</p>}
    </div>}
    {(pin || address.trim()) && <>
      <p className="whitespace-pre-wrap break-words rounded-lg bg-secondary p-3 text-sm" data-location-message>{message}</p>
      <Button type="button" variant="outline" onClick={readback} disabled={sharing} className="h-auto min-h-12 w-full whitespace-normal py-3"><Volume2 aria-hidden />{t(ui.readback)}</Button>
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={confirmed} disabled={locating || listening || sharing} onChange={e => setConfirmed(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-primary" />
        <span>{chosen ? t(ui.confirm).replace("{shop}", chosen.shop_name) : t(ui.confirmNoShop)}</span>
      </label>
      <Button type="button" disabled={!eligible} onClick={share} className="h-auto min-h-14 w-full whitespace-normal px-3 py-3 text-base font-bold"><Share2 aria-hidden />{t(ui.share)}</Button>
      <Button type="button" variant="outline" disabled={!eligible} onClick={copy} className="h-auto min-h-12 w-full whitespace-normal px-3 py-3"><Copy aria-hidden />{t(ui.copy)}</Button>
    </>}
    {notice && <p role="status" className="break-words font-semibold">{t(ui[notice])}</p>}
    {(pin || address || locating || notice) && <Button type="button" variant="ghost" onClick={reset} className="h-auto min-h-12 w-full whitespace-normal py-3">{locating ? <RotateCcw aria-hidden /> : <X aria-hidden />}{t(ui.clear)}</Button>}
  </section>;
}