// Side A (employers): post a need in one sentence, see my posts, open applicants (their phone shows because they
// applied), shortlist / not selected / hired, close or reopen. Also: browse side-B cards (no phones).
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { mx, type MxApplicant, type MxMine, type MxPerson } from "@/lib/mx-data";
import { APP_STATUS, mxError, parsePostSpeech, sideLabel, type MxPage } from "@/lib/mx";
import { bigBtn, card, Chips, Field, input, MxFileLink, MxPhoto, Note, RoleInput, softBtn, SpeakButton } from "./ui";

export function NewPost({ page, onDone }: { page: MxPage; onDone: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const blank = { title: "", details: "", category: "", area: page.area ?? "", pay: "" };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));
  function heard(s: string) {
    const r = parsePostSpeech(s, page.categories);
    setF((o) => ({ ...o, title: r.title || o.title, pay: r.pay || o.pay, category: r.category || o.category }));
  }
  async function save() {
    if (f.title.trim().length < 3) return setMsg({ text: t({ en: "Say or type what you need.", te: "మీకు ఏం కావాలో చెప్పండి." }), bad: true });
    setBusy(true); setMsg(null);
    try {
      await mx.post(page.id, f);
      setF(blank);
      setMsg({ text: t({ en: "Posted. It is on the page now.", te: "పోస్ట్ అయింది. ఇప్పుడు పేజీలో ఉంది." }), bad: false });
      onDone();
    } catch (e) { setMsg({ text: mxError((e as Error).message, te), bad: true }); }
    setBusy(false);
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">{t({ en: "Post a job", te: "ఉద్యోగం పోస్ట్ చేయండి" })}</h2>
      <SpeakButton label={t({ en: "🎤 Say it, e.g. night duty staff nurse 18000 a month", te: "🎤 చెప్పండి, ఉదా: నైట్ డ్యూటీ స్టాఫ్ నర్స్ 18000 నెలకు" })} onHeard={heard} />
      <Field label={t({ en: "What you need", te: "మీకు కావలసింది" })}><input className={input} value={f.title} maxLength={120} onChange={(e) => set("title", e.target.value)} /></Field>
      <Field label={t({ en: "Role", te: "పాత్ర" })}><RoleInput value={f.category} roles={page.categories} onChange={(v) => set("category", v)} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t({ en: "Pay", te: "జీతం" })}><input className={input} value={f.pay} maxLength={60} onChange={(e) => set("pay", e.target.value)} /></Field>
        <Field label={t({ en: "Area", te: "ప్రాంతం" })}><input className={input} value={f.area} maxLength={60} onChange={(e) => set("area", e.target.value)} /></Field>
      </div>
      <Field label={t({ en: "More (shift, qualification) — optional", te: "మరిన్ని (షిఫ్ట్, అర్హత) — ఐచ్ఛికం" })}>
        <textarea className={`${input} min-h-16 py-2`} value={f.details} maxLength={1000} onChange={(e) => set("details", e.target.value)} />
      </Field>
      <button type="button" className={bigBtn} disabled={busy} onClick={save}>{busy ? "…" : t({ en: "Post", te: "పోస్ట్ చేయండి" })}</button>
      {msg && <Note bad={msg.bad}>{msg.text}</Note>}
    </section>
  );
}

