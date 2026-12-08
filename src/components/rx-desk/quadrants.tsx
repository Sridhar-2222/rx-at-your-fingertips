// Chemist AI master structure (5 Dec 2026): the one AI business consultant bar and the four quadrants / eight entries.
import { Link, useNavigate } from "@tanstack/react-router";
import { desk } from "@/components/rx-desk/desk-shell";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { entryOf, QUADRANTS, type Solution } from "@/lib/chemist-quadrants";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { pageStays } from "@/lib/bot-only";
import { deskUi } from "@/lib/rx-desk";
import { ui } from "@/lib/two-tier";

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
  const go = (s: string) => {
    const said = s.trim();
    if (!said) return;
    // "Ravi check expiry by 5 pm" is work for staff, as before.
    if (canDelegate && taskWord.test(said)) { void navigate({ to: "/rx-desk/tasks", search: { say: said } as never }); return; }
    void navigate({ to: "/rx-desk/consult", search: { q: said } as never });
  };
  const v = useListen(lang, go);
  return (
    <div className="space-y-2" aria-label={t(consultUi.title)}>
      <button type="button" onClick={v.listening ? v.stop : v.listen} aria-pressed={v.listening} aria-label={t(consultUi.ask)}
        className={`flex min-h-20 w-full items-center gap-4 rounded-2xl border px-5 text-xl font-extrabold ${v.listening ? "animate-pulse border-[#e5674f] bg-[#e5674f] text-[#06120c]" : "border-[#2c3d37] bg-[#16201d] hover:border-[#2fbf71]"}`}>
        <span className="text-3xl" aria-hidden>🎙️</span>
        <span>{v.listening ? t(consultUi.listening) : t(ui.mic)}</span>
      </button>
      <OnlineAsk v={v} />
    </div>
  );
}

/** Four quadrants, two big entry buttons each. Telugu first, English below (or the other way round in English). */
export function QuadrantGrid() {
  const { lang } = useLang();
  const ids = QUADRANTS.flatMap((q) => (q.id === "support" ? [q.entries[0]] : q.entries));
  return (
    <div className="grid grid-cols-2 gap-3" aria-label="Quadrants">
      {ids.map((id) => {
        const e = entryOf(id)!;
        return (
          <Link key={id} to={"/rx-desk/q/$entry" as never} params={{ entry: id } as never}
            className="flex min-h-24 flex-col justify-between gap-1 rounded-xl border border-white/10 bg-[#0d141c]/80 p-3 transition hover:border-[#2fbf71]">
            <span className="text-2xl" aria-hidden>{e.icon}</span>
            <span className="text-sm font-extrabold leading-tight">{e.title[lang]}</span>
          </Link>
        );
      })}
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
        {blocked ? <span className={`block text-xs ${desk.soft}`}>{blocked}</span> : null}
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

