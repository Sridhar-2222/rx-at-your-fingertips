import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Home, Mic, Plus, Send, X } from "lucide-react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import { parentOf, screenById } from "@/lib/work-screens";
import { chatLink } from "@/lib/role-shell";
import { cataloguePhotoPath, matchWorkAction, workAction, workPair, WORK_COLOURS as C, WORK_TABS, type WorkAction } from "@/lib/work-screen-presentation";

type Search = { s?: string };
export const Route = createFileRoute("/work")({
  validateSearch: (q: Record<string, unknown>): Search => { const v = q["s"] == null || q["s"] === "" ? "" : String(q["s"]).padStart(2, "0"); return /^\d{2}$/.test(v) ? { s: v } : {}; },
  head: () => ({ meta: [{ title: "Bharose Jobs & Business" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: C.forest }] }),
  component: WorkScreens,
});

const U = {
  title: { te: "భరోసే ఉపాధి", en: "Bharose Jobs & Business" },
  home: { te: "హోమ్", en: "Home" },
  back: { te: "వెనక్కి", en: "Back" },
  ask: { te: "ఏం కావాలి?", en: "Ask anything" },
  add: { te: "జోడించండి", en: "Add" },
  send: { te: "పంపండి", en: "Send" },
  speak: { te: "మాట్లాడండి", en: "Speak" },
  stop: { te: "ఆపండి", en: "Stop" },
  photo: { te: "ఫోటో తీయండి", en: "Take photo" },
  uploadPhoto: { te: "ఫోటో అప్లోడ్", en: "Upload photo" },
  uploadDoc: { te: "డాక్యుమెంట్ అప్లోడ్", en: "Upload document" },
  catalogue: { te: "కేటలాగ్ ఫోటోలు", en: "Catalogue photos" },
  noAction: { te: "ఇంకా కనెక్ట్ కాలేదు", en: "Not connected yet" },
  noUpload: { te: "ఈ అప్లోడ్ ఇంకా సిద్ధం కాలేదు", en: "This upload is not ready" },
  choose: { te: "ఒక బటన్ ఎంచుకోండి", en: "Choose a button" },
  close: { te: "మూసివేయండి", en: "Close" },
} as const;

