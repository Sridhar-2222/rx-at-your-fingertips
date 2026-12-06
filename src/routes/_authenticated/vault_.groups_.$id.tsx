// One group thread (owner, 30 Nov 2026): messages, voice notes, photos, short clips, fun/skill video links,
// reactions, report / hide. Phone-first media: this phone keeps its own copy; the online copy lives 3 days.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ban, Bell, BellOff, EyeOff, Eye, Flag, Image as ImageIcon, Mic, Pin, Reply, Send, Share2, ShieldCheck, Square, Trash2, Video, X } from "lucide-react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { Avatar } from "@/components/circles/avatar";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { useSession } from "@/hooks/use-session";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { compressImage, PHOTO } from "@/lib/image-compress";
import {
  blockUser, codeOf, downloadMedia, EMOJIS, errText, findLink, groupMembers, groupPosts, groupReactions, grUi as u, hidePost, joinGroup,
  friendName, inviteLink, keepName, leaveGroup, listGroups, markRead, mediaExpired, mediaInfo, mediaPath, phoneGet, phonePut, myBlocks, pinPost, react, removeMedia, report, rotateInvite,
  savedName, sendPost, setMuted, unblockUser, unreadCounts, withoutBlocked, siteName, sweepExpired, textProblem, uploadMedia, youtubeEmbed, type Post,
} from "@/lib/groups";

export const Route = createFileRoute("/_authenticated/vault_/groups_/$id")({
  head: () => ({ meta: [{ title: "Group — Bharose AI Store" }, { name: "robots", content: "noindex" }] }),
  component: ThreadPage,
});

