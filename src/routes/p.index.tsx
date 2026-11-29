// Fingertip Pages home (/p). Platform owner: make a page first (name → link word filled from it, optional area and
// page admin email), then the pages they run. Everyone: open a page by its word. No ready-made pages or job lists:
// each page admin sets their own roles on the page (owner, 27 Nov 2026).
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { useAppManifest } from "@/components/app-install";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { mx, type MxMyCard, type MxMyPage, type MxOwnerStats } from "@/lib/mx-data";
import { cleanWord, MATCH_BRAND, mxError, validEmail, validWord, wordFromName } from "@/lib/mx";
import { bigBtn, card, Field, input, MxPhoto, Note, softBtn, SpeakButton } from "@/components/match/ui";

export const Route = createFileRoute("/p/")({
  head: () => ({ meta: [{ title: "Fingertip Pages" }] }),
  component: PagesHome,
});

function PagesHome() {
  useAppManifest("/apps/pages.webmanifest");
  const { t } = useLang();
  const nav = useNavigate();
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [owner, setOwner] = useState(false);
  const [pages, setPages] = useState<MxMyPage[]>([]);
  const [cards, setCards] = useState<MxMyCard[]>([]);
  const [stats, setStats] = useState<MxOwnerStats | null>(null);
  async function load() {
    const { data } = await supabase.auth.getUser();
    setUid(data.user?.id ?? null);
    if (!data.user) return;
    const isOwner = await mx.isOwner();
    setOwner(isOwner);
    try { setPages(await mx.myPages()); } catch { setPages([]); }
    try { setCards(await mx.myCards()); } catch { setCards([]); }
    if (isOwner) { try { setStats(await mx.ownerStats()); } catch { setStats(null); } }
  }
  useEffect(() => { void load(); }, []);
  const go = (w: string, admin = false) => void nav({ to: "/p/$word", params: { word: w }, search: admin ? { tab: "admin" } : {} });
  return (
    <SiteShell brand={MATCH_BRAND}>
      <main className="mx-auto max-w-xl space-y-4 p-4">
        <h1 className="text-center font-display text-2xl font-bold">💼 {t(MATCH_BRAND.name)}</h1>
        {stats && (
          <section className={card}>
            <h2 className="text-lg font-bold">{t({ en: "People who came in through pages", te: "పేజీల ద్వారా వచ్చినవారు" })}</h2>
            <p className="text-sm text-muted-foreground">{t({ en: "Each one also has a Bharose AI Store.", te: "ప్రతి ఒక్కరికీ Bharose AI Store కూడా ఉంది." })}</p>
            <div className="grid grid-cols-2 gap-2">
              {([
                [t({ en: "People", te: "వ్యక్తులు" }), stats.people], [t({ en: "This week", te: "ఈ వారం" }), stats.this_week],
                [t({ en: "Employers", te: "యజమానులు" }), stats.employers], [t({ en: "Job seekers", te: "ఉద్యోగార్థులు" }), stats.candidates],
                [t({ en: "Applications", te: "దరఖాస్తులు" }), stats.applications], [t({ en: "Hired", te: "ఉద్యోగం పొందినవారు" }), stats.hired],
              ] as [string, number][]).map(([l, n]) => <div key={l} className="rounded-xl border-2 p-2 text-center"><p className="text-2xl font-bold">{n}</p><p className="text-xs">{l}</p></div>)}
            </div>
          </section>
        )}
        {cards.length > 0 && (
          <section className={card}>
            <h2 className="text-lg font-bold">{t({ en: "Pages I joined", te: "నేను చేరిన పేజీలు" })}</h2>
            {cards.map((c) => (
              <Link key={c.word} to="/p/$word" params={{ word: c.word }} search={{ tab: "me" }} className="flex items-center gap-3 rounded-xl border-2 p-3">
                <MxPhoto path={c.photo_path} name={c.name} size={44} />
                <span className="min-w-0">
                  <span className="block text-lg font-semibold">{c.page_name}</span>
                  <span className="block text-sm text-muted-foreground">{[c.side_label, c.code, c.status === "waiting" ? t({ en: "waiting for approval", te: "అనుమతి కోసం" }) : null].filter(Boolean).join(" · ")}</span>
                </span>
              </Link>
            ))}
          </section>
        )}
        {owner && <NewPage onMade={(w) => go(w, true)} />}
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
        <OpenPage onOpen={(w) => go(w)} />
        {uid === null && <Link to="/auth" search={{ next: "/p" }} className="block text-center text-primary underline">{t({ en: "Sign in", te: "లాగిన్" })}</Link>}
        <Link to="/pages-privacy" className="block pt-2 text-center text-sm text-muted-foreground underline">{t({ en: "Privacy", te: "గోప్యత" })}</Link>
      </main>
    </SiteShell>
  );
}

function OpenPage({ onOpen }: { onOpen: (word: string) => void }) {
  const { t } = useLang();
  const [word, setWord] = useState("");
  return (
    <section className={card}>
      <h2 className="text-lg font-bold">{t({ en: "Open a page you were sent", te: "మీకు పంపిన పేజీ తెరవండి" })}</h2>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (validWord(word)) onOpen(word); }}>
        <input className={input} value={word} onChange={(e) => setWord(cleanWord(e.target.value))} placeholder={t({ en: "Page word", te: "పేజీ పదం" })} />
        <button type="submit" className={softBtn} disabled={!validWord(word)}>{t({ en: "Open", te: "తెరవండి" })}</button>
      </form>
    </section>
  );
}

