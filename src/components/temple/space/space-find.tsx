// "భారతదేశంలో ఏ ఆలయమైనా" (owner, 16 Dec 2026): one search box (type or 🎤), answer in 5 parts each with 🔊,
// web sources, Google Maps route (compulsory for directions), a second AI as the alternative, and our own list first.
// 1 Jan 2027 (owner: "Yes, one search box"): our own temples show under the box while typing; the AI is for the others.
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { kbRead, type KbPlace } from "@/lib/temple-kb";
import {
  FIND_SECTIONS,
  directionsUrl,
  findErr,
  findQueryOk,
  placeMapUrl,
  type FindAnswer,
} from "@/lib/temple-find";
import { webSearchUrl } from "@/lib/temple-kb";
import type { View } from "@/lib/sanatana";
import { BankHits } from "./space-bank";
import { ListenButton, SearchBox } from "./space-tools";
import { GO, SOFT } from "./space-ui";

type State = { busy: boolean; error: string | null; answer: FindAnswer | null };

async function find(q: string, alt: boolean): Promise<FindAnswer> {
  const r = await fetch("/api/temple-find", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ q, alt }),
  });
  const j = (await r.json().catch(() => ({ ok: false, error: "provider_error" }))) as {
    ok: boolean;
    error?: string;
    answer?: FindAnswer;
  };
  if (!j.ok || !j.answer) throw new Error(j.error ?? "provider_error");
  return j.answer;
}

export function TempleFind({
  ask,
  go,
}: {
  ask: { q: string; n: number } | null;
  go: (v: View) => void;
}) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [st, setSt] = useState<State>({ busy: false, error: null, answer: null });
  const ours = useQuery({
    queryKey: ["kb-search", false, asked],
    enabled: asked.length >= 2,
    queryFn: () => kbRead<KbPlace[]>("search", { q: asked }),
  });
  const run = async (text: string, alt = false) => {
    const t = text.trim();
    if (!findQueryOk(t)) {
      setSt({ busy: false, error: findErr("bad_input"), answer: null });
      return;
    }
    setAsked(t);
    setSt({ busy: true, error: null, answer: alt ? st.answer : null });
    try {
      setSt({ busy: false, error: null, answer: await find(t, alt) });
    } catch (e) {
      setSt({ busy: false, error: findErr(e instanceof Error ? e.message : ""), answer: null });
    }
  };
  useEffect(() => {
    if (ask) {
      setQ(ask.q);
      void run(ask.q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask?.n]);

  const a = st.answer;
  return (
    <div className="space-y-3 border-t border-[var(--line)] pt-3">
      <h3 className="text-xl font-bold">🇮🇳 భారతదేశంలో ఏ ఆలయమైనా</h3>
      <p className="text-sm">చిరునామా · ఆలయ వివరాలు · చరిత్ర · వసతి · స్థానిక ప్రయాణం</p>
      <SearchBox value={q} onChange={setQ} placeholder="గుడి పేరు, ఊరు (ఉదా: కొండగట్టు)" />
      <BankHits q={q} go={go} />
      <button
        type="button"
        className={`${GO} w-full text-xl`}
        disabled={st.busy}
        onClick={() => void run(q)}
      >
        {st.busy ? "⏳ AI వెతుకుతోంది…" : "🔎 AI తో వెతకండి"}
      </button>
      {st.error && <p role="alert">{st.error}</p>}
      {asked && ours.data?.[0] && (
        <p className="text-sm">
          ✅ మా జాబితాలో కూడా ఉంది: <b>{ours.data[0]!.name_te}</b> — "క్షేత్ర సముదాయాలు" లో వెతకండి.
        </p>
      )}
      {a && (
        <div className="space-y-3">
          <h4 className="text-lg font-bold">{a.name}</h4>
          <div className="grid grid-cols-2 gap-2">
            <a className={GO} href={directionsUrl(a.mapQuery)} target="_blank" rel="noreferrer">
              🧭 Google Maps దారి
            </a>
            <a className={SOFT} href={placeMapUrl(a.mapQuery)} target="_blank" rel="noreferrer">
              🗺 మ్యాప్‌లో చూడండి
            </a>
          </div>
          {a.sections.map((s) => (
            <div key={s.key} className="rounded-xl border border-[var(--line)] p-3">
              <div className="flex items-center justify-between gap-2">
                <b>
                  {s.icon} {s.te}
                </b>
                <ListenButton text={`${s.te}. ${s.text}`} />
              </div>
              <p className="mt-1 whitespace-pre-line leading-relaxed">{s.text}</p>
            </div>
          ))}
          <ListenButton
            text={[a.name, ...a.sections.map((s) => `${s.te}. ${s.text}`)].join(". ")}
          />
          <p className="text-sm font-semibold">
            ⚠️ AI సమాధానం — వెళ్లే ముందు సరిచూసుకోండి. దారి కోసం ఎప్పుడూ Google Maps వాడండి.
          </p>
          {a.sources.length > 0 && (
            <div className="text-sm">
              <b>సమాచారం వచ్చిన చోట్లు:</b>
              <ul className="ml-4 list-disc">
                {a.sources.map((s) => (
                  <li key={s.url}>
                    <a className="underline" href={s.url} target="_blank" rel="noreferrer">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={SOFT}
              disabled={st.busy}
              onClick={() => void run(asked, true)}
            >
              🔁 రెండో AI తో అడగండి
            </button>
            <a className={SOFT} href={webSearchUrl(asked)} target="_blank" rel="noreferrer">
              🔎 Google లో చూడండి
            </a>
          </div>
          {a.model === "second" && <p className="text-sm">ఇది రెండో AI ఇచ్చిన సమాధానం.</p>}
        </div>
      )}
    </div>
  );
}
