// నాకు కావాలి — Request new functionality (Rx Desk AI, 5 Dec 2026). The chemist says or types what the shop needs.
// Step 1 here: existing screens that may already do it are shown first (existingFeatureMatches). Then the request is saved
// (rxd_request_feature) and the chemist follows each step of the pipeline (received → understood → plan → building →
// testing → security check → approval → switched on for your shop) and gives feedback. The platform owner moves the
// steps on /rx-desk/features; new code is always reviewed and merged before a flag switches it on — never run directly.
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { aiUi, errText, FeatureGate, SayBox, StepTrack } from "@/components/rx-desk/ai-parts";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { Loading } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { existingFeatureMatches, STEP_TEXT, type FeatureHit, type RequestStep } from "@/lib/rxd-ai";
import { aiError, featureFeedback, loadRequests, requestFeature, type FeatureRequest } from "@/lib/rxd-ai-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/i-want")({
  head: () => ({ meta: [{ title: "Request new functionality — Rx Desk" }] }),
  component: IWantPage,
});

function IWantPage() {
  const { t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop } = useDeskShop(picked);
  const biz = shop?.business_id;
  return (
    <DeskShell title={`💡 ${t(aiUi.iWant)}`}>
      {shops.isLoading ? <Loading /> : !biz ? <Notice tone="warn" text={t({ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." })} /> : (
        <>
          <DeskShopPicker list={list} value={biz} onChange={setPicked} />
          <FeatureGate business={biz} feature="i_want"><IWant business={biz} /></FeatureGate>
        </>
      )}
    </DeskShell>
  );
}

function IWant({ business }: { business: string }) {
  const { lang, t } = useLang();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [hits, setHits] = useState<FeatureHit[] | null>(null);
  const reqs = useQuery({ queryKey: ["rxd-requests", business], queryFn: () => loadRequests(business) });
  const send = useMutation({
    mutationFn: () => requestFeature(business, text, lang, (hits ?? []).map((h) => h.id)),
    onSuccess: () => { setText(""); setHits(null); void qc.invalidateQueries({ queryKey: ["rxd-requests", business] }); },
  });
  return (
    <>
      <p className="text-lg font-extrabold">{t(aiUi.iWantBig)}</p>
      <SayBox long title={{ en: "What do you need?", te: "మీకు ఏం కావాలి?" }}
        hint={{ en: "Say it in your words — “every Monday show me credit customers”, “a register for cold-chain stock”.", te: "మీ మాటల్లో చెప్పండి — “ప్రతి సోమవారం ఉద్దెర కస్టమర్లు చూపించు”, “కోల్డ్ చైన్ స్టాక్ రిజిస్టర్”." }}
        onSubmit={(s) => { setText(s); setHits(existingFeatureMatches(s)); send.reset(); }} />
      {hits !== null && text ? (
        <section className={`${desk.card} space-y-3`}>
          <p className="font-semibold">“{text}”</p>
          {hits.length ? (
            <>
              <p className="text-sm">{t({ en: "These screens may already do it — try one first:", te: "ఈ స్క్రీన్లు ఇప్పటికే చేయవచ్చు — ముందు ఒకటి చూడండి:" })}</p>
              <div className="grid gap-2">{hits.map((h) => <ToolLink key={h.id + h.to} to={h.to} className={`${desk.btn} ${desk.ghost} justify-start`}>↗ {h.title[lang]}</ToolLink>)}</div>
            </>
          ) : null}
          <button type="button" disabled={send.isPending || text.trim().length < 5} onClick={() => send.mutate()} className={`${desk.btn} ${desk.green} w-full`}>
            {send.isPending ? "…" : hits.length ? t({ en: "Not this — send my request", te: "ఇది కాదు — నా అభ్యర్థన పంపండి" }) : t({ en: "Send my request", te: "నా అభ్యర్థన పంపండి" })}
          </button>
          <p className={`text-xs ${desk.soft}`}>{t({ en: "Simple, safe requests are aimed at within 24 hours; complex, unsafe or outside-dependent ones may take longer or may not be possible. You will see every step here.", te: "సరళమైన, సురక్షితమైన అభ్యర్థనలకు 24 గంటల లక్ష్యం; క్లిష్టమైనవి, అసురక్షితమైనవి లేదా బయటి సేవలపై ఆధారపడినవి ఎక్కువ సమయం పట్టవచ్చు లేదా సాధ్యం కాకపోవచ్చు. ప్రతి దశ ఇక్కడ కనిపిస్తుంది." })}</p>
          {send.error ? <Notice tone="bad" text={errText(aiError(send.error), t)} /> : null}
        </section>
      ) : null}
      {send.isSuccess ? <Notice text={t({ en: "Request received ✓ — follow it below.", te: "అభ్యర్థన అందింది ✓ — కింద చూడండి." })} /> : null}
      <h2 className="pt-2 text-lg font-extrabold">{t({ en: "My requests", te: "నా అభ్యర్థనలు" })}</h2>
      {reqs.isLoading ? <Loading /> : reqs.error ? <Notice tone="warn" text={errText(aiError(reqs.error), t)} /> : (
        <ul className="space-y-3">
          {(reqs.data ?? []).map((r) => <RequestCard key={r.id} r={r} business={business} />)}
          {!(reqs.data ?? []).length ? <p className={`text-sm ${desk.soft}`}>{t({ en: "No requests yet.", te: "ఇంకా అభ్యర్థనలు లేవు." })}</p> : null}
        </ul>
      )}
    </>
  );
}

function RequestCard({ r, business }: { r: FeatureRequest; business: string }) {
  const { lang, t } = useLang();
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [fb, setFb] = useState("");
  const give = useMutation({ mutationFn: () => featureFeedback(r.id, rating, fb), onSuccess: () => qc.invalidateQueries({ queryKey: ["rxd-requests", business] }) });
  const canRate = ["active", "declined", "existing_found", "rolled_back"].includes(r.status) && r.rating == null;
  return (
    <li className={`${desk.card} space-y-2`}>
      <p className="font-semibold">“{r.text}”</p>
      <StepTrack status={r.status} />
      {r.team_note ? <p className="rounded-lg bg-[#0b110f] px-3 py-2 text-sm">💬 {r.team_note}</p> : null}
      <p className={`text-xs ${desk.soft}`}>{r.created_at.slice(0, 10)} · {STEP_TEXT[r.status as RequestStep]?.[lang] ?? r.status} · {r.updated_at.slice(0, 10)}</p>
      {canRate ? (
        <div className="space-y-2">
          <div className="flex gap-1" role="radiogroup" aria-label={t({ en: "Rating", te: "రేటింగ్" })}>
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} onClick={() => setRating(n)} className={`text-2xl ${rating >= n ? "" : "opacity-30"}`}>⭐</button>)}
          </div>
          <input value={fb} onChange={(e) => setFb(e.target.value)} className={desk.input} placeholder={t({ en: "Anything to add? (optional)", te: "ఇంకేమైనా? (ఐచ్ఛికం)" })} aria-label={t({ en: "Feedback", te: "అభిప్రాయం" })} />
          <button type="button" disabled={!rating || give.isPending} onClick={() => give.mutate()} className={`${desk.btn} ${desk.green} w-full`}>{t({ en: "Send feedback", te: "అభిప్రాయం పంపండి" })}</button>
        </div>
      ) : r.rating ? <p className="text-sm">{"⭐".repeat(r.rating)} {r.feedback ?? ""}</p> : null}
    </li>
  );
}
