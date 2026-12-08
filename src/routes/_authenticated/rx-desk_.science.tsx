// ఔషధ విజ్ఞానం — Scientific Intelligence (Rx Desk AI, 5 Dec 2026). Telugu or English, voice or text.
// Two layers, never mixed: (1) VERIFIED — what the shop's own library holds for a product named in the question
// (composition checked against the pack); (2) AI REFERENCE — a free-model summary from /api/drug-science, always marked
// "not verified", with sources only from a fixed list (no invented links). Only the question text leaves the phone.
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { FeatureGate, Pill, SayBox } from "@/components/rx-desk/ai-parts";
import { Loading } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { useLang } from "@/lib/i18n";
import { postGemma } from "@/lib/gemma-content";
import { bestNamed, FORM_TEXT, RELEASE_TEXT, SCIENCE_NOTE, SCIENCE_SOURCES, scienceQuestionProblem, type ScienceAnswer } from "@/lib/rxd-ai";
import { loadLibrary } from "@/lib/rxd-ai-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/science")({
  head: () => ({ meta: [{ title: "Scientific Intelligence — Rx Desk" }] }),
  component: SciencePage,
});

const EXAMPLES = [
  { en: "How does metformin work?", te: "మెట్‌ఫార్మిన్ ఎలా పనిచేస్తుంది?" },
  { en: "Interaction between clopidogrel and omeprazole", te: "క్లోపిడోగ్రెల్, ఒమెప్రజోల్ మధ్య పరస్పర చర్య" },
  { en: "Which schedule is alprazolam in India?", te: "భారత్‌లో ఆల్ప్రజోలామ్ ఏ షెడ్యూల్?" },
  { en: "Difference between SR and ER tablets", te: "SR, ER టాబ్లెట్ల తేడా" },
];

