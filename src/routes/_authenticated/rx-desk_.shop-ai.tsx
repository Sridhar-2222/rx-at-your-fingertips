// నా షాప్ AI — My Shop Intelligence (Rx Desk AI, 5 Dec 2026). One screen for owner and staff:
// ask about the shop (answers only from saved records), bring the shop in (every existing way + one-sentence voice entry),
// what the AI noticed (owner/admin), staff questions (staff ask, owner answers), and the shop-AI tools.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { aiError, addSpokenProduct, answerQuestion, askOwner, loadLibrary, loadQuestions, loadStock, today, watchInputs } from "@/lib/rxd-ai-data";
import { aiUi, errText, FeatureGate, Pill, SayBox, Tabs } from "@/components/rx-desk/ai-parts";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { StockListImport } from "@/components/rx-desk/stock-list-import";
import { Loading, LoadFailed } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { useLang } from "@/lib/i18n";
import { answerShopQuestion, parseSpokenProduct, shopWatch, type Answer, type SpokenProduct } from "@/lib/rxd-ai";
import { loadTasks } from "@/lib/rx-desk-data";

type Tab = "ask" | "bring" | "watch" | "questions";
export const Route = createFileRoute("/_authenticated/rx-desk_/shop-ai")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab | undefined } => ({
    tab: ["ask", "bring", "watch", "questions"].includes(s["tab"] as string) ? (s["tab"] as Tab) : undefined,
  }),
  head: () => ({ meta: [{ title: "My Shop Intelligence — Rx Desk" }] }),
  component: ShopAiPage,
});

