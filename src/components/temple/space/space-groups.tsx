// Temple Circles groups (🟤 SX, owner 8 Dec 2026: "build all four"). GroupsView shows one kind (temple / devotee / yatra /
// pujari): who may take part, my groups, open devotee groups to join, start a group, join a trip by code. GroupPage is
// one group: posts (photo kept 3 days), report, the admin's approve / hide, members (names only), and for a trip the
// code to send from the organiser's own WhatsApp and location sharing on trip days. Rules: lib/temple-groups.ts;
// the database (temple_group_do) checks everything again.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  KIND_TEXT,
  ago,
  groupDo,
  groupErr,
  groupFormProblem,
  groupMap,
  groupsOf,
  normalizeCode,
  tripLocationOpen,
  validCode,
  yatraInvite,
  type Group,
  type GroupKind,
  type GroupMember,
  type GroupPlace,
  type GroupPost,
} from "@/lib/temple-groups";
import { shrinkPhoto } from "@/lib/temple-space";
import { Card, Empty, FIELD, GO, Row, SOFT } from "./space-ui";

type Say = (m: string | null) => void;

export function GroupsView({ kind, keyId, onTemples }: { kind: GroupKind; keyId: string | null; onTemples?: () => void }) {
  const t = KIND_TEXT[kind];
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["tg-list", keyId],
    enabled: !!keyId,
    queryFn: () => groupDo<Group[]>(keyId!, "list"),
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["tg-list", keyId] });
  const all = list.data ?? [];
  const current = all.find((g) => g.id === open);
  if (keyId && current)
    return <GroupPage g={current} keyId={keyId} back={() => setOpen(null)} changed={refresh} />;

  const mine = groupsOf(all, kind).filter((g) => g.role);
  const others = kind === "devotee" ? groupsOf(all, kind).filter((g) => !g.role) : [];

  return (
    <div className="space-y-3" data-testid={`groups-${kind}`}>
      <Card>
        <p className="text-xl font-bold">
          {t.icon} {t.title}
        </p>
        <p className="mt-1 text-sm">
          <b>ఎవరు పాల్గొనవచ్చు: </b>
          {t.who}
        </p>
        <p className="mt-1 text-xs opacity-75">పేర్లు మాత్రమే కనిపిస్తాయి, ఫోన్ నంబర్లు ఎప్పుడూ కాదు. ఫోటోలు 3 రోజులు ఉంటాయి.</p>
      </Card>
      {!keyId && <Empty t="చూడటానికి ముందు WhatsApp నుండి సైన్ ఇన్ అవ్వండి." />}
      {keyId && list.isLoading && <Empty t="చూస్తున్నాం…" />}
      {keyId && list.isError && <Empty t={groupErr(list.error)} />}
      {msg && (
        <p role="alert" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-rose-800">
          {msg}
        </p>
      )}
      {keyId && list.isSuccess && (
        <>
          {mine.map((g) => (
            <Row key={g.id} icon={t.icon} label={g.name} sub={lineOf(g)} onClick={() => setOpen(g.id)} />
          ))}
          {mine.length === 0 && kind === "temple" && (
            <Card>
              <p>మీరు ఇంకా ఏ గుడి వలయంలోనూ లేరు. మీ గుడి పేజీలో “వలయంలో చేరండి” నొక్కితే ఆ గుడి సమూహం ఇక్కడ వస్తుంది.</p>
              {onTemples && (
                <button type="button" className={`${GO} mt-2 w-full`} onClick={onTemples}>
                  🛕 గుడిని ఎంచుకోండి
                </button>
              )}
            </Card>
          )}
          {mine.length === 0 && kind === "pujari" && <Empty t="ఈ సమూహం ఆమోదం పొందిన పూజారులకు, గుడిని చేర్చినవారికి మాత్రమే." />}
          {mine.length === 0 && (kind === "devotee" || kind === "yatra") && <Empty t="మీరు ఇంకా ఏ సమూహంలోనూ లేరు." />}
          {kind === "devotee" && others.length > 0 && (
            <>
              <p className="pt-2 font-bold">చేరగల సమూహాలు</p>
              {others.map((g) => (
                <Card key={g.id}>
                  <p className="text-lg font-bold">{g.name}</p>
                  {g.about && <p className="text-sm">{g.about}</p>}
                  <p className="text-xs opacity-75">{lineOf(g)}</p>
                  <button
                    type="button"
                    className={`${GO} mt-2 w-full`}
                    onClick={async () => {
                      setMsg(null);
                      try {
                        await groupDo(keyId, "join", g.id);
                        refresh();
                        setOpen(g.id);
                      } catch (e) {
                        setMsg(groupErr(e));
                      }
                    }}
                  >
                    చేరండి
                  </button>
                </Card>
              ))}
            </>
          )}
          {kind === "yatra" && <JoinByCode keyId={keyId} say={setMsg} done={(id) => { refresh(); setOpen(id); }} />}
          {(kind === "devotee" || kind === "yatra") && (
            <NewGroup kind={kind} keyId={keyId} say={setMsg} done={(id) => { refresh(); setOpen(id); }} />
          )}
        </>
      )}
    </div>
  );
}

