// The owner's AI voice assistant: tap, speak a goal ("save money") or a task ("Ravi check expiry by 5 pm").
// Understanding is rules-based on the phone (rx-desk.ts goalFromSpeech / parseTaskSpeech): no paid AI service, and the
// person always confirms before anything is saved. Speech uses the browser's own recognition (asked once, see OnlineAsk).
import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { deskUi, goalFromSpeech, goalOf, TASK_KINDS } from "@/lib/rx-desk";
import { desk } from "./desk-shell";

/** Words that mean "give this work to someone" rather than "open a goal". */
const taskWord = /check|count|photo|record|verify|closing|register|supply|తనిఖీ|ఫోటో|లెక్క|నమోదు|ముగింపు|రిజిస్టర్|సరఫరా/i;

export function VoiceBar({ canDelegate }: { canDelegate: boolean }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState("");
  const [unclear, setUnclear] = useState(false);
  const handle = (s: string) => {
    const said = s.trim();
    if (!said) return;
    setHeard(said); setUnclear(false);
    if (canDelegate && taskWord.test(said)) { void navigate({ to: "/rx-desk/tasks", search: { say: said } }); return; }
    const g = goalFromSpeech(said);
    if (g) { void navigate({ to: "/rx-desk/goal/$goal", params: { goal: g } }); return; }
    setUnclear(true);
  };
  const v = useListen(lang, handle);
  return (
    <section className={`${desk.card} space-y-3 bg-gradient-to-br from-[#16201d] to-[#10201a]`} aria-label={t(deskUi.ask)}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={v.listening ? v.stop : v.listen} aria-pressed={v.listening}
          className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-3xl shadow-lg ${v.listening ? "animate-pulse bg-[#e5674f]" : "bg-[#2fbf71]"} text-[#06120c]`}>
          🎙️
        </button>
        <div className="min-w-0">
          <p className="text-lg font-extrabold">{v.listening ? t(deskUi.listening) : t(deskUi.ask)}</p>
          <p className={`text-sm ${desk.soft}`}>{t(canDelegate ? sayHint : sayHintStaff)}</p>
        </div>
      </div>
      <OnlineAsk v={v} />
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); handle(typed); setTyped(""); }}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t(typeHint)} className={desk.input} aria-label={t(typeHint)} />
        <button type="submit" className={`${desk.btn} ${desk.ghost}`}>→</button>
      </form>
      {heard ? <p className={`text-sm ${desk.soft}`}>“{heard}”</p> : null}
      {unclear ? <p className="text-sm font-semibold text-[#d9773a]">{t(deskUi.notUnderstood)}</p> : null}
    </section>
  );
}

const sayHint = { en: "Say a goal — “save money” — or give work — “Ravi check expiry by 5 pm”.", te: "లక్ష్యం చెప్పండి — “డబ్బు ఆదా” — లేదా పని ఇవ్వండి — “రవి 5 గంటలకు ఎక్స్‌పైరీ తనిఖీ”." };
const sayHintStaff = { en: "Say what you need — “expiry”, “shortage”.", te: "ఏం కావాలో చెప్పండి — “ఎక్స్‌పైరీ”, “కొరత”." };
const typeHint = { en: "Or type here", te: "లేదా ఇక్కడ టైప్ చేయండి" };

/** A tool link: the path may carry a query (/orders?task=dues). */
export function ToolLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const [path, query] = to.split("?");
  const search = Object.fromEntries(new URLSearchParams(query ?? ""));
  return <Link to={path as never} search={search as never} params={{} as never} className={className}>{children}</Link>;
}

export const goalTitle = (id: string, l: "en" | "te") => goalOf(id)?.title[l] ?? id;
export const kindTitle = (k: string, l: "en" | "te") => (k in TASK_KINDS ? TASK_KINDS[k as keyof typeof TASK_KINDS].title[l] : k);
