// Fingertip Pages home (/p): open a page by its word, see pages I run, and (platform owner) make a new page and
// hand it to a page admin. No ready-made pages or job lists: each page admin sets their own.
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { mx, type MxMyPage } from "@/lib/mx-data";
import { cleanWord, MATCH_BRAND, mxError, validWord } from "@/lib/mx";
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

/** Platform owner only (the database checks too): a blank page with just a word and a name. Everything else —
 *  roles, side names, approvals, fee — the page admin sets and changes on the page itself (⚙️ Run this page). */
function NewPage({ onMade }: { onMade: (word: string) => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [f, setF] = useState({ word: "", name: "", area: "", operator: "" });
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));
  async function make() {
    if (!validWord(f.word)) return setMsg({ text: mxError("bad_word", te), bad: true });
    if (f.name.trim().length < 2) return setMsg({ text: t({ en: "Give the page a name.", te: "పేజీకి పేరు ఇవ్వండి." }), bad: true });
    setBusy(true); setMsg(null);
    try {
      const id = await mx.createPage({ word: f.word, name: f.name, frame: "jobs", a_label: "", b_label: "", categories: [], area: f.area });
      if (f.operator.trim()) await mx.addStaff(id, f.operator.trim(), "operator");
      onMade(f.word);
    } catch (e) { setMsg({ text: mxError((e as Error).message, te), bad: true }); }
    setBusy(false);
  }
  return (
    <section className={card}>
      <h2 className="text-lg font-bold">{t({ en: "Make a new page (owner)", te: "కొత్త పేజీ తయారుచేయండి (యజమాని)" })}</h2>
      <p className="text-sm text-muted-foreground">{t({ en: "Only a word and a name. The page admin adds the roles and everything else on the page.", te: "పదం, పేరు మాత్రమే. పాత్రలు, మిగతావి పేజీ అడ్మిన్ పేజీలోనే చేర్చుతారు." })}</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t({ en: "Word (for the link)", te: "పదం (లింక్ కోసం)" })}><input className={input} value={f.word} placeholder="KNRJOBS" onChange={(e) => set("word", cleanWord(e.target.value))} /></Field>
        <Field label={t({ en: "Page name", te: "పేజీ పేరు" })}><input className={input} value={f.name} maxLength={60} onChange={(e) => set("name", e.target.value)} /></Field>
      </div>
      <Field label={t({ en: "Area (optional)", te: "ప్రాంతం (ఐచ్ఛికం)" })}><input className={input} value={f.area} maxLength={60} onChange={(e) => set("area", e.target.value)} /></Field>
      <Field label={t({ en: "Page admin's sign-in email (optional)", te: "పేజీ అడ్మిన్ లాగిన్ ఈమెయిల్ (ఐచ్ఛికం)" })}><input className={input} type="email" value={f.operator} onChange={(e) => set("operator", e.target.value)} /></Field>
      <button type="button" className={bigBtn} disabled={busy} onClick={make}>{busy ? "…" : t({ en: "Make page", te: "పేజీ తయారుచేయండి" })}</button>
      {msg && <Note bad={msg.bad}>{msg.text}</Note>}
    </section>
  );
}
