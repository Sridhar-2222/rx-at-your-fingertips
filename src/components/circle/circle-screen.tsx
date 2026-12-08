// Circle page: the Bharose AI Store's playful part as a full screen. Wall of the person's circle, post words, react, top 5.
// Pick a circle → nickname → wall. Telugu first, emoji welcome, light colours. Text only here; voice/photos stay in the chat.
import { useCallback, useEffect, useState } from "react";
import { WHATSAPP_BOT_NUMBER } from "@/lib/launch-flags";
import {
  addPost, claim, ct, errorText, keepKey, loadList, loadMe, loadWall, loadTop, needsChat, pickCircle, react, readKey, reasonText,
  REACTS, safeLink, setName, signOut, validNick, validPost, type CircleRow, type Me, type Post, type Wall,
} from "@/lib/circle-page";

const POLL_MS = 8000;
const btn = "min-h-12 rounded-2xl px-4 text-lg font-bold shadow-sm active:scale-[0.99] disabled:opacity-50";
const main = `${btn} bg-violet-600 text-white`;
const quiet = `${btn} border-2 border-violet-600 bg-white text-violet-800`;
const chatUrl = `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=Hi`;

export function CircleScreen() {
  const [key, setKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [list, setList] = useState<CircleRow[] | null>(null);
  const [wall, setWall] = useState<Wall | null>(null);
  const [top, setTop] = useState<Record<string, unknown> | null>(null);
  const [tab, setTab] = useState<"wall" | "top">("wall");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nick, setNick] = useState("");
  const [text, setText] = useState("");
  const [changing, setChanging] = useState(false);
  const [creative, setCreative] = useState(false);
  const append = (value: string) => setText((old) => old.length + value.length <= 400 ? old + value : old);

  useEffect(() => {
    let live = true;
    (async () => {
      const code = new URLSearchParams(window.location.search).get("c");
      if (code) {
        try { const r = await claim(code); keepKey(r.token); if (live) setKey(r.token); }
        catch (e) { if (live) setNote(errorText(e instanceof Error ? e.message : "")); }
        window.history.replaceState(null, "", window.location.pathname);
      } else if (live) setKey(readKey());
      if (live) setReady(true);
    })();
    return () => { live = false; };
  }, []);

  const lost = useCallback((e: unknown) => {
    const m = e instanceof Error ? e.message : "";
    if (/not_signed_in/.test(m)) { keepKey(null); setKey(null); setMe(null); }
    setNote(errorText(m));
  }, []);

  const refresh = useCallback(async () => {
    if (!key) return;
    try {
      const m = await loadMe(key);
      setMe(m);
      if (m.circle && !changing) {
        const w = await loadWall(key);
        if (w.ok) setWall(w);
        if (tab === "top") setTop(await loadTop(key));
      } else if (!m.circle || changing) setList(await loadList(key));
      setNote((n) => (n === ct.offline ? null : n));
    } catch (e) { lost(e); }
  }, [key, lost, changing, tab]);

  useEffect(() => {
    if (!key) return;
    void refresh();
    const tick = () => { if (document.visibilityState === "visible") void refresh(); };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [key, refresh]);

  async function run(f: () => Promise<{ ok?: boolean; reason?: string }>, after?: () => void) {
    if (!key || busy) return;
    setBusy(true); setNote(null);
    try {
      const r = await f();
      if (r && r.ok === false && r.reason !== "no_name") setNote(reasonText(r.reason));
      else after?.();
      await refresh();
    } catch (e) { lost(e); } finally { setBusy(false); }
  }

  const shell = (children: React.ReactNode) => (
    <main className="min-h-dvh bg-[#fbf6ec] px-4 py-5 text-stone-800">
      <div className="mx-auto flex max-w-md flex-col gap-4">{children}</div>
    </main>
  );
  const noteBox = note ? <p role="alert" className="rounded-xl bg-violet-100 px-4 py-3 text-lg">{note}</p> : null;

  if (!ready) return shell(<p className="text-xl">{ct.loading}</p>);
  if (!key) return shell(<>
    <h1 className="text-3xl font-bold">🎉 {ct.title}</h1>
    {noteBox ?? <p className="text-xl">{ct.needLink}</p>}
    <a href={chatUrl} className={`${main} flex items-center justify-center`}>{ct.leaveChat}</a>
  </>);

  const inCircle = !!me?.circle && !changing;
  const nameStep = me?.naming && !changing;

  return shell(<>
    <header className="flex items-center justify-between gap-2">
      <h1 className="text-2xl font-bold">🎉 {me?.circle && inCircle ? (me.circle.name_te || me.circle.name_en) : ct.title}</h1>
      <button className="text-base underline" onClick={async () => { try { await signOut(key); } catch { /* ignore */ } keepKey(null); setKey(null); }}>{ct.signOut}</button>
    </header>
    {noteBox}
    {!me ? <p className="text-xl">{ct.loading}</p> : nameStep ? (
      <section className="flex flex-col gap-3">
        <p className="text-xl font-semibold">{ct.nameAsk}</p>
        <input value={nick} onChange={(e) => setNick(e.target.value.slice(0, 20))} maxLength={20} className="min-h-14 rounded-2xl border-2 border-violet-400 bg-white px-4 text-xl" aria-label={ct.nameAsk} />
        <p className="text-base text-stone-600">{ct.nameHint}</p>
        <button className={main} disabled={busy || !validNick(nick)} onClick={() => run(() => setName(key, nick), () => { setChanging(false); })}>{ct.save}</button>
      </section>
    ) : !inCircle ? (
      <section className="flex flex-col gap-3">
        <p className="text-xl font-semibold">{ct.pickTitle}</p>
        {(list ?? []).map((c) => (
          <button key={c.code} className={quiet} disabled={busy} onClick={() => run(() => pickCircle(key, c.n), () => setChanging(false))}>
            {c.name_te || c.name_en} · {c.members} {ct.members}
          </button>
        ))}
        {!list && <p className="text-xl">{ct.loading}</p>}
      </section>
    ) : (
      <>
        <nav className="flex gap-2">
          <button className={tab === "wall" ? main : quiet} onClick={() => setTab("wall")}>{ct.wall}</button>
          <button className={tab === "top" ? main : quiet} onClick={async () => { setTab("top"); try { setTop(await loadTop(key)); } catch (e) { lost(e); } }}>{ct.top}</button>
        </nav>
        {tab === "top" ? <TopView data={top} /> : <>
          <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (validPost(text)) void run(() => addPost(key, text), () => setText("")); }}>
            <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 400))} placeholder={ct.postHint} rows={2} className="rounded-2xl border-2 border-violet-400 bg-white px-4 py-3 text-lg" aria-label={ct.post} />
            <div className="flex items-center justify-between gap-2">
              <button type="button" className={quiet} aria-expanded={creative} onClick={() => setCreative(!creative)}>😊 మరిన్ని / More</button>
              <span className="text-sm text-stone-600">{text.length}/400</span>
              <button type="submit" className={main} disabled={busy || !validPost(text)}>{ct.send}</button>
            </div>
            {creative && <section className="flex flex-col gap-3 rounded-2xl bg-white p-3" aria-label="Creative tools">
              <div className="grid grid-cols-6 gap-1">
                {["😊","❤️","🔥","😂","👏","🎉","🙌","😍","🎤","🎵","🎨","🏆","✨","💪","🤝","🌟","🎬","🙏"].map((emoji) => <button key={emoji} type="button" className="min-h-11 rounded-xl bg-violet-50 text-2xl" aria-label={emoji} onClick={() => append(emoji)}>{emoji}</button>)}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {["🎤 నా ప్రతిభ / My talent","❓ ఒక ప్రశ్న / A question","🎉 నా విజయం / My achievement","🎯 ఈరోజు ఛాలెంజ్ / Daily challenge"].map((prompt) => <button key={prompt} type="button" className={quiet} onClick={() => append((text ? "\n" : "") + prompt + ": ")}>{prompt}</button>)}
              </div>
              <a href={`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=CIRCLES`} className={`${quiet} flex items-center justify-center`}>🎙️ 📷 WhatsApp లో / Voice & photos</a>
            </section>}
          </form>
          {(wall?.posts ?? []).length === 0 ? <p className="text-lg">{ct.empty}</p> : [...(wall?.posts ?? [])].reverse().map((p) => (
            <PostCard key={p.n} p={p} busy={busy} onReact={(code) => run(() => react(key, p.n, code))} />
          ))}
        </>}
        <button className={quiet} onClick={() => { setChanging(true); setList(null); }}>{ct.changeCircle}</button>
      </>
    )}
    <a href={chatUrl} className="text-center text-lg underline">{ct.leaveChat}</a>
  </>);
}

