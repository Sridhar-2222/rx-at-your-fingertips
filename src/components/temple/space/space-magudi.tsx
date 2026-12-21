// మా గుడి – మా దైవం – మా అనుభవాలు (CLAUDE, 12 Dec 2026). A devotee writes about their temple, their deity and what they
// lived there; everyone reads the feed (names only, never phone numbers). Self-owned: the author deletes their own post;
// 3 reports from different devotees hide a post; a central editor may hide or show again. Rules: lib/temple-kb.ts;
// the database (temple_exp_do / temple_exp_feed) checks everything again.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  EXP_KINDS,
  MA_GUDI_NAME,
  expArgs,
  expDo,
  expFeed,
  expProblem,
  expShareText,
  expSpeech,
  kbErr,
  kindOf,
  type Experience,
  type ExperienceForm,
} from "@/lib/temple-kb";
import { Card, Empty, FIELD, GO, SOFT } from "./space-ui";
import { BigButton, ListenButton, SearchBox, ShareButton, useBigText } from "./space-tools";

const blank: ExperienceForm = {
  temple_name: "",
  deity: "",
  kind: "visit",
  body: "",
  visited_on: "",
  temple_id: null,
};
const dateTe = (s: string) =>
  new Date(s).toLocaleDateString("te-IN", { day: "numeric", month: "short", year: "numeric" });