function lineOf(g: Group): string {
  const bits: string[] = [];
  if (g.kind === "yatra" && g.place) bits.push(`${g.place} · ${g.starts_on ?? ""} – ${g.ends_on ?? ""}`);
  if (g.members != null) bits.push(`${g.members} మంది`);
  if (g.role === "admin") bits.push("మీరు నిర్వాహకులు");
  if (g.role === "pending") bits.push("నిర్వాహకుల ఆమోదం కోసం");
  if (g.last_at) bits.push(`చివరి పోస్ట్ ${ago(g.last_at)}`);
  return bits.join(" · ");
}

function JoinByCode({ keyId, say, done }: { keyId: string; say: Say; done: (id: string) => void }) {
  const [code, setCode] = useState("");
  const [found, setFound] = useState<Group | null>(null);
  return (
    <Card>
      <p className="font-bold">🔑 కోడ్‌తో యాత్రా బృందంలో చేరండి</p>
      <input
        className={`${FIELD} mt-2 font-mono tracking-widest`}
        value={code}
        maxLength={12}
        placeholder="ఉదా: 3FA9C21B"
        aria-label="యాత్ర కోడ్"
        onChange={(e) => {
          setCode(normalizeCode(e.target.value));
          setFound(null);
        }}
      />
      {!found ? (
        <button
          type="button"
          className={`${SOFT} mt-2 w-full`}
          disabled={!validCode(code)}
          onClick={async () => {
            say(null);
            try {
              setFound(await groupDo<Group>(keyId, "find_code", null, { code }));
            } catch (e) {
              say(groupErr(e));
            }
          }}
        >
          వెతకండి
        </button>
      ) : (
        <div className="mt-2 rounded-xl bg-white p-3 text-stone-900">
          <p className="font-bold">{found.name}</p>
          <p className="text-sm">
            {found.place} · {found.starts_on} – {found.ends_on}
          </p>
          <button
            type="button"
            className={`${GO} mt-2 w-full`}
            onClick={async () => {
              say(null);
              try {
                await groupDo(keyId, "join", found.id, { code });
                done(found.id);
              } catch (e) {
                say(groupErr(e));
              }
            }}
          >
            {found.role ? "తెరవండి" : "చేరడానికి అడగండి"}
          </button>
        </div>
      )}
    </Card>
  );
}