function PostCard({ p, busy, onReact }: { p: Post; busy: boolean; onReact: (code: string) => void }) {
  const link = safeLink(p.link);
  return (
    <article className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-base font-bold text-violet-800">{p.me ? ct.youWord : p.name}</p>
      {p.body && <p className="mt-1 whitespace-pre-wrap break-words text-xl">{p.body}</p>}
      {link && <a href={link} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-lg underline">{link}</a>}
      {needsChat(p) && <p className="mt-1 text-base text-stone-600">{ct.inChat}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {REACTS.map((r) => (
          <button key={r.code} disabled={busy} onClick={() => onReact(r.code)} aria-label={r.name}
            className={`min-h-11 rounded-full border-2 px-3 text-lg ${p.mine === r.name ? "border-violet-600 bg-violet-100" : "border-stone-200 bg-white"}`}>
            {r.icon} {p.reacts?.[r.name] ?? 0}
          </button>
        ))}
      </div>
    </article>
  );
}

type TopRow = { name: string; sparks: number; me: boolean };
function TopView({ data }: { data: Record<string, unknown> | null }) {
  if (!data) return <p className="text-xl">{ct.loading}</p>;
  const rows = Array.isArray((data as { top?: unknown }).top) ? ((data as { top: unknown[] }).top as TopRow[]) : [];
  if (rows.length === 0) return <p className="text-lg">{ct.empty}</p>;
  return (
    <ol className="flex flex-col gap-2">
      {rows.slice(0, 5).map((r, i) => (
        <li key={i} className="rounded-2xl bg-white p-3 text-lg shadow-sm">
          <span className="font-bold">{i + 1}.</span> {r.me ? ct.youWord : r.name} · ⭐ {r.sparks}
        </li>
      ))}
    </ol>
  );
}
