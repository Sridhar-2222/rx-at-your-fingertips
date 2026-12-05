// Private business development diary (Chemist AI master structure, 5 Dec 2026; step 8 "review measurable
// improvements"). Kept only on this phone, per account and shop. Due reviews first; the chemist writes the new number and
// the improvement is shown only when both numbers exist (nothing is guessed).
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { DeskShell, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { reviewToCalendar, useDiary } from "@/components/rx-desk/diary-store";
import { useLang } from "@/lib/i18n";
import { problemOf } from "@/lib/chemist-quadrants";
import { dueForReview, improvement, isoDay, numberIn, type DiaryEntry } from "@/lib/business-diary";

export const Route = createFileRoute("/_authenticated/rx-desk_/diary")({
  head: () => ({ meta: [{ title: "My business diary — Rx Desk" }] }),
  component: DiaryPage,
});

const ui = {
  title: { en: "My business diary", te: "నా వ్యాపార డైరీ" },
  empty: { en: "Nothing yet. Tell the consultant what troubles you and choose a way out.", te: "ఇంకా ఏమీ లేదు. సలహాదారుకు మీ ఇబ్బంది చెప్పి ఒక పరిష్కారం ఎంచుకోండి." },
  consult: { en: "🤝 Talk to the consultant", te: "🤝 సలహాదారుతో మాట్లాడండి" },
  due: { en: "Review now", te: "ఇప్పుడు సమీక్ష" },
  active: { en: "In progress", te: "జరుగుతున్నవి" },
  closed: { en: "Finished", te: "పూర్తయినవి" },
  started: { en: "Started", te: "మొదలు" },
  review: { en: "Review", te: "సమీక్ష" },
  start: { en: "Start", te: "మొదట" },
  now: { en: "New number", te: "కొత్త సంఖ్య" },
  saveResult: { en: "✓ Save result", te: "✓ ఫలితం సేవ్" },
  better: { en: "Better", te: "మెరుగైంది" },
  notBetter: { en: "Not better yet — try another way out", te: "ఇంకా మెరుగవలేదు — ఇంకో పరిష్కారం ప్రయత్నించండి" },
  noCompare: { en: "Add both numbers to see the change.", te: "మార్పు చూడడానికి రెండు సంఖ్యలు రాయండి." },
  stop: { en: "Stop this", te: "ఇది ఆపు" },
  del: { en: "Delete", te: "తొలగించు" },
  another: { en: "Try another way out", te: "ఇంకో పరిష్కారం" },
  later: { en: "Review again in 14 days", te: "14 రోజుల తర్వాత మళ్ళీ" },
  badNumber: { en: "Write only a number.", te: "సంఖ్య మాత్రమే రాయండి." },
  privacy: { en: "Only on this phone. Nobody else sees it.", te: "ఈ ఫోన్‌లో మాత్రమే. ఇంకెవరూ చూడరు." },
};

function DiaryPage() {
  const { lang, t } = useLang();
  const { shop } = useDeskShop(null);
  const diary = useDiary(shop?.business_id);
  const today = isoDay(new Date());
  const due = diary.list.filter((e) => dueForReview(e, today));
  const active = diary.list.filter((e) => e.status === "active" && !dueForReview(e, today));
  const closed = diary.list.filter((e) => e.status !== "active");
  return (
    <DeskShell title={`📔 ${t(ui.title)}`}>
      <p className={`text-sm ${desk.soft}`}>🔒 {t(ui.privacy)}</p>
      {!diary.list.length ? (
        <div className={`${desk.card} space-y-3`}>
          <p>{t(ui.empty)}</p>
          <Link to={"/rx-desk/consult" as never} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.consult)}</Link>
        </div>
      ) : null}
      {[[ui.due, due], [ui.active, active], [ui.closed, closed]].map(([title, rows]) => (rows as DiaryEntry[]).length ? (
        <section key={(title as { en: string }).en} className="space-y-2">
          <h2 className={`text-sm font-bold uppercase tracking-wide ${desk.soft}`}>{t(title as { en: string; te: string })} ({(rows as DiaryEntry[]).length})</h2>
          {(rows as DiaryEntry[]).map((e) => <Row key={e.id} e={e} isDue={dueForReview(e, today)} save={diary.save} remove={diary.remove} />)}
        </section>
      ) : null)}
      {diary.list.length ? <Link to={"/rx-desk/consult" as never} className={`${desk.btn} ${desk.ghost} w-full`}>{t(ui.consult)}</Link> : null}
    </DeskShell>
  );
}

