// Sanatani AI · SX batch 3 (7 Dec 2026): on the temple page, live updates (crowd/wait, stay, food, transport, notes)
// with source and age, "Tell others" for signed-in devotees, "Suggest a correction" into the help queue, and repeating
// programmes with their next date. Pujari tools: approve/hide visitor updates, add/remove repeating programmes.
// Rules and calls: src/lib/temple-updates.ts.
import { useEffect, useState } from "react";
import {
  REPORT_KINDS,
  WEEKDAYS_TE,
  addReport,
  agoText,
  correctionBody,
  kindOf,
  moderateReport,
  nextRepeat,
  repeatDo,
  repeatProblem,
  repeatText,
  reportQueue,
  templeReports,
  templeRepeats,
  updatesErr,
  waitFrom,
  waitText,
  type Report,
  type ReportKind,
  type Repeat,
} from "@/lib/temple-updates";
import { whenText } from "@/lib/temple";
import { Card, Empty, FIELD, GO, SOFT } from "./space-ui";
import type { Act } from "./space-views";

function ReportLine({ r }: { r: Report }) {
  const k = kindOf(r.kind);
  return (
    <div className="mt-2 border-t border-[var(--line)] pt-2 first:border-0 first:pt-0">
      <div className="text-sm opacity-75">
        {k.icon} {k.te} · {r.source === "official" ? "✅ ఆలయం నుండి" : "🙋 భక్తుల నుండి"} ·{" "}
        {agoText(r.at)}
      </div>
      {r.wait_minutes != null && <div className="font-semibold">⏳ {waitText(r.wait_minutes)}</div>}
      <p>{r.body}</p>
    </div>
  );
}

