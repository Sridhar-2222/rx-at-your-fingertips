// Task cards. Staff: start → fill numbers / photo → submit (the database re-runs the checks). Owner/admin: see the
// evidence and the automatic check, then verify or send back. A staff member's "done" is never "verified" on its own:
// only an owner/admin who is not the assignee can verify (rxd_review_task), and a failed check needs a written reason.
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import {
  checkEvidence, evidenceFrom, isKind, isOverdue, problemText, STATUS_TEXT, TASK_KINDS, type TaskRow, type T,
} from "@/lib/rx-desk";
import {
  cancelTask, completeTask, errorCode, evidenceUrl, reviewTask, startTask, submitTask, uploadEvidence,
} from "@/lib/rx-desk-data";
import { desk, Notice } from "./desk-shell";

const p = (en: string, te: string): T => ({ en, te });
export const ERR: Record<string, T> = {
  setup_missing: p("Delegation is not switched on yet (owner approval pending).", "పని అప్పగింత ఇంకా ప్రారంభించలేదు (యజమాని అనుమతి కావాలి)."),
  not_allowed: p("You are not allowed to do this.", "ఇది చేయడానికి మీకు అనుమతి లేదు."),
  not_member: p("This person is not staff of this shop.", "ఈ వ్యక్తి ఈ షాప్ సిబ్బంది కాదు."),
  needs_pharmacist: p("Only a qualified pharmacist can be given this work.", "ఈ పని అర్హత గల ఫార్మసిస్ట్‌కు మాత్రమే."),
  bad_due: p("Pick a time within the next 31 days.", "రాబోయే 31 రోజుల్లో సమయం ఎంచుకోండి."),
  too_many: p("Too many open tasks. Close some first.", "తెరిచి ఉన్న పనులు చాలా ఉన్నాయి. కొన్ని ముగించండి."),
  bad_state: p("This task has moved on. Refresh.", "ఈ పని స్థితి మారింది. రిఫ్రెష్ చేయండి."),
  own_task: p("You cannot verify your own work.", "మీ పనిని మీరే నిర్ధారించలేరు."),
  reason_needed: p("Checks found problems: write why you still accept it.", "తనిఖీలో సమస్యలు: అయినా ఎందుకు అంగీకరిస్తున్నారో రాయండి."),
  bad_photo: p("A photo did not upload. Take it again.", "ఫోటో అప్‌లోడ్ కాలేదు. మళ్లీ తీయండి."),
  bad_evidence: p("Some numbers are not valid.", "కొన్ని సంఖ్యలు సరిగా లేవు."),
  task_not_verified: p("Verify the task first.", "ముందు పనిని నిర్ధారించండి."),
  already_recorded: p("Already recorded for this task.", "ఈ పనికి ఇప్పటికే నమోదైంది."),
  error: p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి."),
};
export const errText = (e: unknown) => ERR[errorCode(e)] ?? ERR["error"]!;

const when = (iso: string, l: "en" | "te") =>
  new Date(iso).toLocaleString(l === "te" ? "te-IN" : "en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function Head({ task, who }: { task: TaskRow; who?: string }) {
  const { lang, t } = useLang();
  const late = isOverdue(task);
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-[#2c3d37] px-2 py-0.5 text-xs font-bold">{t(STATUS_TEXT[task.status])}</span>
        {late ? <span className="rounded-full bg-[#e5674f] px-2 py-0.5 text-xs font-bold text-[#1a0905]">{lang === "te" ? "ఆలస్యం" : "Overdue"}</span> : null}
        {isKind(task.kind) && TASK_KINDS[task.kind].regulated ? <span className="rounded-full bg-[#e2b341] px-2 py-0.5 text-xs font-bold text-[#1a1405]">{lang === "te" ? "ఫార్మసిస్ట్ మాత్రమే" : "Pharmacist only"}</span> : null}
        {task.sent_back > 0 ? <span className="text-xs text-[#e2b341]">↩ {task.sent_back}</span> : null}
      </div>
      <p className="text-lg font-bold leading-snug">{isKind(task.kind) ? TASK_KINDS[task.kind].title[lang] : task.title}</p>
      <p className={`text-sm ${desk.soft}`}>{who ? `${who} · ` : ""}{lang === "te" ? "గడువు" : "Due"} {when(task.due_at, lang)}</p>
      {task.note ? <p className="text-sm">📝 {task.note}</p> : null}
    </div>
  );
}

function useTaskAction(business: string) {
  const qc = useQueryClient();
  return () => { void qc.invalidateQueries({ queryKey: ["rxd-tasks", business] }); void qc.invalidateQueries({ queryKey: ["rxd-brief", business] }); };
}

