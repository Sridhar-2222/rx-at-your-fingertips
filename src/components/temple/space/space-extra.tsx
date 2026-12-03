// Sanatana AI — membership card, support/complaint form, temple history vs legends, Pujari temple photos with a rights
// statement. All data goes through temple_space_do (server-side checks); nothing here collects payment.
import { useEffect, useState } from "react";
import {
  shrinkPhoto,
  spaceDo,
  spaceErr,
  spaceImage,
  type Complaint,
  type Membership,
  type Story,
} from "@/lib/temple-space";

const GO = "rounded-xl bg-emerald-800 px-4 py-3 font-semibold text-white disabled:opacity-50";
const FIELD = "w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-base";
const BOX = "rounded-2xl border border-stone-300 bg-white/90 p-4 shadow-sm";

export function MembershipCard({ keyId }: { keyId: string | null }) {
  const [m, setM] = useState<Membership | null>(null);
  useEffect(() => {
    if (!keyId) return;
    spaceDo<Membership>(keyId, "member").then(setM).catch(() => setM(null));
  }, [keyId]);
  if (!keyId) return <p className={`${BOX} text-sm text-stone-600`}>WhatsApp లో “సనాతన” పంపి సైన్ ఇన్ అయితే మీ 100 రోజుల ఉచిత కాలం మొదలవుతుంది.</p>;
  if (!m) return null;
  return (
    <div className={BOX}>
      {m.status === "lifetime" && <p className="font-semibold">👑 జీవితకాల సభ్యత్వం</p>}
      {m.status === "demo" && (
        <>
          <p className="font-semibold">🎁 ఉచిత పరిచయ కాలం: {m.days_left} రోజులు మిగిలాయి</p>
          <p className="text-sm text-stone-600">తర్వాత ₹100 ఒక్కసారి మాత్రమే — జీవితకాల సభ్యత్వం. ఇప్పుడు ఏ చెల్లింపూ లేదు.</p>
        </>
      )}
      {m.status === "demo_ended" && (
        <p className="text-sm">ఉచిత కాలం ముగిసింది. చెల్లింపులు ఇంకా ప్రారంభం కాలేదు — అవి మొదలైనప్పుడు ₹100 ఒక్కసారి మాత్రమే. అప్పటివరకు సేవలు అలాగే ఉంటాయి.</p>
      )}
    </div>
  );
}

