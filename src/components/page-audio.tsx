import { useEffect, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { Mic, Square, Volume2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/hooks/use-session";
import { audioUi as u, matchAudio, pageGuide } from "@/lib/page-audio";

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start(): void; abort(): void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Pending = { element: HTMLElement; label: string; value?: string; revision: number };
const visible = (e: HTMLElement) => e.isConnected && e.getClientRects().length > 0 && !e.closest("[hidden],[inert],[aria-hidden='true']");
const enabled = (e: HTMLElement) => !e.matches(":disabled,[aria-disabled='true']");
const nameOf = (e: HTMLElement) => (e.getAttribute("aria-label") || e.textContent || "").replace(/\s+/g, " ").trim();
function fieldName(e: Field): string {
  const explicit = e.getAttribute("aria-label");
  if (explicit) return explicit.trim();
  // Read label text only, never the current contents of an input or textarea.
  const label = e.labels?.[0];
  if (label) {
    const copy = label.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("input,textarea,select,button,small").forEach((n) => n.remove());
    const text = copy.textContent?.replace(/\s+/g, " ").trim();
    if (text) return text;
  }
  return e.getAttribute("placeholder")?.trim() ?? "";
}
function available() {
  const main = document.querySelector("main");
  const actions = Array.from(main?.querySelectorAll<HTMLElement>("button,a[href],summary") ?? [])
    .filter((e) => visible(e) && enabled(e)).map((element) => ({ element, label: nameOf(element) }))
    .filter((a) => a.label && a.label.length <= 100);
  const fields = Array.from(main?.querySelectorAll<Field>("input,textarea,select") ?? [])
    .filter((e) => visible(e) && enabled(e) && !e.matches("[readonly],input[type=password],input[type=hidden],input[type=file],input[type=checkbox],input[type=radio],input[type=submit],input[type=button],[autocomplete=one-time-code]"))
    .map((element) => ({ element, label: fieldName(element) })).filter((f) => f.label);
  return { actions, fields };
}

/** Page-local speech help. Never records audio, submits from recognition, or chooses an ambiguous control. */
export function PageAudio() {
  const { lang, t } = useLang();
  const location = useLocation();
  const { session } = useSession();
  const scope = `${location.pathname}${location.searchStr}:${lang}:${session?.user.id ?? "guest"}`;
  const guide = t(pageGuide(location.pathname, location.searchStr));
  const [sound, setSound] = useState(false);
  const [voice, setVoice] = useState(false);
  const [reading, setReading] = useState(false);
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const generation = useRef(0);
  const revision = useRef(0);

  function stop() {
    generation.current++;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const r = recognition.current;
    recognition.current = null;
    if (r) { r.onresult = null; r.onerror = null; r.onend = null; try { r.abort(); } catch { /* already ended */ } }
    if (speech.current) {
      speech.current.onend = null; speech.current.onerror = null;
      window.speechSynthesis?.cancel(); speech.current = null;
    }
    setReading(false); setListening(false);
  }
  useEffect(() => {
    setSound("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    const w = window as SpeechWindow;
    setVoice(!!(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    setPending(null); setNote("");
    const hide = () => { if (document.hidden) { stop(); setPending(null); } };
    // A shop switch or an edited form invalidates an earlier spoken proposal.
    const main = document.querySelector("main");
    const changed = () => { revision.current++; };
    const observer = new MutationObserver(changed);
    if (main) {
      observer.observe(main, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "aria-disabled", "aria-label", "hidden"] });
      main.addEventListener("input", changed); main.addEventListener("change", changed);
    }
    document.addEventListener("visibilitychange", hide);
    return () => { stop(); observer.disconnect(); main?.removeEventListener("input", changed); main?.removeEventListener("change", changed); document.removeEventListener("visibilitychange", hide); };
  }, [scope]);

  function tellMe() {
    stop(); setNote("");
    if (!sound) { setNote(t(u.noSound)); return; }
    const epoch = generation.current;
    const utterance = new SpeechSynthesisUtterance(guide + " " + t(u.start));
    utterance.lang = lang === "te" ? "te-IN" : "en-IN";
    const selected = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    if (selected) utterance.voice = selected;
    utterance.rate = 0.9;
    utterance.onend = () => { if (generation.current === epoch) { setReading(false); speech.current = null; } };
    utterance.onerror = () => { if (generation.current === epoch) { setReading(false); setNote(t(u.noSound)); speech.current = null; } };
    speech.current = utterance; setReading(true);
    window.speechSynthesis.speak(utterance);
  }
  function listen() {
    stop(); setNote(""); setPending(null);
    const w = window as SpeechWindow;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { setNote(t(u.noVoice)); return; }
    const epoch = generation.current;
    const r = new Ctor();
    r.lang = lang === "te" ? "te-IN" : "en-IN";
    r.continuous = false; r.interimResults = false;
    recognition.current = r;
    r.onresult = (e) => {
      if (generation.current !== epoch) return;
      const said = e.results[0]?.[0]?.transcript ?? "";
      const { actions, fields } = available();
      const match = matchAudio(said, actions, fields);
      if (match?.type === "action") {
        const action = actions[match.index];
        if (action) setPending({ ...action, revision: revision.current });
      } else if (match?.type === "field") {
        const field = fields[match.index];
        if (field) setPending({ ...field, value: match.value, revision: revision.current });
      } else setNote(t(u.unclear));
    };
    r.onerror = () => { if (generation.current === epoch) { setListening(false); setNote(t(u.denied)); } };
    r.onend = () => { if (generation.current === epoch) { setListening(false); if (timer.current) clearTimeout(timer.current); timer.current = null; } };
    try { setListening(true); r.start(); timer.current = setTimeout(() => stop(), 25_000); }
    catch { stop(); setNote(t(u.denied)); }
  }
  function confirm() {
    const proposed = pending;
    stop(); setPending(null);
    if (!proposed || proposed.revision !== revision.current || !visible(proposed.element) || !enabled(proposed.element)) { setNote(t(u.changed)); return; }
    if (proposed.value === undefined) {
      if (nameOf(proposed.element) !== proposed.label) { setNote(t(u.changed)); return; }
      proposed.element.click();
    } else {
      const element = proposed.element as Field;
      if (fieldName(element) !== proposed.label || element.matches("[readonly]")) { setNote(t(u.changed)); return; }
      let value = proposed.value;
      if (element instanceof HTMLSelectElement) {
        const options = Array.from(element.options).filter((o) => !o.disabled && (o.text.trim().toLowerCase() === value.toLowerCase() || o.value === value));
        if (options.length !== 1) { setNote(t(u.unclear)); return; }
        value = options[0]!.value;
      }
      const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(element, value);
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
      element.focus();
      setNote(t(u.filled).replace("{field}", proposed.label));
    }
  }
  const btn = "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-primary/25 bg-background px-3 py-2 font-semibold text-primary disabled:opacity-50";
  if (["/", "/simple", "/photo-pilot"].includes(location.pathname)) return null; // buttons-only screens
  return (
    <details className="mx-auto w-full max-w-2xl px-4" onToggle={(e) => { if (!e.currentTarget.open) { stop(); setPending(null); setNote(""); } }}>
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 py-2 font-semibold text-primary"><Volume2 aria-hidden className="h-5 w-5" />{t(u.title)}</summary>
      <div className="mb-3 space-y-3 rounded-2xl border bg-secondary/50 p-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={tellMe} className={btn}><Volume2 aria-hidden className="h-5 w-5" />{t(u.listen)}</button>
          <button type="button" onClick={listen} disabled={listening} className={btn}><Mic aria-hidden className="h-5 w-5" />{t(u.speak)}</button>
          {(reading || listening) && <button type="button" onClick={stop} className={btn}><Square aria-hidden className="h-4 w-4" />{t(u.stop)}</button>}
        </div>
        <p className="text-sm">{guide}</p>
        <p className="text-sm text-muted-foreground">{t(u.start)}</p>
        {listening && <p role="status" className="font-semibold">{t(u.listening)}</p>}
        {!voice && <p className="text-sm">{t(u.noVoice)}</p>}
        {pending && <div className="space-y-2 rounded-xl border bg-background p-3">
          <p className="font-semibold">{t(u.check)} {pending.label}{pending.value !== undefined ? `: ${pending.value}` : ""}</p>
          <div className="flex gap-2"><button type="button" onClick={confirm} className={btn}>{t(u.confirm)}</button><button type="button" onClick={() => setPending(null)} className={btn}>{t(u.cancel)}</button></div>
        </div>}
        {note && <p role="status" className="font-semibold">{note}</p>}
        <p className="text-xs text-muted-foreground">{t(u.browser)}</p>
      </div>
    </details>
  );
}
