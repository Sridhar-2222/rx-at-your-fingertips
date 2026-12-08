// Sanatani AI · SX batch 4 (7 Dec 2026): the Pujari-decorated top of a temple's page (greeting, colour, chosen boxes),
// the sponsorship box with compact cards and an "approach the temple" form, and the Pujari tools to decorate, review
// requests (commercial items need temple management's OK) and give people a single activity until a date.
// Rules and calls: src/lib/temple-home.ts. The devotees' space is not here on purpose: it always stays reachable.
import { useEffect, useState } from "react";
import {
  BOXES,
  FROM_KINDS,
  REVENUE_NOTE,
  SPONSOR_KINDS,
  TONES,
  askProblem,
  boxInfo,
  datesProblem,
  editableBoxes,
  homeDo,
  homeErr,
  homePublic,
  indiaToday,
  isCommercial,
  moveBox,
  type Box,
  type Delegate,
  type FromKind,
  type Home,
  type Rights,
  type SponsorCard,
  type SponsorKind,
  type SponsorRow,
  type Tone,
} from "@/lib/temple-home";
import type { View } from "@/lib/sanatana";
import { Card, Empty, FIELD, GO, SOFT } from "./space-ui";

function SponsorCards({ cards }: { cards: SponsorCard[] }) {
  return (
    <div className="mt-2 grid gap-2">
      {cards.map((c) => (
        <div key={c.id} className="rounded-xl border border-[var(--line)] px-3 py-2">
          <div className="text-xs opacity-70">
            {SPONSOR_KINDS[c.kind]} · {c.name}
          </div>
          <div className="font-semibold">{c.title}</div>
          {c.body && <div className="text-sm">{c.body}</div>}
        </div>
      ))}
    </div>
  );
}

function AskForm({
  keyId,
  temple,
  done,
}: {
  keyId: string;
  temple: string;
  done: (m: string) => void;
}) {
  const [f, setF] = useState({
    from_kind: "devotee" as FromKind,
    kind: "sponsorship" as SponsorKind,
    name: "",
    title: "",
    body: "",
  });
  const [err, setErr] = useState<string | null>(null);
  const problem = askProblem(f);
  return (
    <div className="mt-2 space-y-2">
      <p className="text-sm">మీరు ఎవరు?</p>
      <div className="flex flex-wrap gap-1">
        {(Object.keys(FROM_KINDS) as FromKind[]).map((k) => (
          <button
            key={k}
            className={f.from_kind === k ? GO : SOFT}
            onClick={() => setF({ ...f, from_kind: k })}
          >
            {FROM_KINDS[k]}
          </button>
        ))}
      </div>
      <p className="text-sm">ఏమి కోరుతున్నారు?</p>
      <div className="flex flex-wrap gap-1">
        {(Object.keys(SPONSOR_KINDS) as SponsorKind[]).map((k) => (
          <button
            key={k}
            className={f.kind === k ? GO : SOFT}
            onClick={() => setF({ ...f, kind: k })}
          >
            {SPONSOR_KINDS[k]}
          </button>
        ))}
      </div>
      <input
        className={FIELD}
        maxLength={60}
        value={f.name}
        onChange={(e) => setF({ ...f, name: e.target.value })}
        placeholder="మీ పేరు / సంస్థ పేరు (కార్డుపై కనిపిస్తుంది)"
      />
      <input
        className={FIELD}
        maxLength={60}
        value={f.title}
        onChange={(e) => setF({ ...f, title: e.target.value })}
        placeholder="శీర్షిక, ఉదా: కార్తీక దీపాల సేవ"
      />
      <textarea
        className={FIELD}
        rows={2}
        maxLength={200}
        value={f.body}
        onChange={(e) => setF({ ...f, body: e.target.value })}
        placeholder="వివరాలు (ఐచ్ఛికం)"
      />
      {isCommercial(f) && (
        <p className="text-xs opacity-80">వ్యాపార ప్రకటనలకు ఆలయ నిర్వహణ అనుమతి కూడా కావాలి.</p>
      )}
      {(f.name || f.title) && problem && <p className="text-sm">{problem}</p>}
      <button
        className={`${GO} w-full`}
        disabled={!!problem}
        onClick={async () => {
          try {
            await homeDo(keyId, "sponsor_ask", temple, f);
            done("పంపబడింది 🙏 పూజారి గారు నిర్ణయిస్తారు");
          } catch (e) {
            setErr(homeErr(e));
          }
        }}
      >
        ఆలయానికి పంపండి
      </button>
      {err && <p className="text-sm font-semibold">{err}</p>}
    </div>
  );
}