/** Platform owner only (the database checks too). Roles, side names, approvals and fee are set later on the page. */
function NewPage({ onMade }: { onMade: (word: string) => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [name, setName] = useState("");
  const [word, setWord] = useState("");
  const [wordTouched, setWordTouched] = useState(false);
  const [area, setArea] = useState("");
  const [admin, setAdmin] = useState("");
  const [bad, setBad] = useState<{ field: "name" | "word" | "admin" | "other"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const shownWord = wordTouched ? word : wordFromName(name);

  function setNameAndWord(v: string) { setName(v); setBad(null); }
  async function make() {
    if (name.trim().length < 2) return setBad({ field: "name", text: t({ en: "Type or say the page name.", te: "పేజీ పేరు టైప్ చేయండి లేదా చెప్పండి." }) });
    if (!validWord(shownWord)) return setBad({ field: "word", text: t({ en: "Give a link word: 3–12 English letters or numbers, e.g. TGJOBS.", te: "లింక్ పదం ఇవ్వండి: 3–12 ఇంగ్లీష్ అక్షరాలు/అంకెలు, ఉదా: TGJOBS." }) });
    if (admin.trim() && !validEmail(admin)) return setBad({ field: "admin", text: t({ en: "This must be the admin's sign-in email, like name@gmail.com. Leave it empty to run the page yourself.", te: "ఇది అడ్మిన్ లాగిన్ ఈమెయిల్ అయి ఉండాలి, ఉదా: name@gmail.com. మీరే నడపాలంటే ఖాళీగా వదలండి." }) });
    setBusy(true); setBad(null);
    try {
      const id = await mx.createPage({ word: shownWord, name, frame: "jobs", a_label: "", b_label: "", categories: [], area });
      if (admin.trim()) {
        try { await mx.addStaff(id, admin.trim(), "operator"); }
        catch (e) { setBusy(false); setBad({ field: "admin", text: `${t({ en: "Page made. Admin not added:", te: "పేజీ తయారైంది. అడ్మిన్ చేరలేదు:" })} ${mxError((e as Error).message, te)}` }); return; }
      }
      onMade(shownWord);
    } catch (e) {
      const m = (e as Error).message;
      setBad({ field: m.includes("word") ? "word" : "other", text: mxError(m, te) });
    }
    setBusy(false);
  }
  const err = (f: string) => (bad?.field === f ? <Note bad>{bad.text}</Note> : null);
  const ring = (f: string) => (bad?.field === f ? " border-destructive" : "");
  return (
    <section className={card}>
      <h2 className="text-lg font-bold">{t({ en: "Make a new page", te: "కొత్త పేజీ తయారుచేయండి" })}</h2>
      <Field label={t({ en: "1. Page name", te: "1. పేజీ పేరు" })}>
        <input className={input + ring("name")} value={name} maxLength={60} onChange={(e) => setNameAndWord(e.target.value)} />
      </Field>
      <SpeakButton label={t({ en: "🎤 Say the page name", te: "🎤 పేజీ పేరు చెప్పండి" })} onHeard={(h) => setNameAndWord(h.slice(0, 60))} />
      {err("name")}
      <Field label={t({ en: "2. Link word (English letters, made from the name — you can change it)", te: "2. లింక్ పదం (ఇంగ్లీష్ అక్షరాలు, పేరు నుండి — మార్చవచ్చు)" })}>
        <input className={input + ring("word")} value={shownWord} onChange={(e) => { setWordTouched(true); setWord(cleanWord(e.target.value)); setBad(null); }} />
      </Field>
      {validWord(shownWord) && <p className="break-all text-sm text-muted-foreground">{t({ en: "Link:", te: "లింక్:" })} {typeof window !== "undefined" ? window.location.origin : ""}/p/{shownWord}</p>}
      {err("word")}
      <Field label={t({ en: "3. Area (optional)", te: "3. ప్రాంతం (ఐచ్ఛికం)" })}><input className={input} value={area} maxLength={60} onChange={(e) => setArea(e.target.value)} /></Field>
      <Field label={t({ en: "4. Page admin's sign-in email (optional — empty = you run it)", te: "4. పేజీ అడ్మిన్ లాగిన్ ఈమెయిల్ (ఐచ్ఛికం — ఖాళీ = మీరే నడుపుతారు)" })}>
        <input className={input + ring("admin")} type="email" inputMode="email" value={admin} onChange={(e) => { setAdmin(e.target.value); setBad(null); }} />
      </Field>
      {err("admin")}
      <button type="button" className={bigBtn} disabled={busy} onClick={make}>{busy ? "…" : t({ en: "Make page", te: "పేజీ తయారుచేయండి" })}</button>
      {err("other")}
      <p className="text-sm text-muted-foreground">{t({ en: "Next you'll add the roles (pharmacist, nurse, admin…) on the page.", te: "తర్వాత పేజీలో పాత్రలు (ఫార్మసిస్ట్, నర్స్, అడ్మిన్…) చేర్చుతారు." })}</p>
    </section>
  );
}