function Row({ e, isDue, save, remove }: { e: DiaryEntry; isDue: boolean; save: (e: DiaryEntry) => void; remove: (id: string) => void }) {
  const { lang, t } = useLang();
  const problem = problemOf(e.problemId);
  const sol = problem?.solutions.find((s) => s.title.en === e.solution);
  const [val, setVal] = useState(e.result === null ? "" : String(e.result));
  const [base, setBase] = useState(e.baseline === null ? "" : String(e.baseline));
  const [msg, setMsg] = useState("");
  const imp = improvement(e);
  function saveResult() {
    const r = numberIn(val), b = base.trim() ? numberIn(base) : null;
    if (r === null || (base.trim() && b === null)) { setMsg(t(ui.badNumber)); return; }
    setMsg(""); save({ ...e, result: r, baseline: b, status: "done" });
  }
  const addDays = (n: number) => new Date(Date.parse(`${isoDay(new Date())}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  return (
    <article className={`${desk.card} space-y-2 ${isDue ? "border-[#2b5aa0]" : ""}`}>
      <p className="font-extrabold leading-tight">{problem?.title[lang] ?? e.problemId}</p>
      <p className="text-sm">→ {sol?.title[lang] ?? e.solution}</p>
      <p className={`text-xs ${desk.soft}`}>{t(ui.started)} {e.startedOn} · {t(ui.review)} {e.reviewOn}{e.note ? ` · ${e.note}` : ""}</p>
      {problem ? <p className={`text-xs ${desk.soft}`}>📏 {problem.measure[lang]}</p> : null}
      {e.status === "active" ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-xs font-semibold">{t(ui.start)}<input inputMode="decimal" value={base} onChange={(x) => setBase(x.target.value)} className={desk.input} /></label>
            <label className="space-y-1 text-xs font-semibold">{t(ui.now)}<input inputMode="decimal" value={val} onChange={(x) => setVal(x.target.value)} className={desk.input} /></label>
          </div>
          {msg ? <Notice tone="bad" text={msg} /> : null}
          <button type="button" onClick={saveResult} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.saveResult)}</button>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <button type="button" onClick={() => { const n = { ...e, reviewOn: addDays(14) }; save(n); reviewToCalendar(n, problem?.title[lang] ?? ""); }} className={`${desk.btn} ${desk.ghost}`}>{t(ui.later)}</button>
            <button type="button" onClick={() => save({ ...e, status: "dropped" })} className={`${desk.btn} ${desk.ghost}`}>{t(ui.stop)}</button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {imp ? (
            <Notice tone={imp.better ? "info" : "warn"} text={`${imp.better ? `✅ ${t(ui.better)}` : t(ui.notBetter)}: ${e.baseline} → ${e.result}${imp.pct === null ? "" : ` (${imp.pct >= 0 ? "+" : "−"}${Math.abs(imp.pct).toFixed(0)}%)`}`} />
          ) : <p className={`text-xs ${desk.soft}`}>{e.status === "dropped" ? (lang === "te" ? "ఆపేశారు" : "Stopped") : t(ui.noCompare)}</p>}
          <div className="grid grid-cols-2 gap-2 text-sm">
            {problem ? <Link to={"/rx-desk/consult" as never} search={{ p: problem.id } as never} className={`${desk.btn} ${desk.ghost}`}>{t(ui.another)}</Link> : null}
            <button type="button" onClick={() => remove(e.id)} className={`${desk.btn} ${desk.ghost}`}>{t(ui.del)}</button>
          </div>
        </div>
      )}
    </article>
  );
}