/** Top of a temple's page: greeting, the Pujari's boxes, and the sponsorship box. Renders nothing until set up. */
export function TempleHomeTop({
  temple,
  keyId,
  go,
}: {
  temple: string;
  keyId: string | null;
  go: (v: View) => void;
}) {
  const [data, setData] = useState<{ home: Home | null; sponsors: SponsorCard[] } | null>(null);
  const [asking, setAsking] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    void homePublic(temple).then(setData);
  }, [temple]);
  if (!data) return null;
  const home = data.home;
  const tone = TONES[home?.tone ?? "maroon"].color;
  const shown = (home?.boxes ?? []).filter((b) => b.on);
  const sponsorBox = shown.some((b) => b.id === "sponsors") || data.sponsors.length > 0;
  return (
    <>
      {home && (home.greeting || shown.some((b) => b.id !== "sponsors")) && (
        <Card className="border-2">
          <div style={{ borderColor: tone }} className="-m-1 rounded-xl border-l-8 pl-3">
            {home.greeting && (
              <p className="font-display text-xl font-bold" style={{ color: tone }}>
                {home.greeting}
              </p>
            )}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {shown
                .filter((b) => b.id !== "sponsors")
                .map((b) => {
                  const info = boxInfo(b.id);
                  return (
                    <button key={b.id} className={SOFT} onClick={() => info.view && go(info.view)}>
                      {info.icon} {b.title || info.te}
                    </button>
                  );
                })}
            </div>
          </div>
        </Card>
      )}
      {sponsorBox && (
        <Card>
          <div className="text-sm font-semibold uppercase tracking-wide opacity-70">
            🤝 {shown.find((b) => b.id === "sponsors")?.title || boxInfo("sponsors").te}
          </div>
          {data.sponsors.length ? (
            <SponsorCards cards={data.sponsors} />
          ) : (
            <p className="mt-1 text-sm opacity-70">ఇప్పుడు ఏవీ లేవు</p>
          )}
          <p className="mt-2 text-xs opacity-70">{REVENUE_NOTE}</p>
          <button className={`${SOFT} mt-2 w-full`} onClick={() => setAsking(!asking)}>
            ✉️ ప్రకటన / స్పాన్సర్‌షిప్ / కార్యక్రమం కోసం ఆలయాన్ని సంప్రదించండి
          </button>
          {asking && !keyId && (
            <p className="mt-2 text-sm">ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి.</p>
          )}
          {asking && keyId && (
            <AskForm
              keyId={keyId}
              temple={temple}
              done={(m) => {
                setAsking(false);
                setMsg(m);
              }}
            />
          )}
          {msg && <p className="mt-2 font-semibold">{msg}</p>}
        </Card>
      )}
    </>
  );
}

function useRights(keyId: string | null, temple: string | null) {
  const [r, setR] = useState<Rights | null | "off">(null);
  useEffect(() => {
    if (!keyId || !temple) return;
    homeDo<Rights>(keyId, "rights", temple).then(setR, () => setR("off"));
  }, [keyId, temple]);
  return r;
}

