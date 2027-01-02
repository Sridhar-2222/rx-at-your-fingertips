import { createFileRoute, Link } from "@tanstack/react-router";
// Tech Book: chemist companion home (owner product decision, 31 Dec 2026). eVitalRx is the billing backbone where a
// shop uses it; this page is the exception layer. Records stay on this phone (lib/tech-book.ts); no server call here.
// FUTURE eVitalRx INTEGRATION: only after verified API / CSV specifications are supplied. Until then the status card
// stays "Not connected" and its buttons only say that a connection is required.
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import {
  DAY_STEPS, ENTRIES, NAV, TYPE_NAME, UI, dayMoney, dayPart, hasDemo, idleRows, inPurchaseQueue, istDay, nearExpiry, rupees, viewFrom, withoutDemo,
  type Book, type DayPart, type View,
} from "@/lib/tech-book";
import { C, card, cardStyle, chip, chipStyle, soft, useBook, type Update } from "@/components/tech-book/store";
import { Intake, Queue } from "@/components/tech-book/docs";
import { ExpiryView, IdleView, SalesView, ShortageView } from "@/components/tech-book/views";

const TITLE = "టెక్ బుక్ · Tech Book";
const DESC = "Chemist's daily book: purchase papers, counter shortages, expiry actions and non-moving stock.";

