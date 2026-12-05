// Chemist AI master structure (5 Dec 2026): the one AI business consultant bar and the four quadrants / eight entries.
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { desk } from "@/components/rx-desk/desk-shell";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { entryOf, QUADRANTS, type Solution } from "@/lib/chemist-quadrants";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { pageStays } from "@/lib/bot-only";
import { deskUi } from "@/lib/rx-desk";

const taskWord = /\b(check|count|photo|record|verify|closing|register|supply)\b.*\b(by|today|tomorrow|before)\b|తనిఖీ.*(గంటలకు|ఈరోజు|రేపు)/i;

export const consultUi = {
  title: { en: "Your business consultant", te: "మీ వ్యాపార సలహాదారు" },
  ask: { en: "Tell me what you want or what troubles you", te: "మీకు ఏం కావాలో, ఏం ఇబ్బందో చెప్పండి" },
  hint: { en: "e.g. “staff cannot find medicines”, “no money left”, “sales falling”", te: "ఉదా: “మందులు దొరకడం లేదు”, “డబ్బు మిగలడం లేదు”, “అమ్మకాలు తగ్గాయి”" },
  listening: { en: "Listening…", te: "వింటున్నాను…" },
  type: { en: "Or type here", te: "లేదా ఇక్కడ టైప్ చేయండి" },
  diary: { en: "My business diary", te: "నా వ్యాపార డైరీ" },
};

/** The prominent Telugu/English consultant: speak or type the objective; the consult page does the rest. */
export function ConsultBar({ canDelegate = true }: { canDelegate?: boolean }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const [typed, setTyped] = useState("");
  const go = (s: string) => {
    const said = s.trim();
    if (!said) return;
    // "Ravi check expiry by 5 pm" is work for staff, as before.
    if (canDelegate && taskWord.test(said)) { void navigate({ to: "/rx-desk/tasks", search: { say: said } as never }); return; }
    void navigate({ to: "/rx-desk/consult", search: { q: said } as never });
  };
  const v = useListen(lang, go);
  return (
    <section className="space-y-3 rounded-2xl border border-[#2b5aa0] bg-gradient-to-br from-[#122441] to-[#0f1a2c] p-4" aria-label={t(consultUi.title)}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={v.listening ? v.stop : v.listen} aria-pressed={v.listening} aria-label={t(consultUi.ask)}
          className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-3xl shadow-lg ${v.listening ? "animate-pulse bg-[#e5674f]" : "bg-[#2fbf71]"} text-[#06120c]`}>
          🎙️
        </button>
        <div className="min-w-0">
          <p className="text-lg font-extrabold leading-tight">🤝 {t(consultUi.title)}</p>
          <p className="text-sm font-semibold">{v.listening ? t(consultUi.listening) : t(consultUi.ask)}</p>
          <p className={`text-xs ${desk.soft}`}>{t(consultUi.hint)}</p>
        </div>
      </div>
      <OnlineAsk v={v} />
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); go(typed); setTyped(""); }}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t(consultUi.type)} className={desk.input} aria-label={t(consultUi.type)} />
        <button type="submit" className={`${desk.btn} ${desk.green}`}>→</button>
      </form>
      <Link to={"/rx-desk/diary" as never} className={`text-sm font-bold text-[#7fb2ff]`}>📔 {t(consultUi.diary)} →</Link>
    </section>
  );
}

/** Four quadrants, two big entry buttons each. Telugu first, English below (or the other way round in English). */
export function QuadrantGrid() {
  const { lang } = useLang();
  const other = lang === "te" ? "en" : "te";
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Quadrants">
      {QUADRANTS.map((q) => (
        <section key={q.id} className="space-y-2 rounded-2xl border p-3" style={{ borderColor: q.tone, background: `linear-gradient(160deg, ${q.tone}55, #121a24)` }}>
          <h2 className="flex items-center gap-2 text-base font-extrabold leading-tight">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-lg" style={{ background: q.tone }} aria-hidden>{q.icon}</span>
            <span>{q.title[lang]}<span className={`block text-xs font-semibold ${desk.soft}`}>{q.title[other]}</span></span>
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {q.entries.map((id) => {
              const e = entryOf(id)!;
              return (
                <Link key={id} to={"/rx-desk/q/$entry" as never} params={{ entry: id } as never}
                  className="flex min-h-24 flex-col justify-between gap-1 rounded-xl border border-white/10 bg-[#0d141c]/80 p-3 transition hover:border-[#2fbf71]">
                  <span className="text-2xl" aria-hidden>{e.icon}</span>
                  <span className="text-sm font-extrabold leading-tight">{e.title[lang]}</span>
                  <span className={`text-[11px] leading-tight ${desk.soft}`}>{e.title[other]}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** One tool or solution: opens the existing screen, or says why it cannot (not built, owner only, in the WhatsApp chat). */
export function SolutionRow({ tool, isAdmin }: { tool: Solution; isAdmin: boolean }) {
  const { lang, t } = useLang();
  const blocked = !tool.to ? t(deskUi.notBuilt) : tool.owner && !isAdmin ? (lang === "te" ? "యజమానికి మాత్రమే" : "Owner only") : !pageStays(tool.to.split("?")[0]!) ? (lang === "te" ? "WhatsApp చాట్‌లో" : "In the WhatsApp chat") : null;
  const body = (
    <>
      <span className="min-w-0">
        <span className="block font-bold leading-tight">{tool.title[lang]}</span>
        <span className={`block text-xs ${desk.soft}`}>{blocked ?? tool.how[lang]}</span>
      </span>
      <span className={blocked ? desk.soft : "text-[#2fbf71]"} aria-hidden>{blocked ? "·" : "→"}</span>
    </>
  );
  return blocked ? (
    <div className={`flex min-h-14 items-center justify-between gap-2 rounded-xl border border-[#24332e] px-3 py-2 opacity-60`}>{body}</div>
  ) : (
    <ToolLink to={tool.to!} className="flex min-h-14 items-center justify-between gap-2 rounded-xl border border-[#24332e] bg-[#0b110f] px-3 py-2 hover:border-[#2fbf71]">{body}</ToolLink>
  );
}

