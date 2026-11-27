import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Mic, Square, X, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/hooks/use-session";
import { useMyShops } from "@/hooks/use-my-shops";
import { parseQuestion, type VoiceQuestion } from "@/lib/voice-answers";
import { answerQuestion } from "@/lib/voice-answer-data";
import { postGemma } from "@/lib/gemma-content";
import type { VoiceIntent, PhotoFind } from "@/lib/voice-ai";
import { findPhotos, type FoundDraft, type PhotoHit } from "@/lib/photo-find";
import { supabase } from "@/integrations/supabase/client";
import { VOICE_WAIT_MS, voiceChoices, voiceUi as u, type VoiceLanguage } from "@/lib/voice-assistant";

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start(): void; abort(): void;
};
type Target = { id: string; label: string; element: HTMLElement };
const visible = (e: HTMLElement) => e.isConnected && e.getClientRects().length > 0 && !e.closest("[hidden],[inert],[aria-hidden='true'],[data-voice-assistant]") && !e.matches(":disabled,[aria-disabled='true']");
const labelOf = (e: HTMLElement) => (e.getAttribute("aria-label") || e.textContent || "").replace(/\s+/g, " ").trim();
function targets(): Target[] {
  return Array.from(document.querySelectorAll<HTMLElement>("main button,main a[href],main summary"))
    .filter(visible).map((element, i) => ({ element, id: String(i), label: labelOf(element) }))
    .filter(c => c.label.length > 0 && c.label.length <= 100);
}

