// Ananda Vedika dashboard: Today's Game, With Family / Friends / Children / Elders, Start, Join, Invite, All Games.
// Large buttons, minimal text, one colour identity per category (no yellow). Playable games run one phone at a time;
// private rooms with invitation links need a database change that waits for the owner's approval.
import { useEffect, useState } from "react";
import { CATEGORIES, DECKS, GAMES, HUNT_CLUES, KIND_IDEAS, RULES, STORY_STARTS, gameById, gamesFor, inviteText, isPlayable, todaysGame, type Audience, type Game } from "@/lib/ananda";
import { claim, keepKey } from "@/lib/temple";
import { validRoomCode } from "@/lib/ananda-room";
import { CreateRoom, Room } from "./room";
import { BIG, Checklist, Draw, Names, PromptTurns, Relay } from "./engines";

const BRAND = "#6b3fa0";
type Screen = { kind: "home" } | { kind: "list"; audience: Audience; title: string } | { kind: "game"; id: number }
  | { kind: "room"; code: string };

export function AnandaScreen() {
  const [s, setS] = useState<Screen>({ kind: "home" });
  const [note, setNote] = useState("");
  const home = () => { setS({ kind: "home" }); window.history.replaceState(null, "", window.location.pathname); };
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const room = (q.get("room") ?? "").toUpperCase();
    const c = q.get("c");
    const open = () => { if (validRoomCode(room)) setS({ kind: "room", code: room }); };
    if (c) {
      void claim(c).then((r) => keepKey(r.token)).catch(() => setNote("లింక్ గడువు ముగిసింది, WhatsApp లో మళ్ళీ 'ఆటలు' అని పంపండి · Link expired")).finally(() => {
        q.delete("c");
        const rest = q.toString();
        window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""));
        open();
      });
    } else open();
  }, []);
  const invite = async () => {
    const url = `${window.location.origin}/ananda`;
    const text = inviteText(url);
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    } catch { /* cancelled */ }
  };
  const today = todaysGame(new Date());
  return (
    <main className="mx-auto min-h-screen max-w-md bg-[#f6f1fb] p-3 pb-10 text-[#2a1d3a]">
      <header className="mb-3 flex items-center gap-2">
        {s.kind !== "home" && <button type="button" onClick={home} className="min-h-12 rounded-full bg-white px-4 text-lg font-bold shadow-sm">‹ వెనక్కి · Back</button>}
        <button type="button" onClick={home} aria-label="Home" className="ml-auto min-h-12 rounded-full bg-white px-4 text-lg shadow-sm">🏠</button>
      </header>
      {s.kind === "home" && (
        <div className="space-y-3">
          <div className="rounded-3xl p-5 text-center text-white" style={{ background: `linear-gradient(135deg, ${BRAND}, #c2527a)` }}>
            <h1 className="text-3xl font-bold">ఆనంద వేదిక</h1>
            <p className="opacity-90">Ananda Vedika</p>
            <p className="mt-2 text-sm">మొబైల్‌తో ఒంటరిగా కాదు, అందరితో ఆనందంగా · Together through the mobile</p>
          </div>
          <button type="button" className={`${BIG} text-white`} style={{ background: "#2f8f6b" }} onClick={() => setS({ kind: "game", id: today.id })}>
            🎲 ఈరోజు ఆట · Today's Game
            <span className="block text-base font-semibold">{today.te} · {today.en}</span>
          </button>
          <div className="grid grid-cols-2 gap-3">
            {([
              ["family", "🏡", "కుటుంబంతో", "With Family", "#b4443c"],
              ["friends", "🫂", "స్నేహితులతో", "With Friends", "#3b8f4f"],
              ["kids", "🧒", "పిల్లలతో", "With Children", "#1f87a8"],
              ["elders", "🧓", "పెద్దలతో", "With Elders", "#a8582e"],
            ] as const).map(([a, ic, te, en, c]) => (
              <button key={a} type="button" className="min-h-28 rounded-3xl p-3 text-white shadow" style={{ background: c }} onClick={() => setS({ kind: "list", audience: a, title: `${te} · ${en}` })}>
                <span className="block text-4xl" aria-hidden>{ic}</span>
                <b className="block text-lg">{te}</b>
                <span className="text-sm opacity-90">{en}</span>
              </button>
            ))}
          </div>
          <button type="button" className={`${BIG} text-white`} style={{ background: BRAND }} onClick={() => setS({ kind: "list", audience: "all", title: "ఆట మొదలుపెట్టు · Start Game" })}>▶ ఆట మొదలుపెట్టు · Start Game</button>
          <button type="button" className={`${BIG} bg-white`} onClick={() => setNote("ఆహ్వాన లింక్ తెరిస్తే గదిలో చేరతారు. లింక్ లేకపోతే ఏదైనా ఆట తెరిచి 'గదిలో ఆడండి' నొక్కండి · Open an invitation link to join. Or open any game and tap Play in a room.")}>🔗 ఆటలో చేరండి · Join Game</button>
          <button type="button" className={`${BIG} bg-white`} onClick={() => void invite()}>📨 ఆహ్వానించండి · Invite</button>
          <button type="button" className={`${BIG} bg-white`} onClick={() => setS({ kind: "list", audience: "all", title: "అన్ని ఆటలు · All Games" })}>📚 అన్ని ఆటలు · All Games ({GAMES.length})</button>
          {note && <p role="status" className="rounded-2xl bg-white p-3 text-center font-semibold">{note}</p>}
          <p className="text-center text-xs opacity-70">డబ్బు, పందెం లేవు · పోటీ తప్పనిసరి కాదు · No money, no betting, no compulsory competition</p>
        </div>
      )}
      {s.kind === "list" && <List audience={s.audience} title={s.title} open={(id) => setS({ kind: "game", id })} />}
      {s.kind === "game" && <GameScreen game={gameById(s.id)!} onEnd={home} openRoom={(code) => { window.history.replaceState(null, "", `?room=${code}`); setS({ kind: "room", code }); }} />}
      {s.kind === "room" && <Room code={s.code} onHome={home} />}
    </main>
  );
}

