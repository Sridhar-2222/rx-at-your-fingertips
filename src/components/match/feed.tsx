// Open posts on a Match page: anyone can read (shareable); approved side-B members apply with one tap.
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { mx, type MxFeedPost, type MxMember } from "@/lib/mx-data";
import { APP_STATUS, mxError, pageUrl, postShareText, type MxPage } from "@/lib/mx";
import { shareText } from "@/lib/share-text";
import { card, Chips, input, Note, softBtn, SpeakButton } from "./ui";

export function Feed({ page, me, signedIn }: { page: MxPage; me: MxMember | null; signedIn: boolean }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [rows, setRows] = useState<MxFeedPost[] | null>(null);
  const [msg, setMsg] = useState<{ id: string; text: string; bad: boolean } | null>(null);

  async function load() {
    try { setRows(await mx.feed(page.id, q, cat)); } catch { setRows([]); }
  }
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [q, cat, page.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function apply(p: MxFeedPost) {
    try {
      const s = await mx.apply(p.id, "");
      setMsg({ id: p.id, text: s === "applied" ? t({ en: "Applied. The employer can now see your card and phone.", te: "దరఖాస్తు అయింది. యజమాని ఇప్పుడు మీ కార్డ్, ఫోన్ చూడగలరు." }) : t(APP_STATUS[s] ?? APP_STATUS["applied"]!), bad: false });
      await load();
    } catch (e) { setMsg({ id: p.id, text: mxError((e as Error).message, te), bad: true }); }
  }

  const canApply = me?.side === "b" && me.status === "approved";
  return (
    <section className="space-y-3">
      <SpeakButton label={t({ en: "🎤 Say the job you want, e.g. night nurse Karimnagar", te: "🎤 కావలసిన ఉద్యోగం చెప్పండి, ఉదా: నైట్ నర్స్ కరీంనగర్" })} onHeard={setQ} />
      <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "🔎 Search jobs", te: "🔎 ఉద్యోగాలు వెతకండి" })} />
      <Chips items={page.categories} value={cat} onPick={setCat} allLabel={t({ en: "All", te: "అన్నీ" })} />
      {rows === null && <p className="text-center text-muted-foreground">…</p>}
      {rows?.length === 0 && <p className="text-center text-muted-foreground">{t({ en: "No open posts match.", te: "సరిపోయే పోస్టులు లేవు." })}</p>}
      {rows?.map((p) => (
        <article key={p.id} className={card}>
          <h3 className="text-lg font-bold">{p.title}</h3>
          <p className="text-base">{[p.category, p.area, p.pay].filter(Boolean).join(" · ")}</p>
          {p.details && <p className="whitespace-pre-line text-base text-muted-foreground">{p.details}</p>}
          <p className="text-sm text-muted-foreground">{p.by_name} · {new Date(p.created_at).toLocaleDateString(te ? "te-IN" : "en-IN")}</p>
          <div className="flex flex-wrap gap-2">
            {p.applied && p.applied !== "withdrawn"
              ? <span className="rounded-xl bg-primary/10 px-3 py-2 font-semibold">✓ {t(APP_STATUS[p.applied] ?? APP_STATUS["applied"]!)}</span>
              : canApply ? <button type="button" className={`${softBtn} border-primary bg-primary text-primary-foreground`} onClick={() => apply(p)}>{t({ en: "Apply", te: "దరఖాస్తు చేయండి" })}</button>
              : !signedIn ? <Link to="/auth" search={{ next: `/p/${page.word}` }} className={`${softBtn} grid place-items-center border-primary`}>{t({ en: "Sign in to apply", te: "దరఖాస్తుకు లాగిన్ అవ్వండి" })}</Link>
              : !me ? <span className="text-sm">{t({ en: "Join this page (Me tab) to apply.", te: "దరఖాస్తుకు ఈ పేజీలో చేరండి (నేను టాబ్)." })}</span>
              : null}
            <button type="button" className={softBtn} onClick={() => shareText(postShareText(p, page, pageUrl(window.location.origin, page.word), te))}>{t({ en: "Forward", te: "పంపండి" })}</button>
          </div>
          {msg?.id === p.id && <Note bad={msg.bad}>{msg.text}</Note>}
        </article>
      ))}
    </section>
  );
}
