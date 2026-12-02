// Kids' Corner media that stays on this phone: the family's photos (people, pets, instruments) and videos (their own or
// forwarded on WhatsApp). Kept in the phone's own storage (lib/phone-papers.ts), never uploaded, so they cost Fingertip
// nothing and nobody outside the family sees them. Plus today's show from YouTube, played in YouTube's own player.
import { useEffect, useState } from "react";
import { PaperViewer } from "@/components/paper-viewer";
import { useLang } from "@/lib/i18n";
import { WHATSAPP_BOT_NUMBER } from "@/lib/launch-flags";
import { KIDS_SHELF, kidsUi as u, WEEK, weekdayIST, youtubeEmbed } from "@/lib/kids-corner";
import { addPapers, getPaper, kindOf, listPapers, playType, removePaper, shelfBytes, sizeText, type PaperInfo } from "@/lib/phone-papers";
import type { Person } from "./friends-stage";
import { bigBtn, Listen } from "./kids-games";

/** The family's media on this phone, with its photos ready to show. Reloads when `version` changes. */
export function useKidsMedia(version: number) {
  const [items, setItems] = useState<PaperInfo[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  useEffect(() => {
    let live = true;
    const urls: string[] = [];
    void listPapers(KIDS_SHELF).then(async (list) => {
      if (!live) return;
      setItems(list);
      const photos = list.filter((x) => kindOf(x) === "photo").slice(0, 6);
      const ready: Person[] = [];
      for (const ph of photos) {
        const f = await getPaper(ph.id).catch(() => undefined);
        if (!f) continue;
        const url = URL.createObjectURL(new Blob([f.blob], { type: f.type.startsWith("image/") ? f.type : "image/jpeg" }));
        urls.push(url);
        ready.push({ id: ph.id, url, name: ph.note ?? "" });
      }
      if (live) setPeople(ready);
      else urls.forEach((x) => URL.revokeObjectURL(x));
    }).catch(() => { if (live) { setItems([]); setPeople([]); } });
    return () => { live = false; urls.forEach((x) => URL.revokeObjectURL(x)); };
  }, [version]);
  return { items, people, videos: items.filter((x) => playType(x)?.media === "video") };
}

/** Today's theme in the Channel, today's YouTube show (when a parent saved one) and the family's videos. */
export function Watch({ showId, videos, onHome }: { showId: string | null; videos: PaperInfo[]; onHome: () => void }) {
  const { t } = useLang();
  const day = WEEK[weekdayIST()]!;
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-3xl border-4 border-white bg-teal-100 p-5 shadow-md">
        <p className="text-sm font-bold text-teal-800">{t(u.todayTheme)}</p>
        <p className="text-2xl font-extrabold text-teal-950"><span aria-hidden>{day.icon}</span> {t(day.theme)}</p>
        <p className="text-lg font-bold text-teal-900">{t(u.yourPart)}: {t(day.part)}</p>
        <Listen text={`${t(day.theme)}. ${t(day.part)}`} />
      </div>
      {showId && (
        <div className="overflow-hidden rounded-3xl border-4 border-white bg-black shadow-md">
          <iframe src={youtubeEmbed(showId)} title={t(u.show)} className="aspect-video w-full" loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        </div>
      )}
      <div className="space-y-3 rounded-3xl border-4 border-white bg-white/80 p-4 shadow-md">
        <p className="text-lg font-extrabold">🎬 {t(u.myVideos)}</p>
        {!videos.length && <p className="text-base font-semibold text-slate-600">{t(u.noVideos)}</p>}
        <div className="grid grid-cols-2 gap-3">
          {videos.map((v, n) => (
            <button key={v.id} type="button" onClick={() => setOpen(open === v.id ? null : v.id)}
              className={`flex min-h-20 flex-col items-center justify-center rounded-2xl text-4xl shadow-sm ${open === v.id ? "bg-fuchsia-200" : "bg-sky-100"}`}>
              <span aria-hidden>▶️</span>
              <span className="max-w-full truncate px-2 text-xs font-bold text-slate-700">{v.note || `${n + 1}`}</span>
            </button>
          ))}
        </div>
        {open && <PaperViewer key={open} id={open} name={videos.find((v) => v.id === open)?.note || t(u.myVideos)} />}
      </div>
      <button type="button" onClick={onHome} className={`${bigBtn} w-full bg-white text-slate-800`}>🏠 {t(u.home)}</button>
    </div>
  );
}

const pick = "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-primary px-2 text-sm font-semibold text-primary";