function ShopAiPage() {
  const { t } = useLang();
  const { tab: initial } = Route.useSearch();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  const [tab, setTab] = useState<Tab>(initial ?? "ask");
  const biz = shop?.business_id;
  return (
    <DeskShell title={`🏪 ${t(aiUi.shopAi)}`}>
      {shops.isLoading ? <Loading /> : !biz ? <Notice tone="warn" text={t({ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." })} /> : (
        <>
          <DeskShopPicker list={list} value={biz} onChange={setPicked} />
          <Tabs value={tab} onChange={setTab} items={[
            { id: "ask", label: t({ en: "Ask", te: "అడగండి" }) },
            { id: "bring", label: t({ en: "Bring my shop in", te: "షాప్‌ను చేర్చండి" }) },
            ...(isAdmin ? [{ id: "watch" as Tab, label: t({ en: "AI noticed", te: "AI గమనించింది" }) }] : []),
            { id: "questions", label: t({ en: "Questions", te: "ప్రశ్నలు" }) },
          ]} />
          <FeatureGate business={biz} feature="shop_ai">
            {tab === "ask" ? <AskShop business={biz} isAdmin={isAdmin} /> : null}
            {tab === "bring" ? <BringIn business={biz} /> : null}
            {tab === "watch" && isAdmin ? <Watch business={biz} /> : null}
            {tab === "questions" ? <Questions business={biz} isAdmin={isAdmin} /> : null}
          </FeatureGate>
          <ToolsGrid isAdmin={isAdmin} />
        </>
      )}
    </DeskShell>
  );
}

function AskShop({ business, isAdmin }: { business: string; isAdmin: boolean }) {
  const { lang, t } = useLang();
  const stock = useQuery({ queryKey: ["rxd-stock", business], queryFn: () => loadStock(business), staleTime: 60_000 });
  const lib = useQuery({ queryKey: ["rxd-library", business], queryFn: () => loadLibrary(business).catch(() => []), staleTime: 60_000 });
  const [answer, setAnswer] = useState<{ q: string; a: Answer } | null>(null);
  const qc = useQueryClient();
  const escalate = useMutation({ mutationFn: (q: string) => askOwner(business, q), onSuccess: () => qc.invalidateQueries({ queryKey: ["rxd-questions", business] }) });
  const ask = (q: string) => {
    if (!stock.data) return;
    const a = answerShopQuestion(q, stock.data, lib.data ?? [], today());
    setAnswer({ q, a });
    escalate.reset();
    speakNow(a.text[lang], lang);
  };
  return (
    <>
      <SayBox title={{ en: "Ask about your shop", te: "మీ షాప్ గురించి అడగండి" }}
        hint={{ en: "“Where is Dolo 650?” · “Pan 40 price” · “Do we have Azee?” · “Dolo expiry”", te: "“డోలో 650 ఎక్కడ?” · “పాన్ 40 ధర” · “అజీ ఉందా?” · “డోలో గడువు”" }}
        onSubmit={ask} busy={stock.isLoading} />
      {stock.error ? <LoadFailed onRetry={() => stock.refetch()} /> : null}
      {answer ? (
        <section className={`${desk.card} space-y-2 ${answer.a.found ? desk.info : desk.should}`} aria-live="polite">
          <p className="text-lg font-bold">{answer.a.text[lang]}</p>
          <p className={`text-xs ${desk.soft}`}>{answer.a.source[lang]}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => speakNow(answer.a.text[lang], lang)} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>🔊 {t({ en: "Again", te: "మళ్లీ" })}</button>
            {answer.a.productId ? <Link to="/rx-desk/products" search={{ id: answer.a.productId }} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>🧪 {t({ en: "Same composition", te: "అదే కూర్పు" })}</Link> : null}
            {!isAdmin ? (
              escalate.isSuccess ? <Pill tone="good">{t({ en: "Sent to the owner ✓", te: "యజమానికి పంపాం ✓" })}</Pill> :
              <button type="button" disabled={escalate.isPending} onClick={() => escalate.mutate(answer.q)} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>🙋 {t({ en: "Ask the owner", te: "యజమానిని అడగండి" })}</button>
            ) : null}
          </div>
          {escalate.error ? <Notice tone="bad" text={errText(aiError(escalate.error), t)} /> : null}
        </section>
      ) : null}
    </>
  );
}

/** Every way to bring the shop in. Nothing is compulsory: one product at a time is fine. */
function BringIn({ business }: { business: string }) {
  const { lang, t } = useLang();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<SpokenProduct | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const save = useMutation({
    mutationFn: (sp: SpokenProduct) => addSpokenProduct(business, sp),
    onSuccess: (_id, sp) => { setDone((d) => [sp.name, ...d].slice(0, 10)); setDraft(null); void qc.invalidateQueries({ queryKey: ["rxd-stock", business] }); void qc.invalidateQueries({ queryKey: ["rxd-library", business] }); },
  });
  const ways: { to: string; icon: string; title: { en: string; te: string } }[] = [
    { to: "/photo-pilot", icon: "📸", title: { en: "Photo of each product", te: "ప్రతి ఉత్పత్తి ఫోటో" } },
    { to: "/photo-batch", icon: "🖼️", title: { en: "Many photos at once", te: "ఒకేసారి చాలా ఫోటోలు" } },
    { to: "/purchase-invoice", icon: "🧾", title: { en: "Purchase invoice", te: "కొనుగోలు బిల్లు" } },
    { to: "/shop-stock", icon: "✍️", title: { en: "Type one product", te: "ఒక ఉత్పత్తి టైప్" } },
  ];
  const v = draft;
  return (
    <>
      <SayBox title={{ en: "Say one product", te: "ఒక ఉత్పత్తి చెప్పండి" }}
        hint={{ en: "“Dolo 650 10 strips rack A3 MRP 32 batch DL12 expiry 06/27” — say only what you know.", te: "“డోలో 650 పది స్ట్రిప్స్ ర్యాక్ A3 ఎమ్మార్పీ 32 ఎక్స్‌పైరీ 06/27” — తెలిసింది మాత్రమే చెప్పండి." }}
        onSubmit={(s) => setDraft(parseSpokenProduct(s))} />
      {v ? (
        <section className={`${desk.card} space-y-2`}>
          <p className="font-bold">{t({ en: "Check and save", te: "చూసి సేవ్ చేయండి" })}</p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
            {([["name", { en: "Product", te: "ఉత్పత్తి" }, v.name], ["qty", { en: "Quantity", te: "పరిమాణం" }, v.qty], ["rack", { en: "Rack", te: "ర్యాక్" }, v.rack],
              ["mrp", { en: "MRP", te: "ఎమ్మార్పీ" }, v.mrp != null ? `₹${v.mrp}` : null], ["batch", { en: "Batch", te: "బ్యాచ్" }, v.batch], ["expiry", { en: "Expiry", te: "గడువు" }, v.expiry?.slice(0, 7)]] as const)
              .map(([k, label, val]) => (<div key={k} className="contents"><dt className={desk.soft}>{t(label)}</dt><dd className="font-semibold">{val ?? <span className={desk.soft}>—</span>}</dd></div>))}
          </dl>
          <p className={`text-xs ${desk.soft}`}>{t({ en: "Saved as “not yet counted”. The owner checks it in Stock review.", te: "“ఇంకా లెక్కించలేదు”గా సేవ్ అవుతుంది. యజమాని స్టాక్ సమీక్షలో తనిఖీ చేస్తారు." })}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDraft(null)} className={`${desk.btn} ${desk.ghost}`}>✕</button>
            <button type="button" disabled={save.isPending} onClick={() => save.mutate(v)} className={`${desk.btn} ${desk.green}`}>{save.isPending ? "…" : t(aiUi.save)}</button>
          </div>
          {save.error ? <Notice tone="bad" text={errText(aiError(save.error), t)} /> : null}
        </section>
      ) : null}
      {done.length ? <Notice text={`${t(aiUi.saved)} ${done.join(", ")}`} /> : null}
      <StockListImport business={business} />
      <section className="grid grid-cols-2 gap-3">
        {ways.map((w) => (
          <ToolLink key={w.to} to={w.to} className={`${desk.card} flex min-h-24 flex-col justify-between gap-1`}>
            <span className="text-2xl" aria-hidden>{w.icon}</span>
            <span className="font-extrabold leading-tight">{w.title[lang]}</span>
          </ToolLink>
        ))}
      </section>
      <p className={`text-xs ${desk.soft}`}>{t({ en: "One product at a time is fine — nothing has to be complete. Every saved record is used by Ask, the composition finder, Check before buying and the briefing.", te: "ఒక్కో ఉత్పత్తి చాలు — అంతా ఒకేసారి అవసరం లేదు. సేవ్ చేసిన ప్రతి రికార్డు అడగడం, కూర్పు శోధన, కొనే ముందు తనిఖీ, బ్రీఫింగ్‌లో వాడబడుతుంది." })}</p>
    </>
  );
}

