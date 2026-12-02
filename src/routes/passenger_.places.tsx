import { createFileRoute } from "@tanstack/react-router";
// Passenger: saved destinations (this phone only). Tap one to book it in the WhatsApp chat.
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/role/role-shell";
import { THEMES } from "@/lib/role-shell";
import { bookLink, cleanPlace } from "@/lib/passenger-screen";
import { BOOK_KEYS, addPlace, readBook, writeBook } from "@/lib/phone-books";

export const Route = createFileRoute("/passenger_/places")({
  head: () => ({ meta: [{ title: "నా గమ్యాలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.passenger;
  const [places, setPlaces] = useState<string[]>([]);
  const [p, setP] = useState("");
  useEffect(() => { setPlaces(readBook<string[]>(BOOK_KEYS.places, [])); }, []);
  const save = (n: string[]) => { setPlaces(n); writeBook(BOOK_KEYS.places, n); };
  return (
    <RoleShell role="passenger" title={{ te: "నా గమ్యాలు", en: "My destinations" }} guide="తరచుగా వెళ్ళే చోట్లు దాచుకోండి. నొక్కితే ఆటో బుక్ అవుతుంది.">
      <div className="flex gap-2">
        <input value={p} onChange={(e) => setP(e.target.value)} placeholder="ఇల్లు, ఆఫీస్, బస్టాండ్…" aria-label="Place" className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-black/10 bg-white px-4 text-lg" />
        <button type="button" onClick={() => { const c = cleanPlace(p); if (c) { save(addPlace(places, c)); setP(""); } }} className="min-h-14 rounded-2xl px-5 text-lg font-bold" style={{ background: th.accent, color: th.accentText }}>దాచు</button>
      </div>
      {places.length === 0 && <p className="rounded-2xl bg-white p-4 text-lg">ఇంకా ఏమీ లేవు · Nothing saved yet</p>}
      {places.map((x) => (
        <div key={x} className="flex items-center gap-2 rounded-2xl bg-white p-2">
          <a href={bookLink(x)} className="flex min-h-14 flex-1 items-center rounded-xl px-3 text-lg font-bold">{x}<span className="ml-auto text-sm font-semibold" style={{ color: "#0e7c74" }}>ఆటో బుక్ ›</span></a>
          <button type="button" onClick={() => save(places.filter((y) => y !== x))} className="min-h-11 px-2 text-sm underline">తొలగించు</button>
        </div>
      ))}
      <p className="text-sm opacity-70">ఈ ఫోన్‌లో మాత్రమే · Kept only on this phone</p>
    </RoleShell>
  );
}