/** The grown-ups' corner: add photos and videos (kept on this phone), save today's show link, delete everything. */
export function ParentCorner({ items, showLink, onShow, onChanged, onWipe, onHome }: {
  items: PaperInfo[]; showLink: string; onShow: (link: string) => string | null; onChanged: () => void; onWipe: () => Promise<void>; onHome: () => void;
}) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [link, setLink] = useState(showLink);
  useEffect(() => setLink(showLink), [showLink]);
  const add = async (list: FileList | null, input: HTMLInputElement, want: "photo" | "video") => {
    const files = Array.from(list ?? []).filter((f) => (want === "photo" ? kindOf(f) === "photo" : playType(f)?.media === "video"));
    const skipped = (list?.length ?? 0) - files.length;
    input.value = "";
    if (!files.length) { setMsg(t(u.refused)); return; }
    try {
      await addPapers(KIDS_SHELF, files, { category: want, note: want === "photo" ? name : "" });
      setName("");
      setMsg(skipped ? t(u.refused) : null);
      onChanged();
    } catch {
      setMsg(t(u.full));
    }
  };
  const remove = async (id: string) => { await removePaper(id).catch(() => undefined); onChanged(); };
  return (
    <div className="space-y-4 rounded-3xl bg-white p-4 text-slate-900 shadow-md">
      <h2 className="text-xl font-bold">👨‍👩‍👧 {t(u.parent)}</h2>

      <section className="space-y-2">
        <p className="font-semibold">{t(u.addPhoto)}</p>
        <input value={name} onChange={(e) => setName(e.target.value.slice(0, 30))} placeholder={t(u.whose)} aria-label={t(u.whose)}
          className="min-h-12 w-full rounded-xl border border-input px-3" />
        <div className="grid grid-cols-2 gap-2">
          <label className={pick}>📷 {t(u.camera)}<input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => void add(e.target.files, e.target, "photo")} /></label>
          <label className={pick}>🖼️ {t(u.gallery)}<input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void add(e.target.files, e.target, "photo")} /></label>
        </div>
      </section>

      <section className="space-y-2">
        <p className="font-semibold">{t(u.addVideo)}</p>
        <div className="grid grid-cols-2 gap-2">
          <label className={pick}>🎥 {t(u.record)}<input type="file" accept="video/*" capture="environment" className="sr-only" onChange={(e) => void add(e.target.files, e.target, "video")} /></label>
          <label className={pick}>🖼️ {t(u.gallery)}<input type="file" accept="video/*" multiple className="sr-only" onChange={(e) => void add(e.target.files, e.target, "video")} /></label>
        </div>
      </section>
      {msg && <p role="status" className="rounded-lg bg-fuchsia-100 p-2 text-sm font-semibold">{msg}</p>}

      {items.length > 0 && (
        <section className="space-y-2">
          <p className="text-sm text-slate-600">{t(u.onPhone)} {sizeText(shelfBytes(items))}</p>
          <ul className="space-y-2">
            {items.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2 rounded-xl border border-border p-2">
                <span className="truncate text-sm font-semibold">{kindOf(x) === "photo" ? "🖼️" : "🎬"} {x.note || x.name}</span>
                <button type="button" onClick={() => void remove(x.id)} className="min-h-10 shrink-0 rounded-lg border border-destructive px-3 text-sm font-semibold text-destructive">{t(u.remove)}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <p className="font-semibold">{t(u.showLink)}</p>
        <div className="flex gap-2">
          <input value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" placeholder="https://youtu.be/…" aria-label={t(u.showLink)}
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-input px-3" />
          <button type="button" onClick={() => setMsg(onShow(link))} className="min-h-12 rounded-xl bg-primary px-4 font-bold text-primary-foreground">{t(u.showSave)}</button>
        </div>
        {showLink && <button type="button" onClick={() => { setLink(""); setMsg(onShow("")); }} className="text-sm font-semibold text-destructive underline">{t(u.showClear)}</button>}
        <p className="text-xs text-slate-600">{t(u.showData)}</p>
      </section>

      <a href={`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=KIDS`} className="flex min-h-12 items-center justify-center rounded-xl bg-[#1f9d55] px-3 text-center font-bold text-white">💬 {t(u.onWhatsApp)}</a>

      <button type="button" onClick={() => { if (window.confirm(t(u.wipeAsk))) void onWipe().then(() => setMsg(t(u.wiped))); }}
        className="min-h-12 w-full rounded-xl border-2 border-destructive px-3 text-sm font-semibold text-destructive">🗑️ {t(u.wipe)}</button>
      <button type="button" onClick={onHome} className={`${bigBtn} w-full bg-sky-100 text-slate-800`}>🏠 {t(u.home)}</button>
    </div>
  );
}