const time = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function ThreadPage() {
  const { id } = Route.useParams();
  const { t } = useLang();
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const owner = usePlatformOwner();
  const qc = useQueryClient();
  const groups = useQuery({ queryKey: ["gr", "groups"], queryFn: listGroups });
  const members = useQuery({ queryKey: ["gr", "members", id], queryFn: () => groupMembers(id) });
  const me = (members.data ?? []).find((m) => m.user_id === uid);
  const posts = useQuery({ queryKey: ["gr", "posts", id], queryFn: () => groupPosts(id), enabled: !!me, refetchInterval: 5000 });
  const blocks = useQuery({ queryKey: ["gr", "blocks", uid], queryFn: myBlocks, enabled: !!uid });
  const unread = useQuery({ queryKey: ["gr", "unread", uid], queryFn: unreadCounts, enabled: !!me });
  const muted = (unread.data ?? []).find((x) => x.group_id === id)?.muted ?? false;
  const [replyTo, setReplyTo] = useState<Post | null>(null);
  const [menuNote, setMenuNote] = useState<string | null>(null);
  const ids = useMemo(() => (posts.data ?? []).map((x) => x.id), [posts.data]);
  const reactions = useQuery({ queryKey: ["gr", "reactions", id, ids.length, ids[ids.length - 1]], queryFn: () => groupReactions(ids), enabled: ids.length > 0, refetchInterval: 10000 });
  const group = (groups.data ?? []).find((g) => g.id === id);
  const names = useMemo(() => new Map((members.data ?? []).map((m) => [m.user_id, m.display_name])), [members.data]);
  const isAdmin = me?.role === "admin" || owner.isOwner;

  // Media older than 3 days: remove from the server once per visit (each phone already kept its copy).
  const swept = useRef(false);
  useEffect(() => { if (posts.data && !swept.current) { swept.current = true; void sweepExpired(posts.data); } }, [posts.data]);
  // Follow new messages.
  const end = useRef<HTMLDivElement | null>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [posts.data?.length]);

  const refresh = () => void qc.invalidateQueries({ queryKey: ["gr"] });
  const isDm = group?.kind === "dm";
  const title = isDm ? friendName(members.data ?? [], uid) : group?.name ?? t(u.title);
  const visible = useMemo(() => withoutBlocked(posts.data ?? [], blocks.data ?? []), [posts.data, blocks.data]);
  const byId = useMemo(() => new Map((posts.data ?? []).map((x) => [x.id, x])), [posts.data]);
  const pinned = group?.pinned_post ? byId.get(group.pinned_post) ?? null : null;
  const canPin = isDm || isAdmin;
  const frozen = !!group?.frozen_by;
  const other = isDm ? (members.data ?? []).find((m) => m.user_id !== uid) : undefined;
  // Everything on screen counts as read (and the badge on the list clears).
  const lastSeen = useRef("");
  useEffect(() => {
    const last = visible[visible.length - 1]?.id ?? "";
    if (me && last !== lastSeen.current) { lastSeen.current = last; void markRead(id).then(() => qc.invalidateQueries({ queryKey: ["gr", "unread"] })).catch(() => undefined); }
  }, [visible, me, id, qc]);
  const act = (f: () => Promise<unknown>, done?: string) => void f().then(() => { if (done) setMenuNote(done); refresh(); }).catch((e) => setMenuNote(t(errText(codeOf(e)))));
  const share = async (url: string) => {
    const text = `${t(u.inviteText)} ${url}`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(url); setMenuNote(t(u.copied)); } } catch { /* cancelled */ }
  };

  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto flex max-w-2xl flex-col gap-3 bg-[#f5f0ff] px-4 py-4">
        <div className="flex items-center gap-3">
          <Link to="/circles" aria-label={t(u.back)} className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card"><ArrowLeft aria-hidden className="h-5 w-5" /></Link>
          <Avatar name={title} size={44} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-2xl font-semibold">{title}</h1>
            <p className="text-sm text-muted-foreground">{isDm ? t(u.privateChat) : `${members.data?.length ?? 0} ${t(u.members)}${group && !group.is_open ? ` · ${t(u.privateTag)}` : ""}`}</p>
          </div>
          {me && (
            <>
              <button type="button" aria-pressed={muted} aria-label={muted ? t(u.unmute) : t(u.mute)} onClick={() => act(() => setMuted(id, !muted))}
                className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card">{muted ? <BellOff aria-hidden className="h-5 w-5" /> : <Bell aria-hidden className="h-5 w-5" />}</button>
              {group && !group.is_open && !isDm && group.invite_code && (
                <button type="button" aria-label={t(u.invite)} onClick={() => void share(inviteLink(window.location.origin, group.invite_code!))}
                  className="grid size-11 shrink-0 place-items-center rounded-xl bg-fuchsia-600 text-white"><Share2 aria-hidden className="h-5 w-5" /></button>
              )}
            </>
          )}
        </div>
        {menuNote && <p role="status" className="rounded-xl bg-secondary p-2 text-sm font-semibold">{menuNote}</p>}
        {isAdmin && group && !group.is_open && !isDm && (
          <button type="button" onClick={() => { if (window.confirm(t(u.newCodeAsk))) act(() => rotateInvite(id), t(u.newCodeDone)); }} className="self-start text-sm font-semibold text-muted-foreground underline">{t(u.newCode)}</button>
        )}
        {pinned && (
          <div className="flex items-start gap-2 rounded-xl border-2 border-violet-300 bg-violet-50 p-2.5 text-sm text-violet-950">
            <Pin aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1"><b>{t(u.pinned)}:</b> {pinned.body ?? t(u.pinnedMedia)}</span>
            {canPin && <button type="button" aria-label={t(u.unpin)} onClick={() => act(() => pinPost(id, null))}><X aria-hidden className="h-4 w-4" /></button>}
          </div>
        )}
        <p className="flex items-start gap-2 rounded-xl border bg-card p-2.5 text-sm"><ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{t(u.safety)}</p>
        {members.isLoading ? <Loading /> : members.error ? <LoadFailed onRetry={() => void members.refetch()} /> : !me ? (
          <JoinBox groupId={id} onDone={refresh} />
        ) : posts.isLoading ? <Loading /> : posts.error ? <LoadFailed onRetry={() => void posts.refetch()} /> : (
          <>
            <ol className="flex flex-col gap-3" aria-live="polite">
              {visible.length === 0 && <li className="rounded-xl bg-secondary p-4 text-center">{t(u.empty)}</li>}
              {visible.map((x) => (
                <PostItem key={x.id} post={x} mine={x.author_id === uid} name={names.get(x.author_id) ?? "Member"} isAdmin={isAdmin}
                  quoted={x.reply_to ? byId.get(x.reply_to) ? { name: names.get(byId.get(x.reply_to)!.author_id) ?? "Member", text: byId.get(x.reply_to)!.body ?? t(u.pinnedMedia) } : null : null}
                  onReply={() => setReplyTo(x)} canPin={canPin} pinned={group?.pinned_post === x.id} onPin={() => act(() => pinPost(id, group?.pinned_post === x.id ? null : x.id))}
                  onBlock={() => { if (window.confirm(t(u.blockAsk))) act(() => blockUser(x.author_id), t(u.blocked)); }}
                  reactions={(reactions.data ?? []).filter((r) => r.post_id === x.id)} uid={uid} onChange={refresh} />
              ))}
            </ol>
            <div ref={end} />
            {frozen ? (
              <div className="space-y-2 rounded-2xl border bg-card p-4 text-center">
                <p className="font-semibold">{t(errText("frozen"))}</p>
                {group?.frozen_by === uid && other && <button type="button" onClick={() => act(() => unblockUser(other.user_id))} className="min-h-11 rounded-full bg-violet-600 px-5 font-semibold text-white">{t(u.unblock)}</button>}
              </div>
            ) : (
              <Composer groupId={id} uid={uid} onSent={() => { setReplyTo(null); refresh(); }} replyTo={replyTo ? { id: replyTo.id, name: names.get(replyTo.author_id) ?? "Member", text: replyTo.body ?? t(u.pinnedMedia) } : null} onClearReply={() => setReplyTo(null)} />
            )}
            {isDm && other && !frozen && <button type="button" onClick={() => { if (window.confirm(t(u.blockAsk))) act(() => blockUser(other.user_id), t(u.blocked)); }} className="flex items-center gap-1 self-start text-sm font-semibold text-muted-foreground underline"><Ban aria-hidden className="h-4 w-4" />{t(u.block)}</button>}
            <button type="button" onClick={() => { if (window.confirm(t(u.leave) + "?")) void leaveGroup(id).then(refresh); }}
              className="self-start text-sm font-semibold text-muted-foreground underline">{t(u.leave)}</button>
          </>
        )}
      </main>
    </SiteShell>
  );
}