function SciencePage() {
  const { t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop } = useDeskShop(picked);
  const biz = shop?.business_id;
  return (
    <DeskShell title={`🔬 ${t({ en: "Scientific Intelligence", te: "ఔషధ విజ్ఞానం" })}`}>
      {shops.isLoading ? <Loading /> : !biz ? <Notice tone="warn" text={t({ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." })} /> : (
        <>
          <DeskShopPicker list={list} value={biz} onChange={setPicked} />
          <FeatureGate business={biz} feature="drug_science"><Science business={biz} /></FeatureGate>
        </>
      )}
    </DeskShell>
  );
}

function Science({ business }: { business: string }) {
  const { lang, t } = useLang();
  const [q, setQ] = useState("");
  const lib = useQuery({ queryKey: ["rxd-library", business], queryFn: () => loadLibrary(business).catch(() => []), staleTime: 60_000 });
  const ask = useMutation({
    mutationFn: async (question: string) => {
      const r = await postGemma<{ answer: ScienceAnswer | null }>("/api/drug-science", { question, lang });
      if (!r.ok) throw new Error(r.error);
      if (!r.data.answer) throw new Error("no_answer");
      return r.data.answer;
    },
    onSuccess: (a) => speakNow(`${a.summary} ${a.points.join(". ")}`, lang),
  });
  const submit = (s: string) => {
    setQ(s);
    if (scienceQuestionProblem(s)) return;
    ask.mutate(s.trim());
  };
  const problem = q ? scienceQuestionProblem(q) : null;
  const verified = q && lib.data ? lib.data.filter((p) => p.composition_verified && bestNamed(q, [p], 0.99).length) : [];
  const errMsg = (m: string) => m === "not_configured" ? t({ en: "The free AI key is not set up on this site yet.", te: "ఈ సైట్‌లో ఉచిత AI కీ ఇంకా సెట్ కాలేదు." })
    : m === "quota" ? t({ en: "The free AI limit is used up for now. Try again later.", te: "ఉచిత AI పరిమితి ఇప్పటికి అయిపోయింది. తర్వాత ప్రయత్నించండి." })
    : t({ en: "Could not get an answer. Try again or rephrase.", te: "సమాధానం రాలేదు. మళ్లీ ప్రయత్నించండి లేదా వేరేగా అడగండి." });
  return (
    <>
      <SayBox title={{ en: "Ask a pharmacology question", te: "ఔషధ ప్రశ్న అడగండి" }}
        hint={{ en: "Mechanism, class, interactions, side effects, formulations, Indian rules — no patient names or numbers.", te: "పని విధానం, వర్గం, పరస్పర చర్యలు, దుష్ప్రభావాలు, రూపాలు, భారత నియమాలు — రోగి పేర్లు, నంబర్లు వద్దు." }}
        onSubmit={submit} busy={ask.isPending} />
      {!q ? (
        <div className="flex flex-wrap gap-2">{EXAMPLES.map((e) => <button key={e.en} type="button" onClick={() => submit(e[lang])} className={`${desk.btn} ${desk.ghost} min-h-10 text-left text-sm`}>{e[lang]}</button>)}</div>
      ) : null}
      {problem === "personal" ? <Notice tone="warn" text={t({ en: "Please remove phone numbers, emails or names — only the question is needed.", te: "ఫోన్ నంబర్లు, ఈమెయిల్, పేర్లు తీసేయండి — ప్రశ్న చాలు." })} /> : null}
      {verified.length ? (
        <section className={`${desk.card} space-y-2 ${desk.info}`}>
          <p className="font-extrabold">✓ {t({ en: "Verified in your shop", te: "మీ షాప్‌లో ధృవీకరించినది" })}</p>
          {verified.slice(0, 3).map((p) => (
            <p key={p.id} className="text-sm"><b>{p.product_name}</b>: {p.composition_key}{p.form ? ` · ${FORM_TEXT[p.form][lang]}` : ""}{p.release && p.release !== "ir" ? ` · ${RELEASE_TEXT[p.release][lang]}` : ""}{p.manufacturer ? ` · ${p.manufacturer}` : ""}</p>
          ))}
          <p className={`text-xs ${desk.soft}`}>{t({ en: "Checked against the pack by your shop.", te: "మీ షాప్ ప్యాక్‌తో సరిచూసింది." })}</p>
        </section>
      ) : null}
      {ask.isPending ? <Loading /> : ask.error ? <Notice tone="bad" text={errMsg((ask.error as Error).message)} /> : ask.data ? (
        <section className={`${desk.card} space-y-3 ${desk.should}`} aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-extrabold">🤖 {t({ en: "AI reference answer", te: "AI సూచన సమాధానం" })}</p>
            <div className="flex gap-2">
              <Pill tone={ask.data.certainty === "uncertain" ? "bad" : "warn"}>{ask.data.certainty === "uncertain" ? t({ en: "uncertain", te: "అనిశ్చితం" }) : t({ en: "not verified", te: "ధృవీకరించలేదు" })}</Pill>
              <button type="button" onClick={() => speakNow(`${ask.data!.summary} ${ask.data!.points.join(". ")}`, lang)} className={`${desk.btn} ${desk.ghost} min-h-9 px-2 text-sm`}>🔊</button>
            </div>
          </div>
          <p className="text-base">{ask.data.summary}</p>
          {ask.data.points.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{ask.data.points.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
          {ask.data.caution ? <p className="rounded-lg bg-[#2a1512] px-3 py-2 text-sm">⚠️ {ask.data.caution}</p> : null}
          <div className="space-y-1">
            <p className={`text-xs font-bold ${desk.soft}`}>{t({ en: "Check in", te: "ఇక్కడ సరిచూడండి" })}:</p>
            <ul className="space-y-1 text-sm">{ask.data.sources.map((s) => {
              const src = SCIENCE_SOURCES[s];
              return <li key={s}>{src.url ? <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-[#5fe09a] underline">{src.name}</a> : src.name}</li>;
            })}</ul>
          </div>
          <p className={`text-xs ${desk.soft}`}>{SCIENCE_NOTE[lang]}</p>
        </section>
      ) : null}
    </>
  );
}
