// Sanatani Consultations · the consultant's own desk. Everything is self-service and one job per screen:
// Profile, Services & charges, Appointments, Videos & live, Circle, Promote & share, AI assistant, Page on/off.
// All writes go through sc_do (device key checked in the database).
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { shrinkPhoto } from "@/lib/temple-space";
import {
  BOOKING_TEXT, CATEGORIES, MODES, WORD_RE, categoryOf, feeFrom, feeText, modeText, pageUrl, scErr, shareText, suggestWord, textAllowed, topicAllowed, youtubeWatch,
  type CategoryId, type Mode,
} from "@/lib/consultations";
import { scDo, type IncomingBooking, type MyPage, type Service } from "@/lib/consultations-data";
import { Card, Empty, FIELD, GO, SOFT } from "@/components/temple/space/space-ui";
import { PostView, isoFrom, shareNow, whenText } from "./consult-public";

type Part = "menu" | "profile" | "services" | "bookings" | "posts" | "circle" | "promote" | "ai";
const PARTS: { id: Exclude<Part, "menu">; icon: string; te: string }[] = [
  { id: "profile", icon: "🪪", te: "నా వివరాలు" },
  { id: "services", icon: "📜", te: "సేవలు · రుసుము" },
  { id: "bookings", icon: "📅", te: "అపాయింట్‌మెంట్‌లు" },
  { id: "posts", icon: "🎬", te: "వీడియోలు · ప్రత్యక్షం" },
  { id: "circle", icon: "👥", te: "నా వలయం" },
  { id: "promote", icon: "📣", te: "ప్రచారం · పేజీ పంపండి" },
  { id: "ai", icon: "🤖", te: "AI సహాయకుడు" },
];

function useSave(token: string, after?: () => void) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (op: string, args: Record<string, unknown>, ok = "✓ భద్రపరిచాం") => {
    setBusy(true); setMsg(null);
    try { const r = await scDo(token, op, args); setMsg(ok); void qc.invalidateQueries({ queryKey: ["sc-me"] }); void qc.invalidateQueries({ queryKey: ["sc-page"] }); void qc.invalidateQueries({ queryKey: ["sc-bookings"] }); after?.(); return r ?? true; }
    catch (e) { setMsg(scErr(e)); return null; }
    finally { setBusy(false); }
  };
  return { msg, busy, run, setMsg };
}
const Note = ({ msg }: { msg: string | null }) => (msg ? <p role="status" className="rounded-xl bg-[var(--bg)] px-3 py-2 text-sm font-semibold">{msg}</p> : null);