// ---------------- staff ----------------
export function StaffTaskCard({ task }: { task: TaskRow }) {
  const { lang, t } = useLang();
  const refresh = useTaskAction(task.business_id);
  const kind = isKind(task.kind) ? task.kind : "custom";
  const spec = TASK_KINDS[kind];
  const [typed, setTyped] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(task.evidence ?? {}).filter(([, v]) => typeof v === "number").map(([k, v]) => [k, String(v)])));
  const [text, setText] = useState(String(task.evidence?.[spec.text ?? "note"] ?? ""));
  const [unsure, setUnsure] = useState(false);
  const [photos, setPhotos] = useState<string[]>(task.photos ?? []);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<T | null>(null);
  const start = useMutation({ mutationFn: () => startTask(task.id), onSuccess: refresh, onError: (e) => setErr(errText(e)) });
  const ev = evidenceFrom(kind, typed, spec.text === "items_text" ? { items_text: text, unsure } : { note: text, unsure });
  const check = "error" in ev ? null : checkEvidence(kind, ev, photos.length);
  const submit = useMutation({
    mutationFn: () => { if ("error" in ev) throw new Error("bad_evidence"); return submitTask(task.id, ev, photos); },
    onSuccess: refresh, onError: (e) => setErr(errText(e)),
  });
  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true); setErr(null);
    try { for (const f of Array.from(files).slice(0, 10 - photos.length)) { const path = await uploadEvidence(task, f); setPhotos((x) => [...x, path]); } }
    catch { setErr(ERR["bad_photo"]!); }
    finally { setUploading(false); }
  }

  const open = task.status === "assigned" || task.status === "in_progress";
  return (
    <article className={`${desk.card} space-y-3 ${isOverdue(task) ? desk.must : desk.info}`}>
      <Head task={task} />
      {task.review_note && task.status !== "completed" ? <Notice tone="warn" text={`${lang === "te" ? "యజమాని" : "Owner"}: ${task.review_note}`} /> : null}
      {open ? <p className={`text-sm ${desk.soft}`}>{t(spec.how)}</p> : null}
      {task.status === "assigned" ? (
        <button type="button" disabled={start.isPending} onClick={() => start.mutate()} className={`${desk.btn} ${desk.green} w-full`}>▶ {lang === "te" ? "పని మొదలు" : "Start"}</button>
      ) : null}
      {task.status === "in_progress" ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setErr(null); submit.mutate(); }}>
          {spec.fields.map((fl) => (
            <label key={fl.id} className="block space-y-1">
              <span className="text-sm font-semibold">{t(fl.label)}{fl.required ? " *" : ""}</span>
              <input inputMode={fl.money ? "decimal" : "numeric"} value={typed[fl.id] ?? ""} onChange={(e) => setTyped((x) => ({ ...x, [fl.id]: e.target.value }))} className={desk.input} />
            </label>
          ))}
          {spec.text ? (
            <label className="block space-y-1">
              <span className="text-sm font-semibold">{spec.text === "items_text" ? (lang === "te" ? "అడిగిన మందులు (పేర్లు)" : "Medicines asked for (names)") : (lang === "te" ? "నోట్" : "Note")} *</span>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className={`${desk.input} py-2`} />
            </label>
          ) : null}
          <div className="space-y-2">
            <label className={`${desk.btn} ${desk.ghost} w-full cursor-pointer`}>
              📷 {uploading ? "…" : lang === "te" ? `ఫోటో తీయండి (${photos.length})` : `Take photo (${photos.length})`}
              <input type="file" accept="image/*,application/pdf" capture="environment" multiple hidden disabled={uploading || photos.length >= 10} onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
            {photos.length ? <button type="button" className={`text-sm underline ${desk.soft}`} onClick={() => setPhotos([])}>{lang === "te" ? "ఫోటోలు తీసివేయండి" : "Remove photos"}</button> : null}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unsure} onChange={(e) => setUnsure(e.target.checked)} className="h-5 w-5" /> {lang === "te" ? "ఖచ్చితంగా తెలియదు — యజమాని చూడాలి" : "Not sure — owner should look"}</label>
          {"error" in ev ? <Notice tone="bad" text={lang === "te" ? "సంఖ్య సరిగా లేదు (పూర్ణ సంఖ్య మాత్రమే)." : "A number is not valid (whole numbers only)."} /> : null}
          {check && !check.ok ? (
            <ul className="space-y-1 text-sm text-[#e2b341]">{check.problems.map((c) => <li key={c}>⚠ {t(problemText(c))}</li>)}</ul>
          ) : null}
          <button type="submit" disabled={submit.isPending || uploading || "error" in ev} className={`${desk.btn} ${desk.green} w-full`}>
            ✓ {lang === "te" ? "యజమానికి పంపండి" : "Send to owner"}
          </button>
          {check && !check.ok ? <p className={`text-xs ${desk.soft}`}>{lang === "te" ? "సమస్యలు ఉన్నా పంపవచ్చు; యజమాని చూస్తారు." : "You can still send; the owner will see the problems."}</p> : null}
        </form>
      ) : null}
      {task.status === "submitted" ? <Notice text={lang === "te" ? "పంపారు. యజమాని నిర్ధారణ కోసం వేచి ఉంది." : "Sent. Waiting for the owner to verify."} /> : null}
      {err ? <Notice tone="bad" text={t(err)} /> : null}
    </article>
  );
}

