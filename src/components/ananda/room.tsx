// Private Ananda Vedika room: reachable only by its code, shared as an invitation link. Everyone adds their turn when
// they like (asynchronous), so nobody has to be online at the same time. Retries are safe: each message has its own id.
import { useCallback, useEffect, useRef, useState } from "react";
import { CATEGORIES, DECKS, RULES, STORY_STARTS, gameById, type Prompt } from "@/lib/ananda";
import { roomCall, roomErr, roomLink, type RoomState } from "@/lib/ananda-room";
import { readKey } from "@/lib/temple";
import { BIG } from "./engines";

const errOf = (e: unknown) => roomErr(e instanceof Error ? (e.message === "offline" ? "offline" : e.message) : "server");

export function CreateRoom({ gameId, onOpen }: { gameId: number; onOpen: (code: string) => void }) {
  const [name, setName] = useState("");
  const [kids, setKids] = useState(false);
  const [msg, setMsg] = useState("");
  const key = readKey();
  if (!key) return <p className="rounded-2xl bg-white p-3 text-center text-sm">గదిలో ఆడాలంటే WhatsApp లో "ఆటలు" అని పంపి వచ్చిన లింక్‌తో సైన్ ఇన్ అవ్వండి · To play in a room, sign in with the link WhatsApp sends when you message "ఆటలు".</p>;
  return (
    <div className="space-y-2 rounded-2xl bg-white p-4">
      <p className="font-bold">👥 గదిలో ఆడండి · Play in a private room</p>
      <p className="text-sm opacity-75">వేర్వేరు ఇళ్ల వారు కూడా చేరవచ్చు. ఎప్పుడైనా మీ వంతు చేర్చవచ్చు. · People from different houses can join, and add their turn whenever they like.</p>
      <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="మీ పేరు · Your name" className="min-h-12 w-full rounded-xl border-2 px-3 text-lg" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={kids} onChange={(e) => setKids(e.target.checked)} /> పిల్లల గది: పెద్దవారి పర్యవేక్షణలో · Children's room: a grown-up supervises</label>
      <button type="button" disabled={name.trim().length < 1} className={`${BIG} bg-[#6b3fa0] text-white disabled:opacity-40`} onClick={() => {
        setMsg("");
        roomCall<{ code: string }>(key, "create", { game: gameId, name: name.trim(), kids }).then((r) => onOpen(r.code)).catch((e) => setMsg(errOf(e)));
      }}>గది తయారు చేయి · Create room</button>
      {msg && <p role="alert" className="text-center font-semibold">{msg}</p>}
    </div>
  );
}

