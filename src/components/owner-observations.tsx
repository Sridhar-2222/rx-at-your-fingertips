import { useEffect, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { Copy, ExternalLink, Save, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { observationsUi as ui } from "@/lib/owner-observations-content";
import { CHATGPT_OBSERVATIONS_URL, LOVABLE_OBSERVATIONS_URL, MAX_OBSERVATION_LENGTH, formatObservations, isObservationShareCancelled, observationDate, observationPath, readObservations, saveObservation, showsObservations, type Observation } from "@/lib/owner-observations";

export function OwnerObservations() {
  const path = observationPath(useLocation({ select: location => location.pathname }));
  const { session, ready } = useSession();
  if (!ready || !showsObservations(path)) return null;
  const userId = session?.user.id ?? null;
  return <Panel key={`${userId ?? "guest"}:${path}`} path={path} userId={userId} />;
}

function Panel({ path, userId }: { path: string; userId: string | null }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [notes, setNotes] = useState<Observation[]>([]);
  const [text, setText] = useState("");
  const [editPath, setEditPath] = useState(path);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [message, setMessage] = useState<{ en: string; te: string } | null>(null);
  const [fallback, setFallback] = useState("");
  const [handoff, setHandoff] = useState<"lovable" | "chatgpt" | null>(null);
  const [working, setWorking] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    try {
      const found = readObservations(window.localStorage, userId);
      setNotes(found); setText(found.find(note => note.path === path)?.text ?? "");
    } catch { setStorageError(true); }
    setLoaded(true);
    return () => { active.current = false; };
  }, [userId, path]);
  const saved = notes.find(note => note.path === editPath);
  const dirty = text !== (saved?.text ?? "");
  function selectPage(nextPath: string) {
    if (dirty && !window.confirm(t(ui.unsaved))) return;
    setEditPath(nextPath); setText(notes.find(note => note.path === nextPath)?.text ?? "");
    setMessage(null); setFallback(""); setHandoff(null);
  }
  function save() {
    try {
      setNotes(saveObservation(window.localStorage, userId, editPath, text, new Date()));
      setStorageError(false); setMessage(text.trim() ? ui.saved : ui.cleared);
    } catch { setStorageError(true); setMessage(null); }
  }
  function exportText() {
    return formatObservations(all ? notes : [{ path: editPath, text, savedAt: !dirty && saved ? saved.savedAt : new Date().toISOString() }], lang);
  }
  async function copy(destination?: "lovable" | "chatgpt") {
    const formatted = exportText();
    if (!formatted || working) return;
    setWorking(true); setMessage(null); setFallback(""); setHandoff(destination ?? null);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
      await navigator.clipboard.writeText(formatted);
      if (!active.current) return;
      setMessage(ui.copied);
      if (destination) {
        const tab = window.open(destination === "lovable" ? LOVABLE_OBSERVATIONS_URL : CHATGPT_OBSERVATIONS_URL, "_blank");
        if (tab) tab.opener = null;
        else setMessage(ui.popup);
      }
    } catch {
      if (!active.current) return;
      setFallback(formatted); setMessage(ui.fallback);
    } finally { if (active.current) setWorking(false); }
  }
  async function share() {
    const formatted = exportText();
    if (!formatted || working) return;
    setWorking(true); setMessage(null); setFallback(""); setHandoff(null);
    try {
      if (!navigator.share) throw new Error("share_unavailable");
      await navigator.share({ text: formatted });
      if (active.current) setMessage(ui.shared);
    } catch (error) {
      if (!active.current) return;
      if (isObservationShareCancelled(error)) setMessage(ui.cancelled);
      else {
        try {
          if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
          await navigator.clipboard.writeText(formatted);
          if (active.current) setMessage(ui.copied);
        } catch { if (active.current) { setMessage(ui.fallback); setFallback(formatted); } }
      }
    } finally { if (active.current) setWorking(false); }
  }
  const hasText = all ? notes.some(note => note.text.trim()) : !!text.trim();
  const control = "h-auto min-h-12 min-w-0 whitespace-normal px-3 py-2";
  return <aside className="mx-auto w-full max-w-3xl px-4 pb-6 print:hidden">
    <details className="border-t" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="min-h-12 cursor-pointer py-3 font-semibold text-primary">{t(ui.title)}</summary>
      {open && <div className="space-y-3 pb-2">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t(ui.title)}>
          <Button variant={all ? "outline" : "secondary"} className={control} aria-pressed={!all} onClick={() => { setAll(false); selectPage(path); }}>{t(ui.current)}</Button>
          <Button variant={all ? "secondary" : "outline"} className={control} aria-pressed={all} onClick={() => { setAll(true); setMessage(null); setFallback(""); setHandoff(null); }}>{t(ui.all)}</Button>
        </div>
        {all && <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{t(ui.allNote)}</p>
          {!notes.length && <p>{t(ui.empty)}</p>}
          <ul className="space-y-2">{notes.map(note => <li key={note.path} className="border-b pb-2">
            <Button variant="ghost" className={`${control} w-full justify-start text-left`} onClick={() => selectPage(note.path)}><span className="min-w-0 break-words">{note.path}<span className="block text-sm font-normal">{observationDate(note.savedAt, lang)}</span></span></Button>
            <p className="whitespace-pre-wrap break-words px-3 text-sm">{note.text}</p>
          </li>)}</ul>
        </div>}
        <p className="break-words text-sm font-semibold text-primary">{editPath}</p>
        <label className="block space-y-2"><span className="font-semibold">{t(ui.note)}</span>
          <Textarea value={text} maxLength={MAX_OBSERVATION_LENGTH} disabled={!loaded} onChange={event => { setText(event.target.value); setMessage(null); setFallback(""); setHandoff(null); }} className="min-h-36 text-base md:text-base" />
        </label>
        {dirty && <p className="text-sm text-muted-foreground">{t(ui.unsaved)}</p>}
        {!storageError && saved && <p className="text-sm">{t(ui.saved)} · {observationDate(saved.savedAt, lang)}</p>}
        {storageError && <p role="alert" className="font-semibold text-destructive">{t(ui.storageError)}</p>}
        <Button className={`${control} w-full`} disabled={!loaded || working} onClick={save}><Save aria-hidden />{t(ui.save)}</Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className={control} disabled={!hasText || working} onClick={() => void copy()}><Copy aria-hidden />{t(all ? ui.copyAll : ui.copy)}</Button>
          <Button variant="outline" className={control} disabled={!hasText || working} onClick={() => void share()}><Share2 aria-hidden />{t(all ? ui.shareAll : ui.share)}</Button>
          <Button variant="outline" className={control} disabled={!hasText || working} onClick={() => void copy("chatgpt")}><ExternalLink aria-hidden />{t(ui.chatgpt)}</Button>
          <Button variant="outline" className={control} disabled={!hasText || working} onClick={() => void copy("lovable")}><ExternalLink aria-hidden />{t(ui.lovable)}</Button>
        </div>
        {message && <p role="status" className="text-sm font-semibold">{t(message)}</p>}
        {fallback && <label className="block space-y-2"><span>{t(ui.selectable)}</span><Textarea readOnly value={fallback} className="min-h-40 text-base md:text-base" onFocus={event => event.currentTarget.select()} /></label>}
        {handoff && <div className="space-y-2">
          <p className="text-sm font-semibold">{t(handoff === "lovable" ? ui.pasteLovable : ui.pasteChatgpt)}</p>
          <Button asChild variant="outline" className={`${control} w-full`}><a href={handoff === "lovable" ? LOVABLE_OBSERVATIONS_URL : CHATGPT_OBSERVATIONS_URL} target="_blank" rel="noopener noreferrer">{t(handoff === "lovable" ? ui.openLovable : ui.openChatgpt)}<ExternalLink aria-hidden /></a></Button>
        </div>}
      </div>}
    </details>
  </aside>;
}