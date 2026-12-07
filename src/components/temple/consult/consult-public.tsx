// Sanatani Consultations · one consultant's shareable page (/temple/c/<word>) and the pieces it shares with the section:
// services with charges, Book, Follow, videos and live sessions (YouTube, no-cookie player), the AI assistant, Share, Report.
// Phones are never shown here; a booking swaps numbers only after the consultant confirms (database rule).
import { REFUSALS, scopeOf } from "@/lib/sanatana-ask";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CATEGORIES, MODES, categoryOf, feeText, liveState, modeText, pageUrl, scErr, shareText, textAllowed, ASSIST_MAX } from "@/lib/consultations";
import { askAssistant, scDo, scPublic, type Me, type PublicPage, type ScPost, type Service } from "@/lib/consultations-data";
import { Card, Empty, FIELD, GO, SOFT } from "@/components/temple/space/space-ui";

export const whenText = (iso: string) =>
  new Date(iso).toLocaleString("te-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** datetime-local value (phone's clock) → ISO, or null. */
export const isoFrom = (local: string) => {
  if (!local) return null;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

export function shareNow(text: string) {
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
  if (nav.share) return void nav.share({ text }).catch(() => undefined);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

export function PostView({ p, pinned = false, from }: { p: ScPost; pinned?: boolean; from?: string | undefined }) {
  const live = p.kind === "live" && p.starts_at ? liveState(p.starts_at) : null;
  return (
    <Card className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        {pinned && <span>📌</span>}
        {p.kind === "live" && <span className={live === "now" ? "rounded-full bg-rose-700 px-2 py-0.5 text-white" : ""}>{live === "now" ? "🔴 ఇప్పుడు ప్రత్యక్షం" : live === "soon" ? "📡 ప్రత్యక్ష కార్యక్రమం" : "📼 రికార్డు"}</span>}
        {p.kind === "video" && <span>🎬 వీడియో</span>}
        {p.kind === "notice" && <span>📢 సమాచారం</span>}
        {p.audience === "circle" && <span>👥 వలయానికి మాత్రమే</span>}
        {from && <span className="opacity-75">· {from}</span>}
      </div>
      <p className="text-lg font-bold">{p.title}</p>
      {p.starts_at && <p className="text-sm">🗓️ {whenText(p.starts_at)}</p>}
      {p.body && <p className="whitespace-pre-line">{p.body}</p>}
      {p.youtube_id && (
        <div className="aspect-video overflow-hidden rounded-xl bg-black">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${p.youtube_id}`}
            title={p.title}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </Card>
  );
}

function ServiceCard({ s, onBook }: { s: Service; onBook?: (() => void) | undefined }) {
  return (
    <Card className="space-y-1">
      <p className="text-sm opacity-75">{categoryOf(s.category)?.icon} {categoryOf(s.category)?.te}</p>
      <p className="text-lg font-bold">{s.title}</p>
      <p className="font-semibold">{feeText(s.fee_paise)}{s.minutes ? ` · ${s.minutes} నిమిషాలు` : ""}</p>
      <p className="text-sm">{s.modes.map(modeText).join(" · ")}</p>
      {s.details && <p className="whitespace-pre-line text-sm">{s.details}</p>}
      {onBook && <button type="button" className={`${GO} mt-2 w-full`} onClick={onBook}>📅 బుక్ చేయండి</button>}
    </Card>
  );
}

function BookForm({ token, word, s, onDone }: { token: string; word: string; s: Service; onDone: (msg: string) => void }) {
  const [mode, setMode] = useState(s.modes[0] ?? "phone");
  const [when, setWhen] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card className="space-y-2">
      <p className="font-bold">📅 {s.title}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="ఎలా">
        {MODES.filter((m) => s.modes.includes(m.id)).map((m) => (
          <button key={m.id} type="button" className={mode === m.id ? GO : SOFT} onClick={() => setMode(m.id)}>{m.icon} {m.te}</button>
        ))}
      </div>
      <label className="block text-sm font-semibold">మీకు వీలైన సమయం
        <input type="datetime-local" className={FIELD} value={when} onChange={(e) => setWhen(e.target.value)} />
      </label>
      <textarea className={FIELD} rows={2} maxLength={300} placeholder="క్లుప్తంగా (ఫోన్ నంబర్లు వద్దు)" value={note} onChange={(e) => setNote(e.target.value)} />
      <p className="text-sm opacity-80">సలహాదారు ఖరారు చేశాకే ఇద్దరి ఫోన్ నంబర్లు కనిపిస్తాయి. రుసుము నేరుగా సలహాదారుకే చెల్లించండి.</p>
      <button
        type="button"
        className={`${GO} w-full`}
        disabled={busy || !when}
        onClick={async () => {
          const at = isoFrom(when);
          if (!at) return setMsg("తేదీ, సమయం ఎంచుకోండి");
          if (!textAllowed(note)) return setMsg("ఫోన్ నంబర్లు, లింకులు వద్దు");
          setBusy(true); setMsg(null);
          try { await scDo(token, "book", { word, service: s.id, mode, wanted_at: at, note }); onDone("✓ అభ్యర్థన పంపాం — “నా బుకింగ్‌లు” లో చూడండి"); }
          catch (e) { setMsg(scErr(e)); }
          finally { setBusy(false); }
        }}
      >
        పంపండి
      </button>
      {msg && <p role="alert" className="text-sm">{msg}</p>}
    </Card>
  );
}

function AskBox({ token, word, name }: { token: string | null; word: string; name: string }) {
  const [q, setQ] = useState("");
  const [a, setA] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card className="space-y-2" >
      <p className="font-bold">🤖 {name} గారి AI సహాయకుడు</p>
      <p className="text-sm opacity-80">సేవలు, రుసుము, సమయాలు అడగండి. జాతకం, ముహూర్తం వంటివి సలహాదారే చెబుతారు. మీ ప్రశ్న Google ఉచిత AI కి వెళ్తుంది — పేరు, ఫోన్ రాయకండి.</p>
      <textarea className={FIELD} rows={2} maxLength={ASSIST_MAX} value={q} onChange={(e) => { setQ(e.target.value); setA(null); }} placeholder="ఉదా: ఇంటికి వస్తారా? రుసుము ఎంత?" />
      <button
        type="button"
        className={`${GO} w-full`}
        disabled={busy || q.trim().length < 2 || !token}
        onClick={async () => {
          if (!token) return;
          if (!textAllowed(q)) return setA("ఫోన్ నంబర్లు, లింకులు వద్దు");
          const lang = /[a-z]/i.test(q) && !/[ఀ-౿]/.test(q) ? "en" : "te";
          if (scopeOf(q) === "distress") return setA(REFUSALS.distress[lang]);
          setBusy(true);
          const r = await askAssistant(token, word, q.trim(), lang);
          setBusy(false);
          setA(r.ok ? r.answer : r.error === "quota" ? "ఈ రోజుకు ప్రశ్నలు చాలు, రేపు మళ్ళీ అడగండి" : r.error === "not_configured" ? "AI సహాయకుడు ఇంకా ప్రారంభం కాలేదు" : "కాసేపటి తర్వాత మళ్ళీ అడగండి");
        }}
      >
        {busy ? "…" : "అడగండి"}
      </button>
      {!token && <p className="text-sm">అడగడానికి ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి.</p>}
      {a && <p className="rounded-xl bg-[var(--bg)] px-3 py-2">{a}</p>}
    </Card>
  );
}

/** The whole public page for one consultant. `token` = device key or null (visitor). */
export function ConsultantPage({ word, token, me }: { word: string; token: string | null; me?: Me | undefined }) {
  const qc = useQueryClient();
  const page = useQuery({ queryKey: ["sc-page", word], queryFn: () => scPublic(word), retry: false });
  const [booking, setBooking] = useState<Service | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  if (page.isLoading) return <p className="py-8 text-center">…</p>;
  if (page.error) return <Empty t={scErr(page.error)} />;
  const c = page.data as PublicPage | null;
  if (!c) return <Empty t="ఈ పేజీ ఇప్పుడు అందుబాటులో లేదు" />;
  const following = !!me?.following.some((f) => f.word === word);
  const mine = me?.consultant?.word === word;
  const act = async (op: string, args: Record<string, unknown>, ok: string) => {
    if (!token) return setMsg("ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి");
    try { await scDo(token, op, { word, ...args }); setMsg(ok); void qc.invalidateQueries({ queryKey: ["sc-me"] }); void qc.invalidateQueries({ queryKey: ["sc-page", word] }); }
    catch (e) { setMsg(scErr(e)); }
  };
  const pinned = c.posts.find((p) => p.id === c.pinned);
  return (
    <div className="space-y-4" data-testid="consultant-page">
      <Card className="flex gap-3">
        {c.photo ? <img src={c.photo} alt="" className="h-24 w-24 shrink-0 rounded-2xl object-cover" /> : <div aria-hidden className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-[var(--bg)] text-4xl">🪷</div>}
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold">{c.name}</h2>
          {c.title && <p className="font-semibold">{c.title}</p>}
          <p className="text-sm">{[c.town, c.languages.join(", "), c.experience_years != null ? `${c.experience_years} ఏళ్ల అనుభవం` : ""].filter(Boolean).join(" · ")}</p>
          <p className="text-sm">👥 {c.followers}</p>
        </div>
      </Card>
      <div className="flex flex-wrap gap-2">
        {c.categories.map((id) => <span key={id} className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">{categoryOf(id)?.icon} {categoryOf(id)?.te}</span>)}
      </div>
      {c.live_now && <p className="rounded-xl bg-rose-700 px-3 py-2 font-bold text-white">🔴 ఇప్పుడు ప్రత్యక్ష కార్యక్రమం — కింద చూడండి</p>}
      <div className="grid grid-cols-2 gap-2">
        {!mine && <button type="button" className={following ? SOFT : GO} onClick={() => void act(following ? "unfollow" : "follow", {}, following ? "వలయం నుండి తొలగించాం" : "✓ వలయంలో చేరారు")}>{following ? "✓ వలయంలో ఉన్నారు" : "👥 వలయంలో చేరండి"}</button>}
        <button type="button" className={SOFT} onClick={() => shareNow(shareText(c))}>📤 పంచుకోండి</button>
      </div>
      {msg && <p role="status" className="rounded-xl bg-[var(--card)] px-3 py-2">{msg}</p>}
      {c.about && <Card><p className="whitespace-pre-line">{c.about}</p>{c.hours && <p className="mt-2 text-sm">🕘 {c.hours}</p>}</Card>}
      <h3 className="text-xl font-bold">సేవలు · రుసుము</h3>
      {booking && token && <BookForm token={token} word={word} s={booking} onDone={(m) => { setBooking(null); setMsg(m); void qc.invalidateQueries({ queryKey: ["sc-me"] }); }} />}
      {c.service_list.length === 0 ? <Empty /> : c.service_list.map((s) => (
        <ServiceCard key={s.id} s={s} onBook={mine ? undefined : () => (token ? setBooking(s) : setMsg("బుక్ చేయడానికి ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి"))} />
      ))}
      {c.ai_on && !mine && <AskBox token={token} word={word} name={c.name} />}
      <h3 className="text-xl font-bold">వీడియోలు · ప్రత్యక్షం · సమాచారం</h3>
      {pinned && <PostView p={pinned} pinned />}
      {c.posts.filter((p) => p.id !== c.pinned).length === 0 && !pinned ? <Empty /> : c.posts.filter((p) => p.id !== c.pinned).map((p) => <PostView key={p.id} p={p} />)}
      {!mine && (
        <div className="pt-4 text-center">
          {reporting ? (
            <Card className="space-y-2 text-left">
              <textarea className={FIELD} rows={2} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="ఏం తప్పు? (ఐచ్ఛికం)" />
              <button type="button" className={SOFT} onClick={() => { void act("report", { reason }, "ధన్యవాదాలు — మేము చూస్తాం"); setReporting(false); }}>⚑ ఫిర్యాదు పంపండి</button>
            </Card>
          ) : (
            <button type="button" className="text-sm underline" onClick={() => setReporting(true)}>⚑ ఈ పేజీపై ఫిర్యాదు</button>
          )}
        </div>
      )}
      <p className="text-center text-xs opacity-70">{pageUrl(word)}</p>
    </div>
  );
}

export { CATEGORIES };
