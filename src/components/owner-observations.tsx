import { useEffect, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { Copy, ExternalLink, Save, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { observationsUi as ui } from "@/lib/owner-observations-content";
import { CHATGPT_OBSERVATIONS_URL, LOVABLE_OBSERVATIONS_URL, MAX_OBSERVATION_LENGTH, formatObservations, isObservationShareCancelled, observationDate, observationPath, readObservations, saveObservation, showsObservations, type Observation } from "@/lib/owner-observations";
import { loadImprovementObservations, saveImprovementObservation, type ImprovementObservation, type ImprovementPriority } from "@/lib/improvement-register";

const priorities: ImprovementPriority[] = ["low", "medium", "high", "critical"];
const emptyFields = { department: "", service: "", responsibility: "", external_dependency: "", priority: "medium" as ImprovementPriority };

export function OwnerObservations() {
  const path = observationPath(useLocation({ select: location => location.pathname }));
  const { session, ready } = useSession();
  if (!ready || !showsObservations(path)) return null;
  return <Panel key={`${session?.user.id ?? "guest"}:${path}`} path={path} userId={session?.user.id ?? null} />;
}

function Panel({ path, userId }: { path: string; userId: string | null }) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [notes, setNotes] = useState<Observation[]>([]);
  const [remote, setRemote] = useState<ImprovementObservation[]>([]);
  const [text, setText] = useState("");
  const [editPath, setEditPath] = useState(path);
  const [fields, setFields] = useState(emptyFields);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [message, setMessage] = useState<{ en: string; te: string } | null>(null);
  const [fallback, setFallback] = useState("");
  const [handoff, setHandoff] = useState<"lovable" | "chatgpt" | null>(null);
  const [working, setWorking] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    void (async () => {
      try {
        if (userId) {
          const found = await loadImprovementObservations(true);
          if (!active.current) return;
          setRemote(found); const current = found.find(note => note.route === path);
          setText(current?.observation ?? ""); setFields({ department: current?.department ?? "", service: current?.service ?? "", responsibility: current?.responsibility ?? "", external_dependency: current?.external_dependency ?? "", priority: current?.priority ?? "medium" });
        } else {
          const found = readObservations(window.localStorage, null); setNotes(found); setText(found.find(note => note.path === path)?.text ?? "");
        }
      } catch { setStorageError(true); } finally { if (active.current) setLoaded(true); }
    })();
    return () => { active.current = false; };
  }, [userId, path]);
  const saved = userId ? remote.find(note => note.route === editPath) : notes.find(note => note.path === editPath);
  const metadataDirty = !!userId && JSON.stringify(fields) !== JSON.stringify(saved && "department" in saved ? { department: saved.department, service: saved.service, responsibility: saved.responsibility, external_dependency: saved.external_dependency ?? "", priority: saved.priority } : emptyFields);
  const dirty = metadataDirty || text !== (userId ? (saved as ImprovementObservation | undefined)?.observation ?? "" : (saved as Observation | undefined)?.text ?? "");
  function selectPage(nextPath: string) { if (dirty && !window.confirm(t(ui.unsaved))) return; setEditPath(nextPath); const found = userId ? remote.find(note => note.route === nextPath) : notes.find(note => note.path === nextPath); setText(userId ? (found as ImprovementObservation | undefined)?.observation ?? "" : (found as Observation | undefined)?.text ?? ""); if (userId) { const row = found as ImprovementObservation | undefined; setFields({ department: row?.department ?? "", service: row?.service ?? "", responsibility: row?.responsibility ?? "", external_dependency: row?.external_dependency ?? "", priority: row?.priority ?? "medium" }); } setMessage(null); }
  async function save() {
    setWorking(true); setMessage(null);
    try {
      if (userId) { const savedRow = await saveImprovementObservation({ route: editPath, observation: text, ...fields, external_dependency: fields.external_dependency || null, status: saved && "status" in saved ? saved.status : "pending", developer_response: saved && "developer_response" in saved ? saved.developer_response : null, resolution_notes: saved && "resolution_notes" in saved ? saved.resolution_notes : null }, (saved as ImprovementObservation | undefined)?.id); if (!active.current) return; setRemote(current => [savedRow, ...current.filter(note => note.id !== savedRow.id)]); setStorageError(false); setMessage(ui.savedRemote); }
      else { setNotes(saveObservation(window.localStorage, null, editPath, text, new Date())); setStorageError(false); setMessage(text.trim() ? ui.saved : ui.cleared); }
    } catch { if (active.current) { setStorageError(true); setMessage(null); } } finally { if (active.current) setWorking(false); }
  }
  const exportNotes = all ? (userId ? remote.map(note => ({ path: note.route, text: note.observation, savedAt: note.updated_at })) : notes) : [{ path: editPath, text, savedAt: new Date().toISOString() }];
  async function handoffCopy(destination?: "lovable" | "chatgpt") { const formatted = formatObservations(exportNotes, lang); if (!formatted || working) return; setWorking(true); try { await navigator.clipboard.writeText(formatted); setMessage(ui.copied); if (destination) { const tab = window.open(destination === "lovable" ? LOVABLE_OBSERVATIONS_URL : CHATGPT_OBSERVATIONS_URL, "_blank"); if (tab) tab.opener = null; else setMessage(ui.popup); } } catch { setFallback(formatted); setMessage(ui.fallback); } finally { setWorking(false); } }
  async function share() { const formatted = formatObservations(exportNotes, lang); if (!formatted || working) return; setWorking(true); try { if (!navigator.share) throw new Error(); await navigator.share({ text: formatted }); setMessage(ui.shared); } catch (error) { if (!isObservationShareCancelled(error)) await handoffCopy(); } finally { setWorking(false); } }
  const control = "h-auto min-h-12 min-w-0 whitespace-normal px-3 py-2";
  return <aside className="mx-auto w-full max-w-3xl px-4 pb-6 print:hidden"><details className="border-t" onToggle={event => setOpen(event.currentTarget.open)}><summary className="min-h-12 cursor-pointer py-3 font-semibold text-primary">{t(ui.title)}</summary>{open && <div className="space-y-3 pb-2"><div className="grid grid-cols-2 gap-2"><Button variant={all ? "outline" : "secondary"} className={control} onClick={() => { setAll(false); selectPage(path); }}>{t(ui.current)}</Button><Button variant={all ? "secondary" : "outline"} className={control} onClick={() => setAll(true)}>{t(ui.all)}</Button></div>{all && <ul className="space-y-2">{(userId ? remote.map(note => ({ path: note.route, text: note.observation, savedAt: note.updated_at })) : notes).map(note => <li key={note.path} className="border-b pb-2"><Button variant="ghost" className={`${control} w-full justify-start text-left`} onClick={() => selectPage(note.path)}>{note.path}</Button><p className="whitespace-pre-wrap break-words px-3 text-sm">{note.text}</p></li>)}</ul>}<p className="break-words text-sm font-semibold text-primary">{editPath}</p>{userId && <div className="grid gap-2 sm:grid-cols-2"><Input aria-label="Department" placeholder="Department" value={fields.department} disabled={!loaded || working} onChange={e => setFields(f => ({ ...f, department: e.target.value }))} /><Input aria-label="Service" placeholder="Service" value={fields.service} disabled={!loaded || working} onChange={e => setFields(f => ({ ...f, service: e.target.value }))} /><Input aria-label="Responsibility" placeholder="Responsibility" value={fields.responsibility} disabled={!loaded || working} onChange={e => setFields(f => ({ ...f, responsibility: e.target.value }))} /><Input aria-label="External dependency" placeholder="External dependency" value={fields.external_dependency} disabled={!loaded || working} onChange={e => setFields(f => ({ ...f, external_dependency: e.target.value }))} /><select aria-label="Priority" disabled={!loaded || working} className="min-h-12 rounded-lg border-2 border-input bg-background px-3" value={fields.priority} onChange={e => setFields(f => ({ ...f, priority: e.target.value as ImprovementPriority }))}>{priorities.map(priority => <option key={priority} value={priority}>{priority}</option>)}</select></div>}<p className="text-sm text-muted-foreground">{t(userId ? ui.remoteNote : ui.allNote)}</p><label className="block text-sm font-semibold">{t(ui.note)}<Textarea aria-label={t(ui.note)} value={text} maxLength={MAX_OBSERVATION_LENGTH} disabled={!loaded || working} onChange={e => { setText(e.target.value); setMessage(null); }} className="min-h-36 text-base md:text-base" /></label>{dirty && <p className="text-sm text-muted-foreground">{t(ui.unsaved)}</p>}{storageError && <p role="alert" className="font-semibold text-destructive">{t(userId ? ui.remoteError : ui.storageError)}</p>}<Button className={`${control} w-full`} disabled={!loaded || working || (!!userId && !text.trim())} onClick={() => void save()}><Save aria-hidden />{t(ui.save)}</Button><div className="grid grid-cols-2 gap-2"><Button variant="outline" className={control} disabled={!text.trim() || working} onClick={() => void handoffCopy()}><Copy aria-hidden />{t(all ? ui.copyAll : ui.copy)}</Button><Button variant="outline" className={control} disabled={!text.trim() || working} onClick={() => void share()}><Share2 aria-hidden />{t(all ? ui.shareAll : ui.share)}</Button><Button variant="outline" className={control} disabled={!text.trim() || working} onClick={() => void handoffCopy("chatgpt")}><ExternalLink aria-hidden />{t(ui.chatgpt)}</Button><Button variant="outline" className={control} disabled={!text.trim() || working} onClick={() => void handoffCopy("lovable")}><ExternalLink aria-hidden />{t(ui.lovable)}</Button></div>{message && <p role="status" className="text-sm font-semibold">{t(message)}</p>}{fallback && <Textarea readOnly value={fallback} className="min-h-40" onFocus={e => e.currentTarget.select()} />}{handoff && <a href={handoff === "lovable" ? LOVABLE_OBSERVATIONS_URL : CHATGPT_OBSERVATIONS_URL} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden /> {handoff}</a>}</div>}</details></aside>;
}