// One frame; changing menu screens changes only the canvas. Existing private routes keep their own auth gates.
function WorkScreens() {
  const { s } = Route.useSearch();
  const screen = screenById(s);
  const nav = useNavigate();
  const { lang, t, setLocale } = useLang();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<keyof typeof U | null>(null);
  const [upload, setUpload] = useState(false);
  const voice = useListen(lang, (heard) => setQuery(heard));
  useEffect(() => { setQuery(""); setStatus(null); setUpload(false); }, [screen.id]);

  const go = (id: string) => {
    voice.stop();
    setStatus(null); setUpload(false); setQuery("");
    void nav({ to: "/work", search: { s: id } });
  };
  const perform = (a: WorkAction) => {
    if (a.kind === "screen") return go(a.id);
    if (a.kind === "app") { voice.stop(); window.location.assign(a.path); return; }
    if (a.kind === "chat") { voice.stop(); window.location.assign(chatLink(a.word)); return; }
    setStatus("noAction");
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const action = matchWorkAction(screen.id, query);
    if (!action) { setStatus("choose"); return; }
    perform(action);
  };
  const back = parentOf(screen.id);
  const tile = "flex min-h-[68px] items-center justify-center rounded-2xl border px-3 py-3 text-center text-base font-semibold leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A6FF]";
  const control = "flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A6FF]";
  const tileStyle = { background: C.glass, borderColor: "#4A786A", color: C.ink };
  const photoPath = cataloguePhotoPath(screen.id);
  return (
    <main className="mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden" style={{ background: C.forest, color: C.ink }}>
      <header className="shrink-0 px-3 pt-2">
        <div className="flex min-h-12 items-center gap-1">
          {back && <button type="button" className={control} aria-label={t(U.back)} onClick={() => go(back)}><ArrowLeft size={22} /></button>}
          <button type="button" className={control} aria-label={t(U.home)} onClick={() => go("02")}><Home size={21} /></button>
          <h1 className="min-w-0 flex-1 text-lg font-bold leading-tight">{t(U.title)}</h1>
          <div className="flex shrink-0 rounded-full border border-[#4A786A] p-0.5">
            <button type="button" aria-pressed={lang === "te"} className="min-h-11 rounded-full px-2 text-sm font-bold" style={lang === "te" ? { background: C.mint, color: C.forest } : {}} onClick={() => { voice.stop(); setLocale("te"); }}>తెలుగు</button>
            <button type="button" aria-pressed={lang === "en"} className="min-h-11 rounded-full px-2 text-sm font-bold" style={lang === "en" ? { background: C.mint, color: C.forest } : {}} onClick={() => { voice.stop(); setLocale("en"); }}>EN</button>
          </div>
        </div>
        <nav aria-label={t(U.title)} className="flex gap-2 overflow-x-auto py-2">
          {WORK_TABS.map(tab => <button key={tab.id} type="button" onClick={() => go(tab.id)} aria-pressed={screen.id === tab.id}
            className="min-h-11 shrink-0 rounded-full border px-3 text-sm font-semibold"
            style={screen.id === tab.id ? { background: C.mint, borderColor: C.mint, color: C.forest } : { background: C.glass, borderColor: "#4A786A" }}>{t(tab)}</button>)}
        </nav>
      </header>
      <section className="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-label={screen.title ? t(workPair(screen.title)) : t(U.title)}>
        {upload ? (
          <div className="grid gap-3 rounded-3xl p-3" style={{ background: C.glass }}>
            <div className="flex items-center justify-between"><h2 className="font-bold">{t(U.add)}</h2><button type="button" className={control} aria-label={t(U.close)} onClick={() => { setUpload(false); setStatus(null); }}><X size={20} /></button></div>
            {photoPath ? <button type="button" className={tile} style={{ ...tileStyle, borderColor: C.mint }} onClick={() => perform({kind: "app", path: photoPath})}>{t(U.catalogue)}</button>
              : <><button type="button" className={tile} style={tileStyle} onClick={() => setStatus("noUpload")}>{t(U.photo)}</button>
                <button type="button" className={tile} style={tileStyle} onClick={() => setStatus("noUpload")}>{t(U.uploadPhoto)}</button></>}
            <button type="button" className={tile} style={tileStyle} onClick={() => setStatus("noUpload")}>{t(U.uploadDoc)}</button>
          </div>
        ) : (
          <>
            {screen.title && <h2 className="mb-3 text-xl font-bold">{t(workPair(screen.title))}</h2>}
            <div className="grid grid-cols-2 gap-3">
              {screen.buttons.map(btn => <button key={btn.label} type="button" className={tile} style={tileStyle}
                onClick={() => perform(workAction(screen.id, btn))}>{t(workPair(btn.label))}</button>)}
            </div>
          </>
        )}
        <div className="mt-3"><OnlineAsk v={voice} /></div>
        {status && <p role="status" className="mt-3 rounded-xl px-3 py-2 font-semibold" style={{ background: C.glass, color: C.check }}>{t(U[status])}</p>}
      </section>
      <form onSubmit={submit} className="shrink-0 px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="flex min-h-14 items-center gap-1 rounded-full border p-1" style={{ background: C.glass, borderColor: "#4A786A" }}>
          <button type="button" aria-label={t(U.add)} aria-expanded={upload} className={control} onClick={() => { setUpload(!upload); setStatus(null); }}><Plus size={25} /></button>
          <input value={query} onChange={e => { setQuery(e.target.value); setStatus(null); }} maxLength={180} aria-label={t(U.ask)} placeholder={t(U.ask)}
            className="min-h-11 min-w-0 flex-1 bg-transparent px-1 text-base text-[#F3FFF8] placeholder:text-[#C6DCD2] focus:outline-none" />
          <button type="button" aria-label={t(voice.listening ? U.stop : U.speak)} aria-pressed={voice.listening} className={control}
            style={voice.listening ? { background: C.check, color: C.forest } : {}} onClick={() => voice.listening ? voice.stop() : voice.listen()}><Mic size={22} /></button>
          <button type="submit" aria-label={t(U.send)} className={control} style={{ background: C.mint, color: C.forest }}><Send size={20} /></button>
        </div>
      </form>
    </main>
  );
}
