// AI for Sanatani tools inside the temple space (issue #593): Telugu voice bar that runs real screens/actions,
// sign-in inside the installed app (paste the WhatsApp link), consent-based location sharing, Knowledge Library search
// with sources, and the delegated temple roles panel. Rules: src/lib/sanatani-app.ts; database: 20261205120000.
// Every network call goes through the existing checked RPCs; a function that is not switched on yet says so plainly.
import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { claim, keepKey } from "@/lib/temple";
import { spaceSignIn } from "@/lib/temple-space";
import { TITLES, type View } from "@/lib/sanatana";
import { codeFromPaste, locationText, voiceAction, voiceSayBack, type VoiceAction } from "@/lib/sanatani-app";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { Card, FIELD, GO, SOFT } from "./space-ui";

const db = () => supabase as unknown as SupabaseClient;
const notOn = (e: unknown) => /does not exist|Could not find the function|PGRST202/i.test(String((e as { message?: string })?.message ?? e));

function say(text: string) {
  try {
    const s = window.speechSynthesis; if (!s) return;
    s.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = "te-IN"; u.rate = 0.9; s.speak(u);
  } catch { /* no voice on this phone */ }
}

// ---------- Telugu voice bar ----------
/** `yatra` (16 Dec 2026, owner): on the పుణ్యక్షేత్రాలు screen the bar becomes a highlighted header with 🔊 and 🎤,
 *  and a temple name the bar does not know opens the temple search with those words. */
export function VoiceBar({ go, onSignIn, onLocation, yatra }: {
  go: (v: View) => void; onSignIn: () => void; onLocation: () => void;
  yatra?: { speech: string; title: string; onUnknown: (heard: string) => void; children?: ReactNode };
}) {
  const [heard, setHeard] = useState<string | null>(null);
  const [act, setAct] = useState<VoiceAction | null>(null);
  const v = useListen("te", (s) => {
    setHeard(s);
    const a = voiceAction(s);
    setAct(a);
    if (!a && yatra && s.trim()) { yatra.onUnknown(s.trim()); return; }
    if (!a) { say("అర్థం కాలేదు, మళ్ళీ చెప్పండి"); return; }
    if (a.kind === "stop") { try { window.speechSynthesis?.cancel(); } catch { /* no voice */ } return; }
    say(voiceSayBack(a, TITLES));
    if (a.kind === "back") window.history.back();
    if (a.kind === "view") go(a.view);
    if (a.kind === "signin") onSignIn();
    if (a.kind === "location") onLocation();
    if (a.kind === "consult") window.location.assign("/temple/consult");
    if (a.kind === "sky") window.location.assign("/temple/jyotisha");
    if (a.kind === "mahadev") window.location.assign(`/temple/space?v=mahadev&s=${a.sub}`);
  });
  if (yatra)
    return (
      <div className="space-y-3 rounded-2xl border-4 border-[var(--accent)] bg-[var(--card,white)] p-4 shadow-md" data-testid="sanatani-voice">
        <h2 className="text-2xl font-bold leading-snug">{yatra.title}</h2>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={`${GO} text-xl`} onClick={() => say(yatra.speech)}>🔊 వినండి</button>
          <button type="button" className={`${GO} text-xl`} onClick={() => (v.listening ? v.stop() : v.listen())}>
            {v.listening ? "🔴 ఆపండి" : "🎤 మాట్లాడండి"}
          </button>
        </div>
        <OnlineAsk v={v} />
        {heard !== null && <p className="text-sm">మీరు అన్నది: “{heard}”</p>}
        {yatra.children}
      </div>
    );
  return (
    <div className="space-y-2 rounded-2xl border-2 border-[var(--accent)] bg-[var(--card,white)] p-3" data-testid="sanatani-voice">
      <button type="button" className={`${GO} w-full text-xl`} onClick={() => (v.listening ? v.stop() : v.listen())}>
        {v.listening ? "🔴 వింటున్నాను… (ఆపడానికి నొక్కండి)" : "🎤 మాట్లాడండి — “లైవ్ దర్శనం”, “సేవలు”, “యాత్ర”"}
      </button>
      <OnlineAsk v={v} />
      {heard !== null && <p className="text-sm">మీరు అన్నది: “{heard}”</p>}
      {heard !== null && !act && <p className="text-sm font-semibold">అర్థం కాలేదు — మళ్ళీ చెప్పండి.</p>}
      {act?.kind === "call108" && <a href="tel:108" className={`${GO} block bg-red-700 text-center text-white`}>📞 108 కి కాల్ చేయండి</a>}
    </div>
  );
}