// ---------- profile (also the "become a consultant" form) ----------
export function ProfileForm({ token, page, fallbackName, onSaved }: { token: string; page: MyPage | null; fallbackName: string | null; onSaved?: () => void }) {
  const [name, setName] = useState(page?.name ?? fallbackName ?? "");
  const [word, setWord] = useState(page?.word ?? "");
  const [title, setTitle] = useState(page?.title ?? "");
  const [town, setTown] = useState(page?.town ?? "");
  const [langs, setLangs] = useState((page?.languages ?? ["తెలుగు"]).join(", "));
  const [years, setYears] = useState(page?.experience_years != null ? String(page.experience_years) : "");
  const [hours, setHours] = useState(page?.hours ?? "");
  const [about, setAbout] = useState(page?.about ?? "");
  const [cats, setCats] = useState<string[]>(page?.categories ?? []);
  const [photo, setPhoto] = useState<string | null | undefined>(undefined); // undefined = unchanged
  const s = useSave(token, onSaved);
  useEffect(() => { if (!word && name) setWord(suggestWord(name)); }, [name, word]);
  const toggle = (id: string) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 6 ? c : [...c, id]));
  return (
    <Card className="space-y-3">
      <label className="block text-sm font-semibold">పేరు<input className={FIELD} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block text-sm font-semibold">మీ హోదా (ఉదా: వాస్తు నిపుణులు)<input className={FIELD} maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <div>
        <p className="mb-1 text-sm font-semibold">మీ సంప్రదింపు రంగాలు (6 వరకు)</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => <button key={c.id} type="button" className={cats.includes(c.id) ? GO : SOFT} onClick={() => toggle(c.id)}>{c.icon} {c.te}</button>)}
        </div>
      </div>
      <label className="block text-sm font-semibold">ఊరు<input className={FIELD} maxLength={60} value={town} onChange={(e) => setTown(e.target.value)} /></label>
      <label className="block text-sm font-semibold">భాషలు (కామాతో)<input className={FIELD} value={langs} onChange={(e) => setLangs(e.target.value)} /></label>
      <label className="block text-sm font-semibold">అనుభవం (ఏళ్లు)<input className={FIELD} inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value.replace(/\D/g, "").slice(0, 2))} /></label>
      <label className="block text-sm font-semibold">అందుబాటు సమయాలు<input className={FIELD} maxLength={200} value={hours} onChange={(e) => setHours(e.target.value)} placeholder="ఉదా: సోమ–శని ఉదయం 9 నుండి 12" /></label>
      <label className="block text-sm font-semibold">మీ గురించి<textarea className={FIELD} rows={4} maxLength={1000} value={about} onChange={(e) => setAbout(e.target.value)} /></label>
      <div className="space-y-1">
        <p className="text-sm font-semibold">ఫోటో</p>
        {(photo ?? page?.photo) && <img src={(photo ?? page?.photo) as string} alt="" className="h-24 w-24 rounded-2xl object-cover" />}
        <div className="flex gap-2">
          <label className={SOFT}>📷 ఎంచుకోండి<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { try { setPhoto(await shrinkPhoto(f)); } catch { s.setMsg("ఫోటో సరిపోలేదు"); } } }} /></label>
          {(photo ?? page?.photo) && <button type="button" className={SOFT} onClick={() => setPhoto(null)}>✖ తీసివేయి</button>}
        </div>
      </div>
      <label className="block text-sm font-semibold">పేజీ పేరు (లింక్‌లో వస్తుంది)
        <input className={FIELD} value={word} onChange={(e) => setWord(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30))} />
        <span className="text-xs opacity-75">{pageUrl(word || "…")}</span>
      </label>
      <button
        type="button"
        className={`${GO} w-full`}
        disabled={s.busy}
        onClick={() => {
          if (!WORD_RE.test(word)) return s.setMsg(scErr("bad_word"));
          if (cats.length === 0) return s.setMsg("కనీసం ఒక రంగం ఎంచుకోండి");
          if (![name, title, town, hours, about, langs].every(textAllowed)) return s.setMsg(scErr("bad_text"));
          if (!topicAllowed(title)) return s.setMsg(scErr("excluded_topic"));
          const args: Record<string, unknown> = { word, name: name.trim(), title, town, hours, about, categories: cats, experience_years: years,
            languages: langs.split(/[,،]/).map((x) => x.trim()).filter(Boolean) };
          if (photo !== undefined) args["photo"] = photo;
          void s.run("profile_save", args);
        }}
      >
        {page ? "భద్రపరచండి" : "నా పేజీ తయారు చేయండి"}
      </button>
      <Note msg={s.msg} />
    </Card>
  );
}