function Watch({ business }: { business: string }) {
  const { lang, t } = useLang();
  const q = useQuery({
    queryKey: ["rxd-watch", business],
    queryFn: async () => {
      const [w, tasks] = await Promise.all([watchInputs(business), loadTasks(business).catch(() => null)]);
      const now = Date.now();
      const overdue = tasks ? tasks.filter((x) => ["assigned", "in_progress"].includes(x.status) && Date.parse(x.due_at) < now).length : null;
      const d = new Date(now + 5.5 * 3600_000);
      return shopWatch({ ...w, today: today(), weekday: d.getUTCDay(), overdueTasks: overdue });
    },
    staleTime: 60_000,
  });
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <LoadFailed onRetry={() => q.refetch()} />;
  const { items, unread } = q.data;
  return (
    <section className={`${desk.card} space-y-2`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">👀 {t({ en: "What the AI noticed", te: "AI గమనించినవి" })}</h2>
        {items.length ? <button type="button" onClick={() => speakNow(items.map((i) => i.text[lang]).join(". "), lang)} className={`${desk.btn} ${desk.ghost} min-h-10 px-3 text-sm`}>🔊</button> : null}
      </div>
      {items.length ? (
        <ul className="space-y-2">{items.map((i) => (
          <li key={i.id}>{i.to ? <ToolLink to={i.to} className={`block rounded-lg bg-[#0b110f] px-3 py-2 text-sm ${i.level === "must" ? desk.must : i.level === "should" ? desk.should : desk.info}`}>{i.text[lang]}</ToolLink>
            : <p className="rounded-lg bg-[#0b110f] px-3 py-2 text-sm">{i.text[lang]}</p>}</li>
        ))}</ul>
      ) : <p className={`text-sm ${desk.soft}`}>{t({ en: "Nothing to point out right now.", te: "ఇప్పుడు చెప్పాల్సింది ఏమీ లేదు." })}</p>}
      {unread.length ? <p className={`text-xs ${desk.soft}`}>{t({ en: "Could not read", te: "చదవలేకపోయాం" })}: {unread.map((u) => u[lang]).join(", ")}</p> : null}
    </section>
  );
}

function Questions({ business, isAdmin }: { business: string; isAdmin: boolean }) {
  const { lang, t } = useLang();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["rxd-questions", business], queryFn: () => loadQuestions(business) });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const ask = useMutation({ mutationFn: (s: string) => askOwner(business, s), onSuccess: () => qc.invalidateQueries({ queryKey: ["rxd-questions", business] }) });
  const answer = useMutation({ mutationFn: ({ id, a }: { id: string; a: string }) => answerQuestion(id, a), onSuccess: () => qc.invalidateQueries({ queryKey: ["rxd-questions", business] }) });
  return (
    <>
      {!isAdmin ? <SayBox title={{ en: "Ask the owner", te: "యజమానిని అడగండి" }} hint={{ en: "Anything the screen could not answer.", te: "స్క్రీన్ చెప్పలేనిది ఏదైనా." }} onSubmit={(s) => ask.mutate(s)} busy={ask.isPending} /> : null}
      {ask.isSuccess ? <Notice text={t({ en: "Sent to the owner ✓", te: "యజమానికి పంపాం ✓" })} /> : null}
      {ask.error ? <Notice tone="bad" text={errText(aiError(ask.error), t)} /> : null}
      {q.isLoading ? <Loading /> : q.error ? <Notice tone="warn" text={errText(aiError(q.error), t)} /> : (
        <ul className="space-y-2">
          {(q.data ?? []).map((x) => (
            <li key={x.id} className={`${desk.card} space-y-2 ${x.status === "open" ? desk.should : desk.info}`}>
              <p className="font-semibold">🙋 {x.text}</p>
              {x.answer ? <p className="text-sm">↳ {x.answer}</p> : null}
              {isAdmin && x.status === "open" ? (
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const a = answers[x.id]?.trim(); if (a) answer.mutate({ id: x.id, a }); }}>
                  <input value={answers[x.id] ?? ""} onChange={(e) => setAnswers((s) => ({ ...s, [x.id]: e.target.value }))} className={desk.input} placeholder={t({ en: "Your answer", te: "మీ సమాధానం" })} aria-label={t({ en: "Your answer", te: "మీ సమాధానం" })} />
                  <button type="submit" className={`${desk.btn} ${desk.green}`}>→</button>
                </form>
              ) : null}
              <p className={`text-xs ${desk.soft}`}>{x.created_at.slice(0, 10)} · {x.status === "open" ? (lang === "te" ? "వేచి ఉంది" : "waiting") : (lang === "te" ? "సమాధానం ఇచ్చారు" : "answered")}</p>
            </li>
          ))}
          {!(q.data ?? []).length ? <p className={`text-sm ${desk.soft}`}>{t({ en: "No questions yet.", te: "ఇంకా ప్రశ్నలు లేవు." })}</p> : null}
        </ul>
      )}
    </>
  );
}

function ToolsGrid({ isAdmin }: { isAdmin: boolean }) {
  const { lang } = useLang();
  const tools = [
    { to: "/rx-desk/products", icon: "🧪", title: { en: "Products & same composition", te: "ఉత్పత్తులు, అదే కూర్పు" } },
    { to: "/rx-desk/buy-check", icon: "🛒", title: { en: "Check before buying", te: "కొనే ముందు తనిఖీ" } },
    { to: "/rx-desk/patients", icon: "🧑‍⚕️", title: { en: "Patient purchase memory", te: "రోగి కొనుగోలు జ్ఞాపకం" } },
    ...(isAdmin ? [{ to: "/rx-desk/rules", icon: "📌", title: { en: "My standing instructions", te: "నా శాశ్వత సూచనలు" } }] : []),
  ];
  return (
    <section className="grid grid-cols-2 gap-3">
      {tools.map((x) => (
        <ToolLink key={x.to} to={x.to} className={`${desk.card} flex min-h-24 flex-col justify-between gap-1 hover:border-[#2fbf71]`}>
          <span className="text-2xl" aria-hidden>{x.icon}</span>
          <span className="font-extrabold leading-tight">{x.title[lang]}</span>
        </ToolLink>
      ))}
    </section>
  );
}