export function Room({ code, onHome }: { code: string; onHome: () => void }) {
  const key = readKey();
  const [st, setSt] = useState<RoomState | null>(null);
  const [need, setNeed] = useState<"join" | null>(null);
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const draftId = useRef<string>(crypto.randomUUID());
  const load = useCallback(async () => {
    if (!key) return;
    try { setSt(await roomCall<RoomState>(key, "state", { code })); setNeed(null); setMsg(""); }
    catch (e) { if (e instanceof Error && e.message === "not_member") setNeed("join"); else setMsg(errOf(e)); }
  }, [key, code]);
  useEffect(() => {
    void load();
    const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 6000);
    return () => clearInterval(t);
  }, [load]);
  if (!key) return <p className="rounded-2xl bg-white p-4 text-center">ఈ గదిలో చేరడానికి WhatsApp లో "ఆటలు" అని పంపి, వచ్చిన లింక్‌తో సైన్ ఇన్ అవ్వండి, తర్వాత ఈ లింక్ మళ్ళీ తెరవండి · To join, message "ఆటలు" on WhatsApp, sign in with the link, then open this invitation again.</p>;
  if (need === "join")
    return (
      <div className="space-y-2 rounded-2xl bg-white p-4">
        <p className="text-lg font-bold">గదిలో చేరండి · Join room {code}</p>
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="మీ పేరు · Your name" className="min-h-12 w-full rounded-xl border-2 px-3 text-lg" />
        <button type="button" disabled={!name.trim()} className={`${BIG} bg-[#6b3fa0] text-white disabled:opacity-40`} onClick={() => {
          roomCall(key, "join", { code, name: name.trim() }).then(load).catch((e) => setMsg(errOf(e)));
        }}>చేరండి · Join</button>
        {msg && <p role="alert" className="text-center font-semibold">{msg}</p>}
      </div>
    );
  if (!st) return <p className="p-4 text-center">{msg || "…"}</p>;
  const game = gameById(st.game);
  const cat = CATEGORIES.find((c) => c.id === game?.category);
  const rules = game ? RULES[game.id] : undefined;
  const deck: Prompt[] = game?.id === 36 ? STORY_STARTS : (game ? DECKS[game.id] : undefined) ?? [];
  const card = deck.length ? deck[st.moves.length % deck.length]! : null;
  const link = roomLink(window.location.origin, code);
  const share = async () => {
    const t = `ఆనంద వేదిక గదిలో చేరండి · Join my Ananda Vedika room: ${link}`;
    try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch { return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(t)}`, "_blank", "noopener");
  };
  return (
    <div className="space-y-3">
      <div className="rounded-3xl p-4 text-white" style={{ background: cat?.color ?? "#6b3fa0" }}>
        <p className="text-sm opacity-90">గది · Room {code}{st.kids ? " · 🧒 పిల్లల గది" : ""}</p>
        <h2 className="text-2xl font-bold">{game?.te}</h2>
        <p>{game?.en}</p>
      </div>
      {st.kids && <p className="rounded-2xl bg-white p-2 text-center text-sm">పెద్దవారు దగ్గర ఉండి చూడండి · A grown-up stays nearby.</p>}
      {rules && <p className="rounded-2xl bg-white p-3 text-sm"><b>{rules.te}</b><br />{rules.en}</p>}
      <p className="text-center text-sm">👥 {st.members.join(", ")}</p>
      {card && <div className="rounded-3xl bg-white p-5 shadow"><span className="block text-2xl font-bold">{card.te}</span><span className="block opacity-80">{card.en}</span></div>}
      <div className="space-y-2">
        {st.moves.map((m) => (
          <p key={m.id} className="rounded-2xl bg-white p-3" style={{ borderLeft: `6px solid ${m.mine ? "#6b3fa0" : "#2f8f6b"}` }}><b>{m.name}:</b> {m.text}</p>
        ))}
        {!st.moves.length && <p className="text-center opacity-70">ఇంకా ఎవరూ చేర్చలేదు. మీరు మొదలుపెట్టండి · Nobody has added yet. Start!</p>}
      </div>
      <textarea value={text} maxLength={160} rows={2} onChange={(e) => setText(e.target.value)} placeholder="మీ వంతు · Your turn (నంబర్లు, లింకులు వద్దు)" className="w-full rounded-xl border-2 bg-white p-3 text-lg" />
      <button type="button" disabled={text.trim().length < 1} className={`${BIG} bg-[#6b3fa0] text-white disabled:opacity-40`} onClick={() => {
        const id = draftId.current;
        roomCall(key, "say", { code, id, text: text.trim() }).then(() => { setText(""); draftId.current = crypto.randomUUID(); return load(); }).catch((e) => setMsg(errOf(e)));
      }}>✔ చేర్చు · Add</button>
      {msg && <p role="alert" className="text-center font-semibold">{msg}</p>}
      <button type="button" className={`${BIG} bg-white`} onClick={() => void share()}>📨 ఆహ్వానించండి · Invite</button>
      <button type="button" className={`${BIG} bg-white`} onClick={() => { roomCall(key, "leave", { code }).finally(onHome); }}>🚪 గది వదలండి · Leave</button>
      <p className="text-center text-xs opacity-70">గది 24 గంటల తర్వాత ఆటోమేటిక్‌గా తొలగిపోతుంది · The room disappears after 24 hours. Only members can see it.</p>
    </div>
  );
}