// ---------- services and charges ----------
function ServiceForm({ token, s0, onDone }: { token: string; s0: Service | null; onDone: () => void }) {
  const [cat, setCat] = useState<string>(s0?.category ?? "vastu");
  const [title, setTitle] = useState(s0?.title ?? "");
  const [details, setDetails] = useState(s0?.details ?? "");
  const [modes, setModes] = useState<string[]>(s0?.modes ?? ["phone"]);
  const [mins, setMins] = useState(s0?.minutes ? String(s0.minutes) : "");
  const [fee, setFee] = useState(s0?.fee_paise != null ? String(s0.fee_paise / 100) : "");
  const s = useSave(token, onDone);
  return (
    <Card className="space-y-3">
      <select className={FIELD} value={cat} onChange={(e) => setCat(e.target.value as CategoryId)} aria-label="రంగం">
        {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.te}</option>)}
      </select>
      <input className={FIELD} maxLength={80} placeholder="సేవ పేరు (ఉదా: గృహ ప్రవేశ ముహూర్తం)" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => <button key={m.id} type="button" className={modes.includes(m.id) ? GO : SOFT} onClick={() => setModes((x) => (x.includes(m.id) ? x.filter((y) => y !== m.id) : [...x, m.id as Mode]))}>{m.icon} {m.te}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm font-semibold">రుసుము ₹ (ఖాళీ = అడగండి, 0 = ఉచితం)<input className={FIELD} inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} /></label>
        <label className="text-sm font-semibold">నిమిషాలు<input className={FIELD} inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value.replace(/\D/g, "").slice(0, 3))} /></label>
      </div>
      <textarea className={FIELD} rows={3} maxLength={500} placeholder="వివరాలు (ఐచ్ఛికం)" value={details} onChange={(e) => setDetails(e.target.value)} />
      <div className="flex gap-2">
        <button
          type="button"
          className={`${GO} flex-1`}
          disabled={s.busy}
          onClick={() => {
            const p = feeFrom(fee);
            if (p === undefined) return s.setMsg("రుసుము సరిగా లేదు");
            if (modes.length === 0) return s.setMsg("కనీసం ఒక పద్ధతి ఎంచుకోండి");
            if (!topicAllowed(title) || !topicAllowed(details)) return s.setMsg(scErr("excluded_topic"));
            if (!textAllowed(title) || !textAllowed(details)) return s.setMsg(scErr("bad_text"));
            void s.run("service_save", { id: s0?.id, category: cat, title: title.trim(), details, modes, minutes: mins, fee_paise: p == null ? "" : String(p) });
          }}
        >
          భద్రపరచండి
        </button>
        <button type="button" className={SOFT} onClick={onDone}>రద్దు</button>
      </div>
      <Note msg={s.msg} />
    </Card>
  );
}

