import { createFileRoute } from "@tanstack/react-router";
// Passenger home (owner job card, 2 Dec 2026: Rapido/Grab feel, navy + turquoise). One job on top: say or type where
// to go → the WhatsApp chat opens with "auto to <place>" and books there (bot v36c). Other tiles open real screens.
import { useEffect, useState } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { Icon, RoleShell, type Tile } from "@/components/role/role-shell";
import { AutoArt, Person } from "@/components/role/art";
import { THEMES, chatLink } from "@/lib/role-shell";
import { bookLink, cleanPlace } from "@/lib/passenger-screen";
import { BOOK_KEYS, addPlace, readBook, writeBook } from "@/lib/phone-books";

export const Route = createFileRoute("/passenger")({
  head: () => ({ meta: [{ title: "ప్రయాణికుడు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#10294a" }] }),
  component: PassengerPage,
});

function PassengerPage() {
  const th = THEMES.passenger;
  const [place, setPlace] = useState("");
  const [places, setPlaces] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => { setPlaces(readBook<string[]>(BOOK_KEYS.places, [])); }, []);
  const v = useListen("te", (s) => setPlace(s));
  const book = (p = place) => {
    const c = cleanPlace(p);
    if (!c) { setNote("ఎక్కడికో చెప్పండి · Say or type a place"); return; }
    const next = addPlace(places, c); setPlaces(next); writeBook(BOOK_KEYS.places, next);
    window.location.href = bookLink(c);
  };
  const hero = (
    <div className="space-y-3">
      <div className="flex items-end justify-between">
        <AutoArt className="h-16 w-24" body={th.accent} />
        <Person gesture="point" className="h-20 w-20" shirt={th.accent} />
      </div>
      <label htmlFor="dest" className="block text-xl font-bold">ఎక్కడికి వెళ్ళాలి? · Want to go</label>
      <div className="flex items-center gap-2 rounded-2xl bg-white p-1 pl-3 text-stone-900">
        <Icon name="pin" />
        <input id="dest" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="బస్టాండ్, ఆసుపత్రి…" className="min-h-14 min-w-0 flex-1 bg-transparent text-lg outline-none" />
        <button type="button" onClick={() => (v.listening ? v.stop() : v.listen())} aria-label="మాట్లాడి చెప్పండి · Say the place" className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: v.listening ? "#e2554b" : th.accent, color: th.accentText }}><Icon name="mic" /></button>
      </div>
      <OnlineAsk v={v} />
      {places.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {places.slice(0, 4).map((p) => <button key={p} type="button" onClick={() => setPlace(p)} className="min-h-11 rounded-full bg-white/15 px-4 text-base font-semibold">{p}</button>)}
        </div>
      )}
      <button type="button" onClick={() => book()} className="flex min-h-16 w-full flex-col items-center justify-center rounded-2xl text-xl font-bold leading-tight" style={{ background: th.accent, color: th.accentText }}>
        <span>ఆటో బుక్ చేయి</span><span className="text-sm font-semibold">Book auto · opens WhatsApp</span>
      </button>
      {note && <p role="status" className="font-semibold">{note}</p>}
    </div>
  );
  const tiles: Tile[] = [
    { te: "ఆటో ఎక్కడ ఉంది", en: "Track auto", icon: <Icon name="chat" />, href: chatLink("AUTO"), where: "chat" },
    { te: "ప్రయాణం షేర్", en: "Share journey", icon: <Icon name="share" />, href: "/passenger/share", color: th.second },
    { te: "నా గమ్యాలు", en: "My destinations", icon: <Icon name="star" />, href: "/passenger/places", where: "phone" },
    { te: "నా లొకేషన్", en: "My location", icon: <Icon name="pin" />, href: "/passenger/location" },
    { te: "అత్యవసర సహాయం", en: "Emergency help", icon: <Icon name="sos" />, href: "/passenger/help", big: true, color: "#e2554b" },
  ];
  return <RoleShell role="passenger" homeHere title={{ te: "ప్రయాణికుడు", en: "Passenger" }} hero={hero} tiles={tiles}
    guide="ఎక్కడికి వెళ్ళాలో చెప్పండి, ఆటో బుక్ చేయి నొక్కండి. WhatsApp లో బుకింగ్ పూర్తవుతుంది." />;
}
