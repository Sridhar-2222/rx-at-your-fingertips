// Temple Doorway Pujari page (/temple?p=1, v54): the Pujari's own page for one temple — today's sevas (add, remove), a
// festival announcement to devotees, the temple's details, and approval of other Pujari requests for the owner.
// Telugu first, same marigold look as the rest of the Temple screen. All rules are enforced in the database.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import { SignInCard, area, Card, field, Note, primary, Section, soft } from "./temple-ui";
import {
  pj,
  pjDo,
  pjErr,
  pjList,
  textProblem,
  timeOk,
  timeText,
  type PjHome,
  type PjTemple,
} from "@/lib/temple-pujari";

type Msg = { tone: "ok" | "warn"; text: string };

export function TemplePujariPage({
  keyId,
  temples,
  onBack,
}: {
  keyId: string | null;
  temples: { id: string; name: string; town: string | null }[];
  onBack: () => void;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [tid, setTid] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg | null>(null);
  const list = useQuery({
    queryKey: ["temple", "pj", keyId],
    queryFn: () => pjList(keyId!),
    enabled: !!keyId,
  });
  const say = (m: Msg | null) => setMsg(m);
  if (!keyId) {
    return (
      <div className="space-y-4">
        <BackBtn onBack={onBack} />
        <Note>{t(pj.signIn)}</Note>
        <SignInCard compact />
      </div>
    );
  }
  if (list.isLoading) return <Loading />;
  if (list.isError || !list.data) return <LoadFailed onRetry={() => list.refetch()} />;
  const mine = list.data.mine;
  const open = tid ?? (mine.length === 1 ? mine[0]!.id : null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["temple", "pj", keyId] });

  return (
    <div className="space-y-5">
      <BackBtn onBack={tid && mine.length > 1 ? () => setTid(null) : onBack} />
      <h2 className="font-display text-2xl font-semibold text-orange-800">🙏 {t(pj.title)}</h2>
      {msg && <Note tone={msg.tone}>{msg.text}</Note>}

      {list.data.pending.map((x) => (
        <Card key={`${x.temple}:${x.pujari}`} className="space-y-2">
          <p className="text-stone-800">
            <b>{x.name}</b> {t(pj.wants)} <b>{x.temple_name}</b>
          </p>
          <div className="flex gap-2">
            {(["yes", "no"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={k === "yes" ? primary : soft}
                onClick={async () => {
                  try {
                    await pjDo(keyId, "decide", x.temple, { pujari: x.pujari, ok: k === "yes" });
                    say(null);
                    refresh();
                  } catch (e) {
                    say({ tone: "warn", text: t(pjErr(e)) });
                  }
                }}
              >
                {k === "yes" ? `✅ ${t(pj.approve)}` : `❌ ${t(pj.decline)}`}
              </button>
            ))}
          </div>
        </Card>
      ))}

      {!open && mine.length > 1 && (
        <Section title={t(pj.mine)} icon="🛕">
          {mine.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setTid(x.id)}
              className={`${soft} w-full justify-start`}
            >
              🛕 {x.name}
              {x.town ? ` · ${x.town}` : ""}
            </button>
          ))}
        </Section>
      )}

      {open && (
        <TempleBoard
          keyId={keyId}
          temple={mine.find((x) => x.id === open)!}
          say={say}
          refreshList={refresh}
        />
      )}

      <AskCard keyId={keyId} temples={temples} mine={mine} say={say} />
    </div>
  );
}

function BackBtn({ onBack }: { onBack: () => void }) {
  const { t } = useLang();
  return (
    <button type="button" onClick={onBack} className="text-sm font-semibold text-orange-700">
      ← {t(pj.back)}
    </button>
  );
}

function AskCard({
  keyId,
  temples,
  mine,
  say,
}: {
  keyId: string;
  temples: { id: string; name: string; town: string | null }[];
  mine: PjTemple[];
  say: (m: Msg | null) => void;
}) {
  const { t } = useLang();
  const [pick, setPick] = useState("");
  const mineIds = new Set(mine.map((x) => x.id));
  const choices = temples.filter((x) => !mineIds.has(x.id));
  const ask = useMutation({
    mutationFn: () => pjDo<{ result: string }>(keyId, "request", pick),
    onSuccess: (r) =>
      say(
        r.result === "pending"
          ? { tone: "ok", text: t(pj.asked) }
          : { tone: "ok", text: t(pj.saved) },
      ),
    onError: (e) => say({ tone: "warn", text: t(pjErr(e)) }),
  });
  if (!choices.length) return null;
  return (
    <Card className="space-y-3">
      <p className="font-semibold text-stone-800">{t(pj.ask)}</p>
      <p className="text-sm text-stone-600">{t(pj.askHelp)}</p>
      <select className={field} value={pick} onChange={(e) => setPick(e.target.value)}>
        <option value="">—</option>
        {choices.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
            {x.town ? ` · ${x.town}` : ""}
          </option>
        ))}
      </select>
      <button
        type="button"
        className={primary}
        disabled={!pick || ask.isPending}
        onClick={() => ask.mutate()}
      >
        🙏 {t(pj.askBtn)}
      </button>
    </Card>
  );
}

