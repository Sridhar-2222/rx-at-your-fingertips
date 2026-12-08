// Sanatani AI · Consultations (సంప్రదింపులు), Phase 2 (owner, 6 Dec 2026). An independent section of the temple space:
// /temple/consult = find a consultant by the 13 approved categories, my bookings, my circle, and "I am a consultant"
// (the self-service desk); /temple/c/<word> = one consultant's shareable page. Same Temple Doorway sign-in as /temple/space.
// Rules: lib/consultations.ts; database: 20261206130000 (until applied the screen says "not switched on yet").
import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { wearRoleApp } from "@/lib/role-apps";
import { readKey } from "@/lib/temple";
import { spaceSignIn } from "@/lib/temple-space";
import type { Palette } from "@/lib/sanatana";
import { BOOKING_TEXT, CATEGORIES, categoryOf, feeText, modeText, scErr } from "@/lib/consultations";
import { scBrowse, scDo, type Card as CardT, type Me, type ScPost } from "@/lib/consultations-data";
import { Card, Empty, FIELD, GO, SOFT, vars } from "@/components/temple/space/space-ui";
import { SignInBox } from "@/components/temple/space/space-app-tools";
import { ConsultantPage, PostView, whenText } from "./consult-public";
import { ConsultantDesk } from "./consult-manage";

/** Its own calm palette: deep teal band on ivory (no yellow, no dark bars on the page). */
export const CONSULT_PALETTE: Palette = {
  bg: "#eef3f1", band: "#1f5a5a", bandText: "#f2f7f5", card: "#fbfdfc", line: "#b9d0cb", accent: "#1f5a5a", accentText: "#ffffff", text: "#1d2b2a",
};

type Tab = "find" | "bookings" | "circle" | "desk";
const TABS: { id: Tab; icon: string; te: string }[] = [
  { id: "find", icon: "🔎", te: "వెతకండి" },
  { id: "bookings", icon: "📅", te: "నా బుకింగ్‌లు" },
  { id: "circle", icon: "👥", te: "నా వలయం" },
  { id: "desk", icon: "🪷", te: "నేను సలహాదారుని" },
];

export function useConsultKey() {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => { wearRoleApp("devotee"); setKey(readKey()); }, []);
  const me = useQuery({ queryKey: ["sc-me", key], enabled: !!key, queryFn: () => scDo<Me>(key!, "me"), retry: false });
  return { key, setKey, me };
}

export function ConsultShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div lang="te" style={vars(CONSULT_PALETTE)} className="min-h-screen bg-[var(--bg)] pb-10 text-[var(--text)]">
      <div className="mx-auto max-w-xl">
        <header className="sticky top-0 z-20 bg-[var(--band)] px-4 pb-4 pt-3 text-[var(--band-text)] shadow">
          <div className="flex gap-2">
            <button type="button" className="min-h-11 rounded-full border border-current/30 px-4 text-sm font-semibold" onClick={() => window.history.back()}>← వెనుకకు</button>
            <a className="inline-flex min-h-11 items-center rounded-full border border-current/30 px-4 text-sm font-semibold" href="/temple/space">🏠 Temple Circles</a>
            <a className="ml-auto inline-flex min-h-11 items-center rounded-full border border-current/30 px-4 text-sm font-semibold" href="/temple/consult">🪷</a>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold">{title}</h1>
        </header>
        <main className="space-y-4 px-4 py-4">{children}</main>
      </div>
    </div>
  );
}

function ConsultantRow({ c }: { c: CardT }) {
  return (
    <a href={`/temple/c/${c.word}`} className="block">
      <Card className="space-y-1">
        <p className="text-lg font-bold">{c.live_now ? "🔴 " : ""}{c.name}</p>
        {c.title && <p className="font-semibold">{c.title}</p>}
        <p className="text-sm">{c.categories.map((id) => categoryOf(id)?.te).join(" · ")}</p>
        <p className="text-sm opacity-80">{[c.town, c.languages.join(", "), `${c.services} సేవలు`, `👥 ${c.followers}`].filter(Boolean).join(" · ")}</p>
      </Card>
    </a>
  );
}

function Find({ initial }: { initial: string | null }) {
  const [cat, setCat] = useState<string | null>(initial);
  const [words, setWords] = useState("");
  const [q, setQ] = useState("");
  const list = useQuery({ queryKey: ["sc-browse", cat, q], enabled: !!cat || q.length > 1, queryFn: () => scBrowse(cat, q || null), retry: false });
  if (!cat && !q) {
    return (
      <div className="space-y-3">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setQ(words.trim()); }}>
          <input className={FIELD} value={words} onChange={(e) => setWords(e.target.value)} placeholder="పేరు, ఊరు లేదా సేవ" />
          <button className={GO} type="submit">🔎</button>
        </form>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="సంప్రదింపు రంగాలు">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`${SOFT} min-h-20 flex-col text-center`} onClick={() => setCat(c.id)}>
              <span aria-hidden className="text-2xl">{c.icon}</span>{c.te}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <button type="button" className={SOFT} onClick={() => { setCat(null); setQ(""); }}>← అన్ని రంగాలు</button>
      <h2 className="text-xl font-bold">{cat ? `${categoryOf(cat)?.icon} ${categoryOf(cat)?.te}` : `🔎 ${q}`}</h2>
      {list.isLoading ? <p>…</p> : list.error ? <Empty t={scErr(list.error)} /> : (list.data ?? []).length === 0 ? <Empty t="ఇంకా ఎవరూ లేరు" /> : list.data!.map((c) => <ConsultantRow key={c.word} c={c} />)}
    </div>
  );
}

