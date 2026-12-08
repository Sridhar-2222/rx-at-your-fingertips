// Circles hub: My Circles | Discover | Chats | Friends. Built on the live Groups chat (gr_* tables and functions):
// real circles, private invite-only circles, friend chats opened by a one-time link, unread badges, mute and block.
// Vibrant purple / electric blue / emerald / coral / magenta. Names are shown, never phone numbers.
import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loading, LoadFailed } from "@/components/net-status";
import { Avatar } from "@/components/circles/avatar";
import { RoleNav } from "@/components/role/role-shell";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import {
  badge, blockUser, codeOf, createCircle, errText, friendLink, friendName, goodCode, groupMembers, JOB_TOPICS, joinByCode, joinGroup,
  keepName, listGroups, makeFriendLink, myBlocks, myMemberships, realmOf, savedName, searchGroups, textProblem, topicLabel, unblockUser,
  unreadCounts, YOUTH_TOPICS, type Group, type Realm,
} from "@/lib/groups";

export type Tab = "mine" | "discover" | "chats" | "friends";
const TABS: { id: Tab; te: string; en: string }[] = [
  { id: "mine", te: "నా సర్కిల్స్", en: "My Circles" }, { id: "discover", te: "వెతకండి", en: "Discover" },
  { id: "chats", te: "చాట్స్", en: "Chats" }, { id: "friends", te: "స్నేహితులు", en: "Friends" },
];
const field = "min-h-12 w-full rounded-2xl border-2 border-violet-200 bg-white px-3 text-base";
const big = "min-h-12 rounded-2xl px-4 text-base font-bold disabled:opacity-50";