function JoinBox({ groupId, onDone }: { groupId: string; onDone: () => void }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  useEffect(() => setName(savedName()), []);
  const [err, setErr] = useState<string | null>(null);
  const problem = name.trim().length < 2 ? "bad_display" : textProblem(name);
  const join = useMutation({ mutationFn: () => joinGroup(groupId, name.trim()), onSuccess: () => { keepName(name.trim()); onDone(); }, onError: (e) => setErr(codeOf(e)) });
  return (
    <form className="space-y-3 rounded-2xl border bg-card p-4" onSubmit={(e) => { e.preventDefault(); join.mutate(); }}>
      <label className="block space-y-1 font-semibold">{t(u.yourName)}
        <input className="min-h-12 w-full rounded-xl border-2 border-input bg-background px-3" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
      </label>
      <button type="submit" disabled={!!problem || join.isPending} className="min-h-12 w-full rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50">{t(u.join)}</button>
      {err && <p role="alert" className="font-semibold text-destructive">{t(errText(err))}</p>}
    </form>
  );
}

function PostItem({ post, mine, name, isAdmin, reactions, uid, onChange, quoted, onReply, canPin, pinned, onPin, onBlock }: {
  post: Post; mine: boolean; name: string; isAdmin: boolean; reactions: { user_id: string; emoji: string }[]; uid: string; onChange: () => void;
  quoted: { name: string; text: string } | null; onReply: () => void; canPin: boolean; pinned: boolean; onPin: () => void; onBlock: () => void;
}) {
  const { t } = useLang();
  const [note, setNote] = useState<string | null>(null);
  const myEmoji = reactions.find((r) => r.user_id === uid)?.emoji ?? null;
  const counts = EMOJIS.map((e) => ({ e, n: reactions.filter((r) => r.emoji === e).length }));
  const act = (f: () => Promise<unknown>, done?: string) => void f().then(() => { if (done) setNote(done); onChange(); }).catch((e) => setNote(t(errText(codeOf(e)))));
  const embed = post.link_url ? youtubeEmbed(post.link_url) : null;
  return (
    <li className={`flex flex-col gap-2 rounded-2xl border p-3 ${mine ? "ml-8 border-violet-200 bg-violet-50" : "mr-8 bg-card"} ${post.hidden ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2"><Avatar name={mine ? "You" : name} size={28} /><strong>{mine ? "You" : name}</strong></span>
        <span className="text-muted-foreground">{time(post.created_at)}</span>
      </div>
      {post.hidden && <p className="flex items-center gap-1 text-sm font-semibold"><EyeOff aria-hidden className="h-4 w-4" /> {t(u.hiddenNote)}</p>}
      {quoted && <p className="rounded-lg border-l-4 border-fuchsia-400 bg-white/70 px-2 py-1 text-sm text-muted-foreground"><b>{quoted.name}:</b> {quoted.text.slice(0, 80)}</p>}
      {post.body && <p className="whitespace-pre-line break-words text-base">{post.body}</p>}
      {post.kind === "link" && post.link_url && (embed ? (
        <iframe title={siteName(post.link_url)} src={embed} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen
          className="aspect-video w-full rounded-xl border-0" />
      ) : (
        <a href={post.link_url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center rounded-xl bg-secondary px-3 font-semibold">
          {t(u.watch)} {siteName(post.link_url)} ↗
        </a>
      ))}
      {(post.kind === "photo" || post.kind === "clip" || post.kind === "voice") && <MediaView post={post} />}
      <div className="flex flex-wrap items-center gap-1.5">
        {counts.map(({ e, n }) => (
          <button key={e} type="button" aria-pressed={myEmoji === e} aria-label={`${e} ${n}`}
            onClick={() => act(() => react(post.id, myEmoji === e ? null : e))}
            className={`min-h-9 rounded-full border px-2.5 text-sm ${myEmoji === e ? "border-primary bg-primary/15" : "bg-background"}`}>
            {e}{n > 0 ? ` ${n}` : ""}
          </button>
        ))}
        <span className="flex-1" />
        <button type="button" aria-label={t(u.reply)} onClick={onReply} className="flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground"><Reply aria-hidden className="h-4 w-4" />{t(u.reply)}</button>
        {canPin && !post.hidden && <button type="button" aria-pressed={pinned} aria-label={pinned ? t(u.unpin) : t(u.pin)} onClick={onPin} className="flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground"><Pin aria-hidden className="h-4 w-4" />{pinned ? t(u.unpin) : t(u.pin)}</button>}
        {!mine && <button type="button" aria-label={t(u.block)} onClick={onBlock} className="flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground"><Ban aria-hidden className="h-4 w-4" />{t(u.block)}</button>}
        {!mine && <button type="button" onClick={() => act(() => report(post.id, "other"), t(u.reported))} className="flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground"><Flag aria-hidden className="h-4 w-4" />{t(u.report)}</button>}
        {mine && !post.hidden && <button type="button" onClick={() => act(() => hidePost(post.id, true))} className="flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground"><Trash2 aria-hidden className="h-4 w-4" />{t(u.remove)}</button>}
        {isAdmin && !mine && <button type="button" onClick={() => act(() => hidePost(post.id, !post.hidden))} className="flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground">{post.hidden ? <Eye aria-hidden className="h-4 w-4" /> : <EyeOff aria-hidden className="h-4 w-4" />}{t(post.hidden ? u.unhide : u.hide)}</button>}
      </div>
      {note && <p role="status" className="text-sm font-semibold">{note}</p>}
    </li>
  );
}

/** Photo / clip / voice: from this phone if kept; else from the 3-day online copy (then kept on this phone). */
function MediaView({ post }: { post: Post }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string | null>(null);
  const [onPhone, setOnPhone] = useState(false);
  const [busy, setBusy] = useState(false);
  const expired = !post.media_path || mediaExpired(post);
  useEffect(() => {
    let live = true; let made: string | null = null;
    void phoneGet(post.id).then((b) => {
      if (!live) return;
      if (b) { made = URL.createObjectURL(b); setUrl(made); setOnPhone(true); }
      else if (!expired && post.kind !== "clip") void load(); // photos and voice notes load at once; clips on tap (data)
    });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id]);
  async function load() {
    if (!post.media_path) return;
    setBusy(true);
    const b = await downloadMedia(post.media_path);
    setBusy(false);
    if (b) { await phonePut(post.id, b); setUrl(URL.createObjectURL(b)); setOnPhone(true); }
  }
  if (!url) {
    if (expired) return <p className="rounded-xl bg-secondary p-3 text-sm">{t(u.gone)}</p>;
    return <button type="button" onClick={() => void load()} disabled={busy} className="min-h-12 rounded-xl bg-secondary px-3 font-semibold">{busy ? "…" : `${t(u.load)} (${post.kind === "clip" ? t(u.clip) : post.kind === "voice" ? t(u.voice) : t(u.photo)})`}</button>;
  }
  return (
    <div className="space-y-1">
      {post.kind === "photo" && <img src={url} alt="" className="max-h-96 w-full rounded-xl object-contain" />}
      {post.kind === "clip" && <video src={url} controls playsInline className="max-h-96 w-full rounded-xl bg-black" />}
      {post.kind === "voice" && <audio src={url} controls className="w-full" />}
      {onPhone && <p className="text-xs text-muted-foreground">{t(u.onPhone)}</p>}
    </div>
  );
}

function Composer({ groupId, uid, onSent, replyTo, onClearReply }: { groupId: string; uid: string; onSent: () => void; replyTo: { id: string; name: string; text: string } | null; onClearReply: () => void }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);
  // Voice to text: say it in Telugu or English, the words land in the box for checking before Send.
  const [dictLang, setDictLang] = useState<"te" | "en">("te");
  const dict = useListen(dictLang, (s) => setText((old) => (old ? `${old} ${s}` : s).slice(0, 1000)));

  async function sendText() {
    const body = text.trim();
    if (!body) return;
    const bad = textProblem(body);
    if (bad) { setErr(bad); return; }
    const link = findLink(body);
    setBusy(true); setErr(null);
    try {
      await sendPost(groupId, link ? { kind: "link", body: body.replace(link, "").trim() || null, link, replyTo: replyTo?.id ?? null } : { kind: "text", body, replyTo: replyTo?.id ?? null });
      setText(""); onSent();
    } catch (e) { setErr(codeOf(e)); } finally { setBusy(false); }
  }
  async function sendFile(raw: Blob & { name?: string }, voice = false) {
    let file: Blob = raw;
    if ((raw.type || "").startsWith("image/") && raw instanceof File) file = await compressImage(raw, PHOTO).catch(() => raw);
    const info = mediaInfo({ type: file.type, size: file.size }, voice);
    if ("error" in info) { setErr(info.error === "empty" ? "other" : info.error); return; }
    const caption = text.trim();
    if (caption && textProblem(caption)) { setErr(textProblem(caption)); return; }
    const path = mediaPath(groupId, uid, info.ext);
    setBusy(true); setErr(null);
    try {
      await uploadMedia(path, file, info.type);
      try {
        const postId = await sendPost(groupId, { kind: info.kind, body: caption || null, mediaPath: path, mediaType: info.type, mediaBytes: file.size, replyTo: replyTo?.id ?? null });
        await phonePut(postId, file); // this phone keeps its own copy
        setText(""); onSent();
      } catch (e) { await removeMedia(path); throw e; }
    } catch (e) { setErr(codeOf(e)); } finally { setBusy(false); }
  }
  async function startVoice() {
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      chunks.current = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((x) => x.stop());
        if (timer.current) window.clearTimeout(timer.current);
        const type = (r.mimeType || "audio/webm").split(";")[0]!;
        const blob = new Blob(chunks.current, { type: type.startsWith("audio/") ? type : "audio/webm" });
        setRec(null);
        void sendFile(blob, true);
      };
      r.start();
      setRec(r);
      timer.current = window.setTimeout(() => { if (r.state === "recording") r.stop(); }, 60_000); // 1 minute max
    } catch { setErr("other"); }
  }
  const pick = (accept: string) => {
    const i = document.createElement("input");
    i.type = "file"; i.accept = accept;
    i.onchange = () => { const f = i.files?.[0]; if (f) void sendFile(f); };
    i.click();
  };

  return (
    <div className="sticky bottom-0 space-y-2 rounded-2xl border-2 border-violet-200 bg-card p-3 shadow-lg">
      {replyTo && (
        <p className="flex items-center gap-2 rounded-lg bg-fuchsia-50 px-2 py-1 text-sm"><Reply aria-hidden className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1 truncate"><b>{replyTo.name}:</b> {replyTo.text}</span>
          <button type="button" aria-label="Cancel reply" onClick={onClearReply}><X aria-hidden className="h-4 w-4" /></button></p>
      )}
      <label className="sr-only" htmlFor="gr-text">{t(u.message)}</label>
      <textarea id="gr-text" value={text} maxLength={1000} rows={2} onChange={(e) => setText(e.target.value)} placeholder={t(u.message)}
        className="w-full resize-none rounded-xl border-2 border-input bg-background p-3 text-base" />
      <div className="flex flex-wrap items-center gap-2 pr-16">
        <button type="button" onClick={() => pick("image/*")} disabled={busy || !!rec} className="flex min-h-11 items-center gap-1 rounded-full border px-3 text-sm font-semibold"><ImageIcon aria-hidden className="h-4 w-4" />{t(u.photo)}</button>
        <button type="button" onClick={() => pick("video/*")} disabled={busy || !!rec} className="flex min-h-11 items-center gap-1 rounded-full border px-3 text-sm font-semibold"><Video aria-hidden className="h-4 w-4" />{t(u.clip)}</button>
        {rec ? (
          <button type="button" onClick={() => rec.stop()} className="flex min-h-11 items-center gap-1 rounded-full bg-destructive px-3 text-sm font-semibold text-white"><Square aria-hidden className="h-4 w-4" />{t(u.stop)}</button>
        ) : (
          <button type="button" onClick={() => void startVoice()} disabled={busy} className="flex min-h-11 items-center gap-1 rounded-full border px-3 text-sm font-semibold"><Mic aria-hidden className="h-4 w-4" />{t(u.voice)}</button>
        )}
        <button type="button" aria-pressed={dict.listening} onClick={() => (dict.listening ? dict.stop() : dict.listen())} disabled={busy || !!rec}
          className={`flex min-h-11 items-center gap-1 rounded-full border px-3 text-sm font-semibold ${dict.listening ? "bg-fuchsia-600 text-white" : ""}`}><Mic aria-hidden className="h-4 w-4" />{t(u.dictate)}</button>
        <button type="button" onClick={() => setDictLang(dictLang === "te" ? "en" : "te")} aria-label="Language" className="min-h-11 rounded-full border px-3 text-sm font-semibold">{dictLang === "te" ? "తె" : "EN"}</button>
        <span className="flex-1" />
        <button type="button" onClick={() => void sendText()} disabled={busy || !text.trim()} className="flex min-h-11 items-center gap-1 rounded-full bg-violet-600 px-4 font-semibold text-white disabled:opacity-50"><Send aria-hidden className="h-4 w-4" />{busy ? t(u.sending) : t(u.send)}</button>
      </div>
      <OnlineAsk v={dict} />
      <p className="text-xs text-muted-foreground">{t(u.link)}</p>
      {err && <p role="alert" className="font-semibold text-destructive">{t(errText(err))}</p>}
    </div>
  );
}