function MyBookings({ token, me, refetch }: { token: string; me: Me; refetch: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  if (me.bookings.length === 0) return <Empty t="ఇంకా బుకింగ్‌లు లేవు — “వెతకండి” లో సలహాదారుని ఎంచుకోండి" />;
  return (
    <div className="space-y-2">
      {me.bookings.map((b) => (
        <Card key={b.id} className="space-y-1">
          <p className="font-bold">{BOOKING_TEXT[b.status]} · <a className="underline" href={`/temple/c/${b.word}`}>{b.consultant_name}</a></p>
          <p className="text-sm">{b.service_title} · {modeText(b.mode)} · {feeText(b.fee_paise)}</p>
          <p className="text-sm">🗓️ {whenText(b.confirmed_at ?? b.wanted_at)}</p>
          {b.reply && <p className="text-sm">💬 {b.reply}</p>}
          {b.phone && <div className="flex gap-2 pt-1"><a className={SOFT} href={`tel:+${b.phone}`}>📞 కాల్</a><a className={SOFT} href={`https://wa.me/${b.phone}`} target="_blank" rel="noreferrer">💬 WhatsApp</a></div>}
          {(b.status === "requested" || b.status === "confirmed") && (
            <button type="button" className={SOFT} onClick={async () => { try { await scDo(token, "booking_cancel", { id: b.id }); refetch(); } catch (e) { setMsg(scErr(e)); } }}>↩ రద్దు చేయండి</button>
          )}
        </Card>
      ))}
      {msg && <p role="alert">{msg}</p>}
    </div>
  );
}

function MyCircle({ token, me }: { token: string; me: Me }) {
  const feed = useQuery({ queryKey: ["sc-feed", token], queryFn: () => scDo<ScPost[]>(token, "circle_feed"), retry: false });
  return (
    <div className="space-y-3">
      {me.following.length === 0 ? <Empty t="ఇంకా ఎవరి వలయంలోనూ లేరు" /> : me.following.map((c) => <ConsultantRow key={c.word} c={c} />)}
      {(feed.data ?? []).map((p) => <PostView key={p.id} p={p} from={p.consultant_name} />)}
    </div>
  );
}

export function ConsultScreen() {
  const { key, setKey, me } = useConsultKey();
  const [tab, setTab] = useState<Tab>("find");
  const [initialCat, setInitialCat] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("t");
    if (t && TABS.some((x) => x.id === t)) setTab(t as Tab);
    const c = q.get("c");
    if (c && CATEGORIES.some((x) => x.id === c)) setInitialCat(c);
  }, []);
  const needKey = tab !== "find";
  return (
    <ConsultShell title="సంప్రదింపులు">
      <div className="grid grid-cols-4 gap-1.5" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => setTab(t.id)}
            className={`flex min-h-16 flex-col items-center justify-center rounded-xl px-1 text-center text-[12px] font-bold leading-tight ${tab === t.id ? "bg-[var(--accent)] text-[var(--accent-text)]" : "border border-[var(--line)] bg-[var(--card)]"}`}>
            <span aria-hidden className="text-xl">{t.icon}</span>{t.te}
          </button>
        ))}
      </div>
      {tab === "find" && <Find key={initialCat ?? "all"} initial={initialCat} />}
      {needKey && !key && (
        <>
          <SignInBox onKey={(k) => setKey(k)} />
          <a href={spaceSignIn()} target="_blank" rel="noreferrer" className="block text-center text-sm underline">WhatsApp లో “సనాతన” పంపి సైన్ ఇన్ అవ్వండి</a>
        </>
      )}
      {needKey && key && me.error && <Empty t={scErr(me.error)} />}
      {needKey && key && me.isLoading && <p>…</p>}
      {key && me.data && tab === "bookings" && <MyBookings token={key} me={me.data} refetch={() => void me.refetch()} />}
      {key && me.data && tab === "circle" && <MyCircle token={key} me={me.data} />}
      {key && me.data && tab === "desk" && <ConsultantDesk token={key} page={me.data.consultant} name={me.data.name} />}
    </ConsultShell>
  );
}

export function ConsultantPageScreen({ word }: { word: string }) {
  const { key, me } = useConsultKey();
  return (
    <ConsultShell title="సంప్రదింపులు">
      <ConsultantPage word={word} token={key} me={me.data} />
    </ConsultShell>
  );
}
