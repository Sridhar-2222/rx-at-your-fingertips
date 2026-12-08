// Pujari's devotee circle (🟤 SX, owner 8 Dec 2026). Three pieces:
//   CircleCard: Home, top: the Pujari sees his circle; a devotee sees the temples whose circle he joined.
//   CircleJoin: the temple page: join / leave the Pujari's circle, with the member count.
//   CircleTool: Pujari Control → నా భక్తుల వలయం: count, new this week, names (never phone numbers).
// Data: migration 20261208100000_temple_pujari_circle. Until it is applied every call fails quietly and these hide.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { whenText } from "@/lib/temple";
import {
  circleCount,
  circleDo,
  circleErr,
  circleLine,
  membersText,
  myCircles,
  type CircleMembers,
  type CircleStatus,
} from "@/lib/pujari-circle";
import type { View } from "@/lib/sanatana";
import { Card, Empty, GO, SOFT } from "./space-ui";

export function CircleCard({
  keyId,
  pujariTemple,
  go,
  pick,
}: {
  keyId: string | null;
  /** The temple this person runs, when he is its Pujari. */
  pujariTemple: { id: string; name: string } | null;
  go: (v: View) => void;
  pick: (temple: string) => void;
}) {
  const mine = useQuery({
    queryKey: ["sp-circles", keyId],
    enabled: !!keyId,
    queryFn: () => myCircles(keyId!),
    refetchInterval: 120000,
  });
  const count = useQuery({
    queryKey: ["sp-circle-count", pujariTemple?.id],
    enabled: !!pujariTemple,
    queryFn: () => circleCount(pujariTemple!.id),
  });
  if (!keyId) return null;
  if (pujariTemple)
    return (
      <Card className="border-2 !border-[#9a4a1c] !bg-[#fff7ee] text-[#3a2414]">
        <p className="text-lg font-bold">🛕 పూజారి గారూ, నమస్కారం</p>
        <p className="mt-1">
          {pujariTemple.name}
          {count.data != null && <> · మీ వలయం: <b>{membersText(count.data)}</b></>}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className={GO} onClick={() => go("pujari")}>
            పూజారి నియంత్రణ
          </button>
          <button className={SOFT} onClick={() => go("temples")}>
            నా గుడి పేజీ
          </button>
        </div>
      </Card>
    );
  if (mine.data == null) return null; // circle not switched on yet, or still loading
  return (
    <Card className="!bg-[#fffaf3] text-[#3a2414]">
      <p className="font-bold">👪 నా పూజారుల వలయాలు</p>
      {mine.data.length === 0 ? (
        <>
          <p className="mt-1 text-sm">మీ గుడి పూజారి వలయంలో చేరండి — దర్శనం, ప్రకటనలు, కార్యక్రమాలు ముందుగా మీకే కనిపిస్తాయి.</p>
          <button className={`${GO} mt-2 w-full`} onClick={() => go("temples")}>
            గుడిని ఎంచుకుని చేరండి
          </button>
        </>
      ) : (
        <ul className="mt-2 space-y-2">
          {mine.data.slice(0, 5).map((c) => (
            <li key={c.id}>
              <button
                className="w-full rounded-xl border border-[#dcc3a3] bg-white px-3 py-2 text-left"
                onClick={() => {
                  pick(c.id);
                  go(c.live > 0 ? "live" : "temples");
                }}
              >
                <span className="block font-semibold">
                  {c.name}
                  {c.town ? ` · ${c.town}` : ""}
                </span>
                <span className="block text-sm">{circleLine(c)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function CircleJoin({ keyId, temple }: { keyId: string | null; temple: string }) {
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const status = useQuery({
    queryKey: ["sp-circle-status", keyId, temple],
    enabled: !!keyId,
    retry: false,
    queryFn: () => circleDo<CircleStatus>(keyId!, "status", temple),
  });
  const count = useQuery({ queryKey: ["sp-circle-count", temple], queryFn: () => circleCount(temple) });
  if (count.data == null) return null; // not switched on yet
  const toggle = async () => {
    if (!keyId) {
      setErr(circleErr("not_signed_in"));
      return;
    }
    try {
      setErr(null);
      await circleDo(keyId, status.data?.in ? "leave" : "join", temple);
      void qc.invalidateQueries({ queryKey: ["sp-circle-status"] });
      void qc.invalidateQueries({ queryKey: ["sp-circle-count"] });
      void qc.invalidateQueries({ queryKey: ["sp-circles"] });
    } catch (e) {
      setErr(circleErr(e));
    }
  };
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3">
      <p className="text-sm">👪 పూజారి వలయం · {membersText(count.data)}</p>
      {status.data?.pujari ? (
        <p className="mt-1 text-sm font-semibold">ఇది మీ గుడి 🙏</p>
      ) : (
        <button className={`${status.data?.in ? SOFT : GO} mt-2 w-full`} onClick={toggle}>
          {status.data?.in ? "✓ వలయంలో ఉన్నారు · వదిలేయండి" : "పూజారి వలయంలో చేరండి"}
        </button>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-rose-800">{err}</p>}
    </div>
  );
}

export function CircleTool({ keyId, temple }: { keyId: string | null; temple: string | null }) {
  const q = useQuery({
    queryKey: ["sp-circle-members", keyId, temple],
    enabled: !!keyId && !!temple,
    retry: false,
    queryFn: () => circleDo<CircleMembers>(keyId!, "members", temple!),
  });
  if (q.error) return <Card><p>{circleErr(q.error)}</p></Card>;
  if (!q.data) return <Card><p>తెరుస్తున్నాం…</p></Card>;
  return (
    <div className="space-y-3">
      <Card>
        <p className="text-2xl font-bold">{membersText(q.data.count)}</p>
        <p className="text-sm">ఈ వారం కొత్తగా చేరినవారు: {q.data.week}</p>
        <p className="mt-2 text-sm opacity-80">
          వలయంలోని భక్తులకు మీ ప్రత్యక్ష దర్శనం, ప్రకటనలు, కార్యక్రమాలు వారి హోమ్ పేజీలో ముందుగా కనిపిస్తాయి. వారి ఫోన్ నంబర్లు ఇక్కడ చూపించము.
        </p>
      </Card>
      {q.data.names.length === 0 ? (
        <Empty t="ఇంకా ఎవరూ చేరలేదు — మీ గుడి పేజీని భక్తులకు పంపండి" />
      ) : (
        <Card>
          <ul className="divide-y divide-[var(--line)]">
            {q.data.names.map((n, i) => (
              <li key={i} className="flex justify-between gap-2 py-2">
                <span>{n.name}</span>
                <span className="text-sm opacity-70">{whenText(n.joined_at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
