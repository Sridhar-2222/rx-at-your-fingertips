// Sanatani AI · two open pages (owner, 8 Dec 2026: "one open page where pilgrimages will have help, and another for
// astronomy, astrology"). Anyone can open them without signing in. Only sending a pilgrimage request needs the
// WhatsApp sign-in (same device key as /temple/space); it goes to the temple's Pujari or, with no temple, to the
// central help queue (temple_central_help). The sky numbers are worked out on the phone (lib/sky.ts); consultants come
// from the public consultation list (sc_browse). No payments and no phone numbers (rule 00 text test: pujari-circle.test.ts).
import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { botLink, browse, readKey } from "@/lib/temple";
import { spaceDo, spaceErr, SPACE_KEYWORD } from "@/lib/temple-space";
import { PALETTES, type Palette } from "@/lib/sanatana";
import { TOWNS, dayLength, istClock, istDate, moonNow, nearestTown, sunTimes, type Town } from "@/lib/sky";
import { categoryOf } from "@/lib/consultations";
import { scBrowse } from "@/lib/consultations-data";
import { Card, Empty, GO, Row, SOFT, vars } from "../space/space-ui";
import { KshetraList, NearbyTemples, PilgrimageView } from "../space/space-views";
import { SignInBox } from "../space/space-app-tools";

function OpenShell({ title, sub, pal, children }: { title: string; sub: string; pal: Palette; children: ReactNode }) {
  return (
    <div lang="te" style={vars(pal)} className="min-h-screen bg-[var(--bg)] pb-10 text-[var(--text)]">
      <div className="mx-auto max-w-xl">
        <header className="bg-[var(--band)] px-4 pb-4 pt-3 text-[var(--band-text)] shadow">
          <div className="flex gap-2">
            <button className="min-h-11 rounded-full border border-current/30 px-4 text-sm font-semibold" onClick={() => window.history.back()}>
              ← వెనుకకు
            </button>
            <a className="inline-flex min-h-11 items-center rounded-full border border-current/30 px-4 text-sm font-semibold" href="/temple/space">
              🏠 Temple Circles
            </a>
            <a
              className="ml-auto inline-flex min-h-11 items-center rounded-full border border-current/30 px-4 text-sm font-semibold"
              href={botLink(SPACE_KEYWORD)}
              target="_blank"
              rel="noreferrer"
            >
              💬 WhatsApp
            </a>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold">{title}</h1>
          <p className="mt-1 text-sm opacity-90">{sub}</p>
        </header>
        <main className="space-y-4 px-4 py-4">{children}</main>
      </div>
    </div>
  );
}

