// Kids' Corner screen (owner, 30 Nov 2026): a parent says yes once, then the child plays by tapping. Friends pop out of the
// home screen, each calling out a dare that opens a game. 10 games a day, then "go and play outside". Nothing about the
// child leaves this phone: no sign-in for the child, no server calls about the child; the family's photos and videos stay in the phone's own storage. The parents' "Classes & teachers for kids" screen (kids-teachers.tsx) reads public class lists only.
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { dayNo, kidsUi as u, OK_KEY, playedOne, playsLeft, PLAYS_KEY, SHOW_KEY, todayIST, youtubeId, KIDS_SHELF, type Game, type Two } from "@/lib/kids-corner";
import { listPapers, removePaper } from "@/lib/phone-papers";
import { hush } from "@/lib/kids-sound";
import { FriendsStage } from "./friends-stage";
import { bigBtn, DrawIdea, MathsGame, Music, RiddleGame, TodayThing } from "./kids-games";
import { ParentCorner, useKidsMedia, Watch } from "./kids-media";
import { KIDS_OPEN_KEY, KidsTeachers, kidsTeachUi } from "./kids-teachers";
import { CreateHome, GalleryScreen, MissionFlow, PaintScreen, type CreateTarget } from "./kids-create";
import { CHALLENGES_KEY, GALLERY_KEY, KIDS_CREATIONS } from "@/lib/kids-create";

type Screen = "home" | Game | "music" | "parent" | "outside" | "teachers" | "create" | "paint" | "mission" | "gallery";
const THING_KEY = "rxf-kids-thing";

// Browser storage holds only per-phone conveniences (the parent's yes, today's count, the show link); it can be empty.
const read = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v === null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch { /* storage blocked */ } };

const TILES: { id: Screen; icon: string; label: Two; bg: string }[] = [
  { id: "riddle", icon: "🧩", label: u.riddle, bg: "bg-fuchsia-200 text-fuchsia-950" },
  { id: "maths", icon: "🔢", label: u.maths, bg: "bg-sky-200 text-sky-950" },
  { id: "draw", icon: "🎨", label: u.draw, bg: "bg-rose-200 text-rose-950" },
  { id: "music", icon: "🥁", label: u.music, bg: "bg-violet-200 text-violet-950" },
  { id: "watch", icon: "📺", label: u.watch, bg: "bg-teal-200 text-teal-950" },
  { id: "thing", icon: "🌱", label: u.thing, bg: "bg-emerald-200 text-emerald-950" },
];
// Opening these uses one of today's 10 games; today's real-world thing and the parents' corner never do.
const COUNTS: Screen[] = ["riddle", "maths", "draw", "music", "watch"];
const SCREENS: Screen[] = ["home", "riddle", "maths", "draw", "music", "watch", "thing", "parent", "outside", "teachers", "create", "paint", "mission", "gallery"];
const asScreen = (s: string | undefined): Screen => (SCREENS.includes(s as Screen) ? (s as Screen) : "home");