export function MyPosts({ mine, onChange }: { mine: MxMine; onChange: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  if (mine.posts.length === 0) return <p className="text-center text-muted-foreground">{t({ en: "No posts yet.", te: "ఇంకా పోస్టులు లేవు." })}</p>;
  async function toggle(id: string, reopen: boolean) {
    try { await mx.closePost(id, reopen); onChange(); } catch (e) { setErr(mxError((e as Error).message, te)); }
  }
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t({ en: "My posts", te: "నా పోస్టులు" })}</h2>
      {err && <Note bad>{err}</Note>}
      {mine.posts.map((p) => (
        <article key={p.id} className={`${card} ${p.status === "closed" ? "opacity-60" : ""}`}>
          <h3 className="text-lg font-bold">{p.title}</h3>
          <p>{[p.category, p.area, p.pay].filter(Boolean).join(" · ")}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${softBtn} border-primary`} onClick={() => setOpen(open === p.id ? null : p.id)}>
              👥 {p.applicants} {t({ en: "applied", te: "దరఖాస్తులు" })}
            </button>
            <button type="button" className={softBtn} onClick={() => toggle(p.id, p.status === "closed")}>
              {p.status === "closed" ? t({ en: "Open again", te: "మళ్ళీ తెరవండి" }) : t({ en: "Close", te: "మూసివేయండి" })}
            </button>
          </div>
          {open === p.id && <Applicants post={p.id} />}
        </article>
      ))}
    </section>
  );
}

function Applicants({ post }: { post: string }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [rows, setRows] = useState<MxApplicant[] | null>(null);
  const [err, setErr] = useState("");
  async function load() { try { setRows(await mx.applicants(post)); } catch (e) { setErr(mxError((e as Error).message, te)); setRows([]); } }
  useEffect(() => { void load(); }, [post]); // eslint-disable-line react-hooks/exhaustive-deps
  async function move(id: string, status: string) {
    try { await mx.setApplication(id, status); await load(); } catch (e) { setErr(mxError((e as Error).message, te)); }
  }
  if (rows === null) return <p>…</p>;
  if (rows.length === 0) return <p className="text-muted-foreground">{t({ en: "Nobody yet. Forward the page link.", te: "ఇంకా ఎవరూ లేరు. పేజీ లింక్ పంపండి." })}</p>;
  return (
    <div className="space-y-2">
      {err && <Note bad>{err}</Note>}
      {rows.map((a) => (
        <div key={a.id} className="space-y-1 rounded-xl bg-secondary/60 p-2">
          <div className="flex items-center gap-3">
            <MxPhoto path={a.photo_path} name={a.name} />
            <div className="min-w-0">
              <p className="text-lg font-bold">{a.name} {a.free_today && <span className="rounded-full bg-green-100 px-2 text-sm text-green-800">{t({ en: "Free today", te: "ఈ రోజు ఖాళీ" })}</span>}</p>
              {a.code && <p className="text-sm text-muted-foreground">{a.code}</p>}
            </div>
          </div>
          <p>{[a.category, a.experience, a.qualification, a.area].filter(Boolean).join(" · ")}</p>
          {a.languages && <p className="text-sm">{t({ en: "Languages", te: "భాషలు" })}: {a.languages}</p>}
          {a.about && <p className="text-muted-foreground">{a.about}</p>}
          {a.words && <p className="whitespace-pre-line rounded-lg bg-background p-2">“{a.words}”</p>}
          {a.note && <p>{t({ en: "Note", te: "గమనిక" })}: {a.note}</p>}
          <p className="font-semibold">{t(APP_STATUS[a.status] ?? APP_STATUS["applied"]!)}</p>
          <div className="flex flex-wrap gap-2">
            {a.phone
              ? <a href={`tel:${a.phone.replace(/[^0-9+]/g, "")}`} className={`${softBtn} grid place-items-center border-primary`}>📞 {a.phone}</a>
              : <span className="rounded-xl bg-background px-3 py-2 text-sm">{t({ en: "Phone shown when they share it", te: "వారు పంచుకున్నప్పుడు ఫోన్ కనిపిస్తుంది" })}</span>}
            {a.cert_path && <MxFileLink path={a.cert_path} label={t({ en: "Certificate", te: "సర్టిఫికెట్" })} />}
            {a.status !== "shortlisted" && a.status !== "hired" && <button type="button" className={softBtn} onClick={() => move(a.id, "shortlisted")}>⭐ {t(APP_STATUS["shortlisted"]!)}</button>}
            {a.status !== "hired" && <button type="button" className={softBtn} onClick={() => move(a.id, "hired")}>✅ {t(APP_STATUS["hired"]!)}</button>}
            {a.status !== "rejected" && <button type="button" className={softBtn} onClick={() => move(a.id, "rejected")}>✕ {t(APP_STATUS["rejected"]!)}</button>}
          </div>
        </div>
      ))}
      <p className="text-sm text-muted-foreground">{t({ en: "Shortlisted people see your phone number and firm card.", te: "ఎంపిక జాబితాలోని వారికి మీ ఫోన్, సంస్థ కార్డ్ కనిపిస్తాయి." })}</p>
    </div>
  );
}

export function People({ page }: { page: MxPage }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [rows, setRows] = useState<MxPerson[] | null>(null);
  useEffect(() => {
    const h = setTimeout(() => { mx.people(page.id, q, cat).then(setRows, () => setRows([])); }, 250);
    return () => clearTimeout(h);
  }, [q, cat, page.id]);
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{sideLabel(page, "b", te)}</h2>
      <SpeakButton label={t({ en: "🎤 Say who you need, e.g. lab technician Jagtial", te: "🎤 ఎవరు కావాలో చెప్పండి, ఉదా: ల్యాబ్ టెక్నీషియన్ జగిత్యాల" })} onHeard={setQ} />
      <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "🔎 Search", te: "🔎 వెతకండి" })} />
      <Chips items={page.categories} value={cat} onPick={setCat} allLabel={t({ en: "All", te: "అన్నీ" })} />
      {rows?.length === 0 && <p className="text-center text-muted-foreground">{t({ en: "Nobody matches yet.", te: "ఇంకా ఎవరూ సరిపోలేదు." })}</p>}
      {rows?.map((p) => (
        <div key={p.id} className={card}>
          <div className="flex items-center gap-3">
            <MxPhoto path={p.photo_path} name={p.name} />
            <div className="min-w-0">
              <p className="text-lg font-bold">{p.name} {p.free_today && <span className="rounded-full bg-green-100 px-2 text-sm text-green-800">{t({ en: "Free today", te: "ఈ రోజు ఖాళీ" })}</span>}</p>
              {p.code && <p className="text-sm text-muted-foreground">{p.code}</p>}
            </div>
          </div>
          <p>{[p.category, p.experience, p.qualification, p.area].filter(Boolean).join(" · ")}</p>
          {p.about && <p className="text-muted-foreground">{p.about}</p>}
          {p.words && <p className="whitespace-pre-line text-sm">“{p.words}”</p>}
        </div>
      ))}
      <p className="text-sm text-muted-foreground">{t({ en: "Phone numbers show when they apply to your post (or when they share them).", te: "మీ పోస్ట్‌కు దరఖాస్తు చేసినప్పుడు (లేదా వారు పంచుకున్నప్పుడు) ఫోన్ నంబర్లు కనిపిస్తాయి." })}</p>
    </section>
  );
}
