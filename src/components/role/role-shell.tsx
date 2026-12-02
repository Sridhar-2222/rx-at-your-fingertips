// Shared frame for every role screen: themed header band with Back · Home · Switch role · WhatsApp, Telugu + English
// title, big tiles, and a voice button (reads the page aloud; "say a button name" opens it). No site header/footer and
// no Lovable branding. Tiles only point at things that work: an "in WhatsApp" or "on this phone" tag says where.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { SWITCH_ROLE, THEMES, chatLink, matchTile, roleOf, type RoleId } from "@/lib/role-shell";

export type Tile = {
  te: string;
  en: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
  /** where the work happens, shown as a small tag: "chat" opens WhatsApp, "phone" is kept on this phone only */
  where?: "chat" | "phone";
  big?: boolean;
  color?: string;
};

const TAG = { chat: "WhatsApp లో", phone: "ఈ ఫోన్‌లో" } as const;

function speak(text: string) {
  try {
    const s = window.speechSynthesis; if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = s.getVoices().find((x) => x.lang.startsWith("te")) ?? s.getVoices().find((x) => x.lang === "en-IN");
    if (v) u.voice = v; u.lang = v?.lang ?? "te-IN"; u.rate = 0.95;
    s.speak(u);
  } catch { /* no speech on this phone */ }
}

export function RoleShell({ role, title, guide, tiles = [], children, homeHere = false, hero, after }: {
  role: RoleId; title: { te: string; en: string }; guide: string; tiles?: Tile[]; children?: ReactNode; homeHere?: boolean; hero?: ReactNode; after?: ReactNode;
}) {
  const th = THEMES[role];
  const r = roleOf(role);
  const nav = useNavigate();
  const [heard, setHeard] = useState<string | null>(null);
  const open = (t: Tile) => { if (t.onClick) t.onClick(); else if (t.href) { if (/^https?:/.test(t.href)) window.location.href = t.href; else void nav({ to: t.href }); } };
  const v = useListen("te", (s) => {
    const t = matchTile(s, tiles);
    setHeard(t ? `${t.te} · ${t.en}` : `"${s}" — బటన్ దొరకలేదు · no button with that name`);
    if (t) open(t);
  });
  useEffect(() => { document.documentElement.lang = "te"; return () => { try { window.speechSynthesis?.cancel(); } catch { /* none */ } }; }, []);
  const back = () => { if (window.history.length > 1) window.history.back(); else void nav({ to: r.home }); };
  const navBtn = "flex min-h-11 items-center gap-1 rounded-full px-2.5 text-[13px] font-bold";
  const words = useMemo(() => tiles.map((t) => t.te).join(", "), [tiles]);

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col" style={{ background: th.bg, color: th.text }}>
      <header className="rounded-b-[28px] px-4 pb-4 pt-3" style={{ background: th.band, color: th.bandText }}>
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Navigation">
          <button type="button" onClick={back} className={navBtn} style={{ background: "rgba(255,255,255,.16)" }} aria-label="వెనక్కి · Back">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>వెనక్కి
          </button>
          {!homeHere && (
            <a href={r.home} className={navBtn} style={{ background: "rgba(255,255,255,.16)" }} aria-label="హోమ్ · Home">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>హోమ్
            </a>
          )}
          <a href={SWITCH_ROLE} className={navBtn} style={{ background: "rgba(255,255,255,.16)" }} aria-label="పాత్ర మార్చు · Switch role">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" /></svg>మార్చు
          </a>
          <a href={chatLink(r.chat)} className={`${navBtn} ml-auto`} style={{ background: "#25a35a", color: "#fff" }} aria-label="WhatsApp కి · Back to WhatsApp">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>WhatsApp
          </a>
        </nav>
        <h1 className="mt-3 text-[28px] font-bold leading-tight">{title.te}</h1>
        <p className="text-base opacity-85">{title.en}</p>
        {hero && <div className="mt-3">{hero}</div>}
      </header>

      <main className="flex-1 space-y-4 px-4 pb-28 pt-4">
        {children}
        {tiles.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {tiles.map((t) => {
              const inner = (
                <>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: t.color ?? th.accent, color: th.accentText }}>{t.icon}</span>
                  <span className="text-lg font-bold leading-tight">{t.te}</span>
                  <span className="text-sm leading-tight opacity-75">{t.en}</span>
                  {t.where && <span className="mt-auto self-start rounded-full bg-black/5 px-2 py-0.5 text-xs font-semibold">{TAG[t.where]}</span>}
                </>
              );
              const cls = `flex min-h-[124px] flex-col items-start gap-1 rounded-3xl bg-white p-3 text-left shadow-sm active:scale-[0.98] ${t.big ? "col-span-2" : ""}`;
              return t.href && !t.onClick
                ? <a key={t.en} href={t.href} className={cls}>{inner}</a>
                : <button key={t.en} type="button" onClick={() => open(t)} className={cls}>{inner}</button>;
            })}
          </div>
        )}
        {after}
        <OnlineAsk v={v} />
        {heard && <p role="status" className="rounded-2xl bg-white p-3 text-base font-semibold">{heard}</p>}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-md items-center justify-center gap-3 px-4 pb-4">
        <button type="button" onClick={() => speak(`${title.te}. ${guide}${words ? `. బటన్లు: ${words}` : ""}`)}
          className="min-h-14 rounded-full bg-white px-5 text-base font-bold shadow-lg" style={{ color: th.text }} aria-label="వినండి · Listen to this page">
          వినండి · Listen
        </button>
        <button type="button" onClick={() => (v.listening ? v.stop() : v.listen())} aria-pressed={v.listening}
          className="flex h-16 w-16 items-center justify-center rounded-full shadow-lg" style={{ background: v.listening ? "#e2554b" : th.accent, color: v.listening ? "#fff" : th.accentText }}
          aria-label={v.listening ? "ఆపండి · Stop listening" : "మాట్లాడండి · Speak a button name"}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        </button>
      </div>
    </div>
  );
}