function List({ audience, title, open }: { audience: Audience; title: string; open: (id: number) => void }) {
  const list = gamesFor(audience);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">{title}</h2>
      {CATEGORIES.map((c) => {
        const g = list.filter((x) => x.category === c.id);
        if (!g.length) return null;
        return (
          <section key={c.id} className="space-y-2">
            <h3 className="rounded-2xl px-3 py-2 text-lg font-bold text-white" style={{ background: c.color }}>{c.icon} {c.te} · {c.en}</h3>
            {g.map((x) => (
              <button key={x.id} type="button" onClick={() => open(x.id)} className="flex min-h-14 w-full items-center justify-between gap-2 rounded-2xl bg-white p-3 text-left shadow-sm" style={{ borderLeft: `8px solid ${c.color}` }}>
                <span><b className="block">{x.te}</b><span className="text-sm opacity-75">{x.en}</span></span>
                <span className="shrink-0 rounded-full px-2 py-1 text-xs font-bold" style={isPlayable(x) ? { background: "#d7f0e3", color: "#14573b" } : { background: "#ece7f3", color: "#5a4a70" }}>
                  {isPlayable(x) ? "ఆడండి · Play" : "త్వరలో · Soon"}
                </span>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function GameScreen({ game, onEnd, openRoom }: { game: Game; onEnd: () => void; openRoom: (code: string) => void }) {
  const cat = CATEGORIES.find((c) => c.id === game.category)!;
  const [players, setPlayers] = useState<string[] | null>(null);
  const playable = isPlayable(game);
  const rules = RULES[game.id];
  const needsNames = game.engine !== "household";
  const [started, setStarted] = useState(false);
  return (
    <div className="space-y-3">
      <div className="rounded-3xl p-4 text-white" style={{ background: cat.color }}>
        <p className="text-sm opacity-90">{cat.icon} {cat.te} · {cat.en}</p>
        <h2 className="text-2xl font-bold">{game.te}</h2>
        <p>{game.en}</p>
      </div>
      <p className="rounded-2xl bg-white p-3">{game.desc}</p>
      {!playable && (
        <div className="space-y-2 rounded-2xl bg-white p-4 text-center">
          <p className="text-3xl" aria-hidden>🚧</p>
          <p className="text-lg font-bold">త్వరలో · Coming Soon</p>
          <p className="text-sm opacity-75">ఈ ఆట ఇంకా సిద్ధం కాలేదు. ఇది ఆటల జాబితాలో ఉంది కానీ ఇంకా ఆడలేరు · This game is in the catalogue but not playable yet.</p>
        </div>
      )}
      {playable && rules && !started && (
        <div className="space-y-3">
          <div className="space-y-2 rounded-2xl bg-white p-4">
            <p className="font-bold">{rules.te}</p>
            <p className="text-sm opacity-80">{rules.en}</p>
            <ol className="list-decimal space-y-1 pl-5">
              {rules.steps.map((st) => (<li key={st.en}>{st.te} <span className="text-sm opacity-70">· {st.en}</span></li>))}
            </ol>
            <p className="text-sm">⏱ ~{game.minutes} నిమిషాలు · min · 🧰 {game.materials}</p>
            <p className="text-xs opacity-70">{game.safety}</p>
            {game.ages.includes("kids") && <p className="text-xs opacity-70">పిల్లలు పెద్దల పర్యవేక్షణలో ఆడండి · Children play with a grown-up nearby.</p>}
          </div>
          <button type="button" className={`${BIG} text-white`} style={{ background: cat.color }} onClick={() => setStarted(true)}>▶ ఆట మొదలుపెట్టు · Start (ఈ ఫోన్‌లో · this phone)</button>
          {game.engine !== "draw" && <CreateRoom gameId={game.id} onOpen={openRoom} />}
        </div>
      )}
      {playable && started && needsNames && !players && <Names color={cat.color} min={game.minPlayers} onDone={setPlayers} />}
      {playable && started && (players || !needsNames) && <Engine game={game} color={cat.color} players={players ?? []} onEnd={onEnd} />}
    </div>
  );
}

function Engine({ game, color, players, onEnd }: { game: Game; color: string; players: string[]; onEnd: () => void }) {
  if (game.id === 36) return <Relay color={color} start={STORY_STARTS[Math.floor(Date.now() / 86_400_000) % STORY_STARTS.length]!} players={players} onEnd={onEnd} />;
  if (game.id === 31) return <Draw color={color} players={players} onEnd={onEnd} />;
  if (game.id === 47) return <Checklist color={color} items={HUNT_CLUES} onEnd={onEnd} />;
  if (game.id === 51) return <Checklist color={color} items={KIND_IDEAS} onEnd={onEnd} />;
  const deck = DECKS[game.id];
  if (!deck) return null;
  return <PromptTurns color={color} deck={deck} players={players} rounds={game.id === 91 ? 3 : 2} onEnd={onEnd} />;
}