function Services({ token, page }: { token: string; page: MyPage }) {
  const [edit, setEdit] = useState<Service | "new" | null>(page.service_list.length ? null : "new");
  const s = useSave(token);
  if (edit) return <ServiceForm token={token} s0={edit === "new" ? null : edit} onDone={() => setEdit(null)} />;
  return (
    <div className="space-y-2">
      <button type="button" className={`${GO} w-full`} onClick={() => setEdit("new")}>＋ కొత్త సేవ</button>
      {page.service_list.map((x) => (
        <Card key={x.id} className={x.active ? "" : "opacity-60"}>
          <p className="text-sm opacity-75">{categoryOf(x.category)?.te}</p>
          <p className="font-bold">{x.title}</p>
          <p className="text-sm">{feeText(x.fee_paise)} · {x.modes.map(modeText).join(", ")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={SOFT} onClick={() => setEdit(x)}>✏️ మార్చు</button>
            <button type="button" className={SOFT} onClick={() => void s.run("service_save", { ...x, minutes: x.minutes ?? "", fee_paise: x.fee_paise ?? "", active: !x.active }, x.active ? "ఆపాం" : "✓ మళ్ళీ చూపిస్తున్నాం")}>{x.active ? "⏸ ఆపు" : "▶ చూపించు"}</button>
            <button type="button" className={SOFT} onClick={() => { if (window.confirm("ఈ సేవ తొలగించాలా?")) void s.run("service_delete", { id: x.id }, "తొలగించాం"); }}>🗑</button>
          </div>
        </Card>
      ))}
      <Note msg={s.msg} />
    </div>
  );
}

// ---------- appointments ----------
function Bookings({ token }: { token: string }) {
  const list = useQuery({ queryKey: ["sc-bookings", token], queryFn: () => scDo<IncomingBooking[]>(token, "bookings"), refetchInterval: 60000 });
  const s = useSave(token);
  const [reply, setReply] = useState<Record<string, string>>({});
  const [newTime, setNewTime] = useState<Record<string, string>>({});
  if (list.isLoading) return <p>…</p>;
  if (list.error) return <Empty t={scErr(list.error)} />;
  const rows = list.data ?? [];
  if (rows.length === 0) return <Empty t="ఇంకా అభ్యర్థనలు లేవు" />;
  return (
    <div className="space-y-2">
      {rows.map((b) => (
        <Card key={b.id} className="space-y-2">
          <p className="font-bold">{BOOKING_TEXT[b.status]} · {b.name}</p>
          <p className="text-sm">{b.service_title} · {modeText(b.mode)} · {feeText(b.fee_paise)}</p>
          <p className="text-sm">🗓️ {whenText(b.confirmed_at ?? b.wanted_at)}</p>
          {b.note && <p className="text-sm">“{b.note}”</p>}
          {b.phone && <div className="flex gap-2"><a className={SOFT} href={`tel:+${b.phone}`}>📞 కాల్</a><a className={SOFT} href={`https://wa.me/${b.phone}`} target="_blank" rel="noreferrer">💬 WhatsApp</a></div>}
          {(b.status === "requested" || b.status === "confirmed") && (
            <>
              <input className={FIELD} maxLength={300} placeholder="సమాధానం (ఐచ్ఛికం)" value={reply[b.id] ?? ""} onChange={(e) => setReply({ ...reply, [b.id]: e.target.value })} />
              <label className="block text-sm">వేరే సమయం ఇవ్వాలంటే<input type="datetime-local" className={FIELD} value={newTime[b.id] ?? ""} onChange={(e) => setNewTime({ ...newTime, [b.id]: e.target.value })} /></label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={GO} onClick={() => void s.run("booking_set", { id: b.id, status: "confirmed", reply: reply[b.id] ?? "", at: isoFrom(newTime[b.id] ?? "") ?? "" }, "✓ ఖరారు చేశాం")}>✅ ఖరారు</button>
                {b.status === "requested" && <button type="button" className={SOFT} onClick={() => void s.run("booking_set", { id: b.id, status: "declined", reply: reply[b.id] ?? "" }, "తెలియజేశాం")}>✖ కుదరదు</button>}
                {b.status === "confirmed" && <button type="button" className={SOFT} onClick={() => void s.run("booking_set", { id: b.id, status: "done" }, "🙏 పూర్తయింది")}>🙏 పూర్తయింది</button>}
              </div>
            </>
          )}
        </Card>
      ))}
      <Note msg={s.msg} />
    </div>
  );
}

// ---------- videos, live sessions, notices ----------
function Posts({ token, page }: { token: string; page: MyPage }) {
  const [kind, setKind] = useState<"video" | "live" | "notice">("video");
  const [audience, setAudience] = useState<"all" | "circle">("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [when, setWhen] = useState("");
  const s = useSave(token, () => { setTitle(""); setBody(""); setLink(""); setWhen(""); });
  return (
    <div className="space-y-3">
      <Card className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {([["video", "🎬 వీడియో"], ["live", "📡 ప్రత్యక్షం"], ["notice", "📢 సమాచారం"]] as const).map(([k, t]) => <button key={k} type="button" className={kind === k ? GO : SOFT} onClick={() => setKind(k)}>{t}</button>)}
        </div>
        <input className={FIELD} maxLength={120} placeholder="శీర్షిక" value={title} onChange={(e) => setTitle(e.target.value)} />
        {kind !== "notice" && <input className={FIELD} placeholder="YouTube లింక్ (YouTube Live కూడా)" value={link} onChange={(e) => setLink(e.target.value)} />}
        {kind === "live" && <label className="block text-sm font-semibold">ఎప్పుడు<input type="datetime-local" className={FIELD} value={when} onChange={(e) => setWhen(e.target.value)} /></label>}
        <textarea className={FIELD} rows={2} maxLength={500} placeholder="వివరాలు (ఐచ్ఛికం)" value={body} onChange={(e) => setBody(e.target.value)} />
        <div className="flex gap-2">
          <button type="button" className={audience === "all" ? GO : SOFT} onClick={() => setAudience("all")}>🌐 అందరికీ</button>
          <button type="button" className={audience === "circle" ? GO : SOFT} onClick={() => setAudience("circle")}>👥 వలయానికి మాత్రమే</button>
        </div>
        <button
          type="button"
          className={`${GO} w-full`}
          disabled={s.busy || title.trim().length < 3}
          onClick={() => {
            const yt = kind === "notice" ? null : youtubeWatch(link);
            if (kind !== "notice" && !yt) return s.setMsg(scErr("bad_link"));
            if (kind === "live" && !isoFrom(when)) return s.setMsg(scErr("bad_time"));
            if (!textAllowed(title) || !textAllowed(body)) return s.setMsg(scErr("bad_text"));
            void s.run("post_save", { kind, audience, title: title.trim(), body, youtube: yt, starts_at: isoFrom(when) }, "✓ పెట్టాం");
          }}
        >
          పెట్టండి
        </button>
        <p className="text-xs opacity-75">ప్రత్యక్ష ప్రసారం మీ YouTube ఛానెల్‌లో Live ప్రారంభించి ఆ లింక్ ఇక్కడ ఇవ్వండి — అదనపు ఖర్చు లేదు.</p>
        <Note msg={s.msg} />
      </Card>
      {page.posts.length === 0 ? <Empty /> : page.posts.map((p) => (
        <div key={p.id} className="space-y-1">
          <PostView p={p} pinned={p.id === page.pinned} />
          <div className="flex gap-2">
            <button type="button" className={SOFT} onClick={() => void s.run("pin", { id: p.id === page.pinned ? null : p.id }, p.id === page.pinned ? "తీసేశాం" : "📌 పైన పెట్టాం")}>{p.id === page.pinned ? "📌 తీసివేయి" : "📌 పైన పెట్టు"}</button>
            <button type="button" className={SOFT} onClick={() => { if (window.confirm("తొలగించాలా?")) void s.run("post_delete", { id: p.id }, "తొలగించాం"); }}>🗑</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Circle({ token }: { token: string }) {
  const f = useQuery({ queryKey: ["sc-followers", token], queryFn: () => scDo<{ count: number; names: string[] }>(token, "followers") });
  if (!f.data) return f.error ? <Empty t={scErr(f.error)} /> : <p>…</p>;
  return (
    <Card className="space-y-2">
      <p className="text-2xl font-bold">👥 {f.data.count}</p>
      <p className="text-sm opacity-80">“వలయానికి మాత్రమే” అని పెట్టిన వీడియోలు, సమాచారం వీరికే కనిపిస్తాయి. వీరి ఫోన్ నంబర్లు మీకు కనిపించవు.</p>
      <ul className="list-inside list-disc text-sm">{f.data.names.map((n, i) => <li key={i}>{n}</li>)}</ul>
    </Card>
  );
}

function Promote({ page }: { page: MyPage }) {
  const text = shareText(page);
  const [copied, setCopied] = useState(false);
  return (
    <Card className="space-y-3">
      <p className="whitespace-pre-line rounded-xl bg-[var(--bg)] p-3">{text}</p>
      <button type="button" className={`${GO} w-full`} onClick={() => shareNow(text)}>📤 WhatsApp / స్టేటస్‌లో పంపండి</button>
      <button type="button" className={`${SOFT} w-full`} onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true))}>{copied ? "✓ కాపీ అయింది" : "📋 కాపీ"}</button>
      <a className={`${SOFT} w-full`} href={`/temple/c/${page.word}`}>👁 నా పేజీ చూడండి</a>
      <p className="text-xs opacity-75">మీ స్వంత WhatsApp నుండే పంపబడుతుంది. 📌 పైన పెట్టిన వీడియో మీ పేజీలో ముందు కనిపిస్తుంది.</p>
    </Card>
  );
}

function Assistant({ token, page }: { token: string; page: MyPage }) {
  const [on, setOn] = useState(page.ai_on);
  const [notes, setNotes] = useState(page.ai_notes ?? "");
  const s = useSave(token);
  return (
    <Card className="space-y-3">
      <p className="text-sm">మీ సేవలు, రుసుము, సమయాలు, కింద రాసిన మాటల నుండే భక్తుల ప్రశ్నలకు జవాబిస్తుంది. జాతకం, ముహూర్తం, పరిహారాలు చెప్పదు — “బుక్ చేయండి” అంటుంది. Google ఉచిత AI వాడుతుంది; అదనపు ఖర్చు లేదు.</p>
      <div className="flex gap-2">
        <button type="button" className={on ? GO : SOFT} onClick={() => setOn(true)}>✅ ఆన్</button>
        <button type="button" className={!on ? GO : SOFT} onClick={() => setOn(false)}>⏸ ఆఫ్</button>
      </div>
      <textarea className={FIELD} rows={6} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ఉదా: ఆదివారం ఇంటికి వస్తాను. కరీంనగర్ బయట ప్రయాణ ఖర్చు అదనం. ఫోన్ సంప్రదింపు 30 నిమిషాలు." />
      <button type="button" className={`${GO} w-full`} disabled={s.busy} onClick={() => (textAllowed(notes) ? void s.run("ai_save", { on, notes }) : s.setMsg(scErr("bad_text")))}>భద్రపరచండి</button>
      <Note msg={s.msg} />
    </Card>
  );
}

function StatusBar({ token, page }: { token: string; page: MyPage }) {
  const s = useSave(token);
  return (
    <Card className="space-y-2">
      <p className="font-bold">
        {page.hidden ? `⛔ కేంద్ర బృందం ఆపింది${page.hidden_reason ? `: ${page.hidden_reason}` : ""}` : !page.visible && page.status === "published" ? "⏸ ఫిర్యాదుల వల్ల సమీక్షలో ఉంది" : page.status === "published" ? "🟢 పేజీ అందరికీ కనిపిస్తోంది" : page.status === "paused" ? "⏸ పేజీ ఆపబడింది" : "📝 ఇంకా ప్రచురించలేదు"}
      </p>
      <div className="flex flex-wrap gap-2">
        {page.status !== "published" && <button type="button" className={GO} disabled={s.busy} onClick={() => void s.run("set_status", { status: "published" }, "🟢 ప్రచురించాం")}>🟢 ప్రచురించండి</button>}
        {page.status === "published" && <button type="button" className={SOFT} disabled={s.busy} onClick={() => void s.run("set_status", { status: "paused" }, "⏸ ఆపాం")}>⏸ కొంతకాలం ఆపండి</button>}
        <a className={SOFT} href={`/temple/c/${page.word}`}>👁 నా పేజీ</a>
      </div>
      <Note msg={s.msg} />
    </Card>
  );
}

export function ConsultantDesk({ token, page, name }: { token: string; page: MyPage | null; name: string | null }) {
  const [part, setPart] = useState<Part>("menu");
  if (!page) {
    return (
      <div className="space-y-3">
        <Card><p className="font-bold">🪷 సలహాదారుగా చేరండి</p><p className="text-sm">ఎవరి అనుమతీ అక్కర్లేదు. మీ వివరాలు ఇవ్వండి, తర్వాత సేవలు, రుసుము చేర్చి ప్రచురించండి. రుసుము భక్తులు మీకే నేరుగా చెల్లిస్తారు.</p></Card>
        <ProfileForm token={token} page={null} fallbackName={name} />
      </div>
    );
  }
  if (part === "menu") {
    return (
      <div className="space-y-3">
        <StatusBar token={token} page={page} />
        <div className="grid grid-cols-2 gap-2">
          {PARTS.map((p) => (
            <button key={p.id} type="button" className={`${SOFT} min-h-20 flex-col`} onClick={() => setPart(p.id)}>
              <span aria-hidden className="text-2xl">{p.icon}</span>{p.te}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <button type="button" className={SOFT} onClick={() => setPart("menu")}>← నా డెస్క్</button>
      <h2 className="text-xl font-bold">{PARTS.find((p) => p.id === part)?.icon} {PARTS.find((p) => p.id === part)?.te}</h2>
      {part === "profile" && <ProfileForm token={token} page={page} fallbackName={name} />}
      {part === "services" && <Services token={token} page={page} />}
      {part === "bookings" && <Bookings token={token} />}
      {part === "posts" && <Posts token={token} page={page} />}
      {part === "circle" && <Circle token={token} />}
      {part === "promote" && <Promote page={page} />}
      {part === "ai" && <Assistant token={token} page={page} />}
    </div>
  );
}