// ---------- sign-in inside the installed app ----------
export function SignInBox({ onKey, onBeforeWhatsApp }: { onKey: (k: string) => void; onBeforeWhatsApp?: () => void }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    const code = codeFromPaste(text);
    if (!code) { setMsg("WhatsApp లో వచ్చిన లింక్‌ను పూర్తిగా పేస్ట్ చేయండి"); return; }
    setBusy(true); setMsg(null);
    try { const r = await claim(code); keepKey(r.token); onKey(r.token); setText(""); }
    catch { setMsg("లింక్ గడువు ముగిసింది — WhatsApp లో మళ్ళీ “సనాతన” అని పంపండి"); }
    finally { setBusy(false); }
  };
  return (
    <Card className="space-y-2" >
      <a href={spaceSignIn()} target="_blank" rel="noreferrer" onClick={onBeforeWhatsApp} data-testid="signin-whatsapp" className={`${GO} block text-center`}>💬 WhatsApp లో సైన్ ఇన్ లింక్ పొందండి</a>
      <textarea className={FIELD} rows={2} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="WhatsApp లింక్‌ను ఇక్కడ పేస్ట్ చేయండి" aria-label="WhatsApp సైన్ ఇన్ లింక్" />
      <button type="button" className={`${SOFT} w-full`} disabled={busy || !text.trim()} onClick={() => void go()}>✅ సైన్ ఇన్</button>
      {msg && <p role="alert" className="text-sm text-rose-900">{msg}</p>}
    </Card>
  );
}

// ---------- consent-based location sharing (nothing stored by the app) ----------
export function LocationShare({ onClose }: { onClose: () => void }) {
  const [ok, setOk] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const send = () => {
    if (!navigator.geolocation) { setMsg("ఈ ఫోన్‌లో లొకేషన్ లేదు"); return; }
    navigator.geolocation.getCurrentPosition(async (g) => {
      const text = locationText(g.coords.latitude, g.coords.longitude);
      try { if (navigator.share) { await navigator.share({ text }); onClose(); return; } } catch { /* cancelled */ }
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      onClose();
    }, () => setMsg("లొకేషన్ అనుమతి ఇవ్వండి (ఫోన్ సెట్టింగ్స్)"), { enableHighAccuracy: true, timeout: 15000 });
  };
  return (
    <Card className="space-y-2" >
      <p className="font-semibold">📍 మీ స్థానం కుటుంబానికి / స్నేహితులకు పంపాలా?</p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 h-5 w-5" />
        <span>నేను ఎంచుకున్న వ్యక్తికి మాత్రమే, ఇప్పుడు ఒక్కసారి పంపుతాను. యాప్ నా స్థానాన్ని దాచుకోదు.</span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={GO} disabled={!ok} onClick={send}>📤 పంపండి</button>
        <button type="button" className={SOFT} onClick={onClose}>✖ వద్దు</button>
      </div>
      {msg && <p role="alert" className="text-sm text-rose-900">{msg}</p>}
    </Card>
  );
}

// ---------- Knowledge Library search with sources ----------
type Hit = { id: string; ref: string; work: string; work_te: string | null; original: string | null; meaning_te: string | null; meaning_en: string | null;
  verified_by: string | null; source: { kind: string; publisher: string | null; year: number | null; licence: string; url: string | null } };
