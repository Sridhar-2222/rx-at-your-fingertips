import { useEffect, useState } from "react";
import { shareText } from "@/lib/share-text";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Send, Share2, Utensils } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { useLang } from "@/lib/i18n";
import {
  AGE_GROUPS,
  CONDITIONS,
  dietPrompt,
  dietUi as u,
  FOOD_TYPES,
  senderName,
} from "@/lib/diet-plan";

export const Route = createFileRoute("/diet-plan")({
  validateSearch: (s: Record<string, unknown>) => ({
    c: typeof s["c"] === "string" ? s["c"] : undefined,
    a: typeof s["a"] === "string" ? s["a"] : undefined,
    // From the patient register: food habit, sex, weight, height (no name or phone).
    f: typeof s["f"] === "string" ? s["f"] : undefined,
    s: typeof s["s"] === "string" ? s["s"] : undefined,
    w: typeof s["w"] === "string" ? s["w"] : undefined,
    h: typeof s["h"] === "string" ? s["h"] : undefined,
    // The hospital or doctor sending the chart (from the patient register).
    by: senderName(s["by"]),
  }),
  head: () => ({
    meta: [
      { title: "Diet plan — Rx Fingertip" },
      {
        name: "description",
        content: "A simple diet plan for a health condition, written by your own Meta AI app.",
      },
    ],
  }),
  component: DietPlanPage,
});

const chip = (on: boolean) =>
  `min-h-11 rounded-full border-2 px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary"}`;
const btn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold disabled:opacity-50";

function DietPlanPage() {
  const { t, lang } = useLang();
  const { c, a, f, s: sex, w, h, by } = Route.useSearch();
  const [condition, setCondition] = useState(c && CONDITIONS.some((x) => x.id === c) ? c : "");
  // From the patient register: condition (c) and age group (a) only — never the patient's name or phone.
  const [age, setAge] = useState(a && AGE_GROUPS.some((x) => x.id === a) ? a : "adult");
  const [food, setFood] = useState(f && FOOD_TYPES.some((x) => x.id === f) ? f : "veg");
  const [answerLang, setAnswerLang] = useState<"te" | "en">(lang === "te" ? "te" : "en");
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const [answer, setAnswer] = useState("");
  useEffect(() => {
    if (c && CONDITIONS.some((x) => x.id === c)) setCondition(c);
  }, [c]);

  const question = dietPrompt({
    condition,
    age,
    food,
    lang: answerLang,
    sex,
    weightKg: w,
    heightCm: h,
  });
  const cond = CONDITIONS.find((x) => x.id === condition);

  async function copy() {
    if (!question) return;
    try {
      await navigator.clipboard.writeText(question);
      setMsg(u.copied);
    } catch {
      setMsg(null);
    }
  }
  async function send() {
    if (!question) {
      setMsg(u.pick);
      return;
    }
    setMsg(null);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text: question });
        return;
      }
      throw new Error("no_share");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      await copy();
      setMsg(u.noShare);
    }
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        {by && <p className="text-xl font-bold">{by}</p>}
        <h1 className="flex items-center gap-2 text-3xl font-bold text-primary">
          <Utensils aria-hidden className="h-7 w-7" /> {t(u.title)}
        </h1>
        <p>{t(u.intro)}</p>
        {(sex || w || h) && (
          <p className="rounded-lg bg-secondary p-2 text-sm">
            {t(u.fromRecord)}{" "}
            {[sex, w ? `${w} kg` : "", h ? `${h} cm` : ""].filter(Boolean).join(" · ")}
          </p>
        )}

        <fieldset className="space-y-2">
          <legend className="font-bold">{t(u.condition)}</legend>
          <div className="flex flex-wrap gap-2">
            {CONDITIONS.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={condition === x.id}
                onClick={() => setCondition(x.id)}
                className={chip(condition === x.id)}
              >
                {t(x.label)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-bold">{t(u.age)}</legend>
          <div className="flex flex-wrap gap-2">
            {AGE_GROUPS.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={age === x.id}
                onClick={() => setAge(x.id)}
                className={chip(age === x.id)}
              >
                {t(x.label)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-bold">{t(u.food)}</legend>
          <div className="flex flex-wrap gap-2">
            {FOOD_TYPES.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={food === x.id}
                onClick={() => setFood(x.id)}
                className={chip(food === x.id)}
              >
                {t(x.label)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-bold">{t(u.language)}</legend>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={answerLang === "te"}
              onClick={() => setAnswerLang("te")}
              className={chip(answerLang === "te")}
            >
              తెలుగు
            </button>
            <button
              type="button"
              aria-pressed={answerLang === "en"}
              onClick={() => setAnswerLang("en")}
              className={chip(answerLang === "en")}
            >
              English
            </button>
          </div>
        </fieldset>

        {cond?.doctorCheck && (
          <p
            role="alert"
            className="rounded-xl border-2 border-destructive bg-destructive/5 p-3 font-semibold text-destructive"
          >
            ⚠️ {t(u.doctorCheck)}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void send()}
            disabled={!question}
            className={`${btn} bg-primary text-primary-foreground`}
          >
            <Send aria-hidden className="h-5 w-5" /> {t(u.send)}
          </button>
          <button
            type="button"
            onClick={() => void copy()}
            disabled={!question}
            className={`${btn} border-2 border-primary text-primary`}
          >
            <Copy aria-hidden className="h-5 w-5" /> {t(u.copy)}
          </button>
        </div>
        {msg && (
          <p role="status" className="font-semibold">
            {t(msg)}
          </p>
        )}
        {question && (
          <details className="rounded-lg border p-3 text-sm">
            <summary className="cursor-pointer font-semibold">{t(u.see)}</summary>
            <pre className="mt-2 whitespace-pre-wrap font-sans">{question}</pre>
          </details>
        )}

        {/* Send the checked plan on (owner, 8 Nov 2026): staff/doctor paste Meta AI's answer, correct it, share it. */}
        <label className="block space-y-1 font-semibold">
          {t(u.answerLabel)}
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={6}
            maxLength={6000}
            className="mt-1 w-full min-w-0 rounded-lg border-2 border-input bg-background p-2 font-normal"
          />
        </label>
        <button
          type="button"
          disabled={!answer.trim()}
          onClick={() =>
            void shareText(
              `${by ? `${by}\n` : ""}${t(u.chartHeader)}${cond ? ` — ${t(cond.label)}` : ""}\n\n${answer.trim()}\n\n${t(u.general)}`,
            )
          }
          className={`${btn} w-full bg-accent text-accent-foreground`}
        >
          <Share2 aria-hidden className="h-5 w-5" /> {t(u.sendToPatient)}
        </button>
        <p className="rounded-lg bg-muted p-3 text-sm">{t(u.general)}</p>
        <p className="text-sm text-muted-foreground">{t(u.privacy)}</p>
        <p className="text-sm text-muted-foreground">{t(u.doctorTip)}</p>
      </div>
    </SiteShell>
  );
}