export function CirclesHub({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const { t } = useLang();
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const qc = useQueryClient();
  const groups = useQuery({ queryKey: ["gr", "groups"], queryFn: listGroups, refetchInterval: 15000 });
  const mine = useQuery({ queryKey: ["gr", "mine", uid], queryFn: () => myMemberships(uid), enabled: !!uid });
  const unread = useQuery({ queryKey: ["gr", "unread", uid], queryFn: unreadCounts, enabled: !!uid, refetchInterval: 10000 });
  const [name, setName] = useState("");
  useEffect(() => setName(savedName()), []);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const nameProblem = name.trim().length < 2 ? "bad_display" : textProblem(name);

  const memberOf = useMemo(() => new Set((mine.data ?? []).map((m) => m.group_id)), [mine.data]);
  const all = groups.data ?? [];
  const myCircles = all.filter((g) => g.kind === "circle" && memberOf.has(g.id));
  const myChats = all.filter((g) => g.kind === "dm" && memberOf.has(g.id));
  const n = (id: string) => { const x = (unread.data ?? []).find((u) => u.group_id === id); return x && !x.muted ? x.n : 0; };
  const total = (list: Group[]) => list.reduce((a, g) => a + n(g.id), 0);

  const done = () => { setErr(null); void qc.invalidateQueries({ queryKey: ["gr"] }); };
  const fail = (e: unknown) => setErr(codeOf(e));
  const join = useMutation({ mutationFn: (g: string) => joinGroup(g, name.trim()), onSuccess: () => { keepName(name.trim()); done(); }, onError: fail });
  const joinCode = useMutation({ mutationFn: (code: string) => joinByCode(code, name.trim()), onSuccess: () => { keepName(name.trim()); done(); }, onError: fail });

  return (
    <div className="min-h-screen bg-[#f5f0ff] text-[#1c1233]">
      <RoleNav role="youth" />
      <div className="mx-auto max-w-2xl space-y-4 px-4 pb-24 pt-4">
        <header className="rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-blue-600 p-5 text-white shadow-lg">
          <h1 className="text-3xl font-extrabold leading-tight">{t({ te: "సర్కిల్స్", en: "Circles" })}</h1>
          <p className="text-base opacity-90">{t({ te: "మీ వాళ్లతో చాట్, ఆటలు, ఉద్యోగాలు", en: "Chat with your people · jobs, talent, friends" })}</p>
          <label className="mt-3 block text-sm font-semibold">{t({ te: "ఇక్కడ మీ పేరు (ఫోన్ నంబర్ కాదు)", en: "Your name here (no phone number)" })}
            <input className="mt-1 min-h-12 w-full rounded-2xl border-0 bg-white/95 px-3 text-base text-[#1c1233]" value={name} maxLength={30} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
          </label>
          {name.trim() && nameProblem && <p role="alert" className="mt-1 text-sm font-semibold">{t(errText(nameProblem))}</p>}
        </header>

        <input className={field} type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t({ te: "వెతకండి", en: "Search" })} placeholder={t({ te: "సర్కిల్ లేదా చాట్ వెతకండి", en: "Search circles and chats" })} />
        {err && <p role="alert" className="rounded-2xl bg-rose-100 p-3 font-semibold text-rose-900">{t(errText(err))}</p>}

        {groups.isLoading || mine.isLoading ? <Loading /> : groups.error ? <LoadFailed onRetry={() => void groups.refetch()} /> : (
          <>
            {tab === "mine" && <MineTab circles={searchGroups(myCircles, q)} n={n} name={name} nameProblem={nameProblem} onCode={(c) => joinCode.mutate(c)} codeBusy={joinCode.isPending} onCreated={done} onFail={fail} />}
            {tab === "discover" && <DiscoverTab groups={searchGroups(all.filter((g) => g.kind === "circle" && g.is_open && !memberOf.has(g.id)), q)} busy={join.isPending} blocked={!!nameProblem} onJoin={(g) => join.mutate(g)} />}
            {tab === "chats" && <ChatsTab chats={myChats} q={q} uid={uid} n={n} onFriends={() => onTab("friends")} />}
            {tab === "friends" && <FriendsTab chats={myChats} uid={uid} name={name} nameProblem={nameProblem} onFail={fail} onChange={done} />}
          </>
        )}
      </div>

      <nav aria-label="Circles" className="fixed inset-x-0 bottom-0 z-20 border-t bg-white/95 backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          {TABS.map((x) => {
            const c = x.id === "mine" ? total(myCircles) : x.id === "chats" ? total(myChats) : 0;
            return (
              <button key={x.id} type="button" aria-current={tab === x.id ? "page" : undefined} onClick={() => onTab(x.id)}
                className={`relative flex min-h-16 flex-col items-center justify-center text-sm font-bold ${tab === x.id ? "text-violet-700" : "text-slate-500"}`}>
                <span className={`absolute inset-x-4 top-0 h-1 rounded-b-full ${tab === x.id ? "bg-gradient-to-r from-violet-600 to-fuchsia-600" : ""}`} />
                <span>{x.te}</span><span className="text-xs font-semibold">{x.en}</span>
                {c > 0 && <span className="absolute right-3 top-1.5 min-w-5 rounded-full bg-[#ff6b57] px-1.5 text-center text-xs font-bold text-white">{badge(c)}</span>}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function Row({ g, title, sub, count }: { g: Group; title: string; sub: string; count: number }) {
  return (
    <li>
      <Link to="/vault/groups/$id" params={{ id: g.id }} className="flex min-h-[72px] items-center gap-3 rounded-3xl border-2 border-transparent bg-white px-4 shadow-sm active:border-violet-300">
        <Avatar name={title} size={48} />
        <span className="min-w-0 flex-1"><span className="block truncate text-lg font-bold">{title}</span><span className="block truncate text-sm text-slate-500">{sub}</span></span>
        {count > 0 && <span className="min-w-6 rounded-full bg-[#ff6b57] px-2 py-0.5 text-center text-sm font-bold text-white">{badge(count)}</span>}
      </Link>
    </li>
  );
}

function MineTab({ circles, n, name, nameProblem, onCode, codeBusy, onCreated, onFail }: {
  circles: Group[]; n: (id: string) => number; name: string; nameProblem: string | null; onCode: (c: string) => void; codeBusy: boolean; onCreated: () => void; onFail: (e: unknown) => void;
}) {
  const { t } = useLang();
  const [code, setCode] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", about: "", topic: "friends", town: "", isPrivate: true });
  const create = useMutation({
    mutationFn: () => createCircle({ ...form, display: name.trim() }),
    onSuccess: () => { keepName(name.trim()); setForm({ name: "", about: "", topic: "friends", town: "", isPrivate: true }); setOpen(false); onCreated(); }, onError: onFail,
  });
  return (
    <section className="space-y-3">
      {circles.length === 0 && <p className="rounded-3xl bg-white p-5 text-center text-lg">{t({ te: "ఇంకా సర్కిల్స్ లేవు. 'వెతకండి'లో చేరండి లేదా మీ సొంతది మొదలుపెట్టండి.", en: "No circles yet. Join one in Discover or start your own." })}</p>}
      <ul className="space-y-2">{circles.map((g) => <Row key={g.id} g={g} title={g.name} sub={`${t(topicLabel[g.topic] ?? topicLabel["other"]!)}${g.is_open ? "" : ` · ${t({ te: "ప్రైవేట్", en: "Private" })}`}`} count={n(g.id)} />)}</ul>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${big} w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white`}>＋ {t({ te: "మీ సొంత సర్కిల్", en: "Create your own circle" })}</button>
      {open && (
        <form className="space-y-3 rounded-3xl bg-white p-4" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <label className="block space-y-1 font-semibold">{t({ te: "సర్కిల్ పేరు", en: "Circle name" })}<input className={field} required minLength={2} maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="block space-y-1 font-semibold">{t({ te: "దేని గురించి?", en: "What is it about?" })}<input className={field} maxLength={300} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} /></label>
          <label className="block space-y-1 font-semibold">{t({ te: "రకం", en: "Kind" })}
            <select className={field} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
              <optgroup label="Youth">{YOUTH_TOPICS.map((k) => <option key={k} value={k}>{topicLabel[k]!.en}</option>)}</optgroup>
              <optgroup label="Jobs">{JOB_TOPICS.map((k) => <option key={k} value={k}>{topicLabel[k]!.en}</option>)}</optgroup>
            </select>
          </label>
          <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-violet-50 px-3 font-semibold"><input type="checkbox" className="h-6 w-6" checked={form.isPrivate} onChange={(e) => setForm({ ...form, isPrivate: e.target.checked })} />{t({ te: "ప్రైవేట్ — ఆహ్వానంతో మాత్రమే", en: "Private — invitation only" })}</label>
          <button type="submit" disabled={!!nameProblem || create.isPending || form.name.trim().length < 2} className={`${big} w-full bg-violet-600 text-white`}>{t({ te: "తయారు చేయండి", en: "Create" })}</button>
        </form>
      )}
      <a href="/circle" className="block min-h-11 pt-2 text-center text-sm font-semibold text-violet-700 underline">{t({ te: "WhatsApp సర్కిల్స్ గోడ", en: "Open the WhatsApp circles wall" })}</a>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (goodCode(code)) onCode(code); }}>
        <input className={field} value={code} maxLength={8} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t({ te: "ఆహ్వాన కోడ్", en: "Invite code" })} aria-label="Invite code" autoCapitalize="characters" />
        <button type="submit" disabled={!goodCode(code) || !!nameProblem || codeBusy} className={`${big} bg-blue-600 text-white`}>{t({ te: "చేరండి", en: "Join" })}</button>
      </form>
    </section>
  );
}

function DiscoverTab({ groups, busy, blocked, onJoin }: { groups: Group[]; busy: boolean; blocked: boolean; onJoin: (id: string) => void }) {
  const { t } = useLang();
  const [realm, setRealm] = useState<Realm>("job");
  const list = groups.filter((g) => realmOf(g.topic) === realm);
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-2" role="tablist">
        {([["job", "ఉద్యోగ సర్కిల్స్", "Job circles", "#2563ff"], ["youth", "యువత సర్కిల్స్", "Youth circles", "#d946ef"]] as const).map(([id, te, en, c]) => (
          <button key={id} type="button" role="tab" aria-selected={realm === id} onClick={() => setRealm(id)} className="min-h-14 rounded-2xl border-2 text-base font-bold leading-tight"
            style={{ borderColor: c, background: realm === id ? c : "#fff", color: realm === id ? "#fff" : c }}>{te}<br /><span className="text-xs font-semibold">{en}</span></button>
        ))}
      </div>
      {blocked && <p className="rounded-2xl bg-white p-3 text-sm font-semibold">{t({ te: "చేరడానికి ముందు పైన మీ పేరు రాయండి.", en: "Type your name above to join." })}</p>}
      {list.length === 0 && <p className="rounded-3xl bg-white p-5 text-center">{t({ te: "ఇక్కడ మీరు చేరని సర్కిల్స్ లేవు.", en: "No more circles to join here." })}</p>}
      <ul className="space-y-2">
        {list.map((g) => (
          <li key={g.id} className="flex items-center gap-3 rounded-3xl bg-white p-3 shadow-sm">
            <Avatar name={g.name} size={48} />
            <span className="min-w-0 flex-1"><span className="block font-bold">{g.name}</span><span className="block text-sm text-slate-500">{t(topicLabel[g.topic] ?? topicLabel["other"]!)}{g.about ? ` · ${g.about}` : ""}</span></span>
            <button type="button" disabled={busy || blocked} onClick={() => onJoin(g.id)} className={`${big} shrink-0 bg-emerald-600 text-white`}>{t({ te: "చేరండి", en: "Join" })}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ChatsTab({ chats, q, uid, n, onFriends }: { chats: Group[]; q: string; uid: string; n: (id: string) => number; onFriends: () => void }) {
  const { t } = useLang();
  const names = useQuery({
    queryKey: ["gr", "chat-names", chats.map((c) => c.id).join(","), uid],
    queryFn: async () => Object.fromEntries(await Promise.all(chats.map(async (c) => [c.id, friendName(await groupMembers(c.id), uid)] as const))),
    enabled: chats.length > 0,
  });
  const nm = (g: Group) => names.data?.[g.id] ?? "…";
  const shown = searchGroups(chats, q, nm);
  return (
    <section className="space-y-3">
      {chats.length === 0 && (
        <div className="space-y-3 rounded-3xl bg-white p-5 text-center">
          <p className="text-lg">{t({ te: "ఇంకా చాట్స్ లేవు. స్నేహితుడిని ఆహ్వానిస్తే చాట్ మొదలవుతుంది.", en: "No chats yet. Invite a friend and the chat opens when they accept." })}</p>
          <button type="button" onClick={onFriends} className={`${big} bg-fuchsia-600 text-white`}>{t({ te: "స్నేహితులను ఆహ్వానించండి", en: "Invite a friend" })}</button>
        </div>
      )}
      <ul className="space-y-2">{shown.map((g) => <Row key={g.id} g={g} title={nm(g)} sub={g.frozen_by ? t({ te: "బ్లాక్ చేయబడింది", en: "Blocked" }) : t({ te: "ప్రైవేట్ చాట్", en: "Private chat" })} count={n(g.id)} />)}</ul>
    </section>
  );
}

function FriendsTab({ chats, uid, name, nameProblem, onFail, onChange }: { chats: Group[]; uid: string; name: string; nameProblem: string | null; onFail: (e: unknown) => void; onChange: () => void }) {
  const { t } = useLang();
  const [link, setLink] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const blocks = useQuery({ queryKey: ["gr", "blocks", uid], queryFn: myBlocks, enabled: !!uid });
  const people = useQuery({
    queryKey: ["gr", "friend-people", chats.map((c) => c.id).join(","), uid],
    queryFn: async () => (await Promise.all(chats.map(async (c) => { const o = (await groupMembers(c.id)).find((m) => m.user_id !== uid); return o ? { chat: c, id: o.user_id, name: o.display_name } : null; }))).filter((x): x is NonNullable<typeof x> => !!x),
    enabled: chats.length > 0,
  });
  const make = useMutation({ mutationFn: () => makeFriendLink(name.trim()), onSuccess: (c) => { keepName(name.trim()); setLink(friendLink(window.location.origin, c)); setNote(null); }, onError: onFail });
  const share = async () => {
    if (!link) return;
    const text = `${t({ te: "భరోసే AI లో నాతో చాట్ చేయండి:", en: "Chat with me on Bharose AI:" })} ${link}`;
    try { if (navigator.share) await navigator.share({ text, url: link }); else { await navigator.clipboard.writeText(link); setNote(t({ te: "లింక్ కాపీ అయింది", en: "Link copied" })); } } catch { /* cancelled */ }
  };
  const block = useMutation({ mutationFn: (id: string) => blockUser(id), onSuccess: onChange, onError: onFail });
  const unblock = useMutation({ mutationFn: (id: string) => unblockUser(id), onSuccess: onChange, onError: onFail });
  return (
    <section className="space-y-3">
      <div className="space-y-3 rounded-3xl bg-white p-4">
        <p className="text-lg font-bold">{t({ te: "స్నేహితుడిని ఆహ్వానించండి", en: "Invite a friend" })}</p>
        <p className="text-sm text-slate-600">{t({ te: "మీకు ఒక లింక్ వస్తుంది. వాళ్లు ఒప్పుకుంటేనే చాట్ మొదలవుతుంది. ఫోన్ నంబర్ ఎవరికీ తెలియదు.", en: "You get one link. The chat starts only when they accept. Nobody sees a phone number." })}</p>
        <button type="button" disabled={!!nameProblem || make.isPending} onClick={() => make.mutate()} className={`${big} w-full bg-fuchsia-600 text-white`}>{t({ te: "ఆహ్వాన లింక్ చేయండి", en: "Make an invite link" })}</button>
        {link && (
          <div className="space-y-2 rounded-2xl bg-fuchsia-50 p-3">
            <p className="break-all text-sm font-semibold">{link}</p>
            <button type="button" onClick={() => void share()} className={`${big} w-full bg-emerald-600 text-white`}>{t({ te: "పంపండి (WhatsApp మొదలైనవి)", en: "Send it (WhatsApp, etc.)" })}</button>
          </div>
        )}
        {note && <p role="status" className="font-semibold">{note}</p>}
      </div>
      <ul className="space-y-2">
        {(people.data ?? []).map((p) => {
          const isBlocked = (blocks.data ?? []).includes(p.id);
          return (
            <li key={p.chat.id} className="flex items-center gap-3 rounded-3xl bg-white p-3 shadow-sm">
              <Avatar name={p.name} size={48} />
              <span className="min-w-0 flex-1 truncate text-lg font-bold">{p.name}</span>
              {!isBlocked && <Link to="/vault/groups/$id" params={{ id: p.chat.id }} className={`${big} flex items-center bg-blue-600 text-white`}>{t({ te: "చాట్", en: "Chat" })}</Link>}
              <button type="button" onClick={() => (isBlocked ? unblock.mutate(p.id) : block.mutate(p.id))} className={`${big} border-2 border-slate-300 bg-white text-slate-700`}>{isBlocked ? t({ te: "అన్‌బ్లాక్", en: "Unblock" }) : t({ te: "బ్లాక్", en: "Block" })}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