function TempleBoard({
  keyId,
  temple,
  say,
  refreshList,
}: {
  keyId: string;
  temple: PjTemple;
  say: (m: Msg | null) => void;
  refreshList: () => void;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const home = useQuery({
    queryKey: ["temple", "pj", "home", temple.id],
    queryFn: () => pjDo<PjHome>(keyId, "home", temple.id),
  });
  const reload = () => qc.invalidateQueries({ queryKey: ["temple", "pj", "home", temple.id] });
  const [at, setAt] = useState("05:30");
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const run = async (f: () => Promise<unknown>, ok?: string) => {
    try {
      await f();
      say(ok ? { tone: "ok", text: ok } : null);
      reload();
      refreshList();
      return true;
    } catch (e) {
      say({ tone: "warn", text: t(pjErr(e)) });
      return false;
    }
  };
  if (home.isLoading) return <Loading />;
  if (home.isError || !home.data) return <LoadFailed onRetry={() => home.refetch()} />;
  const h = home.data;

  return (
    <div className="space-y-5">
      <Card className="space-y-1">
        <p className="font-display text-xl font-semibold text-stone-800">
          🛕 {h.temple.name}
          {h.temple.town ? `, ${h.temple.town}` : ""}
        </p>
        <p className="text-sm text-stone-600">
          {h.temple.owner ? t(pj.owner) : t(pj.pujari)} · 👥 {h.devotees} {t(pj.devotees)}
          {h.live.length > 0 ? ` · 🔴 ${t(pj.liveNow)}` : ""}
        </p>
      </Card>

      <Section title={t(pj.sevas)} icon="🪔">
        {h.sevas.length === 0 && <Note>{t(pj.noSevas)}</Note>}
        {h.sevas.map((s) => (
          <Card key={s.id} className="flex items-center justify-between gap-3">
            <span className="text-stone-800">
              🕰️ <b>{timeText(s.at)}</b> — {s.name}
            </span>
            <button
              type="button"
              className="text-sm font-semibold text-rose-700"
              onClick={() => run(() => pjDo(keyId, "seva_del", temple.id, { id: s.id }))}
            >
              🗑️ {t(pj.remove)}
            </button>
          </Card>
        ))}
        <Card className="space-y-3">
          <div className="grid grid-cols-[8rem_1fr] gap-2">
            <input
              type="time"
              aria-label={t(pj.time)}
              className={field}
              value={at}
              onChange={(e) => setAt(e.target.value)}
            />
            <input
              aria-label={t(pj.seva)}
              placeholder={t(pj.seva)}
              maxLength={40}
              className={field}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <button
            type="button"
            className={primary}
            disabled={!timeOk(at) || name.trim().length < 2 || textProblem(name)}
            onClick={async () => {
              if (await run(() => pjDo(keyId, "seva_add", temple.id, { at, name: name.trim() })))
                setName("");
            }}
          >
            ➕ {t(pj.add)}
          </button>
        </Card>
      </Section>

      <Section title={t(pj.announce)} icon="📢">
        <Card className="space-y-3">
          <p className="text-sm text-stone-600">{t(pj.announceHelp)}</p>
          <textarea
            className={area}
            maxLength={300}
            placeholder={t(pj.announcePh)}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button
            type="button"
            className={primary}
            disabled={body.trim().length < 5 || textProblem(body)}
            onClick={async () => {
              try {
                const r = await pjDo<{ sent: number }>(keyId, "announce", temple.id, {
                  body: body.trim(),
                });
                say({ tone: "ok", text: `${t(pj.sent)} ${r.sent}` });
                setBody("");
                reload();
              } catch (e) {
                say({ tone: "warn", text: t(pjErr(e)) });
              }
            }}
          >
            📢 {t(pj.send)}
          </button>
        </Card>
      </Section>

      <DetailsCard
        key={`${temple.id}:${h.temple.deity}:${h.temple.timings}:${h.temple.festivals}:${h.temple.about}`}
        home={h}
        run={run}
        keyId={keyId}
      />

      <Card className="space-y-1">
        <p className="font-semibold text-stone-800">🔴 {t(pj.goLive)}</p>
        <p className="text-sm text-stone-600">{t(pj.goLiveHelp)}</p>
      </Card>
    </div>
  );
}

function DetailsCard({
  home,
  run,
  keyId,
}: {
  home: PjHome;
  run: (f: () => Promise<unknown>, ok?: string) => Promise<boolean>;
  keyId: string;
}) {
  const { t } = useLang();
  const [v, setV] = useState({
    deity: home.temple.deity ?? "",
    timings: home.temple.timings ?? "",
    festivals: home.temple.festivals ?? "",
    about: home.temple.about ?? "",
  });
  const bad = Object.values(v).some((x) => textProblem(x));
  return (
    <Section title={t(pj.details)} icon="📍">
      <Card className="space-y-3">
        {(["deity", "timings", "festivals"] as const).map((k) => (
          <label key={k} className="block space-y-1 text-sm font-semibold text-stone-700">
            {t(pj[k])}
            <input
              className={field}
              maxLength={k === "deity" ? 60 : 200}
              value={v[k]}
              onChange={(e) => setV({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
        <label className="block space-y-1 text-sm font-semibold text-stone-700">
          {t(pj.about)}
          <textarea
            className={area}
            maxLength={300}
            value={v.about}
            onChange={(e) => setV({ ...v, about: e.target.value })}
          />
        </label>
        {bad && <Note tone="warn">{t(pj.noLinks)}</Note>}
        <button
          type="button"
          className={primary}
          disabled={bad}
          onClick={() => run(() => pjDo(keyId, "info", home.temple.id, v), t(pj.saved))}
        >
          💾 {t(pj.save)}
        </button>
      </Card>
    </Section>
  );
}