export function SupportBox({ keyId, page }: { keyId: string | null; page: string }) {
  const [kind, setKind] = useState<"support" | "complaint" | "error">("support");
  const [body, setBody] = useState("");
  const [ref, setRef] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [mine, setMine] = useState<Complaint[]>([]);
  const load = () => {
    if (keyId) spaceDo<Complaint[]>(keyId, "complaint_mine").then(setMine).catch(() => undefined);
  };
  useEffect(load, [keyId]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = async () => {
    if (!keyId) return setMsg("ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి");
    try {
      setMsg(null);
      const r = await spaceDo<{ ref: string }>(keyId, "complaint_add", null, { kind, body, page });
      setRef(r.ref);
      setBody("");
      load();
    } catch (e) {
      setMsg(spaceErr(e));
    }
  };
  return (
    <div className={`${BOX} space-y-2`}>
      <p className="font-semibold">🛟 సహాయం · ఫిర్యాదు</p>
      <div className="flex gap-2">
        {([["support", "సహాయం"], ["complaint", "ఫిర్యాదు"], ["error", "సమస్య"]] as const).map(([k, t]) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={`flex-1 rounded-xl border px-2 py-2 text-sm font-semibold ${kind === k ? "border-emerald-800 bg-emerald-50" : "border-stone-300 bg-white"}`}>
            {t}
          </button>
        ))}
      </div>
      <textarea className={FIELD} rows={3} maxLength={400} value={body} onChange={(e) => setBody(e.target.value)} placeholder="ఏమి జరిగిందో రాయండి (ఫోన్ నంబర్లు, లింకులు వద్దు)" />
      <button className={GO} disabled={body.trim().length < 5} onClick={() => void send()}>
        పంపండి
      </button>
      {ref && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-900">మీ ఫిర్యాదు సంఖ్య: <b>{ref}</b></p>}
      {msg && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-rose-800">{msg}</p>}
      {mine.length > 0 && (
        <ul className="space-y-1 text-sm text-stone-700">
          {mine.map((c) => (
            <li key={c.ref}>
              <b>{c.ref}</b> · {c.status === "open" ? "తెరిచి ఉంది" : c.status === "working" ? "పరిశీలనలో" : "పూర్తయింది"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Verified history and local legends (sthala purana) are always shown apart. */
export function Stories({
  stories,
  admin,
  keyId,
  temple,
  onChange,
}: {
  stories: Story[];
  admin: boolean;
  keyId: string | null;
  temple: string | null;
  onChange: () => void;
}) {
  const [kind, setKind] = useState<"history" | "legend">("history");
  const [body, setBody] = useState("");
  const [source, setSource] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const hist = stories.filter((s) => s.kind === "history");
  const leg = stories.filter((s) => s.kind === "legend");
  const add = async () => {
    if (!keyId || !temple) return;
    try {
      setMsg(null);
      await spaceDo(keyId, "story_add", temple, { kind, body, source });
      setBody("");
      setSource("");
      onChange();
    } catch (e) {
      setMsg(spaceErr(e));
    }
  };
  const del = async (id: string) => {
    if (keyId && temple) {
      await spaceDo(keyId, "story_del", temple, { id }).catch(() => undefined);
      onChange();
    }
  };
  const List = ({ items, title, note }: { items: Story[]; title: string; note: string }) => (
    <div className={BOX}>
      <p className="font-semibold">{title}</p>
      <p className="mb-2 text-xs text-stone-500">{note}</p>
      {items.length === 0 ? <p className="text-stone-500">ఇంకా ఏమీ చేర్చలేదు</p> : items.map((s) => (
        <div key={s.id} className="mb-2">
          <p>{s.body}</p>
          {s.source && <p className="text-xs text-stone-500">మూలం: {s.source}</p>}
          {admin && <button className="text-xs text-rose-700" onClick={() => void del(s.id)}>తొలగించు</button>}
        </div>
      ))}
    </div>
  );
  return (
    <div className="space-y-3">
      <List items={hist} title="📜 ధృవీకరించిన చరిత్ర" note="మూలం తో సహా నమోదైన వాస్తవాలు" />
      <List items={leg} title="🪔 స్థల పురాణం · సంప్రదాయ కథనాలు" note="తరతరాల నమ్మకాలు — చారిత్రక ఆధారం కాదు" />
      {admin && (
        <div className={`${BOX} space-y-2`}>
          <p className="font-semibold">చేర్చండి (పూజారి)</p>
          <div className="flex gap-2">
            {([["history", "చరిత్ర"], ["legend", "స్థల పురాణం"]] as const).map(([k, t]) => (
              <button key={k} type="button" onClick={() => setKind(k)} className={`flex-1 rounded-xl border px-2 py-2 text-sm font-semibold ${kind === k ? "border-emerald-800 bg-emerald-50" : "border-stone-300 bg-white"}`}>{t}</button>
            ))}
          </div>
          <textarea className={FIELD} rows={3} maxLength={600} value={body} onChange={(e) => setBody(e.target.value)} />
          {kind === "history" && <input className={FIELD} maxLength={120} value={source} onChange={(e) => setSource(e.target.value)} placeholder="మూలం (పుస్తకం, శాసనం, సర్వే…) — తప్పనిసరి" />}
          <button className={GO} disabled={body.trim().length < 10 || (kind === "history" && source.trim().length < 3)} onClick={() => void add()}>సేవ్</button>
          {msg && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-rose-800">{msg}</p>}
        </div>
      )}
    </div>
  );
}

function TemplePhoto({ id, caption, rights }: { id: string; caption: string | null; rights: string | null }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    void spaceImage(id).then(setSrc).catch(() => undefined);
  }, [id]);
  if (!src) return <div className="h-32 animate-pulse rounded-xl bg-stone-200" />;
  return (
    <figure>
      <img src={src} alt={caption ?? "ఆలయ ఫోటో"} loading="lazy" className="w-full rounded-xl" />
      <figcaption className="text-xs text-stone-500">
        {caption ? `${caption} · ` : ""}{rights === "own" ? "పూజారి తీసిన ఫోటో" : "అనుమతితో వాడిన ఫోటో"}
      </figcaption>
    </figure>
  );
}

/** Temple's own photos. A Pujari must say the photo is theirs or used with permission; there is no stock imagery. */
export function TemplePhotos({
  photos,
  admin,
  keyId,
  temple,
  onChange,
}: {
  photos: { id: string; caption: string | null; rights: "own" | "permission" | null }[];
  admin: boolean;
  keyId: string | null;
  temple: string | null;
  onChange: () => void;
}) {
  const [rights, setRights] = useState<"own" | "permission" | "">("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f: File | undefined) => {
    if (!f || !keyId || !temple || !rights) return;
    try {
      setBusy(true);
      setMsg(null);
      const image = await shrinkPhoto(f);
      await spaceDo(keyId, "media_add", temple, { kind: "photo", area: "temple", rights, image });
      onChange();
    } catch (e) {
      setMsg(spaceErr(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`${BOX} space-y-2`}>
      <p className="font-semibold">📷 ఆలయ ఫోటోలు</p>
      {photos.length === 0 ? <p className="text-stone-500">ఇంకా ఫోటోలు లేవు</p> : <div className="grid grid-cols-2 gap-2">{photos.map((p) => <TemplePhoto key={p.id} {...p} />)}</div>}
      {admin && (
        <div className="space-y-2 border-t border-stone-200 pt-2">
          <label className="block text-sm"><input type="radio" name="rights" checked={rights === "own"} onChange={() => setRights("own")} /> ఈ ఫోటో నేనే తీశాను</label>
          <label className="block text-sm"><input type="radio" name="rights" checked={rights === "permission"} onChange={() => setRights("permission")} /> ఈ ఆలయం కోసం వాడుకునే అనుమతి నాకు ఉంది</label>
          <label className={`${GO} block cursor-pointer text-center ${!rights || busy ? "opacity-50" : ""}`}>
            ఫోటో ఎంచుకోండి
            <input type="file" accept="image/*" className="hidden" disabled={!rights || busy} onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
          {msg && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-rose-800">{msg}</p>}
        </div>
      )}
    </div>
  );
}