/** Updates, repeating programmes and corrections for one temple. */
export function TempleUpdates({
  temple,
  keyId,
  act,
}: {
  temple: string;
  keyId: string | null;
  act?: Act;
}) {
  const [list, setList] = useState<Report[] | null>(null);
  const [repeats, setRepeats] = useState<Repeat[] | null>(null);
  const [open, setOpen] = useState<"tell" | "fix" | null>(null);
  const [kind, setKind] = useState<ReportKind>("crowd");
  const [body, setBody] = useState("");
  const [wait, setWait] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const load = () => {
    templeReports(temple).then(setList, () => setList([]));
    void templeRepeats(temple).then(setRepeats);
  };
  useEffect(load, [temple]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = (m: string) => {
    setOpen(null);
    setBody("");
    setWait("");
    setMsg(m);
  };
  return (
    <>
      {repeats && repeats.length > 0 && (
        <Card>
          <div className="text-sm font-semibold uppercase tracking-wide opacity-70">
            🔁 క్రమం తప్పని కార్యక్రమాలు
          </div>
          {repeats.map((r) => {
            const n = nextRepeat(r);
            return (
              <div key={r.id} className="mt-2">
                <div className="font-semibold">{r.title}</div>
                <div className="text-sm">
                  {repeatText(r)}
                  {r.place ? ` · ${r.place}` : ""}
                </div>
                {n && <div className="text-sm opacity-75">తదుపరి: {whenText(n.toISOString())}</div>}
              </div>
            );
          })}
        </Card>
      )}
      <Card>
        <div className="text-sm font-semibold uppercase tracking-wide opacity-70">
          📣 ఇప్పటి సమాచారం
        </div>
        {list === null ? (
          <p className="mt-1 text-sm opacity-70">…</p>
        ) : list.length ? (
          list.map((r) => <ReportLine key={r.id} r={r} />)
        ) : (
          <p className="mt-1 text-sm opacity-70">ఇప్పుడు కొత్త సమాచారం లేదు</p>
        )}
        <p className="mt-2 text-xs opacity-70">
          భక్తుల సమాచారం ఆలయం ఆమోదించాకే కనిపిస్తుంది, 6 గంటలకే ఉంటుంది.
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            className={open === "tell" ? GO : SOFT}
            onClick={() => setOpen(open === "tell" ? null : "tell")}
          >
            🙋 సమాచారం చెప్పండి
          </button>
          <button
            className={open === "fix" ? GO : SOFT}
            onClick={() => setOpen(open === "fix" ? null : "fix")}
          >
            ✏️ తప్పు సరిచేయండి
          </button>
        </div>
        {open && !keyId && <p className="mt-2 text-sm">ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి.</p>}
        {open === "tell" && keyId && (
          <div className="mt-2 space-y-2">
            <div className="flex flex-wrap gap-1">
              {REPORT_KINDS.map((k) => (
                <button
                  key={k.id}
                  className={kind === k.id ? GO : SOFT}
                  onClick={() => setKind(k.id)}
                >
                  {k.icon} {k.te}
                </button>
              ))}
            </div>
            {kind === "crowd" && (
              <input
                className={FIELD}
                value={wait}
                onChange={(e) => setWait(e.target.value)}
                placeholder="వేచి ఉండే సమయం, ఉదా: 45 నిమిషాలు / 2 గంటలు"
              />
            )}
            <textarea
              className={FIELD}
              rows={2}
              maxLength={300}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="ఉదా: క్యూ ప్రధాన ద్వారం వరకు ఉంది"
            />
            <button
              className={`${GO} w-full`}
              disabled={body.trim().length < 3}
              onClick={async () => {
                try {
                  const r = await addReport(
                    keyId,
                    temple,
                    kind,
                    body.trim(),
                    kind === "crowd" ? waitFrom(wait) : null,
                  );
                  close(r.live ? "చూపిస్తున్నాం ✓" : "పంపబడింది 🙏 ఆలయం ఆమోదించాక కనిపిస్తుంది");
                  load();
                } catch (e) {
                  setMsg(updatesErr(e));
                }
              }}
            >
              పంపండి
            </button>
          </div>
        )}
        {open === "fix" && keyId && act && (
          <div className="mt-2 space-y-2">
            <p className="text-sm">
              సమయాలు, వివరాల్లో ఏది తప్పో, సరైనది ఏమిటో రాయండి. పూజారి గారికి చేరుతుంది.
            </p>
            <textarea
              className={FIELD}
              rows={3}
              maxLength={280}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="ఉదా: సాయంత్రం దర్శనం 5 కాదు, 6 గంటలకు"
            />
            <button
              className={`${GO} w-full`}
              disabled={!correctionBody(body)}
              onClick={async () => {
                const b = correctionBody(body);
                if (!b) return;
                const r = await act("help_add", { topic: "other", body: b });
                if (r) close("పంపబడింది 🙏 పూజారి గారు చూస్తారు");
              }}
            >
              పంపండి
            </button>
          </div>
        )}
        {msg && <p className="mt-2 font-semibold">{msg}</p>}
      </Card>
    </>
  );
}

/** Pujari: visitor updates waiting for approval. */
export function UpdatesQueueTool({
  keyId,
  temple,
}: {
  keyId: string | null;
  temple: string | null;
}) {
  const [list, setList] = useState<Report[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = () => {
    if (!keyId || !temple) return;
    reportQueue(keyId, temple).then(setList, (e) => {
      setList([]);
      setErr(updatesErr(e));
    });
  };
  useEffect(load, [keyId, temple]); // eslint-disable-line react-hooks/exhaustive-deps
  if (err) return <Empty t={err} />;
  if (!list) return <p className="py-4 text-center">…</p>;
  if (!list.length) return <Empty t="ఆమోదం కోసం ఎదురుచూస్తున్న సమాచారం లేదు" />;
  return (
    <div className="space-y-3">
      {list.map((r) => (
        <Card key={r.id}>
          <ReportLine r={r} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["approve", "hide"] as const).map((op) => (
              <button
                key={op}
                className={op === "approve" ? GO : SOFT}
                onClick={async () => {
                  try {
                    await moderateReport(keyId as string, r.id, op);
                    load();
                  } catch (e) {
                    setErr(updatesErr(e));
                  }
                }}
              >
                {op === "approve" ? "✓ చూపించు" : "దాచు"}
              </button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

/** Pujari: repeating programmes, entered once. */
export function RepeatsTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const [list, setList] = useState<Repeat[] | null>(null);
  const [f, setF] = useState({
    title: "",
    place: "",
    rule: "weekly",
    weekday: "",
    monthday: "",
    at_time: "",
    until_on: "",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const load = () => {
    if (temple) void templeRepeats(temple).then(setList);
  };
  useEffect(load, [temple]); // eslint-disable-line react-hooks/exhaustive-deps
  if (list === null) return <Empty t="ఈ సౌకర్యం ఇంకా ప్రారంభం కాలేదు" />;
  const problem = repeatProblem(f);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });
  return (
    <div className="space-y-3">
      <Card>
        <p className="mb-2 font-semibold">
          🔁 ప్రతి వారం / ప్రతి నెల జరిగే కార్యక్రమం · ఒక్కసారే చేర్చండి
        </p>
        <input
          className={`${FIELD} mb-2`}
          maxLength={80}
          value={f.title}
          onChange={set("title")}
          placeholder="ఉదా: హనుమాన్ చాలీసా పారాయణం"
        />
        <div className="mb-2 grid grid-cols-2 gap-2">
          <button
            className={f.rule === "weekly" ? GO : SOFT}
            onClick={() => setF({ ...f, rule: "weekly" })}
          >
            ప్రతి వారం
          </button>
          <button
            className={f.rule === "monthly" ? GO : SOFT}
            onClick={() => setF({ ...f, rule: "monthly" })}
          >
            ప్రతి నెల
          </button>
        </div>
        {f.rule === "weekly" ? (
          <select className={`${FIELD} mb-2`} value={f.weekday} onChange={set("weekday")}>
            <option value="">రోజు ఎంచుకోండి</option>
            {WEEKDAYS_TE.map((d, i) => (
              <option key={d} value={String(i)}>
                {d}
              </option>
            ))}
          </select>
        ) : (
          <input
            className={`${FIELD} mb-2`}
            inputMode="numeric"
            value={f.monthday}
            onChange={set("monthday")}
            placeholder="తేదీ (1–28)"
          />
        )}
        <label className="mb-2 block text-sm">
          సమయం
          <input className={FIELD} type="time" value={f.at_time} onChange={set("at_time")} />
        </label>
        <input
          className={`${FIELD} mb-2`}
          maxLength={80}
          value={f.place}
          onChange={set("place")}
          placeholder="స్థలం (ఐచ్ఛికం), ఉదా: మండపం"
        />
        <label className="mb-2 block text-sm">
          ఎప్పటి వరకు (ఐచ్ఛికం)
          <input className={FIELD} type="date" value={f.until_on} onChange={set("until_on")} />
        </label>
        {f.title && problem && <p className="mb-2 text-sm">{problem}</p>}
        <button
          className={`${GO} w-full`}
          disabled={!!problem}
          onClick={async () => {
            if (!keyId || !temple) return;
            try {
              await repeatDo(keyId, "add", temple, f);
              setF({ ...f, title: "", place: "", until_on: "" });
              setMsg("చేర్చాం ✓");
              load();
            } catch (e) {
              setMsg(updatesErr(e));
            }
          }}
        >
          చేర్చండి
        </button>
        {msg && <p className="mt-2 font-semibold">{msg}</p>}
      </Card>
      {list.map((r) => (
        <Card key={r.id}>
          <div className="font-semibold">{r.title}</div>
          <div className="text-sm">
            {repeatText(r)}
            {r.place ? ` · ${r.place}` : ""}
            {r.until_on ? ` · ${r.until_on} వరకు` : ""}
          </div>
          <button
            className={`${SOFT} mt-2`}
            onClick={async () => {
              if (!keyId || !temple) return;
              try {
                await repeatDo(keyId, "del", temple, { id: r.id });
                load();
              } catch (e) {
                setMsg(updatesErr(e));
              }
            }}
          >
            తొలగించండి
          </button>
        </Card>
      ))}
    </div>
  );
}