function NewGroup({ kind, keyId, say, done }: { kind: "devotee" | "yatra"; keyId: string; say: Say; done: (id: string) => void }) {
  const [shown, setShown] = useState(false);
  const [f, setF] = useState({ name: "", about: "", place: "", starts_on: "", ends_on: "" });
  const [busy, setBusy] = useState(false);
  if (!shown)
    return (
      <button type="button" className={`${SOFT} w-full`} onClick={() => setShown(true)}>
        ＋ {kind === "yatra" ? "కొత్త యాత్రా బృందం" : "కొత్త భక్తుల సమూహం"}
      </button>
    );
  const problem = groupFormProblem(kind, f);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <Card>
      <p className="font-bold">＋ {kind === "yatra" ? "కొత్త యాత్రా బృందం" : "కొత్త భక్తుల సమూహం"}</p>
      <input className={`${FIELD} mt-2`} maxLength={80} placeholder={kind === "yatra" ? "ఉదా: కార్తీక శ్రీశైలం యాత్ర" : "ఉదా: మంగళవారం హనుమాన్ చాలీసా"} aria-label="పేరు" value={f.name} onChange={set("name")} />
      {kind === "yatra" && (
        <>
          <input className={`${FIELD} mt-2`} maxLength={80} placeholder="ఏ క్షేత్రం? ఉదా: శ్రీశైలం" aria-label="క్షేత్రం" value={f.place} onChange={set("place")} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="text-sm">
              బయలుదేరే రోజు
              <input type="date" className={FIELD} value={f.starts_on} onChange={set("starts_on")} />
            </label>
            <label className="text-sm">
              తిరిగొచ్చే రోజు
              <input type="date" className={FIELD} value={f.ends_on} onChange={set("ends_on")} />
            </label>
          </div>
        </>
      )}
      <textarea className={`${FIELD} mt-2`} rows={2} maxLength={300} placeholder="ఏం చేస్తాం? (ఐచ్ఛికం)" aria-label="వివరం" value={f.about} onChange={set("about")} />
      {problem && f.name && <p className="mt-1 text-sm text-rose-800">{problem}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className={SOFT} onClick={() => setShown(false)}>
          వద్దు
        </button>
        <button
          type="button"
          className={GO}
          disabled={!!problem || busy}
          onClick={async () => {
            say(null);
            setBusy(true);
            try {
              const r = await groupDo<{ id: string }>(keyId, "create", null, { kind, ...f });
              done(r.id);
            } catch (e) {
              say(groupErr(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          మొదలుపెట్టండి
        </button>
      </div>
    </Card>
  );
}

export function GroupPage({ g, keyId, back, changed }: { g: Group; keyId: string; back: () => void; changed: () => void }) {
  const t = KIND_TEXT[g.kind];
  const [msg, setMsg] = useState<string | null>(null);
  const qc = useQueryClient();
  const admin = g.role === "admin";
  const posts = useQuery({
    queryKey: ["tg-posts", g.id, keyId],
    enabled: g.role !== "pending",
    queryFn: () => groupDo<GroupPost[]>(keyId, "posts", g.id),
    refetchInterval: 60000,
  });
  const reload = () => void qc.invalidateQueries({ queryKey: ["tg-posts", g.id, keyId] });
  const act = async (op: string, args: Record<string, unknown> = {}) => {
    setMsg(null);
    try {
      await groupDo(keyId, op, g.id, args);
      reload();
    } catch (e) {
      setMsg(groupErr(e));
    }
  };

  return (
    <div className="space-y-3" data-testid="group-page">
      <button type="button" className={SOFT} onClick={back}>
        ‹ {t.title}
      </button>
      <Card>
        <p className="text-xl font-bold">
          {t.icon} {g.name}
        </p>
        {g.about && <p className="text-sm">{g.about}</p>}
        <p className="text-xs opacity-75">{lineOf(g)}</p>
        {g.kind === "temple" && !admin && <p className="mt-1 text-xs">మీ పోస్ట్ పూజారి గారి ఆమోదం తర్వాత అందరికీ కనిపిస్తుంది.</p>}
      </Card>
      {msg && (
        <p role="alert" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-rose-800">
          {msg}
        </p>
      )}
      {g.role === "pending" ? (
        <Empty t="నిర్వాహకులు ఒప్పుకోగానే పోస్టులు కనిపిస్తాయి." />
      ) : (
        <>
          {g.kind === "yatra" && admin && g.code && <TripCode g={g} />}
          {g.kind === "yatra" && <TripPlaces g={g} keyId={keyId} say={setMsg} />}
          <Composer keyId={keyId} g={g} say={setMsg} done={reload} />
          {posts.isLoading && <Empty t="చూస్తున్నాం…" />}
          {posts.isError && <Empty t={groupErr(posts.error)} />}
          {posts.data?.length === 0 && <Empty t="ఇంకా పోస్టులు లేవు — మొదటిది మీరే పెట్టండి." />}
          {posts.data?.map((p) => (
            <PostCard key={p.id} p={p} admin={admin} act={act} />
          ))}
          {(g.kind === "devotee" || g.kind === "yatra") && <Members g={g} keyId={keyId} say={setMsg} />}
        </>
      )}
      {g.kind !== "pujari" && g.role !== "admin" && (
        <button
          type="button"
          className={`${SOFT} w-full`}
          onClick={async () => {
            if (!window.confirm("ఈ సమూహం నుండి బయటకు వెళ్ళాలా?")) return;
            try {
              await groupDo(keyId, "leave", g.id);
              changed();
              back();
            } catch (e) {
              setMsg(groupErr(e));
            }
          }}
        >
          సమూహం నుండి బయటకు
        </button>
      )}
    </div>
  );
}

function Composer({ keyId, g, say, done }: { keyId: string; g: Group; say: Say; done: () => void }) {
  const [body, setBody] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <textarea className={FIELD} rows={2} maxLength={1000} value={body} placeholder="ఏదైనా పంచుకోండి…" aria-label="పోస్ట్" onChange={(e) => setBody(e.target.value)} />
      {photo && <img src={photo} alt="" className="mt-2 max-h-48 rounded-xl" />}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className={SOFT}>
          📷 {photo ? "మార్చండి" : "ఫోటో"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                setPhoto(await shrinkPhoto(file));
              } catch {
                say("ఫోటో సరిపోలేదు, మరొకటి ప్రయత్నించండి");
              }
            }}
          />
        </label>
        <button
          type="button"
          className={GO}
          disabled={busy || !body.trim()}
          onClick={async () => {
            say(null);
            setBusy(true);
            try {
              const r = await groupDo<{ status: string }>(keyId, "post", g.id, { body, photo });
              setBody("");
              setPhoto(null);
              if (r.status === "pending") say("పంపాం — పూజారి గారు ఆమోదించాక అందరికీ కనిపిస్తుంది.");
              done();
            } catch (e) {
              say(groupErr(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          పోస్ట్ చేయండి
        </button>
      </div>
    </Card>
  );
}

function PostCard({ p, admin, act }: { p: GroupPost; admin: boolean; act: (op: string, args?: Record<string, unknown>) => Promise<void> }) {
  const small = "rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-semibold";
  return (
    <Card className={p.status === "shown" ? "" : "opacity-80"}>
      <p className="text-sm">
        <b>{p.name}</b>
        {p.pujari && <span className="ml-1 rounded bg-[var(--accent)] px-1.5 text-xs text-[var(--accent-text)]">పూజారి</span>}
        <span className="ml-1 opacity-70">· {ago(p.at)}</span>
        {p.status === "pending" && <span className="ml-1 font-semibold text-amber-800">· ఆమోదం కోసం</span>}
        {p.status === "hidden" && <span className="ml-1 font-semibold text-rose-800">· దాచబడింది</span>}
      </p>
      <p className="mt-1 whitespace-pre-line">{p.body}</p>
      {p.photo && <img src={p.photo} alt="" className="mt-2 max-h-80 w-full rounded-xl object-contain" />}
      <div className="mt-2 flex flex-wrap gap-2">
        {admin && p.status !== "shown" && (
          <button type="button" className={small} onClick={() => void act(p.status === "pending" ? "approve" : "show", { post: p.id })}>
            ✅ {p.status === "pending" ? "ఆమోదించండి" : "చూపించండి"}
          </button>
        )}
        {admin && p.status !== "hidden" && (
          <button type="button" className={small} onClick={() => void act("hide", { post: p.id })}>
            🚫 దాచండి
          </button>
        )}
        {p.mine && (
          <button type="button" className={small} onClick={() => void act("delete_post", { post: p.id })}>
            🗑 తొలగించండి
          </button>
        )}
        {!p.mine && !admin && (
          <button
            type="button"
            className={small}
            onClick={() => {
              if (window.confirm("ఈ పోస్ట్ సరిగా లేదని చెప్పాలా? ముగ్గురు చెబితే దాచబడుతుంది.")) void act("report", { post: p.id });
            }}
          >
            ⚑ సరిగా లేదు
          </button>
        )}
      </div>
    </Card>
  );
}

function Members({ g, keyId, say }: { g: Group; keyId: string; say: Say }) {
  const [shown, setShown] = useState(g.role === "admin");
  const qc = useQueryClient();
  const m = useQuery({
    queryKey: ["tg-members", g.id, keyId],
    enabled: shown,
    queryFn: () => groupDo<{ count: number; list: GroupMember[] }>(keyId, "members", g.id),
  });
  const pending = m.data?.list.filter((x) => x.role === "pending") ?? [];
  const run = async (op: "accept" | "remove", mid: string) => {
    say(null);
    try {
      await groupDo(keyId, op, g.id, { mid });
      void qc.invalidateQueries({ queryKey: ["tg-members", g.id, keyId] });
    } catch (e) {
      say(groupErr(e));
    }
  };
  if (!shown)
    return (
      <button type="button" className={`${SOFT} w-full`} onClick={() => setShown(true)}>
        👥 సభ్యులు
      </button>
    );
  return (
    <Card>
      <p className="font-bold">👥 సభ్యులు {m.data ? `(${m.data.count})` : ""}</p>
      {g.role === "admin" && pending.length > 0 && <p className="mt-1 text-sm font-semibold">{pending.length} మంది చేరడానికి అడిగారు</p>}
      <ul className="mt-2 space-y-1">
        {m.data?.list.map((x) => (
          <li key={x.mid} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-stone-900">
            <span>
              {x.name}
              {x.me && " (మీరు)"}
              {x.role === "admin" && " · నిర్వాహకులు"}
              {x.role === "pending" && " · అడిగారు"}
            </span>
            {g.role === "admin" && x.role !== "admin" && (
              <span className="flex gap-1">
                {x.role === "pending" && (
                  <button type="button" className="rounded-lg bg-emerald-700 px-3 py-1 text-sm text-white" onClick={() => void run("accept", x.mid)}>
                    ఒప్పుకోండి
                  </button>
                )}
                <button type="button" className="rounded-lg border px-3 py-1 text-sm" onClick={() => void run("remove", x.mid)}>
                  {x.role === "pending" ? "వద్దు" : "తీసివేయండి"}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function TripCode({ g }: { g: Group }) {
  const text = yatraInvite(g, typeof window === "undefined" ? "" : window.location.origin);
  return (
    <Card>
      <p className="font-bold">🔑 బృందం కోడ్</p>
      <p className="my-1 font-mono text-2xl tracking-widest">{g.code}</p>
      <p className="text-xs opacity-75">ఈ కోడ్ మీ యాత్ర వాళ్ళకు మాత్రమే పంపండి. అడిగినవాళ్ళను మీరు ఒప్పుకోవాలి.</p>
      <a className={`${GO} mt-2 w-full`} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
        WhatsApp లో పంపండి
      </a>
    </Card>
  );
}

function TripPlaces({ g, keyId, say }: { g: Group; keyId: string; say: Say }) {
  const open = tripLocationOpen(g);
  const qc = useQueryClient();
  const places = useQuery({
    queryKey: ["tg-places", g.id, keyId],
    enabled: open,
    queryFn: () => groupDo<GroupPlace[]>(keyId, "locations", g.id),
    refetchInterval: 60000,
  });
  const reload = () => void qc.invalidateQueries({ queryKey: ["tg-places", g.id, keyId] });
  const sharing = places.data?.some((p) => p.me) ?? false;
  if (!open)
    return (
      <Card>
        <p className="font-bold">📍 బృందం ఎక్కడ ఉంది</p>
        <p className="text-sm">యాత్రకు ఒక రోజు ముందు నుండి, తిరిగొచ్చిన మరుసటి రోజు వరకు మాత్రమే స్థానం పంచుకోవచ్చు.</p>
      </Card>
    );
  return (
    <Card>
      <p className="font-bold">📍 బృందం ఎక్కడ ఉంది</p>
      <p className="text-xs opacity-75">మీరు నొక్కినప్పుడే మీ స్థానం (సుమారు 10 మీటర్లు) బృందానికి కనిపిస్తుంది; 3 గంటల తర్వాత కనిపించదు. యాత్ర ముగియగానే తొలగిస్తాం.</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          className={GO}
          onClick={() => {
            say(null);
            if (!navigator.geolocation) return say("ఈ ఫోన్‌లో స్థానం దొరకదు");
            navigator.geolocation.getCurrentPosition(
              async (pos) => {
                try {
                  await groupDo(keyId, "locate", g.id, { lat: pos.coords.latitude, lng: pos.coords.longitude });
                  reload();
                } catch (e) {
                  say(groupErr(e));
                }
              },
              () => say("స్థానం అనుమతి ఇవ్వలేదు"),
              { enableHighAccuracy: true, timeout: 15000 },
            );
          }}
        >
          {sharing ? "📍 బృందానికి మళ్ళీ పంపండి" : "📍 బృందానికి నా స్థానం"}
        </button>
        <button
          type="button"
          className={SOFT}
          disabled={!sharing}
          onClick={async () => {
            try {
              await groupDo(keyId, "stop_locate", g.id);
              reload();
            } catch (e) {
              say(groupErr(e));
            }
          }}
        >
          ఆపండి
        </button>
      </div>
      <ul className="mt-2 space-y-1">
        {places.data?.map((p) => (
          <li key={`${p.name}-${p.at}`} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-stone-900">
            <span>
              {p.name}
              {p.me && " (మీరు)"} · {ago(p.at)}
            </span>
            <a className="font-semibold text-blue-800 underline" href={groupMap(p)} target="_blank" rel="noreferrer">
              మ్యాప్
            </a>
          </li>
        ))}
        {places.data?.length === 0 && <li className="text-sm opacity-75">ఇంకా ఎవరూ పంపలేదు.</li>}
      </ul>
    </Card>
  );
}