// ---------------- owner / admin ----------------
export function OwnerTaskCard({ task, who }: { task: TaskRow; who: string }) {
  const { lang, t } = useLang();
  const refresh = useTaskAction(task.business_id);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<T | null>(null);
  const [shown, setShown] = useState<string[]>([]);
  const ok = task.check_result?.ok !== false;
  const act = useMutation({
    mutationFn: (a: "verify" | "send_back" | "complete" | "cancel") =>
      a === "complete" ? completeTask(task.id) : a === "cancel" ? cancelTask(task.id, note) : reviewTask(task.id, a, note),
    onSuccess: () => { setNote(""); refresh(); }, onError: (e) => setErr(errText(e)),
  });
  const spec = isKind(task.kind) ? TASK_KINDS[task.kind] : null;
  const ev = task.evidence ?? {};
  async function showPhotos() { setShown((await Promise.all(task.photos.map(evidenceUrl))).filter((x): x is string => !!x)); }

  return (
    <article className={`${desk.card} space-y-3 ${!ok ? desk.must : task.status === "submitted" ? desk.should : desk.info}`}>
      <Head task={task} who={who} />
      {task.status === "submitted" || task.status === "verified" || task.status === "completed" ? (
        <div className="space-y-2 rounded-xl bg-[#0b110f] p-3 text-sm">
          {spec?.fields.map((fl) => (ev[fl.id] !== undefined ? <p key={fl.id}>{t(fl.label)}: <b>{fl.money ? `₹${Number(ev[fl.id]).toLocaleString("en-IN")}` : String(ev[fl.id])}</b></p> : null))}
          {ev["items_text"] ? <p>💊 {String(ev["items_text"])}</p> : null}
          {ev["note"] ? <p>📝 {String(ev["note"])}</p> : null}
          {task.photos.length ? (
            shown.length ? <div className="grid grid-cols-3 gap-2">{shown.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" className="aspect-square w-full rounded-lg object-cover" /></a>)}</div>
              : <button type="button" onClick={() => void showPhotos()} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>📷 {task.photos.length} {lang === "te" ? "ఫోటోలు చూడండి" : "photos — view"}</button>
          ) : <p className={desk.soft}>{lang === "te" ? "ఫోటో లేదు" : "No photo"}</p>}
          <p className={`font-semibold ${ok ? "text-[#2fbf71]" : "text-[#e5674f]"}`}>
            {ok ? (lang === "te" ? "✓ ఆటో తనిఖీ సరిపోయింది — ఇంకా మీరు నిర్ధారించాలి" : "✓ Automatic checks passed — still needs your verification")
              : (lang === "te" ? "⚠ ఆటో తనిఖీలో సమస్యలు:" : "⚠ Automatic checks found problems:")}
          </p>
          {!ok ? <ul className="list-disc pl-5">{task.check_result?.problems.map((c) => <li key={c}>{t(problemText(c))}</li>)}</ul> : null}
        </div>
      ) : null}

      {task.status === "submitted" ? (
        <div className="space-y-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={ok ? (lang === "te" ? "నోట్ (వెనక్కి పంపితే తప్పనిసరి)" : "Note (needed to send back)") : (lang === "te" ? "కారణం (తప్పనిసరి)" : "Reason (required)")} className={desk.input} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={act.isPending} onClick={() => act.mutate("verify")} className={`${desk.btn} ${desk.green}`}>✓ {lang === "te" ? "నిర్ధారించండి" : "Verify"}</button>
            <button type="button" disabled={act.isPending || note.trim().length < 3} onClick={() => act.mutate("send_back")} className={`${desk.btn} ${desk.ghost}`}>↩ {lang === "te" ? "వెనక్కి పంపండి" : "Send back"}</button>
          </div>
        </div>
      ) : null}
      {task.status === "verified" ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={act.isPending} onClick={() => act.mutate("complete")} className={`${desk.btn} ${desk.green}`}>✔ {lang === "te" ? "పూర్తి" : "Complete"}</button>
          <Link to="/rx-desk/benefits" search={{ task: task.id }} className={`${desk.btn} ${desk.ghost} text-sm`}>₹ {lang === "te" ? "లాభం నమోదు" : "Record benefit"}</Link>
        </div>
      ) : null}
      {task.status === "completed" ? (
        <Link to="/rx-desk/benefits" search={{ task: task.id }} className={`${desk.btn} ${desk.ghost} w-full text-sm`}>₹ {lang === "te" ? "లాభం నమోదు" : "Record benefit"}</Link>
      ) : null}
      {task.status === "assigned" || task.status === "in_progress" ? (
        <details className="text-sm">
          <summary className={`cursor-pointer ${desk.soft}`}>{lang === "te" ? "రద్దు చేయాలా?" : "Cancel this task?"}</summary>
          <div className="mt-2 flex gap-2">
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={lang === "te" ? "కారణం" : "Reason"} className={desk.input} />
            <button type="button" disabled={act.isPending || note.trim().length < 3} onClick={() => act.mutate("cancel")} className={`${desk.btn} ${desk.ghost}`}>{lang === "te" ? "రద్దు" : "Cancel"}</button>
          </div>
        </details>
      ) : null}
      {err ? <Notice tone="bad" text={t(err)} /> : null}
    </article>
  );
}