/** Device speech only for this first delivery. No AI, record writes, credential dictation or automatic submission. */
export function VoiceAssistant() {
  const { t, lang } = useLang();
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useSession();
  const [open, setOpen] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);
  const [language, setLanguage] = useState<VoiceLanguage>("te-IN");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [listening, setListening] = useState(false);
  const [choices, setChoices] = useState<Target[]>([]);
  const [pending, setPending] = useState<Target | null>(null);
  const shops = useMyShops();
  const shopList = (session ? shops.data ?? [] : []).filter((m) => ["chemist", "distributor"].includes(m.businesses?.kind ?? ""));
  const [shopId, setShopId] = useState("");
  const shop = shopList.find((m) => m.business_id === shopId)?.business_id ?? shopList[0]?.business_id ?? "";
  const [asked, setAsked] = useState<VoiceQuestion | null>(null);
  const [hits, setHits] = useState<(PhotoHit & { url: string | null })[]>([]);
  const [parties, setParties] = useState<{ id: string; name: string }[]>([]);
  const recognition = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  const epoch = useRef(0);
  const longPressed = useRef(false);
  const scope = `${location.pathname}:${location.searchStr}:${session?.user.id ?? "guest"}:${lang}`;
  function stop() {
    epoch.current++;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const r = recognition.current; recognition.current = null;
    if (r) { r.onresult = null; r.onerror = null; r.onend = null; try { r.abort(); } catch { /* ended */ } }
    window.speechSynthesis?.cancel(); setListening(false);
  }
  useEffect(() => {
    setLanguage(lang === "te" ? "te-IN" : "en-IN");
    setOpen(false); setText(""); setNote(""); setPending(null); setChoices([]); setParties([]); setAsked(null); setHits([]);
    const hide = () => { if (document.hidden) { stop(); setPending(null); setChoices([]); } };
    document.addEventListener("visibilitychange", hide);
    return () => { stop(); if (press.current) clearTimeout(press.current); document.removeEventListener("visibilitychange", hide); };
  }, [scope]);
  function speak(answer: string) {
    setNote(answer);
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(answer);
    speech.lang = language;
    window.speechSynthesis.speak(speech);
  }
  async function ask(q: VoiceQuestion, pickedId?: string) {
    const te = lang === "te" || language === "te-IN";
    setParties([]); setChoices([]); setPending(null); setAsked(q);
    setNote(te ? "చూస్తున్నాను…" : "Checking…");
    try {
      const r = await answerQuestion(q, shop, te, pickedId);
      if (r.choices?.length) setParties(r.choices);
      speak(r.text);
    } catch {
      speak(te ? "ఇప్పుడు చూడలేకపోయాను. మళ్ళీ ప్రయత్నించండి." : "Couldn't check right now. Please try again.");
    }
  }
  async function resolve(command: string) {
    const q = shop ? parseQuestion(command) : null;
    if (q) { void ask(q); return; }
    // Fixed rules did not understand: free Gemini Flash turns the words into a known read-only question (no shop data sent).
    // It may also pick one known page to open (opening changes nothing; the page keeps its own checks).
    if (command.trim()) {
      const te = lang === "te" || language === "te-IN";
      setNote(te ? "అర్థం చేసుకుంటున్నాను…" : "Understanding…");
      const r = await postGemma<{ intent: VoiceIntent | null }>("/api/voice-understand", { text: command.trim().slice(0, 300) });
      setNote("");
      const intent = r.ok ? r.data.intent : null;
      if (intent?.type === "question" && shop) { void ask(intent.question); return; }
      if (intent?.type === "find" && shop) { void showPhotos(intent.find, te); return; }
      if (intent?.type === "open") {
        speak(te ? `${intent.page.te} తెరుస్తున్నాను` : `Opening ${intent.page.en}`);
        setOpen(false);
        void navigate({ to: intent.page.path });
        return;
      }
    }
    pageActions(command);
  }
  // Saved photos (staff: own; owners/admins: whole shop); read-only; short signed links.
  async function showPhotos(f: PhotoFind, te: boolean) {
    setHits([]); setNote(te ? "ఫోటోలు వెతుకుతున్నాను…" : "Looking for photos…");
    // find_capture_photos: own captures for staff; the whole shop's product/bill captures for owners/admins (20261120090000).
    const rpc = supabase.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
    const { data, error } = await rpc("find_capture_photos", { p_business: shop });
    if (error) { setNote(""); speak(te ? "ఇప్పుడు చూడలేకపోయాను. మళ్ళీ ప్రయత్నించండి." : "Couldn't check right now. Please try again."); return; }
    const found = findPhotos((data ?? []) as unknown as FoundDraft[], f.what, f.words);
    const withUrls = await Promise.all(found.map(async (h) => {
      const path = h.paths[0];
      if (!path) return { ...h, url: null };
      const { data: signed } = await supabase.storage.from("chemist-captures").createSignedUrl(path, 300);
      return { ...h, url: signed?.signedUrl ?? null };
    }));
    setNote(""); setHits(withUrls);
    const first = withUrls[0];
    speak(!first ? (te ? `${f.words} ఫోటో దొరకలేదు.` : `No saved photo found for ${f.words}.`)
      : te ? `${withUrls.length} ఫోటోలు దొరికాయి. మొదటిది: ${first.title}. ${first.lines.join(", ")}`
           : `Found ${withUrls.length}. First: ${first.title}. ${first.lines.join(", ")}`);
  }
  function pageActions(command: string) {
    setPending(null); const available = targets();
    const found = voiceChoices(command, available);
    const matched = available.filter(a => found.some(f => f.id === a.id));
    if (matched.length === 1) { setPending(matched[0] ?? null); setChoices([]); speak(matched[0]?.label ?? ""); }
    else { setChoices((matched.length ? matched : available).slice(0, 4)); speak(t(matched.length ? u.choose : u.empty)); }
  }
  function listen() {
    stop(); setOpen(true); setPending(null); setChoices([]); setNote("");
    const w = window as Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { setNote(t(u.type)); return; }
    const current = epoch.current; let received = false;
    const r = new Ctor(); recognition.current = r;
    r.lang = language; r.continuous = false; r.interimResults = false;
    const fallback = () => { if (current !== epoch.current) return; stop(); setNote(t(u.type)); };
    r.onresult = e => {
      if (current !== epoch.current) return;
      const said = e.results[0]?.[0]?.transcript?.trim() ?? "";
      if (!said) { fallback(); return; }
      received = true; stop(); setText(said); void resolve(said);
    };
    r.onerror = fallback;
    r.onend = () => { if (!received) fallback(); };
    try { r.start(); setListening(true); timer.current = setTimeout(fallback, VOICE_WAIT_MS); }
    catch { fallback(); }
  }
  function confirm() {
    const action = pending; stop(); setPending(null);
    if (!action || !visible(action.element) || labelOf(action.element) !== action.label) { setNote(t(u.changed)); return; }
    setOpen(false); action.element.click();
  }
  const tap = "min-h-14 whitespace-normal break-words";
  if (location.pathname.startsWith("/transport")) return null; // transport app has its own trip voice (owner, 21 Nov 2026)
  if (location.pathname === "/p" || location.pathname.startsWith("/p/") || location.pathname === "/pages-privacy") return null; // Fingertip Pages is a jobs app with its own mics (Play listing: not a health app)
  return <div data-voice-assistant className="fixed bottom-4 right-4 z-50 max-w-[calc(100vw-2rem)]">
    {open && <section aria-label={t(u.title)} className="mb-3 max-h-[75dvh] w-80 max-w-full overflow-y-auto rounded-lg border border-input bg-background p-3 shadow-lg">
      <div className="flex items-center justify-between gap-2"><h2 className="font-bold text-primary">{t(u.title)}</h2><Button variant="ghost" className="h-14 w-14 shrink-0" aria-label={t(u.close)} onClick={() => { stop(); setOpen(false); setPending(null); }}><X /></Button></div>
      <Button variant="outline" className={`${tap} w-full`} onClick={() => setShowLanguage(v => !v)}><Languages />{t(u.language)}</Button>
      {showLanguage && <div className="mt-2 grid grid-cols-3 gap-1">{([['te-IN', 'తెలుగు'], ['hi-IN', 'हिन्दी'], ['en-IN', 'English']] as const).map(([code, label]) => <Button key={code} className={tap} variant={language === code ? "default" : "outline"} onClick={() => { stop(); setLanguage(code); setShowLanguage(false); }}>{label}</Button>)}</div>}
      <div className="my-3 flex gap-2"><Button className={`${tap} flex-1`} onClick={listening ? stop : listen}>{listening ? <Square /> : <Mic />}{t(listening ? u.stop : u.start)}</Button></div>
      {listening && <p role="status">{t(u.listening)}</p>}
      <form onSubmit={e => { e.preventDefault(); stop(); void resolve(text); }} className="space-y-2"><label className="block text-sm" htmlFor="voice-command">{t(u.command)}</label><input id="voice-command" autoComplete="off" value={text} onChange={e => setText(e.target.value)} maxLength={300} className="min-h-14 w-full rounded-md border border-input bg-background px-3" /><Button className={`${tap} w-full`} type="submit" disabled={!text.trim()}>{t(u.go)}</Button></form>
      {note && <p role="status" className="my-3 text-sm">{note}</p>}
      {shopList.length > 1 && <select aria-label="Shop" value={shop} onChange={e => setShopId(e.target.value)} className="mt-2 min-h-14 w-full rounded-md border border-input bg-background px-3">{shopList.map(m => <option key={m.business_id} value={m.business_id}>{m.businesses?.legal_name}</option>)}</select>}
      {parties.length > 0 && asked && <div className="grid grid-cols-2 gap-2">{parties.map(p => <Button key={p.id} variant="outline" className={tap} onClick={() => void ask(asked, p.id)}>{p.name}</Button>)}</div>}
      {hits.length > 0 && <ul className="mt-2 grid grid-cols-2 gap-2">{hits.map(h => <li key={h.id} className="overflow-hidden rounded-xl border bg-card">
        {h.url ? <a href={h.url} target="_blank" rel="noopener noreferrer"><img src={h.url} alt={h.title} className="h-28 w-full object-cover" /></a> : <div className="h-28 bg-secondary" />}
        <div className="p-2 text-xs"><p className="break-words font-semibold">{h.title}</p>{h.lines.map(l => <p key={l} className="text-muted-foreground">{l}</p>)}<p className="text-muted-foreground">{h.created_at.slice(0, 10)}</p></div>
      </li>)}</ul>}
      {choices.length > 0 && <div className="grid grid-cols-2 gap-2">{choices.map(c => <Button key={c.id} variant="outline" className={tap} onClick={() => { setChoices([]); setPending(c); }}>{c.label}</Button>)}</div>}
      {pending && <div className="mt-3 space-y-2"><p className="font-semibold">{pending.label}</p><div className="flex gap-2"><Button className={`${tap} flex-1`} onClick={confirm}>{t(u.confirm)}</Button><Button className={`${tap} flex-1`} variant="outline" onClick={() => setPending(null)}>{t(u.cancel)}</Button></div></div>}
      {session && location.pathname !== "/talk" && <Link to="/talk" onClick={() => { stop(); setOpen(false); }} className="mt-3 flex min-h-14 items-center justify-center rounded-md border-2 border-primary px-3 text-center font-bold text-primary">{t(u.talk)}</Link>}
      <p className="mt-3 text-xs text-muted-foreground">{t(u.privacy)}</p>
    </section>}
    <Button className="ml-auto flex h-14 w-14 rounded-full" aria-label={t(u.title)} title={t(u.title)}
      onPointerDown={() => { longPressed.current = false; press.current = setTimeout(() => { longPressed.current = true; setOpen(true); setShowLanguage(true); }, 600); }}
      onPointerUp={() => { if (press.current) clearTimeout(press.current); }} onPointerCancel={() => { if (press.current) clearTimeout(press.current); }}
      onClick={() => { if (longPressed.current) return; if (open) { stop(); setOpen(false); } else listen(); }}><Mic aria-hidden /></Button>
  </div>;
}