export function LibrarySearch() {
  const [q, setQ] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "off" | "error">("idle");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const run = async (words: string) => {
    if (words.trim().length < 2) return;
    setState("busy");
    const { data, error } = await db().rpc("sanatana_lib_search", { p_words: words, p_limit: 10 });
    if (error) { setState(notOn(error) ? "off" : "error"); setHits(null); return; }
    setHits((data ?? []) as Hit[]); setState("idle");
  };
  const v = useListen("te", (s) => { setQ(s); void run(s); });
  return (
    <Card className="space-y-2" >
      <p className="font-semibold">📚 జ్ఞాన గ్రంథాలయం — పండితులు తనిఖీ చేసిన శ్లోకాలు, మూలాలతో</p>
      <div className="flex gap-2">
        <input className={FIELD} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ఉదా: కర్మ, 2.47, duty" aria-label="గ్రంథాలయంలో వెతకండి"
          onKeyDown={(e) => { if (e.key === "Enter") void run(q); }} />
        <button type="button" className={SOFT} aria-label="మాట్లాడి వెతకండి" onClick={() => (v.listening ? v.stop() : v.listen())}>{v.listening ? "🔴" : "🎤"}</button>
      </div>
      <OnlineAsk v={v} />
      <button type="button" className={`${GO} w-full`} disabled={state === "busy"} onClick={() => void run(q)}>🔎 వెతకండి</button>
      {state === "off" && <p className="text-sm">గ్రంథాలయ శోధన ఇంకా ప్రారంభం కాలేదు.</p>}
      {state === "error" && <p role="alert" className="text-sm text-rose-900">ఇప్పుడు వెతకలేకపోయాం — మళ్ళీ ప్రయత్నించండి.</p>}
      {hits && hits.length === 0 && <p className="text-sm">పండితులు తనిఖీ చేసిన భాగం ఇంకా దొరకలేదు. తనిఖీ కాని పాఠం చూపించము.</p>}
      {hits?.map((h) => (
        <div key={h.id} className="rounded-xl border p-3 text-sm">
          <p className="font-bold">{h.work_te ?? h.work} · {h.ref}</p>
          {h.original && <p className="mt-1 whitespace-pre-line">{h.original}</p>}
          {(h.meaning_te ?? h.meaning_en) && <p className="mt-1">{h.meaning_te ?? h.meaning_en}</p>}
          <p className="mt-2 text-xs opacity-80">
            మూలం: {h.source.publisher ?? "—"}{h.source.year ? ` (${h.source.year})` : ""} · {h.source.licence.replace("_", " ")}
            {h.verified_by ? ` · తనిఖీ: ${h.verified_by}` : ""}
            {h.source.url && <> · <a className="underline" href={h.source.url} target="_blank" rel="noreferrer">లింక్</a></>}
          </p>
        </div>
      ))}
    </Card>
  );
}

// ---------- delegated temple roles (top priest → appointers → archakas / committee) ----------
type Person = { id: string; phone_tail: string; name: string; status: "pending" | "approved"; role: "archaka" | "committee"; can_appoint: boolean };
type RolesList = { top_verified: boolean; you: { top: boolean; can_appoint: boolean }; people: Person[] };
export function RolesPanel({ keyId, temple }: { keyId: string; temple: string }) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const call = async (op: string, args: Record<string, unknown> = {}) => {
    const { data, error } = await db().rpc("temple_web_roles_do", { p_token: keyId, p_op: op, p_temple: temple, p_args: args });
    if (error) throw error;
    return data;
  };
  const list = useQuery({ queryKey: ["sp-roles", temple, keyId], queryFn: () => call("list") as Promise<RolesList>, retry: false });
  const act = async (op: string, args: Record<string, unknown>) => {
    setMsg(null);
    try { await call(op, args); void qc.invalidateQueries({ queryKey: ["sp-roles"] }); void qc.invalidateQueries({ queryKey: ["sp-me"] }); setMsg("✓ పూర్తయింది"); }
    catch (e) { setMsg(/not_allowed/.test(String((e as Error).message)) ? "ఈ వ్యక్తిపై మీకు అధికారం లేదు" : /not_owner|not_appointer/.test(String((e as Error).message)) ? "ఇది ప్రధాన అర్చకులు మాత్రమే చేయగలరు" : "కాలేదు — మళ్ళీ ప్రయత్నించండి"); }
  };
  if (list.error) return notOn(list.error) ? <Card><p className="text-sm">నిర్వాహకుల నియామకం ఇంకా ప్రారంభం కాలేదు.</p></Card> : null;
  if (!list.data) return null;
  const d = list.data;
  return (
    <Card className="space-y-2" >
      <p className="font-semibold">👥 ఆలయ నిర్వాహకులు {d.top_verified ? "· ✅ ప్రధాన అర్చకులు ధృవీకరించబడ్డారు" : ""}</p>
      {d.people.length === 0 && <p className="text-sm">ఇంకా ఎవరూ లేరు.</p>}
      {d.people.map((p) => (
        <div key={p.id} className="rounded-xl border p-2 text-sm">
          <p className="font-bold">{p.name} · …{p.phone_tail} · {p.status === "pending" ? "⏳ వేచి ఉంది" : p.role === "committee" ? "కమిటీ" : "అర్చకులు"}{p.can_appoint ? " · నియమించగలరు" : ""}</p>
          {d.you.can_appoint && (
            <div className="mt-2 flex flex-wrap gap-2">
              {p.status === "pending" && <button type="button" className={SOFT} onClick={() => void act("decide", { pujari: p.id, ok: true, role: "archaka" })}>✅ అర్చకులుగా</button>}
              {p.status === "pending" && <button type="button" className={SOFT} onClick={() => void act("decide", { pujari: p.id, ok: true, role: "committee" })}>✅ కమిటీగా</button>}
              {p.status === "approved" && <button type="button" className={SOFT} onClick={() => void act("set_role", { pujari: p.id, role: p.role === "committee" ? "archaka" : "committee" })}>🔁 {p.role === "committee" ? "అర్చకులుగా మార్చు" : "కమిటీగా మార్చు"}</button>}
              {d.you.top && p.status === "approved" && <button type="button" className={SOFT} onClick={() => void act("appoint_right", { pujari: p.id, ok: !p.can_appoint })}>{p.can_appoint ? "⛔ నియామక అధికారం తీసివేయి" : "🔑 నియామక అధికారం ఇవ్వు"}</button>}
              <button type="button" className={SOFT} onClick={() => void act("decide", { pujari: p.id, ok: false })}>✖ {p.status === "pending" ? "వద్దు" : "తొలగించు"}</button>
            </div>
          )}
        </div>
      ))}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </Card>
  );
}