export function KidsCorner() {
  const { t, toggle } = useLang();
  const [ready, setReady] = useState(false);
  const [ok, setOk] = useState(false);
  // The open screen lives in the address (?s=), so the phone's Back / Forward step through screens. Moving back or
  // forward never uses a play; only opening a game from a button does.
  const search = useSearch({ from: "/kids" });
  const navigate = useNavigate({ from: "/kids" });
  const router = useRouter();
  const screen = asScreen(search.s);
  const setScreen = useCallback((s: Screen) => {
    void navigate({ search: s === "home" ? {} : { s }, replace: s === screen });
  }, [navigate, screen]);
  // Make & do screens (painting, missions, gallery): a mission's id and a family challenge's id travel in the address too.
  const openCreate = (x: CreateTarget) => void navigate({ search: x.s === "mission" ? { s: "mission", m: x.id, ...(x.challenge ? { c: x.challenge } : {}) } : { s: x.s } });
  const back = () => { if (router.history.canGoBack()) router.history.back(); else setScreen("home"); };
  const [left, setLeft] = useState(10);
  const [k, setK] = useState(0);
  const [thingDone, setThingDone] = useState(false);
  const [showLink, setShowLink] = useState("");
  const [version, setVersion] = useState(0);
  const { items, people, videos } = useKidsMedia(version);
  const today = todayIST();

  useEffect(() => {
    setOk(read(OK_KEY) === "yes");
    setLeft(playsLeft(read(PLAYS_KEY), today));
    setThingDone(read(THING_KEY) === today);
    setShowLink(read(SHOW_KEY) ?? "");
    setK(dayNo() * 3);
    setReady(true);
  }, [today]);
  // Back from sign-in on the teachers screen: open it again (kept only for this tab).
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(KIDS_OPEN_KEY) === "teachers") {
        window.sessionStorage.removeItem(KIDS_OPEN_KEY);
        if (screen === "home") setScreen("teachers");
      }
    } catch { /* storage blocked */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { window.scrollTo({ top: 0 }); if (screen === "home") hush(); }, [screen]);

  /** Opens a screen; a game uses one of today's plays, and none are left → play outside. */
  const go = useCallback((s: Screen) => {
    if (!COUNTS.includes(s)) { setScreen(s); return; }
    const stored = read(PLAYS_KEY);
    if (playsLeft(stored, today) <= 0) { setLeft(0); setScreen("outside"); return; }
    const next = playedOne(stored, today);
    write(PLAYS_KEY, next);
    setLeft(playsLeft(next, today));
    setScreen(s);
  }, [today, setScreen]);
  const more = (s: Screen) => { setK((n) => n + 1); go(s); };

  const saveShow = (link: string): string | null => {
    if (!link.trim()) { write(SHOW_KEY, null); setShowLink(""); return null; }
    if (!youtubeId(link)) return t(u.showBad);
    write(SHOW_KEY, link.trim());
    setShowLink(link.trim());
    return null;
  };
  const wipe = async () => {
    const all = await listPapers(KIDS_SHELF).catch(() => []);
    for (const x of all) await removePaper(x.id).catch(() => undefined);
    for (const x of await listPapers(KIDS_CREATIONS).catch(() => [])) await removePaper(x.id).catch(() => undefined);
    for (const key of [OK_KEY, PLAYS_KEY, SHOW_KEY, THING_KEY, GALLERY_KEY, CHALLENGES_KEY]) write(key, null);
    setShowLink("");
    setVersion((v) => v + 1);
  };

  if (!ready) return <div className="h-96 animate-pulse rounded-3xl bg-sky-100" aria-hidden />;

  if (!ok)
    return (
      <div className="space-y-4 rounded-3xl bg-white p-5 shadow-md">
        <p className="text-6xl" aria-hidden>👨‍👩‍👧‍👦</p>
        <h1 className="text-2xl font-bold">{t(u.gateTitle)}</h1>
        <ul className="space-y-3 text-lg">
          <li>🎈 {t(u.gate1)}</li>
          <li>🔒 {t(u.gate2)}</li>
          <li>🌳 {t(u.gate3)}</li>
        </ul>
        <button type="button" onClick={() => { write(OK_KEY, "yes"); setOk(true); }} className={`${bigBtn} w-full bg-emerald-400 text-emerald-950`}>✅ {t(u.gateYes)}</button>
        <button type="button" onClick={toggle} className="w-full text-center font-semibold text-primary underline">{t(u.lang)}</button>
      </div>
    );

  const home = () => setScreen("home");
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        {screen === "home"
          ? <h1 className="text-3xl font-extrabold text-sky-900"><span aria-hidden>🎈</span> {t(u.title)}</h1>
          : <button type="button" onClick={back} className="min-h-12 shrink-0 rounded-full bg-white px-5 text-lg font-extrabold text-sky-900 shadow-sm">⬅️ {t(u.back)}</button>}
        <button type="button" onClick={toggle} className="min-h-10 shrink-0 rounded-full bg-white px-4 text-sm font-bold shadow-sm">{t(u.lang)}</button>
      </div>

      {screen === "home" && (
        <>
          <FriendsStage people={people} onGame={(g) => go(g)} />
          <p className="text-center text-lg font-extrabold text-slate-700">
            {t(u.tapFriend)} · <span className="text-fuchsia-700">{left}</span> {t(u.left)}
          </p>
          <button type="button" onClick={() => setScreen("create")} className={`${bigBtn} min-h-32 w-full flex-col py-3 text-center leading-snug text-white`} style={{ background: "linear-gradient(135deg,#7c3aed,#d946ef,#ff6b57)" }}>
            <span className="text-5xl" aria-hidden>🌈</span>
            <span>{t({ te: "చేద్దాం! నిజంగా చేసి చూపించు", en: "Make & do! Do it for real" })}</span>
          </button>
          <div className="grid grid-cols-2 gap-3">
            {TILES.map((x) => (
              <button key={x.id} type="button" onClick={() => go(x.id)} className={`${bigBtn} min-h-28 flex-col ${x.bg} ${x.id === "thing" && thingDone ? "opacity-70" : ""}`}>
                <span className="text-5xl" aria-hidden>{x.icon}</span>
                <span>{t(x.label)}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setScreen("parent")} className="mx-auto block min-h-12 rounded-full px-4 text-base font-bold text-slate-600 underline underline-offset-4">
            👨‍👩‍👧 {t(u.parent)}
          </button>
          <button type="button" onClick={() => setScreen("teachers")} className="mx-auto block min-h-12 rounded-full bg-white px-5 text-base font-bold text-indigo-800 shadow-sm">
            🧑‍🏫 {t(kidsTeachUi.open)}
          </button>
        </>
      )}

      {screen === "riddle" && <RiddleGame i={k} onNext={() => more("riddle")} onHome={home} />}
      {screen === "maths" && <MathsGame k={k} onNext={() => more("maths")} onHome={home} />}
      {screen === "draw" && <DrawIdea i={k} onNext={() => more("draw")} onHome={home} />}
      {screen === "music" && <Music onHome={home} />}
      {screen === "watch" && <Watch showId={showLink ? youtubeId(showLink) : null} videos={videos} onHome={home} />}
      {screen === "thing" && <TodayThing day={dayNo()} done={thingDone} onDone={() => { write(THING_KEY, today); setThingDone(true); }} onHome={home} />}
      {screen === "teachers" && <KidsTeachers />}
      {screen === "create" && <CreateHome onOpen={openCreate} onHome={home} />}
      {screen === "paint" && <PaintScreen onSaved={() => setScreen("gallery")} onHome={() => setScreen("create")} />}
      {screen === "mission" && <MissionFlow missionId={search.m ?? ""} challengeId={search.c} onGallery={() => setScreen("gallery")} onHome={() => setScreen("create")} />}
      {screen === "gallery" && <GalleryScreen onHome={() => setScreen("create")} />}
      {screen === "parent" && <ParentCorner items={items} showLink={showLink} onShow={saveShow} onChanged={() => setVersion((v) => v + 1)} onWipe={wipe} onHome={home} />}
      {screen === "outside" && (
        <div className="space-y-4 rounded-3xl bg-emerald-100 p-6 text-center shadow-md">
          <p className="text-7xl" aria-hidden>🌳⚽🪁</p>
          <p className="text-3xl font-extrabold text-emerald-900">{t(u.outside)}</p>
          <p className="text-xl font-bold text-emerald-800">{t(u.outside2)}</p>
          <button type="button" onClick={() => setScreen("thing")} className={`${bigBtn} w-full bg-white text-emerald-900`}>🌱 {t(u.thing)}</button>
        </div>
      )}
    </div>
  );
}