export const Route = createFileRoute("/tech-book")({
  validateSearch: (s: Record<string, unknown>): { v?: View } => { const v = viewFrom(s["v"]); return v === "home" ? {} : { v }; },
  head: () => ({
    meta: [
      { title: TITLE }, { name: "description", content: DESC },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESC },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: TechBook,
});

const searchFor = (v: View) => (v === "home" ? {} : { v });

function TechBook() {
  const { t, toggle, locale } = useLang();
  const view = Route.useSearch().v ?? "home";
  const { book, ready, failed, update } = useBook();
  const entry = ENTRIES.find((e) => e.id === view);
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col" style={{ background: `radial-gradient(120% 80% at 50% 0%, ${C.bg1}, ${C.bg2} 55%, ${C.bg3})`, color: C.ink }}>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 pb-2 pt-4">
        <div className="flex min-w-0 items-center gap-2">
          {view === "home"
            ? <a href="/chemist-home" aria-label={t(UI.back)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xl" style={{ borderColor: "rgba(244,250,255,.3)" }}>‹</a>
            : <Link to="/tech-book" search={{}} aria-label={t(UI.back)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xl" style={{ borderColor: "rgba(244,250,255,.3)" }}>‹</Link>}
          <h1 className="min-w-0 text-xl font-bold leading-tight break-words">{entry ? t(entry.name) : t(UI.title)}</h1>
        </div>
        <button type="button" onClick={toggle} className="min-h-11 shrink-0 rounded-full border px-4 text-sm font-bold" style={{ borderColor: C.acc, color: C.acc }}>
          {locale === "te" ? "EN" : "తెలుగు"}
        </button>
      </header>
      <main className="flex-1 space-y-3 px-4 pb-28">
        {failed && <p role="alert" className="rounded-xl border p-3 text-sm font-semibold" style={{ borderColor: C.coral, color: C.coral }}>{t(UI.saveFailed)}</p>}
        {!ready ? <p className="py-10 text-center" style={{ color: soft }}>…</p>
          : view === "home" ? <Home book={book} update={update} />
          : view === "upload" ? <><Intake count={book.docs.length} update={update} /><h2 className="pt-2 text-base font-bold">{t(UI.recent)}</h2><Queue docs={book.docs} update={update} purchases={false} /></>
          : view === "check" ? <Queue docs={book.docs} update={update} purchases />
          : view === "shortage" ? <ShortageView book={book} update={update} />
          : view === "expiry" ? <ExpiryView book={book} update={update} />
          : view === "idle" ? <IdleView book={book} />
          : <SalesView book={book} update={update} />}
      </main>
      <nav aria-label={t(UI.title)} className="fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-md grid-cols-5 border-t" style={{ background: C.bg3, borderColor: "rgba(244,250,255,.18)" }}>
        {NAV.map((n) => (
          <Link key={n.id} to="/tech-book" search={searchFor(n.id)} aria-current={view === n.id ? "page" : undefined}
            className="flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-xs font-bold" style={{ color: view === n.id ? C.acc : soft }}>
            <span aria-hidden className="text-xl">{n.icon}</span>
            <span className="max-w-full truncate">{t(n.name)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Home({ book, update }: { book: Book; update: Update }) {
  const { t } = useLang();
  const [part, setPart] = useState<DayPart | null>(null);
  const [ev, setEv] = useState<"import" | "later" | null>(null);
  useEffect(() => setPart(dayPart(new Date())), []);
  const today = istDay(new Date());
  const money = dayMoney(book.docs, today);
  const count: Record<string, number> = {
    upload: book.docs.length,
    check: book.docs.filter((d) => inPurchaseQueue(d) && (d.status === "new" || d.status === "confirm")).length,
    shortage: book.shortages.length,
    expiry: nearExpiry(book, today).filter((r) => r.mark !== "checked").length,
    idle: idleRows(book, today).length,
    sales: book.sales.length,
  };
  return (
    <>
      <ol className="grid grid-cols-4 gap-2" aria-label={t(UI.title)}>
        {DAY_STEPS.map((s) => (
          <li key={s.id} className="min-w-0">
            <Link to="/tech-book" search={{ v: s.view }} aria-current={part === s.id ? "step" : undefined}
              className="flex min-h-16 flex-col items-center justify-center rounded-xl border px-1 py-2 text-center"
              style={{ borderColor: part === s.id ? C.acc : "rgba(244,250,255,.18)", background: part === s.id ? "rgba(114,240,172,.12)" : "transparent" }}>
              <span className="text-xs font-bold" style={{ color: part === s.id ? C.acc : soft }}>{t(s.time)}</span>
              <span className="text-xs font-semibold leading-tight break-words">{t(s.work)}</span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-3">
        {ENTRIES.map((e) => (
          <Link key={e.id} to="/tech-book" search={{ v: e.id }} className={`${card} flex min-h-28 flex-col justify-between`} style={cardStyle} data-testid={`tb-entry-${e.id}`}>
            <span className="flex items-start justify-between gap-2">
              <span aria-hidden className="text-2xl">{e.icon}</span>
              <span className="rounded-full px-2 py-0.5 text-sm font-bold" style={{ background: "rgba(114,240,172,.14)", color: C.acc }}>{count[e.id] ?? 0}</span>
            </span>
            <span className="text-base font-bold leading-snug break-words">{t(e.name)}</span>
          </Link>
        ))}
      </div>
      <Link to="/tech-book" search={{ v: "upload" }} className={`${card} block space-y-2`} style={cardStyle} data-testid="tb-money">
        <span className="block font-bold">{t(UI.today)}</span>
        <span className="grid grid-cols-2 gap-2">
          {(["payment", "expense"] as const).map((k) => (
            <span key={k} className="min-w-0">
              <span className="block text-sm" style={{ color: soft }}>{t(TYPE_NAME[k])}</span>
              <span className="block text-xl font-bold break-words" style={{ color: C.acc }}>{rupees(money[k].paise)}</span>
              {money[k].noAmount > 0 && <span className="block text-sm" style={{ color: C.coral }}>+ {money[k].noAmount} {t(UI.noAmount)}</span>}
            </span>
          ))}
        </span>
      </Link>
      <section className={`${card} space-y-2`} style={cardStyle} aria-label={t(UI.evTitle)}>
        <p className="font-bold">{t(UI.evTitle)}: <span style={{ color: C.coral }}>{t(UI.evOff)}</span></p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={chip} style={chipStyle(ev === "import", C.coral)} onClick={() => setEv("import")}>{t(UI.evImport)}</button>
          <button type="button" className={chip} style={chipStyle(ev === "later", C.aqua)} onClick={() => setEv("later")}>{t(UI.evLater)}</button>
        </div>
        {ev && <p role="status" className="text-sm font-semibold" style={{ color: ev === "import" ? C.coral : C.aqua }}>{t(ev === "import" ? UI.evNeed : UI.evLaterNote)}</p>}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm" style={{ color: soft }}>
        <span>🔒 {t(UI.phoneOnly)}</span>
        {hasDemo(book) && <button type="button" className="min-h-11 font-semibold underline" style={{ color: C.violet }} onClick={() => update(withoutDemo)}>{t(UI.removeDemo)}</button>}
      </div>
      <p className="text-sm" style={{ color: soft }}>{t(UI.emergency)}</p>
    </>
  );
}