export function MaGudiView({
  keyId,
  temples,
}: {
  keyId: string | null;
  temples: { id: string; name: string }[];
}) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"all" | "write" | "mine">("all");
  const [q, setQ] = useState("");
  const [f, setF] = useState<ExperienceForm>(blank);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const big = useBigText();
  const feed = useQuery({
    queryKey: ["magudi-feed", q],
    queryFn: () => expFeed(q.trim().length >= 2 ? { q } : {}),
  });
  const mine = useQuery({
    queryKey: ["magudi-mine", keyId],
    enabled: !!keyId && tab === "mine",
    queryFn: () => expDo<Experience[]>(keyId!, "mine"),
  });
  const refresh = () =>
    qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith("magudi-") });

  const act = async (op: string, args: Record<string, unknown>, ok: string) => {
    if (!keyId) {
      setMsg(kbErr("not_signed_in"));
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await expDo(keyId, op, args);
      setMsg(ok);
      await refresh();
      return true;
    } catch (e) {
      setMsg(kbErr(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    const p = expProblem(f);
    if (p) {
      setMsg(p);
      return;
    }
    if (await act("add", expArgs(f), "మీ అనుభవం అందరికీ కనిపిస్తోంది 🙏")) {
      setF(blank);
      setTab("all");
    }
  };

  return (
    <div className="space-y-4" style={big.style}>
      <div className="flex justify-end">
        <BigButton big={big.big} onClick={big.toggle} />
      </div>
      <Card>
        <h2 className="text-xl font-bold">{MA_GUDI_NAME}</h2>
        <p className="mt-1">
          మీ గుడి, మీ దైవం, అక్కడ మీకు కలిగిన అనుభవం — భక్తులందరితో పంచుకోండి. పేర్లు మాత్రమే, ఫోన్
          నంబర్లు కాదు.
        </p>
      </Card>
      <div className="grid grid-cols-3 gap-2" role="tablist">
        {(
          [
            ["all", "అందరివి"],
            ["write", "✍️ రాయండి"],
            ["mine", "నావి"],
          ] as const
        ).map(([id, te]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? GO : SOFT}
            onClick={() => {
              setTab(id);
              setMsg(null);
            }}
          >
            {te}
          </button>
        ))}
      </div>
      {msg && (
        <p role="status" className="rounded-xl bg-[var(--card)] p-3 font-semibold">
          {msg}
        </p>
      )}

      {tab === "write" &&
        (!keyId ? (
          <Empty t="రాయడానికి WhatsApp నుండి Temple తెరవండి (సైన్ ఇన్)." />
        ) : (
          <Card className="space-y-3">
            <label className="block">
              మా గుడి
              {temples.length > 0 && (
                <select
                  className={`${FIELD} mt-1`}
                  value={f.temple_id ?? ""}
                  onChange={(e) => {
                    const t = temples.find((x) => x.id === e.target.value);
                    setF({ ...f, temple_id: t?.id ?? null, temple_name: t?.name ?? f.temple_name });
                  }}
                >
                  <option value="">జాబితాలో లేదు — కింద పేరు రాస్తాను</option>
                  {temples.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                className={`${FIELD} mt-1`}
                value={f.temple_name}
                maxLength={80}
                onChange={(e) => setF({ ...f, temple_name: e.target.value })}
                placeholder="గుడి పేరు, ఊరు"
              />
            </label>
            <label className="block">
              మా దైవం (ఐచ్ఛికం)
              <input
                className={`${FIELD} mt-1`}
                value={f.deity}
                maxLength={60}
                onChange={(e) => setF({ ...f, deity: e.target.value })}
                placeholder="ఉదా: ఆంజనేయ స్వామి"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {EXP_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  className={f.kind === k.id ? GO : SOFT}
                  onClick={() => setF({ ...f, kind: k.id })}
                >
                  {k.icon} {k.te}
                </button>
              ))}
            </div>
            <label className="block">
              మా అనుభవం
              <textarea
                className={`${FIELD} mt-1 min-h-32`}
                value={f.body}
                maxLength={1500}
                onChange={(e) => setF({ ...f, body: e.target.value })}
                placeholder="ఏం జరిగింది, ఎలా అనిపించింది…"
              />
              <span className="text-sm opacity-75">{f.body.trim().length} / 1500</span>
            </label>
            <label className="block">
              దర్శనం తేదీ (ఐచ్ఛికం)
              <input
                type="date"
                className={`${FIELD} mt-1`}
                value={f.visited_on}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setF({ ...f, visited_on: e.target.value })}
              />
            </label>
            <button
              type="button"
              className={`${GO} w-full`}
              disabled={busy}
              onClick={() => void save()}
            >
              పంచుకోండి
            </button>
          </Card>
        ))}

      {tab === "all" && (
        <>
          <SearchBox value={q} onChange={setQ} placeholder="గుడి, దైవం లేదా మాట వెతకండి" />
          {feed.isLoading && <p>తెరుస్తున్నాం…</p>}
          {feed.error && <p role="alert">{kbErr(feed.error)}</p>}
          {feed.data?.length === 0 && <Empty t="ఇంకా అనుభవాలు లేవు — మొదటిది మీరే రాయండి 🌼" />}
          {feed.data?.map((e) => (
            <Post key={e.id} e={e}>
              {keyId && (
                <button
                  type="button"
                  className="text-sm underline"
                  disabled={busy}
                  onClick={() => void act("report", { id: e.id }, "రిపోర్ట్ అందింది, ధన్యవాదాలు")}
                >
                  సరిగా లేదు అని రిపోర్ట్
                </button>
              )}
            </Post>
          ))}
        </>
      )}

      {tab === "mine" &&
        (!keyId ? (
          <Empty t="మీవి చూడటానికి WhatsApp నుండి Temple తెరవండి." />
        ) : (
          <>
            {mine.isLoading && <p>తెరుస్తున్నాం…</p>}
            {mine.data?.length === 0 && <Empty t="మీరు ఇంకా ఏమీ రాయలేదు" />}
            {mine.data?.map((e) => (
              <Post key={e.id} e={e}>
                {e.status === "hidden" && (
                  <span className="text-sm font-semibold">రిపోర్టుల వల్ల దాచబడింది</span>
                )}
                <button
                  type="button"
                  className="text-sm underline"
                  disabled={busy}
                  onClick={() => void act("delete", { id: e.id }, "తీసేశాము")}
                >
                  తీసేయండి
                </button>
              </Post>
            ))}
          </>
        ))}
    </div>
  );
}

function Post({ e, children }: { e: Experience; children?: ReactNode }) {
  const k = kindOf(e.kind);
  return (
    <Card>
      <p className="text-lg font-semibold">
        {k.icon} {e.temple_name}
      </p>
      <p className="text-sm opacity-80">
        {[e.deity, k.te, e.visited_on ? dateTe(e.visited_on) : null].filter(Boolean).join(" · ")}
      </p>
      <p className="mt-2 whitespace-pre-line">{e.body}</p>
      {e.status !== "hidden" && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <ListenButton text={expSpeech(e)} />
          <ShareButton text={expShareText(e)} />
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm opacity-80">
        <span>
          {e.by ? `— ${e.by}` : ""} · {dateTe(e.created_at)}
        </span>
        {children}
      </div>
    </Card>
  );
}