// ---------- 🚩 Pilgrimage help (/temple/yatra) ----------
export function YatraPage() {
  const [key, setKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => setKey(readKey()), []);
  const temples = useQuery({ queryKey: ["sp-temples"], queryFn: browse });
  const places = temples.data?.temples ?? [];
  const act = async (op: string, args: Record<string, unknown> = {}) => {
    if (!key) {
      setMsg("పంపడానికి ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి — కింద ఉన్న పెట్టె చూడండి.");
      return null;
    }
    try {
      setMsg(null);
      return (await spaceDo(key, op, null, args)) ?? true;
    } catch (e) {
      setMsg(spaceErr(e));
      return null;
    }
  };
  return (
    <OpenShell title="🚩 తీర్థయాత్రల సహాయం" sub="అందరికీ తెరిచిన పేజీ · మీ యాత్ర ప్రణాళిక, దగ్గరి గుడులు, సహాయం" pal={PALETTES.programs}>
      <Card>
        <p className="font-semibold">ఇక్కడ మీరు చేయగలిగేవి</p>
        <ul className="mt-1 list-inside list-disc text-sm">
          <li>వెళ్ళే గుడులను వరుసగా ప్రణాళిక వేసుకోండి — WhatsApp లో కుటుంబానికి పంపండి, Maps లో దారి.</li>
          <li>మీ దగ్గరలోని గుడులు చూడండి.</li>
          <li>సహాయం అడగండి — పూజారి గారు లేదా Temple Circles సహాయ బృందం సంప్రదిస్తారు.</li>
        </ul>
        <p className="mt-2 text-xs opacity-75">దర్శనం టికెట్లు, గదులు ఆలయ అధికారిక వెబ్‌సైట్‌లోనే బుక్ చేసుకోండి. ఇక్కడ డబ్బు తీసుకోము.</p>
      </Card>
      {msg && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-rose-900">{msg}</p>}
      <Card>
        <p className="mb-2 font-semibold">🆘 దారిలో సహాయం</p>
        <div className="mb-2 grid grid-cols-2 gap-2">
          <a href="tel:108" className={`${GO} bg-red-700 text-center text-white`}>📞 108</a>
          <a href="tel:102" className={`${GO} bg-red-700 text-center text-white`}>📞 102</a>
        </div>
        <div className="space-y-2">
          <Row icon="👣" label="యాత్రా బృందాలు" sub="తోటి యాత్రికులతో కలవండి" href="/temple/space?v=ygroups" />
        </div>
      </Card>
      <PilgrimageView act={act} temples={places} />
      {!key && <SignInBox onKey={(k) => { setKey(k); setMsg(null); }} />}
      <NearbyTemples temples={places} />
      <Card>
        <p className="mb-2 font-semibold">🛕 ప్రసిద్ధ క్షేత్రాలు</p>
        <KshetraList keyId={key} />
      </Card>
    </OpenShell>
  );
}

// ---------- 🔭 Astronomy · Astrology (/temple/jyotisha) ----------
const SKY_CATEGORIES = ["jyotisha", "khagola", "muhurta", "panchanga"] as const;

function SkyToday() {
  const [town, setTown] = useState<Town>(TOWNS[0]!);
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  if (!now) return <Card><p>లెక్కిస్తున్నాం…</p></Card>;
  const lat = here?.lat ?? town.lat;
  const lng = here?.lng ?? town.lng;
  const sun = sunTimes(now, lat, lng);
  const moon = moonNow(now);
  const useHere = () => {
    if (!("geolocation" in navigator)) return setLocMsg("ఈ ఫోన్‌లో లొకేషన్ లేదు");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setHere({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocMsg(`మీ స్థానం (${nearestTown(p.coords.latitude, p.coords.longitude).te} దగ్గర) — ఎక్కడా దాచము`);
      },
      () => setLocMsg("లొకేషన్ అనుమతి ఇవ్వలేదు"),
      { timeout: 10000 },
    );
  };
  return (
    <Card>
      <p className="font-display text-xl font-bold">☀️ ఈ రోజు ఆకాశం</p>
      <p className="text-sm opacity-80">{istDate(now)}</p>
      <div className="mt-2 flex gap-2">
        <select
          aria-label="ఊరు"
          className="min-h-11 flex-1 rounded-xl border border-[var(--line)] bg-white px-3"
          value={here ? "" : town.id}
          onChange={(e) => {
            setHere(null);
            setLocMsg(null);
            setTown(TOWNS.find((t) => t.id === e.target.value) ?? TOWNS[0]!);
          }}
        >
          {here && <option value="">📍 నా స్థానం</option>}
          {TOWNS.map((t) => (
            <option key={t.id} value={t.id}>{t.te}</option>
          ))}
        </select>
        <button className={SOFT} onClick={useHere}>📍 నా దగ్గర</button>
      </div>
      {locMsg && <p className="mt-1 text-xs opacity-75">{locMsg}</p>}
      <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-white/70 p-2"><dt className="text-xs opacity-75">🌅 సూర్యోదయం</dt><dd className="text-lg font-bold">{sun ? istClock(sun.rise) : "—"}</dd></div>
        <div className="rounded-xl bg-white/70 p-2"><dt className="text-xs opacity-75">🌇 సూర్యాస్తమయం</dt><dd className="text-lg font-bold">{sun ? istClock(sun.set) : "—"}</dd></div>
        <div className="col-span-2 rounded-xl bg-white/70 p-2 text-sm">పగటి సమయం: {sun ? dayLength(sun.rise, sun.set) : "—"}</div>
        <div className="rounded-xl bg-white/70 p-2"><dt className="text-xs opacity-75">🌔 చంద్రుడు</dt><dd className="font-bold">{moon.waxing ? "శుక్ల పక్షం" : "కృష్ణ పక్షం"} · {moon.lit}% వెలుగు</dd></div>
        <div className="rounded-xl bg-white/70 p-2 text-sm">
          <div>🌕 పౌర్ణమి: {istDate(moon.fullAt)}</div>
          <div>🌑 అమావాస్య: {istDate(moon.newAt)}</div>
        </div>
      </dl>
      <p className="mt-3 text-xs opacity-75">
        ఇది ఖగోళ లెక్క, సుమారు (కొన్ని నిమిషాల తేడా ఉండవచ్చు). తిథి, నక్షత్రం, యోగం, కరణం{" "}
        <a className="underline" href="/temple/space?v=panchangam">పంచాంగం పేజీలో</a> ఉన్నాయి (లెక్క మాత్రమే; పండితులు ఇంకా సరిచూడలేదు).
        రాహుకాలం వంటివి పండితులు సరిచూసిన తర్వాతే చూపిస్తాం.
      </p>
    </Card>
  );
}

function SkyConsultants() {
  const [cat, setCat] = useState<(typeof SKY_CATEGORIES)[number]>("jyotisha");
  const q = useQuery({ queryKey: ["sc-sky", cat], queryFn: () => scBrowse(cat, null), retry: false });
  return (
    <Card>
      <p className="font-display text-xl font-bold">🪐 సలహాదారులు</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {SKY_CATEGORIES.map((id) => {
          const c = categoryOf(id)!;
          return (
            <button key={id} className={cat === id ? GO : SOFT} onClick={() => setCat(id)}>
              {c.icon} {c.te}
            </button>
          );
        })}
      </div>
      <div className="mt-3 space-y-2">
        {q.isLoading ? (
          <p>తెరుస్తున్నాం…</p>
        ) : q.error ? (
          <p>ఇప్పుడు జాబితా తెరుచుకోలేదు — కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.</p>
        ) : (q.data ?? []).length === 0 ? (
          <Empty t="ఈ విభాగంలో ఇంకా సలహాదారులు నమోదు కాలేదు" />
        ) : (
          (q.data ?? []).map((c) => (
            <a key={c.word} href={`/temple/c/${c.word}`} className="block rounded-xl border border-[var(--line)] bg-white px-3 py-2">
              <span className="block font-semibold">{c.name}{c.live_now ? " · 🔴 ప్రత్యక్షం" : ""}</span>
              <span className="block text-sm opacity-80">
                {[c.title, c.town, c.categories.map((x) => categoryOf(x)?.te).filter(Boolean).join(" · ")].filter(Boolean).join(" · ")}
              </span>
            </a>
          ))
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a className={GO} href="/temple/consult">అన్ని సంప్రదింపులు</a>
        <a className={SOFT} href="/temple/consult?t=desk">నేను సలహాదారుని</a>
      </div>
    </Card>
  );
}

export function JyotishaPage() {
  return (
    <OpenShell title="🔭 ఖగోళం · జ్యోతిష్యం" sub="అందరికీ తెరిచిన పేజీ · ఈ రోజు ఆకాశం, జ్యోతిష్య · ముహూర్త సలహాదారులు" pal={PALETTES.darshan}>
      <SkyToday />
      <SkyConsultants />
      <p className="px-1 text-xs opacity-75">
        జ్యోతిష్యం విశ్వాసానికి సంబంధించిన విషయం. ఆరోగ్యం, డబ్బు, చట్టపరమైన నిర్ణయాలకు ఆ రంగ నిపుణులను సంప్రదించండి. సలహాదారుల రుసుము వారికే నేరుగా చెల్లిస్తారు.
      </p>
    </OpenShell>
  );
}

export const SKY_CATEGORY_IDS: readonly string[] = SKY_CATEGORIES;