/** Small inline icons (stroke), one word each. */
export function Icon({ name, size = 26 }: { name: string; size?: number }) {
  const d: Record<string, string> = {
    pin: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
    rupee: "M6 4h12M6 9h12M9 4c6 0 6 10 0 10H6l8 7",
    list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    friends: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a7 7 0 0 1 14 0v1M17 11a3 3 0 1 0 0-6M22 21v-1a5 5 0 0 0-4-4.9",
    photo: "M3 5h18v14H3zM8.5 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 19",
    game: "M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7A4 4 0 0 0 2.7 9.3l-.7 6A3 3 0 0 0 7 17.6L9 15h6l2 2.6a3 3 0 0 0 5-2.3l-.7-6A4 4 0 0 0 17.3 5z",
    help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01",
    phone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z",
    share: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
    star: "M12 2l3 7 7 .6-5.3 4.7L18.2 22 12 18l-6.2 4 1.5-7.7L2 9.6 9 9z",
    chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
    brief: "M3 7h18v13H3zM8 7V4h8v3",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3",
    tools: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z",
    user: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0",
    spark: "M12 2v6M12 16v6M4.9 4.9l4.2 4.2M14.9 14.9l4.2 4.2M2 12h6M16 12h6M4.9 19.1l4.2-4.2M14.9 9.1l4.2-4.2",
    mic: "M9 3h6v11H9zM5 11a7 7 0 0 0 14 0M12 18v3",
    check: "M5 12l5 5 9-10",
    calendar: "M3 5h18v16H3zM16 3v4M8 3v4M3 10h18",
    sos: "M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
    book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM20 17v4H6.5",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d[name] ?? d["help"]} /></svg>
  );
}

/** The same four buttons as RoleShell, for older full screens that keep their own layout (kids, circle, temple, family). */
export function RoleNav({ role }: { role: RoleId }) {
  const th = THEMES[role];
  const r = roleOf(role);
  const b = "flex min-h-11 items-center rounded-full px-3 text-sm font-bold";
  return (
    <nav className="mx-auto flex max-w-md items-center gap-2 px-3 py-2" style={{ background: th.band, color: th.bandText }} aria-label="Navigation">
      <button type="button" className={b} style={{ background: "rgba(255,255,255,.18)" }} onClick={() => { if (window.history.length > 1) window.history.back(); else window.location.href = r.home; }} aria-label="వెనక్కి · Back">‹ వెనక్కి</button>
      <a href={r.home} className={b} style={{ background: "rgba(255,255,255,.18)" }} aria-label="హోమ్ · Home">హోమ్</a>
      <a href={SWITCH_ROLE} className={b} style={{ background: "rgba(255,255,255,.18)" }} aria-label="పాత్ర మార్చు · Switch role">మార్చు</a>
      <a href={chatLink(r.chat)} className={`${b} ml-auto`} style={{ background: "#25a35a", color: "#fff" }} aria-label="WhatsApp కి · Back to WhatsApp">WhatsApp</a>
    </nav>
  );
}
