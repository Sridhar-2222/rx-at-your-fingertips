// Fingertip Pages home (/p): open a page by its word, see pages I run, and (platform owner) make a new page and
// hand it to an operator. Starts with one tap on "Health Jobs" (the first page to launch).
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { mx, type MxMyPage } from "@/lib/mx-data";
import { cleanWord, FRAMES, MATCH_BRAND, HEALTH_JOBS, mxError, validWord, type Frame } from "@/lib/mx";
import { bigBtn, card, Field, input, Note, softBtn } from "@/components/match/ui";

export const Route = createFileRoute("/p/")({
  head: () => ({ meta: [{ title: "Fingertip Pages" }] }),
  component: PagesHome,
});

function PagesHome() {
  const { t } = useLang();
  const nav = useNavigate();
  const [word, setWord] = useState("");
  const [uid, setUid] = useState<string | null>(null);
  const [owner, setOwner] = useState(false);
  const [pages, setPages] = useState<MxMyPage[]>([]);
  async function load() {
    const { data } = await supabase.auth.getUser();
    setUid(data.user?.id ?? null);
    if (!data.user) return;
    setOwner(await mx.isOwner());
    try { setPages(await mx.myPages()); } catch { setPages([]); }
  }
  useEffect(() => { void load(); }, []);
  const go = (w: string) => void nav({ to: "/p/$word", params: { word: w } });
  return (
    <SiteShell brand={MATCH_BRAND}>
      <main className="mx-auto max-w-xl space-y-4 p-4">
        <h1 className="text-center font-display text-2xl font-bold">💼 {t(MATCH_BRAND.name)}</h1>
        <button type="button" className={bigBtn} onClick={() => go(HEALTH_JOBS.word)}>🏥 {t({ en: "Health Jobs", te: "ఆరోగ్య ఉద్యోగాలు" })}</button>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (validWord(word)) go(word); }}>
          <input className={input} value={word} onChange={(e) => setWord(cleanWord(e.target.value))} placeholder={t({ en: "Page word, e.g. HJOBS", te: "పేజీ పదం, ఉదా: HJOBS" })} />
          <button type="submit" className={softBtn} disabled={!validWord(word)}>{t({ en: "Open", te: "తెరవండి" })}</button>
        </form>
        {pages.length > 0 && (
          <section className={card}>
            <h2 className="text-lg font-bold">{t({ en: "Pages I run", te: "నేను నడిపే పేజీలు" })}</h2>
            {pages.map((p) => (
              <Link key={p.id} to="/p/$word" params={{ word: p.word }} search={{ tab: "admin" }} className="block rounded-xl border-2 p-3 text-lg">
                {p.name} <span className="text-sm text-muted-foreground">· {p.word}{p.active ? "" : ` · ${t({ en: "off", te: "ఆఫ్" })}`}</span>
              </Link>
            ))}
          </section>
        )}
        {!uid && <Link to="/auth" search={{ next: "/p" }} className="block text-center text-primary underline">{t({ en: "Sign in", te: "లాగిన్" })}</Link>}
        {owner && <NewPage onMade={(w) => { void load(); go(w); }} />}
      </main>
    </SiteShell>
  );
}

/** Platform owner only (the database checks too): make a page from a ready-made frame, then name its operator. */
function NewPage({ onMade }: { onMade: (word: string) => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [frame, setFrame] = useState<Frame>("jobs");
  const [f, setF] = useState({ word: HEALTH_JOBS.word, name: HEALTH_JOBS.name, a_label: HEALTH_JOBS.a_label, b_label: HEALTH_JOBS.b_label, categories: HEALTH_JOBS.categories.join(", "), area: "Karimnagar", operator: "" });
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));
  function pickFrame(fr: Frame) {
    setFrame(fr);
    const d = FRAMES[fr];
    setF((o) => ({ ...o, a_label: d.a.en, b_label: d.b.en, categories: d.categories.join(", ") }));
  }
  async function make() {
    if (!validWord(f.word)) return setMsg({ text: mxError("bad_word", te), bad: true });
    setBusy(true); setMsg(null);
    try {
      const id = await mx.createPage({ ...f, frame, categories: f.categories.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 30) });
      if (f.operator.trim()) await mx.addStaff(id, f.operator.trim(), "operator");
      onMade(f.word);
    } catch (e) { setMsg({ text: mxError((e as Error).message, te), bad: true }); }
    setBusy(false);
  }
  return (
    <section className={card}>
      <h2 className="text-lg font-bold">{t({ en: "Make a new page (owner)", te: "కొత్త పేజీ తయారుచేయండి (యజమాని)" })}</h2>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(FRAMES) as Frame[]).map((fr) => (
          <button key={fr} type="button" onClick={() => pickFrame(fr)} className={`min-h-11 rounded-full border-2 px-3 ${frame === fr ? "border-primary bg-primary/10 font-bold" : ""}`}>{t(FRAMES[fr].title)}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t({ en: "Word", te: "పదం" })}><input className={input} value={f.word} onChange={(e) => set("word", cleanWord(e.target.value))} /></Field>
        <Field label={t({ en: "Name", te: "పేరు" })}><input className={input} value={f.name} maxLength={60} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label={t({ en: "Posting side", te: "పోస్ట్ చేసే వైపు" })}><input className={input} value={f.a_label} maxLength={30} onChange={(e) => set("a_label", e.target.value)} /></Field>
        <Field label={t({ en: "Applying side", te: "దరఖాస్తు వైపు" })}><input className={input} value={f.b_label} maxLength={30} onChange={(e) => set("b_label", e.target.value)} /></Field>
      </div>
      <Field label={t({ en: "Categories (comma between)", te: "విభాగాలు (కామాతో)" })}><textarea className={`${input} min-h-16 py-2`} value={f.categories} onChange={(e) => set("categories", e.target.value)} /></Field>
      <Field label={t({ en: "Area", te: "ప్రాంతం" })}><input className={input} value={f.area} maxLength={60} onChange={(e) => set("area", e.target.value)} /></Field>
      <Field label={t({ en: "Operator's sign-in email (optional)", te: "నిర్వాహకుల లాగిన్ ఈమెయిల్ (ఐచ్ఛికం)" })}><input className={input} type="email" value={f.operator} onChange={(e) => set("operator", e.target.value)} /></Field>
      <button type="button" className={bigBtn} disabled={busy} onClick={make}>{busy ? "…" : t({ en: "Make page", te: "పేజీ తయారుచేయండి" })}</button>
      {msg && <Note bad={msg.bad}>{msg.text}</Note>}
    </section>
  );
}
