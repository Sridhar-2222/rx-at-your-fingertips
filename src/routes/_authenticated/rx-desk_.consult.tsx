// The AI business consultant (Chemist AI master structure, 5 Dec 2026). The owner's eight steps:
// 1 understand the objective or suffering, 2 possible causes, 3 alternative solutions, 4 the chemist chooses,
// 5 open the existing tool, 6 a plan, 7 reminders, 8 review the measured result (in the business diary).
// Understanding is by rules (lib/chemist-quadrants.ts matchProblems); only if they fail and the chemist taps
// "Ask free AI" do their words (nothing else) go to Google's free model via /api/consult-match. The diary stays on the phone.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DeskShell, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { ConsultBar, SolutionRow } from "@/components/rx-desk/quadrants";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { reviewToCalendar, useDiary } from "@/components/rx-desk/diary-store";
import { useLang } from "@/lib/i18n";
import { entryOf, matchProblems, problemOf, PROBLEMS, quadrantOf, STEPS, type Problem } from "@/lib/chemist-quadrants";
import { newEntry, numberIn, type DiaryEntry } from "@/lib/business-diary";
import { pageStays } from "@/lib/bot-only";
import { postGemma, gemmaErrors } from "@/lib/gemma-content";

type Search = { q?: string; p?: string };
export const Route = createFileRoute("/_authenticated/rx-desk_/consult")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s["q"] === "string" && s["q"].trim() ? { q: s["q"].slice(0, 300) } : {}),
    ...(typeof s["p"] === "string" && problemOf(s["p"]) ? { p: s["p"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Business consultant — Rx Desk" }] }),
  component: ConsultPage,
});

const ui = {
  title: { en: "Business consultant", te: "వ్యాపార సలహాదారు" },
  heard: { en: "You said", te: "మీరు చెప్పింది" },
  isIt: { en: "Is it one of these?", te: "ఇవాటిలో ఏదైనా?" },
  notUnderstood: { en: "I did not understand that yet.", te: "అది ఇంకా అర్థం కాలేదు." },
  askAi: { en: "Ask free AI to understand (only these words go to Google)", te: "ఉచిత AI ని అడగండి (ఈ మాటలే Google కు వెళ్తాయి)" },
  aiNone: { en: "The AI found no match either. Pick an area below.", te: "AI కి కూడా సరిపోలలేదు. కింద ఒక విభాగం ఎంచుకోండి." },
  browse: { en: "Or open an area", te: "లేదా ఒక విభాగం తెరవండి" },
  causesQ: { en: "Which of these happen in your shop? (tick any)", te: "మీ షాపులో ఇవాటిలో ఏవి జరుగుతున్నాయి? (టిక్ చేయండి)" },
  next: { en: "Next", te: "తర్వాత" },
  choose: { en: "Choose the one that suits your shop. There is no single right way.", te: "మీ షాపుకు సరిపోయేది ఎంచుకోండి. ఒకే సరైన మార్గం లేదు." },
  pick: { en: "Choose this", te: "ఇది ఎంచుకో" },
  chosen: { en: "Your choice", te: "మీ ఎంపిక" },
  open: { en: "Open the tool now", te: "సాధనం ఇప్పుడు తెరవండి" },
  plan: { en: "Plan", te: "ప్రణాళిక" },
  baseline: { en: "Today's number (optional)", te: "ఈరోజు సంఖ్య (ఐచ్ఛికం)" },
  reviewIn: { en: "Review after", te: "సమీక్ష ఎప్పుడు" },
  days: { en: "days", te: "రోజులు" },
  note: { en: "Note for yourself (optional)", te: "మీ కోసం నోట్ (ఐచ్ఛికం)" },
  save: { en: "✓ Save to my diary", te: "✓ నా డైరీలో సేవ్" },
  saved: { en: "Saved in your diary on this phone.", te: "ఈ ఫోన్‌లో మీ డైరీలో సేవ్ అయింది." },
  calendar: { en: "📅 Remind me on the review day (phone calendar)", te: "📅 సమీక్ష రోజు గుర్తు చేయి (ఫోన్ క్యాలెండర్)" },
  staff: { en: "👥 Give it to staff as a task", te: "👥 సిబ్బందికి పనిగా ఇవ్వండి" },
  reviewText: { en: "On the review day open your diary and write the new number. It shows whether this helped.", te: "సమీక్ష రోజు డైరీ తెరిచి కొత్త సంఖ్య రాయండి. ఇది సహాయపడిందో చూపిస్తుంది." },
  diary: { en: "📔 Open my business diary", te: "📔 నా వ్యాపార డైరీ తెరవండి" },
  again: { en: "Start again", te: "మళ్ళీ మొదలు" },
  badNumber: { en: "Write only a number, or leave it empty.", te: "సంఖ్య మాత్రమే రాయండి, లేదా ఖాళీగా వదలండి." },
  privacy: { en: "The diary is kept only on this phone.", te: "డైరీ ఈ ఫోన్‌లో మాత్రమే ఉంటుంది." },
};

function ConsultPage() {
  const search = Route.useSearch();
  const { lang, t } = useLang();
  const { shop, isAdmin } = useDeskShop(null);
  const diary = useDiary(shop?.business_id);
  const [problem, setProblem] = useState<Problem | null>(search.p ? problemOf(search.p)! : null);
  const [step, setStep] = useState(search.p ? 1 : 0);
  const [ticked, setTicked] = useState<number[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [baseline, setBaseline] = useState("");
  const [days, setDays] = useState(14);
  const [note, setNote] = useState("");
  const [problemMsg, setProblemMsg] = useState("");
  const [aiIds, setAiIds] = useState<string[] | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");

  // A new question or problem from the URL starts a fresh consultation.
  useEffect(() => {
    setProblem(search.p ? problemOf(search.p)! : null); setStep(search.p ? 1 : 0);
    setTicked([]); setChoice(null); setEntry(null); setAiIds(null); setAiError(""); setProblemMsg("");
  }, [search.q, search.p]);

  const matches = search.q ? matchProblems(search.q) : [];
  const fromAi = (aiIds ?? []).map((id) => problemOf(id)!).filter(Boolean);
  const pickProblem = (x: Problem) => { setProblem(x); setStep(1); };
  const solution = problem && choice !== null ? problem.solutions[choice]! : null;

  async function askAi() {
    if (!search.q) return;
    setAiBusy(true); setAiError("");
    const r = await postGemma<{ ids: string[] }>("/api/consult-match", { text: search.q });
    setAiBusy(false);
    if (r.ok) setAiIds(r.data.ids); else setAiError(t(gemmaErrors[r.error]));
  }

  function choose(i: number) {
    if (!problem) return;
    setChoice(i);
    const e = newEntry({ problemId: problem.id, solution: problem.solutions[i]!.title.en, lowerIsBetter: !!problem.lowerIsBetter, days });
    setEntry(e); diary.save(e); setStep(3);
  }
  function savePlan() {
    if (!entry || !problem) return;
    const b = baseline.trim() ? numberIn(baseline) : null;
    if (baseline.trim() && b === null) { setProblemMsg(t(ui.badNumber)); return; }
    setProblemMsg("");
    const e = { ...newEntry({ problemId: problem.id, solution: entry.solution, lowerIsBetter: !!problem.lowerIsBetter, baseline: b, days, note }, new Date(), entry.id) };
    setEntry(e); diary.save(e); setStep(6);
  }

  const card = (active: boolean) => `${desk.card} space-y-3 ${active ? "border-[#2b5aa0]" : "opacity-90"}`;
  return (
    <DeskShell title={`🤝 ${t(ui.title)}`}>
      <ol className="flex flex-wrap gap-1" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={i} title={s[lang]} className={`grid h-7 min-w-7 place-items-center rounded-full px-2 text-xs font-bold ${i === step ? "bg-[#2b5aa0] text-white" : i < step ? "bg-[#1d3b2c] text-[#9fe3bd]" : "bg-[#16201d] text-[#6f8579]"}`}>{i + 1}</li>
        ))}
      </ol>
      <p className={`text-sm font-bold ${desk.soft}`}>{step + 1}. {STEPS[step]![lang]}</p>

      {step === 0 ? (
        <>
          {search.q ? <p className="text-sm"><span className={desk.soft}>{t(ui.heard)}:</span> “{search.q}”</p> : null}
          {matches.length || fromAi.length ? (
            <section className={card(true)}>
              <h2 className="font-extrabold">{t(ui.isIt)}</h2>
              {[...matches, ...fromAi.filter((x) => !matches.includes(x))].map((x) => (
                <button key={x.id} type="button" onClick={() => pickProblem(x)} className={`${desk.btn} ${desk.ghost} w-full justify-between text-left`}>
                  <span>{x.title[lang]}</span><span className={`text-xs ${desk.soft}`}>{entryOf(x.entry)!.title[lang]}</span>
                </button>
              ))}
            </section>
          ) : search.q ? (
            <section className={card(true)}>
              <p className="font-semibold">{t(ui.notUnderstood)}</p>
              {aiIds === null ? (
                <button type="button" disabled={aiBusy} onClick={() => void askAi()} className={`${desk.btn} ${desk.ghost} w-full`}>{aiBusy ? "…" : `✨ ${t(ui.askAi)}`}</button>
              ) : <p className={`text-sm ${desk.soft}`}>{t(ui.aiNone)}</p>}
              {aiError ? <Notice tone="warn" text={aiError} /> : null}
            </section>
          ) : null}
          <ConsultBar canDelegate={isAdmin} />
          <section className="space-y-2">
            <h2 className={`text-sm font-bold ${desk.soft}`}>{t(ui.browse)}</h2>
            <div className="grid grid-cols-2 gap-2">
              {PROBLEMS.filter((x, i, all) => all.findIndex((y) => y.entry === x.entry) === i).map((x) => {
                const e = entryOf(x.entry)!;
                return <Link key={e.id} to={"/rx-desk/q/$entry" as never} params={{ entry: e.id } as never} className={`${desk.btn} ${desk.ghost} text-sm`}>{e.icon} {e.title[lang]}</Link>;
              })}
            </div>
          </section>
        </>
      ) : problem ? (
        <>
          <section className={card(false)}>
            <p className="text-xs font-bold text-[#8fb4e8]">{quadrantOf(entryOf(problem.entry)!.quadrant)!.title[lang]} · {entryOf(problem.entry)!.title[lang]}</p>
            <h2 className="text-lg font-extrabold">{problem.title[lang]}</h2>
          </section>

          {step === 1 ? (
            <section className={card(true)}>
              <h3 className="font-bold">{t(ui.causesQ)}</h3>
              {problem.causes.map((c, i) => (
                <label key={i} className="flex min-h-12 items-center gap-3 rounded-xl border border-[#24332e] px-3">
                  <input type="checkbox" className="h-5 w-5" checked={ticked.includes(i)} onChange={() => setTicked((v) => (v.includes(i) ? v.filter((x) => x !== i) : [...v, i]))} />
                  <span>{c[lang]}</span>
                </label>
              ))}
              <button type="button" onClick={() => setStep(2)} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.next)} →</button>
            </section>
          ) : null}

          {step === 2 ? (
            <section className={card(true)}>
              <p className="text-sm">{t(ui.choose)}</p>
              {problem.solutions.map((sol, i) => {
                const usable = !!sol.to && (!sol.owner || isAdmin) && pageStays(sol.to.split("?")[0]!);
                return (
                  <div key={sol.title.en} className="space-y-2 rounded-xl border border-[#24332e] p-3">
                    <p className="font-bold leading-tight">{String.fromCharCode(65 + i)}. {sol.title[lang]}</p>
                    <SolutionRow tool={sol} isAdmin={isAdmin} />
                    {usable ? <button type="button" onClick={() => choose(i)} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.pick)}</button> : null}
                  </div>
                );
              })}
            </section>
          ) : null}

          {step >= 3 && solution ? (
            <section className={card(step === 3 || step === 4)}>
              <p className={`text-xs font-bold ${desk.soft}`}>{t(ui.chosen)}</p>
              <p className="text-lg font-extrabold">{solution.title[lang]}</p>
              <p className={`text-sm ${desk.soft}`}>{solution.how[lang]}</p>
              {solution.to ? <ToolLink to={solution.to} className={`${desk.btn} ${desk.green} w-full`}>🚀 {t(ui.open)}</ToolLink> : null}
              {step < 5 ? <button type="button" onClick={() => setStep(5)} className={`${desk.btn} ${desk.ghost} w-full`}>{t(ui.plan)} →</button> : null}
              <p className={`text-xs ${desk.soft}`}>{t(ui.saved)}</p>
            </section>
          ) : null}

          {step === 5 && entry ? (
            <section className={card(true)}>
              <h3 className="font-extrabold">{t(ui.plan)}</h3>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li>{lang === "te" ? "ఈరోజే సాధనం తెరిచి మొదటి పని చేయండి." : "Open the tool today and do the first step."}</li>
                {isAdmin ? <li>{lang === "te" ? "అవసరమైతే సిబ్బందికి పనిగా ఇవ్వండి." : "Hand it to staff if it helps."}</li> : null}
                <li>{lang === "te" ? `సమీక్ష రోజు కొలవండి: ${problem.measure.te}` : `On the review day measure: ${problem.measure.en}`}</li>
              </ol>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(ui.baseline)} — {problem.measure[lang]}</span>
                <input inputMode="decimal" value={baseline} onChange={(e) => setBaseline(e.target.value)} className={desk.input} />
              </label>
              <div className="space-y-1">
                <span className="text-sm font-semibold">{t(ui.reviewIn)}</span>
                <div className="grid grid-cols-3 gap-2">
                  {[7, 14, 30].map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`${desk.btn} ${days === d ? desk.green : desk.ghost}`}>{d} {t(ui.days)}</button>)}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{t(ui.note)}</span>
                <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className={desk.input} />
              </label>
              {problemMsg ? <Notice tone="bad" text={problemMsg} /> : null}
              <button type="button" onClick={savePlan} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.save)}</button>
              <p className={`text-xs ${desk.soft}`}>{t(ui.privacy)}</p>
            </section>
          ) : null}

          {step >= 6 && entry ? (
            <section className={card(true)}>
              <Notice text={`${t(ui.saved)} ${lang === "te" ? "సమీక్ష" : "Review"}: ${entry.reviewOn}`} />
              <button type="button" onClick={() => reviewToCalendar(entry, `${problem.title[lang]} — ${solution?.title[lang] ?? ""}`)} className={`${desk.btn} ${desk.ghost} w-full`}>{t(ui.calendar)}</button>
              {isAdmin && solution ? (
                <Link to="/rx-desk/tasks" search={{ say: solution.title[lang] } as never} className={`${desk.btn} ${desk.ghost} w-full`}>{t(ui.staff)}</Link>
              ) : null}
              <p className="text-sm">{t(ui.reviewText)}</p>
              <Link to={"/rx-desk/diary" as never} onClick={() => setStep(7)} className={`${desk.btn} ${desk.green} w-full`}>{t(ui.diary)}</Link>
            </section>
          ) : null}

          <Link to={"/rx-desk/consult" as never} search={{} as never} className={`block text-center text-sm font-bold ${desk.soft}`}>↺ {t(ui.again)}</Link>
        </>
      ) : null}
    </DeskShell>
  );
}