/** Pujari / decorate-delegate: choose, order and rename the boxes, the colour and a greeting. */
export function HomeDecorTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const [boxes, setBoxes] = useState<Box[] | null>(null);
  const [tone, setTone] = useState<Tone>("maroon");
  const [greeting, setGreeting] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!temple) return;
    void homePublic(temple).then((d) => {
      if (!d) return setMsg("ఈ సౌకర్యం ఇంకా ప్రారంభం కాలేదు");
      setBoxes(editableBoxes(d.home));
      setTone(d.home?.tone ?? "maroon");
      setGreeting(d.home?.greeting ?? "");
    });
  }, [temple]);
  if (!boxes) return <Empty t={msg ?? "…"} />;
  return (
    <div className="space-y-3">
      <Card>
        <p className="mb-2 font-semibold">🎨 ఆలయ ముఖపేజీ అలంకరణ</p>
        <input
          className={`${FIELD} mb-2`}
          maxLength={120}
          value={greeting}
          onChange={(e) => setGreeting(e.target.value)}
          placeholder="స్వాగత వాక్యం, ఉదా: శ్రీ రామ జయ రామ"
        />
        <div className="mb-2 flex flex-wrap gap-1">
          {(Object.keys(TONES) as Tone[]).map((t) => (
            <button
              key={t}
              className={tone === t ? GO : SOFT}
              style={{ borderLeft: `10px solid ${TONES[t].color}` }}
              onClick={() => setTone(t)}
            >
              {TONES[t].te}
            </button>
          ))}
        </div>
        <p className="mb-1 text-sm">పెట్టెలు: చూపించాలా, వరుస, పేరు</p>
        {boxes.map((b, i) => (
          <div key={b.id} className="mb-1 flex items-center gap-1">
            <input
              type="checkbox"
              checked={b.on}
              aria-label={boxInfo(b.id).te}
              onChange={(e) =>
                setBoxes(boxes.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))
              }
            />
            <input
              className={`${FIELD} flex-1`}
              maxLength={30}
              value={b.title ?? ""}
              placeholder={`${boxInfo(b.id).icon} ${boxInfo(b.id).te}`}
              onChange={(e) =>
                setBoxes(boxes.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))
              }
            />
            <button
              className={SOFT}
              aria-label="పైకి"
              onClick={() => setBoxes(moveBox(boxes, i, -1))}
            >
              ↑
            </button>
            <button
              className={SOFT}
              aria-label="కిందికి"
              onClick={() => setBoxes(moveBox(boxes, i, 1))}
            >
              ↓
            </button>
          </div>
        ))}
        <p className="mt-1 text-xs opacity-70">
          భక్తుల వేదిక ఎప్పుడూ అందరికీ అందుబాటులో ఉంటుంది; దాన్ని దాచలేరు.
        </p>
        <button
          className={`${GO} mt-2 w-full`}
          onClick={async () => {
            if (!keyId || !temple) return;
            try {
              await homeDo(keyId, "set_home", temple, { boxes, tone, greeting });
              setMsg("భద్రపరిచాం ✓");
            } catch (e) {
              setMsg(homeErr(e));
            }
          }}
        >
          భద్రపరచండి
        </button>
        {msg && <p className="mt-2 font-semibold">{msg}</p>}
      </Card>
    </div>
  );
}

