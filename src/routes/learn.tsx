import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLowData } from "@/lib/low-data";
import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome } from "@/components/task-nav";
import { netUi } from "@/lib/net-content";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { LocalVideoPlayer } from "@/components/local-video-player";
import { selectPublishedVideo } from "@/lib/local-video";
import { VIDEO_CATEGORIES, filterVideos, fmtTime, validateVideo, vErr, videoPath, vUi, type VideoErr, type VideoRow } from "@/lib/videos";

export const Route = createFileRoute("/learn")({
  head: () => ({
    meta: [
      { title: "Learning videos — Rx Fingertip" },
      { name: "description", content: "Short Telugu/English how-to clips for chemists, distributors, doctors and patients, played inside the app." },
      { property: "og:title", content: "Learning videos — Rx Fingertip" },
      { property: "og:description", content: "In-app educational video clips in Telugu and English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LearnPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const COLS = "id, title_en, title_te, desc_en, desc_te, category, file_path, mime_type, published, uploaded_by, created_at";

function LearnPage() {
  const { t } = useLang();
  const { session } = useSession();
  const [cat, setCat] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const vids = useQuery({
    queryKey: ["edu-videos", "public"],
    queryFn: async () => {
      const { data, error } = await supabase.from("edu_videos").select(COLS).eq("published", true).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as VideoRow[];
    },
  });
  const list = filterVideos(vids.data ?? [], cat);
  const current = selectPublishedVideo(list, selectedId);
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(vUi.title)}</h1>
        <p role="note" className="rounded-xl border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">{t(vUi.intro)}</p>
        <LocalVideoPlayer />
        <LowDataSwitch />
        <div role="group" aria-label={t(vUi.category)} className="flex flex-wrap gap-2">
          {["", ...VIDEO_CATEGORIES].map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
              className={`min-h-11 rounded-full border-2 border-primary px-4 font-semibold ${cat === c ? "bg-primary text-primary-foreground" : "text-primary"}`}>
              {t(c === "" ? vUi.all : vUi[c as keyof typeof vUi])}
            </button>
          ))}
        </div>
        {current && <Player key={current.id} v={current} />}
        {vids.isLoading && <Loading />}
        {vids.error && <LoadFailed message={vUi.loadFailed} onRetry={() => vids.refetch()} />}
        {vids.data && list.length === 0 && <p className="rounded-xl bg-muted p-4">{t(vUi.empty)}</p>}
        <ul className="space-y-3">
          {list.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => { setSelectedId(v.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="flex w-full items-start gap-3 rounded-2xl border-2 bg-card p-4 text-left">
                <Play className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0">
                  <span className="block break-words text-lg font-bold">{t({ en: v.title_en, te: v.title_te })}</span>
                  <span className="text-sm text-muted-foreground">{t(vUi[v.category])}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {session ? <Manage userId={session.user.id} /> : (
          <Link to="/auth" search={{ next: "/learn" }} className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary px-4 font-bold text-primary">{t(vUi.signIn)}</Link>
        )}
      </div>
    </SiteShell>
  );
}

function useSignedUrl(path: string, enabled = true) {
  return useQuery({
    queryKey: ["edu-url", path],
    enabled,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("edu-videos").createSignedUrl(path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

export function Player({ v }: { v: VideoRow }) {
  const { t } = useLang();
  const lowData = useLowData()[0];
  // In low-data mode nothing is downloaded (not even the link) until the user taps play once.
  const [started, setStarted] = useState(!lowData);
  const url = useSignedUrl(v.file_path, started);
  const ref = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [failed, setFailed] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [muted, setMuted] = useState(false);
  useEffect(() => setFailed(false), [url.data]);
  const toggle = () => {
    if (!started) { setStarted(true); return; }
    const el = ref.current; if (!el) return; if (el.paused) el.play().catch(() => setFailed(true)); else el.pause();
  };
  const full = () => { const el = box.current; if (!el) return; if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen?.().catch(() => ref.current?.requestFullscreen?.()); };
  return (
    <section aria-label={t({ en: v.title_en, te: v.title_te })} className="space-y-2 rounded-2xl border-2 border-primary bg-card p-3">
      <div ref={box} className="relative overflow-hidden rounded-xl bg-foreground">
        {!started && (
          <button type="button" onClick={toggle} className="grid aspect-video w-full place-items-center gap-2 p-4 text-center text-background">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-accent text-accent-foreground"><Play className="h-8 w-8" aria-hidden /></span>
            <span className="font-bold">{t({ en: v.title_en, te: v.title_te })}</span>
            <span className="text-sm opacity-80">{t(vUi.loadVideo)}</span>
          </button>
        )}
        {started && url.data && !failed && (
          <video ref={ref} src={url.data} playsInline preload={lowData ? "none" : "metadata"} muted={muted} className="aspect-video w-full"
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => { setDur(e.currentTarget.duration); setWaiting(false); }}
            onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)}
            onError={() => setFailed(true)} onClick={toggle} />
        )}
        {started && (url.isLoading || (waiting && !failed && url.data)) && <p className="absolute inset-0 grid place-items-center text-background">{t(vUi.loading)}</p>}
        {(url.error || failed) && <p role="alert" className="grid aspect-video place-items-center p-4 text-center text-background">{t(vUi.playFailed)}</p>}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={toggle} disabled={!url.data || failed} aria-label={t(playing ? vUi.pause : vUi.play)}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground disabled:opacity-50">
          {playing ? <Pause className="h-6 w-6" aria-hidden /> : <Play className="h-6 w-6" aria-hidden />}
        </button>
        <input type="range" min={0} max={dur || 0} step={0.1} value={time} aria-label={t(vUi.seek)} disabled={!dur}
          onChange={(e) => { const el = ref.current; if (el) el.currentTime = Number(e.target.value); setTime(Number(e.target.value)); }}
          className="min-w-0 flex-1 accent-primary" />
        <span className="shrink-0 text-sm tabular-nums">{fmtTime(time)} / {fmtTime(dur)}</span>
        <button type="button" onClick={() => setMuted((m) => !m)} aria-label={t(muted ? vUi.unmute : vUi.mute)} aria-pressed={muted}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-primary text-primary">
          {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
        </button>
        <button type="button" onClick={full} aria-label={t(vUi.fullscreen)} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-primary text-primary">
          <Maximize className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <h2 className="break-words text-xl font-bold">{t({ en: v.title_en, te: v.title_te })}</h2>
      {(v.desc_en || v.desc_te) && <p className="whitespace-pre-line break-words">{t({ en: v.desc_en || v.desc_te || "", te: v.desc_te || v.desc_en || "" })}</p>}
    </section>
  );
}

function Manage({ userId }: { userId: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const allowed = useQuery({ queryKey: ["can-publish", userId], queryFn: async () => { const { data, error } = await supabase.rpc("can_publish_videos"); if (error) throw error; return !!data; } });
  const mine = useQuery({
    queryKey: ["edu-videos", "mine", userId], enabled: allowed.data === true,
    queryFn: async () => { const { data, error } = await supabase.from("edu_videos").select(COLS).eq("uploaded_by", userId).order("created_at", { ascending: false }); if (error) throw error; return (data ?? []) as VideoRow[]; },
  });
  const [f, setF] = useState({ title_en: "", title_te: "", desc_en: "", desc_te: "", category: "chemist", rights: false });
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<VideoErr | "server" | null>(null);
  const [ok, setOk] = useState(false);
  const inv = () => qc.invalidateQueries({ queryKey: ["edu-videos"] });
  const upload = useMutation({
    mutationFn: async () => {
      const id = crypto.randomUUID();
      const path = videoPath(userId, id, file!.type);
      const up = await supabase.storage.from("edu-videos").upload(path, file!, { contentType: file!.type, upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase.from("edu_videos").insert({ id, title_en: f.title_en.trim(), title_te: f.title_te.trim(), desc_en: f.desc_en.trim() || null, desc_te: f.desc_te.trim() || null, category: f.category, file_path: path, mime_type: file!.type, published: false });
      if (error) { await supabase.storage.from("edu-videos").remove([path]); throw error; }
    },
    onSuccess: () => { setOk(true); setFile(null); setF({ ...f, title_en: "", title_te: "", desc_en: "", desc_te: "", rights: false }); inv(); },
    onError: () => setErr("server"),
  });
  const setPub = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => { const { error } = await supabase.from("edu_videos").update({ published }).eq("id", id); if (error) throw error; },
    onSuccess: inv,
    onError: () => setErr("server"),
  });
  const del = useMutation({
    mutationFn: async (v: VideoRow) => {
      const { error } = await supabase.from("edu_videos").delete().eq("id", v.id); if (error) throw error;
      await supabase.storage.from("edu-videos").remove([v.file_path]);
    },
    onSuccess: inv,
    onError: () => setErr("server"),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault(); setOk(false);
    const v = validateVideo({ ...f, file: file ? { type: file.type, size: file.size } : null });
    setErr(v); if (!v) upload.mutate();
  };
  return (
    <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
      <h2 className="text-xl font-bold">{t(vUi.manage)}</h2>
      <p className="text-sm">{t(vUi.manageNote)}</p>
      {allowed.data === false && <p role="note" className="rounded-xl bg-muted p-3">{t(vUi.notAllowed)}</p>}
      {allowed.data && (
        <>
          <form onSubmit={submit} className="space-y-2" noValidate>
            <label className="block">{t(vUi.titleEn)}<input className={input} value={f.title_en} maxLength={120} onChange={(e) => setF({ ...f, title_en: e.target.value })} /></label>
            <label className="block">{t(vUi.titleTe)}<input className={input} value={f.title_te} maxLength={160} onChange={(e) => setF({ ...f, title_te: e.target.value })} /></label>
            <label className="block">{t(vUi.descEn)}<textarea className={`${input} py-2`} rows={2} value={f.desc_en} onChange={(e) => setF({ ...f, desc_en: e.target.value })} /></label>
            <label className="block">{t(vUi.descTe)}<textarea className={`${input} py-2`} rows={2} value={f.desc_te} onChange={(e) => setF({ ...f, desc_te: e.target.value })} /></label>
            <label className="block">{t(vUi.category)}
              <select className={input} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
                {VIDEO_CATEGORIES.map((c) => <option key={c} value={c}>{t(vUi[c])}</option>)}
              </select>
            </label>
            <label className="block">{t(vUi.file)}<input type="file" accept="video/mp4,video/webm" className="block w-full min-w-0 py-2" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={f.rights} onChange={(e) => setF({ ...f, rights: e.target.checked })} />{t(vUi.rights)}</label>
            {err && <p role="alert" className="text-destructive">{err === "server" ? t(netUi.saveFailed) : t(vErr[err])}</p>}
            {ok && <p role="status" className="font-semibold text-primary">{t(vUi.saved)}</p>}
            <button type="submit" disabled={upload.isPending} className="min-h-12 w-full rounded-xl bg-accent px-4 font-bold text-accent-foreground disabled:opacity-60">{t(upload.isPending ? vUi.uploading : vUi.upload)}</button>
          </form>
          <h3 className="pt-2 text-lg font-bold">{t(vUi.mine)}</h3>
          <ul className="space-y-2">
            {(mine.data ?? []).map((v) => (
              <li key={v.id} className="space-y-2 rounded-xl border-2 p-3">
                <p className="break-words font-bold">{t({ en: v.title_en, te: v.title_te })}</p>
                <p className="text-sm">{t(vUi[v.category])} · {t(v.published ? vUi.live : vUi.draft)}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setPub.mutate({ id: v.id, published: !v.published })} className="min-h-11 rounded-lg bg-primary px-3 font-semibold text-primary-foreground">{t(v.published ? vUi.unpublish : vUi.publish)}</button>
                  <button type="button" onClick={() => { if (confirm(t(vUi.del) + "?")) del.mutate(v); }} className="min-h-11 rounded-lg border-2 border-destructive px-3 font-semibold text-destructive">{t(vUi.del)}</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function LowDataSwitch() {
  const { t } = useLang();
  const [on, set] = useLowData();
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-xl border bg-card px-3">
      <input type="checkbox" className="h-5 w-5 accent-primary" checked={on} onChange={(e) => set(e.target.checked)} />
      <span className="min-w-0">
        <span className="block font-semibold">{t(vUi.lowData)}</span>
        <span className="block text-sm text-muted-foreground">{t(vUi.lowDataNote)}</span>
      </span>
    </label>
  );
}

