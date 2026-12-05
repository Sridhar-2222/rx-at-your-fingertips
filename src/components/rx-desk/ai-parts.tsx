// Shared pieces for the Rx Desk AI screens (5 Dec 2026): a speak-or-type box, the feature gate (rxd_my_features) and
// small labels. Speech uses the phone's own recogniser (useListen; asked once), nothing is recorded or stored.
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { loadMyFeatures } from "@/lib/rxd-ai-data";
import { PIPELINE, STEP_TEXT, type RequestStep, type T } from "@/lib/rxd-ai";
import { desk, Notice } from "./desk-shell";

export const aiUi = {
  shopAi: { en: "My Shop Intelligence", te: "నా షాప్ AI" },
  science: { en: "Scientific Intelligence", te: "ఔషధ విజ్ఞానం" },
  iWant: { en: "Request new functionality", te: "నాకు కావాలి" },
  iWantBig: { en: "Need a new facility for your shop? Tell us.", te: "మీ షాప్‌కు కొత్త సదుపాయం కావాలా? మాకు చెప్పండి." },
  notOn: { en: "Not switched on yet for this shop. The owner's team switches it on after the database step.", te: "ఈ షాప్‌కు ఇంకా ప్రారంభించలేదు. డేటాబేస్ దశ తర్వాత యజమాని బృందం ప్రారంభిస్తుంది." },
  offHere: { en: "This feature is switched off for this shop.", te: "ఈ సదుపాయం ఈ షాప్‌కు ఆపివేయబడింది." },
  save: { en: "Save", te: "సేవ్" },
  saved: { en: "Saved ✓", te: "సేవ్ అయింది ✓" },
  failed: { en: "Could not save. Try again.", te: "సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి." },
  notAllowed: { en: "Only the owner (or a qualified pharmacist) can do this.", te: "ఇది యజమాని (లేదా అర్హత గల ఫార్మసిస్ట్) మాత్రమే చేయగలరు." },
};

export function errText(code: string, t: (x: T) => string): string {
  if (code === "setup_missing") return t(aiUi.notOn);
  if (code === "not_allowed") return t(aiUi.notAllowed);
  if (code === "no_consent") return t({ en: "This patient has no consent recorded in the patient register.", te: "ఈ రోగి సమ్మతి రోగి రిజిస్టర్‌లో నమోదు కాలేదు." });
  if (code === "composition_incomplete") return t({ en: "Add the ingredients, form and route first.", te: "ముందు పదార్థాలు, రూపం, మార్గం చేర్చండి." });
  if (code === "too_many") return t({ en: "Too many open items. Close some first.", te: "తెరిచినవి చాలా ఉన్నాయి. ముందు కొన్ని మూసివేయండి." });
  if (code === "bad_input" || code === "bad_rule") return t({ en: "Please check what you typed.", te: "మీరు టైప్ చేసింది చూడండి." });
  return t(aiUi.failed);
}

/** Feature gate: children only when this feature is on for the shop. */
export function FeatureGate({ business, feature, children }: { business: string; feature: string; children: ReactNode }) {
  const { t } = useLang();
  const f = useQuery({ queryKey: ["rxd-features", business], queryFn: () => loadMyFeatures(business), staleTime: 5 * 60_000 });
  if (f.isLoading) return null;
  if (f.data === null) return <Notice tone="warn" text={t(aiUi.notOn)} />;
  if (f.data && !f.data.has(feature)) return <Notice tone="warn" text={t(aiUi.offHere)} />;
  return <>{children}</>;
}

/** Big mic + type box. onSubmit gets the words (spoken or typed). */
export function SayBox({ title, hint, onSubmit, busy, long = false }: { title: T; hint: T; onSubmit: (s: string) => void; busy?: boolean; long?: boolean }) {
  const { lang, t } = useLang();
  const [typed, setTyped] = useState("");
  const [heard, setHeard] = useState("");
  const v = useListen(lang, (s) => { const w = s.trim(); if (!w) return; setHeard(w); setTyped(w); if (!long) onSubmit(w); }, long);
  return (
    <section className={`${desk.card} space-y-3`}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={v.listening ? v.stop : v.listen} aria-pressed={v.listening} aria-label={t({ en: "Speak", te: "మాట్లాడండి" })}
          className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-3xl ${v.listening ? "animate-pulse bg-[#e5674f]" : "bg-[#2fbf71]"} text-[#06120c]`}>🎙️</button>
        <div className="min-w-0">
          <p className="text-lg font-extrabold">{t(title)}</p>
          <p className={`text-sm ${desk.soft}`}>{t(hint)}</p>
        </div>
      </div>
      <OnlineAsk v={v} />
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) onSubmit(typed.trim()); }}>
        {long
          ? <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={3} className={`${desk.input} py-2`} aria-label={t(title)} placeholder={t({ en: "Or type here", te: "లేదా ఇక్కడ టైప్ చేయండి" })} />
          : <input value={typed} onChange={(e) => setTyped(e.target.value)} className={desk.input} aria-label={t(title)} placeholder={t({ en: "Or type here", te: "లేదా ఇక్కడ టైప్ చేయండి" })} />}
        <button type="submit" disabled={busy || !typed.trim()} className={`${desk.btn} ${desk.green} shrink-0`}>{busy ? "…" : "→"}</button>
      </form>
      {heard && !long ? <p className={`text-sm ${desk.soft}`}>“{heard}”</p> : null}
    </section>
  );
}