// ---------- Central help queue (central editors only; 20261206120000) ----------
type HelpRow = { id: string; body: string; status: "open" | "done"; at: string; temple: string | null; temple_name: string | null; name: string; phone: string };
/** Shown only to central editors: complaints sent with no temple (and, on request, every temple's). Renders nothing for others. */
export function CentralHelpPanel({ keyId }: { keyId: string }) {
  const qc = useQueryClient();
  const [all, setAll] = useState(false);
  const call = async (op: string, args: Record<string, unknown> = {}) => {
    const { data, error } = await db().rpc("temple_central_help", { p_token: keyId, p_op: op, p_args: args });
    if (error) throw error;
    return data;
  };
  const list = useQuery({ queryKey: ["sp-central-help", keyId, all], queryFn: () => call("list", { all }) as Promise<HelpRow[]>, retry: false });
  if (!list.data) return null; // not an editor, not switched on yet, or offline: nothing extra on a devotee's screen
  const open = list.data.filter((h) => h.status === "open").length;
  return (
    <div data-testid="central-help"><Card className="space-y-2">
      <p className="font-semibold">🛟 కేంద్ర ఫిర్యాదులు · {open} తెరిచి ఉన్నాయి</p>
      <button type="button" className={SOFT} onClick={() => setAll((x) => !x)}>{all ? "ఆలయం లేనివి మాత్రమే" : "అన్ని ఆలయాలవి కూడా"}</button>
      {list.data.length === 0 && <p className="text-sm">ఏమీ లేవు.</p>}
      {list.data.map((h) => (
        <div key={h.id} className={`rounded-xl border p-2 text-sm ${h.status === "done" ? "opacity-60" : ""}`}>
          <p className="font-bold">{h.name} · {h.temple_name ?? "ఆలయం లేదు"} · {new Date(h.at).toLocaleString("te-IN")}</p>
          <p className="whitespace-pre-line">{h.body}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a className={SOFT} href={`https://wa.me/${h.phone}`} target="_blank" rel="noreferrer">💬 WhatsApp</a>
            <button type="button" className={SOFT} onClick={async () => { try { await call("set", { id: h.id, status: h.status === "open" ? "done" : "open" }); void qc.invalidateQueries({ queryKey: ["sp-central-help"] }); } catch { /* list refresh shows the truth */ } }}>
              {h.status === "open" ? "✓ పూర్తయింది" : "↩ మళ్ళీ తెరువు"}
            </button>
          </div>
        </div>
      ))}
    </Card></div>
  );
}
