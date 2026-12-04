// The home screen's "friends coming out of the screen" (owner, 30 Nov 2026: "real people, real musical instruments, real
// friends … coming out of the screen", calling the child to play). The family's own photos (Ammamma, cousins, a pet, a
// veena — added by a parent, kept on this phone only) pop out one by one; until there are photos, friendly characters do.
// Every few seconds one of them calls out a playful dare; tapping a friend opens that game.
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { dareOf, FRIENDS, kidsUi as u, type Game } from "@/lib/kids-corner";

export type Person = { id: string; url: string; name: string };

// Where each friend pops out (percent of the stage), up to six at a time.
// `side` keeps each speech bubble inside the stage (left friends talk to the right, right friends to the left).
const SLOTS: { left: number; top: number; side: "l" | "c" | "r" }[] = [
  { left: 4, top: 28, side: "l" }, { left: 38, top: 22, side: "c" }, { left: 68, top: 28, side: "r" },
  { left: 14, top: 62, side: "l" }, { left: 44, top: 56, side: "c" }, { left: 70, top: 66, side: "r" },
];
const BUBBLE = { l: "left-0", c: "left-1/2 -translate-x-1/2", r: "right-0" } as const;

/** People emojis in a warm brown skin tone (the plain default face colour is not used in Kids). */
const toned = (e: string) => e.replace(/(👵|👧|👦|👴|👨|👩|🧑)/gu, "$1\u{1F3FD}");
export function FriendsStage({ people, onGame }: { people: Person[]; onGame: (g: Game) => void }) {
  const { t } = useLang();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 3500);
    return () => window.clearInterval(id);
  }, []);
  const shown = people.length
    ? people.slice(0, 6).map((p) => ({ key: p.id, photo: p.url, icon: "", name: p.name }))
    : FRIENDS.slice(0, 6).map((f, i) => ({ key: `f${i}`, photo: "", icon: toned(f.icon), name: t(f.name) }));
  const talker = tick % shown.length;
  const dare = dareOf(tick);
  return (
    <div className="relative h-80 overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-200 via-sky-100 to-fuchsia-100 shadow-inner" aria-label={t(u.tapFriend)}>
      <span className="kids-float absolute left-4 top-3 text-4xl" aria-hidden>☁️</span>
      <span className="kids-float absolute right-6 top-6 text-3xl [animation-delay:1.5s]" aria-hidden>🦋</span>
      <span className="absolute bottom-1 left-0 right-0 text-center text-3xl tracking-[0.6em]" aria-hidden>🌱🌸🌱🌸🌱🌸</span>
      {shown.map((f, i) => {
        const slot = SLOTS[i]!;
        const talking = i === talker;
        const d = dareOf(tick + (talking ? 0 : i));
        return (
          <div key={f.key} className="absolute" style={{ left: `${slot.left}%`, top: `${slot.top}%` }}>
            {talking && (
              <span key={tick} className={`kids-pop absolute -top-14 z-10 w-40 rounded-2xl bg-white px-3 py-2 text-center text-sm font-extrabold text-slate-800 shadow-md ${BUBBLE[slot.side]}`}>
                {t(dare.text)}
              </span>
            )}
            <button type="button" onClick={() => onGame(talking ? dare.game : d.game)}
              className="kids-peek flex flex-col items-center focus-visible:outline-4 focus-visible:outline-fuchsia-400"
              style={{ animationDelay: `${i * 0.35}s` }} aria-label={`${f.name}: ${t(d.text)}`}>
              <span className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 bg-white shadow-lg ${talking ? "kids-bob border-fuchsia-400" : "border-white"}`}>
                {f.photo ? <img src={f.photo} alt="" className="h-full w-full object-cover" /> : <span className="text-5xl" aria-hidden>{f.icon}</span>}
              </span>
              {f.name && <span className="mt-1 max-w-24 truncate rounded-full bg-white/90 px-2 text-xs font-bold text-slate-700">{f.name}</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}