export function Pill({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "good" | "warn" | "bad" }) {
  const c = tone === "good" ? "bg-[#10251a] text-[#5fe09a]" : tone === "warn" ? "bg-[#2a1a12] text-[#f0c75e]" : tone === "bad" ? "bg-[#2a1512] text-[#f08a75]" : "bg-[#121b18] text-[#9fb3a9]";
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${c}`}>{children}</span>;
}

export function Tabs<K extends string>({ value, onChange, items }: { value: K; onChange: (k: K) => void; items: { id: K; label: string }[] }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
      {items.map((i) => (
        <button key={i.id} type="button" role="tab" aria-selected={value === i.id} onClick={() => onChange(i.id)}
          className={`${desk.btn} min-h-10 shrink-0 px-3 text-sm ${value === i.id ? desk.green : desk.ghost}`}>{i.label}</button>
      ))}
    </div>
  );
}

export const rupees = (paise: number | null | undefined) => (paise == null ? "—" : `₹${(paise / 100).toFixed(paise % 100 ? 2 : 0)}`);

/** The request's place on the pipeline (side exits shown as one label). */
export function StepTrack({ status }: { status: string }) {
  const { lang } = useLang();
  const at = PIPELINE.indexOf(status as RequestStep);
  if (at < 0) return <Pill tone={status === "existing_found" ? "good" : "bad"}>{STEP_TEXT[status as RequestStep]?.[lang] ?? status}</Pill>;
  return (
    <ol className="flex flex-wrap gap-1 text-[11px]">
      {PIPELINE.map((s, i) => (
        <li key={s} className={`rounded-full px-2 py-0.5 font-bold ${i < at ? "bg-[#10251a] text-[#5fe09a]" : i === at ? "bg-[#2fbf71] text-[#06120c]" : "bg-[#121b18] text-[#6f8579]"}`}>{STEP_TEXT[s][lang]}</li>
      ))}
    </ol>
  );
}


/** The three Rx Desk AI doors (job card 5 Dec 2026), shown at the top of the owner and staff homes. */
export function AiDoors() {
  const { lang } = useLang();
  const other = lang === "te" ? "en" : "te";
  const doors = [
    { to: "/rx-desk/shop-ai", icon: "🏪", title: aiUi.shopAi, tone: "from-[#10251a] to-[#16201d] border-[#2fbf71]" },
    { to: "/rx-desk/science", icon: "🔬", title: aiUi.science, tone: "from-[#141a2a] to-[#16201d] border-[#5b7fe0]" },
  ];
  return (
    <section className="space-y-3" aria-label="Rx Desk AI">
      <div className="grid grid-cols-2 gap-3">
        {doors.map((d) => (
          <Link key={d.to} to={d.to as never} className={`flex min-h-28 flex-col justify-between gap-1 rounded-2xl border bg-gradient-to-br p-4 ${d.tone}`}>
            <span className="text-3xl" aria-hidden>{d.icon}</span>
            <span className="text-lg font-extrabold leading-tight">{d.title[lang]}</span>
            <span className={`text-xs ${desk.soft}`}>{d.title[other]}</span>
          </Link>
        ))}
      </div>
      <Link to={"/rx-desk/i-want" as never} className="flex items-center gap-3 rounded-2xl border border-[#d9773a] bg-gradient-to-br from-[#2a1a12] to-[#16201d] p-4">
        <span className="text-3xl" aria-hidden>💡</span>
        <span className="min-w-0">
          <span className="block text-lg font-extrabold leading-tight">{aiUi.iWant[lang]}</span>
          <span className="block text-sm">{aiUi.iWantBig[lang]}</span>
        </span>
      </Link>
    </section>
  );
}