/** Pujari / sponsors-delegate: requests and cards. Commercial items need management's OK first. */
export function SponsorsTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const rights = useRights(keyId, temple);
  const [list, setList] = useState<SponsorRow[] | null>(null);
  const [dates, setDates] = useState<Record<string, { s: string; e: string }>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const today = indiaToday();
  const load = () => {
    if (!keyId || !temple) return;
    homeDo<SponsorRow[]>(keyId, "sponsor_list", temple).then(setList, (e) => {
      setList([]);
      setMsg(homeErr(e));
    });
  };
  useEffect(load, [keyId, temple]); // eslint-disable-line react-hooks/exhaustive-deps
  const op = async (o: string, args: Record<string, unknown>) => {
    if (!keyId || !temple) return;
    try {
      await homeDo(keyId, o, temple, args);
      setMsg(null);
      load();
    } catch (e) {
      setMsg(homeErr(e));
    }
  };
  if (rights === "off") return <Empty t="ఈ సౌకర్యం ఇంకా ప్రారంభం కాలేదు" />;
  if (!list) return <p className="py-4 text-center">…</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm opacity-80">
        {REVENUE_NOTE} వ్యాపార ప్రకటనలు ఆలయ నిర్వహణ (ముఖ్య పూజారి లేదా కమిటీ) అనుమతి తర్వాతే
        చూపించవచ్చు.
      </p>
      {msg && <p className="font-semibold">{msg}</p>}
      {!list.length && <Empty t="ఇంకా అభ్యర్థనలు లేవు" />}
      {list.map((s) => {
        const d = dates[s.id] ?? { s: today, e: "" };
        const problem = datesProblem(d.s, d.e, today);
        const blocked = s.commercial && !s.commercial_ok;
        return (
          <Card key={s.id}>
            <div className="text-xs opacity-70">
              {SPONSOR_KINDS[s.kind]} · {FROM_KINDS[s.from_kind]} ·{" "}
              {s.status === "requested"
                ? "కొత్తది"
                : s.status === "approved"
                  ? `చూపిస్తున్నాం ${s.starts_on} – ${s.ends_on}`
                  : s.status === "rejected"
                    ? "వద్దన్నారు"
                    : "ముగిసింది"}
            </div>
            <div className="font-semibold">
              {s.title} · {s.name}
            </div>
            {s.body && <p className="text-sm">{s.body}</p>}
            {s.commercial && (
              <p className="text-sm">
                {s.commercial_ok ? "✅ ఆలయ నిర్వహణ అనుమతి ఉంది" : "⏳ ఆలయ నిర్వహణ అనుమతి కావాలి"}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                className={SOFT}
                href={`https://wa.me/${s.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                💬 WhatsApp
              </a>
              {blocked && rights && rights.commercial && (
                <button className={GO} onClick={() => void op("commercial_ok", { id: s.id })}>
                  ✅ నిర్వహణ అనుమతి ఇవ్వండి
                </button>
              )}
              {s.status === "approved" && (
                <button className={SOFT} onClick={() => void op("sponsor_end", { id: s.id })}>
                  ఇప్పుడే ఆపండి
                </button>
              )}
              {s.status === "requested" && (
                <button className={SOFT} onClick={() => void op("sponsor_reject", { id: s.id })}>
                  వద్దు
                </button>
              )}
            </div>
            {s.status === "requested" && !blocked && (
              <div className="mt-2 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-sm">
                    మొదలు
                    <input
                      className={FIELD}
                      type="date"
                      value={d.s}
                      onChange={(e) => setDates({ ...dates, [s.id]: { ...d, s: e.target.value } })}
                    />
                  </label>
                  <label className="text-sm">
                    ముగింపు (≤90 రోజులు)
                    <input
                      className={FIELD}
                      type="date"
                      value={d.e}
                      onChange={(e) => setDates({ ...dates, [s.id]: { ...d, e: e.target.value } })}
                    />
                  </label>
                </div>
                {d.e && problem && <p className="text-sm">{problem}</p>}
                <button
                  className={`${GO} w-full`}
                  disabled={!!problem}
                  onClick={() =>
                    void op("sponsor_approve", { id: s.id, starts_on: d.s, ends_on: d.e })
                  }
                >
                  ✓ ఈ తేదీల్లో చూపించండి
                </button>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

/** Pujari only: give one activity (decorate / sponsors) to a person until a date. */
export function DelegatesTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const [list, setList] = useState<Delegate[] | null>(null);
  const [f, setF] = useState({ phone: "", activity: "decorate", until_on: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (op: string, args: Record<string, unknown> = {}) => {
    if (!keyId || !temple) return;
    try {
      setList(await homeDo<Delegate[]>(keyId, op, temple, args));
      if (op !== "delegates") setMsg("✓");
    } catch (e) {
      if (op === "delegates") setList([]);
      setMsg(homeErr(e));
    }
  };
  useEffect(() => {
    void run("delegates"); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyId, temple]);
  if (!list) return <p className="py-4 text-center">…</p>;
  return (
    <div className="space-y-3">
      <Card>
        <p className="mb-2 font-semibold">👥 ఒక పని, ఒక తేదీ వరకు అప్పగించండి</p>
        <input
          className={`${FIELD} mb-2`}
          inputMode="tel"
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value })}
          placeholder="వారి WhatsApp నంబర్ (Temple Circles లో నమోదైనది)"
        />
        <div className="mb-2 grid grid-cols-2 gap-2">
          <button
            className={f.activity === "decorate" ? GO : SOFT}
            onClick={() => setF({ ...f, activity: "decorate" })}
          >
            🎨 అలంకరణ
          </button>
          <button
            className={f.activity === "sponsors" ? GO : SOFT}
            onClick={() => setF({ ...f, activity: "sponsors" })}
          >
            🤝 దాతలు · ప్రకటనలు
          </button>
        </div>
        <label className="mb-2 block text-sm">
          ఎప్పటి వరకు (గరిష్ఠం 180 రోజులు)
          <input
            className={FIELD}
            type="date"
            value={f.until_on}
            onChange={(e) => setF({ ...f, until_on: e.target.value })}
          />
        </label>
        <p className="mb-2 text-xs opacity-70">
          అప్పగించిన వారు వ్యాపార ప్రకటనలకు నిర్వహణ అనుమతి ఇవ్వలేరు, ఇంకొకరికి అప్పగించలేరు.
        </p>
        <button
          className={`${GO} w-full`}
          disabled={f.phone.replace(/\D/g, "").length < 10 || !f.until_on}
          onClick={() => void run("delegate", f)}
        >
          అప్పగించండి
        </button>
        {msg && <p className="mt-2 font-semibold">{msg}</p>}
      </Card>
      {list.map((d) => (
        <Card key={`${d.phone}-${d.activity}`}>
          <div className="font-semibold">{d.name ?? "—"}</div>
          <div className="text-sm">
            {d.activity === "decorate" ? "🎨 అలంకరణ" : "🤝 దాతలు · ప్రకటనలు"} · {d.until_on} వరకు
          </div>
          <button
            className={`${SOFT} mt-2`}
            onClick={() => void run("undelegate", { phone: d.phone, activity: d.activity })}
          >
            తీసివేయండి
          </button>
        </Card>
      ))}
    </div>
  );
}

/** For someone who is not a Pujari but was given an activity until a date: only those tools. */
export function DelegateDesk({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const rights = useRights(keyId, temple);
  const [tool, setTool] = useState<"decorate" | "sponsors" | null>(null);
  if (!rights || rights === "off" || (!rights.decorate && !rights.sponsors)) return null;
  if (tool)
    return (
      <div className="space-y-3">
        <button className={SOFT} onClick={() => setTool(null)}>
          ← నాకు అప్పగించిన పనులు
        </button>
        {tool === "decorate" ? (
          <HomeDecorTool keyId={keyId} temple={temple} />
        ) : (
          <SponsorsTool keyId={keyId} temple={temple} />
        )}
      </div>
    );
  return (
    <Card>
      <p className="mb-2 font-semibold">నాకు అప్పగించిన పనులు</p>
      <div className="grid gap-2">
        {rights.decorate && (
          <button className={GO} onClick={() => setTool("decorate")}>
            🎨 ఆలయ ముఖపేజీ అలంకరణ
          </button>
        )}
        {rights.sponsors && (
          <button className={GO} onClick={() => setTool("sponsors")}>
            🤝 దాతలు · ప్రకటనలు
          </button>
        )}
      </div>
    </Card>
  );
}
