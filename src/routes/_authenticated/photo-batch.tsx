import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Camera, ImagePlus, Mic, Trash2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Loading, LoadFailed } from "@/components/net-status";
import { SharedFilesBanner } from "@/components/shared-files-banner";
import { SHARE_IMAGE_TYPES } from "@/lib/shared-files";
import { BackHome, NotMember } from "@/components/task-nav";
import { useMyShops, ShopPicker } from "@/hooks/use-my-shops";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, PHOTO } from "@/lib/image-compress";
import { uploadExtension } from "@/lib/document-upload";
import { blankDetails, isAlreadyUploaded, type CapturePhoto } from "@/lib/chemist-capture";
import { captureKey, clearDraftLocal, loadDraft, saveDraftLocal, type StoredPhoto } from "@/lib/capture-store";
import { checkUi } from "@/lib/photo-check";
import { compareUi } from "@/lib/reader-compare";
import { shareLeft, shareUi } from "@/lib/claude-share";
import { startReading } from "@/lib/label-reader";
import { arrangeSelection, batchUi as u, canAddPhoto, inParallel, markFor, pickReader, productFiles, READER_CHOICE_KEY, readerChoiceFrom, UPLOAD_AT_ONCE, type ReaderChoice, type ReaderStatus, consentFromText, inTakenOrder, MAX_PHOTOS_PER_PRODUCT, photoCount, readyGroups, sidesFor, type Arrange, type BatchGroup } from "@/lib/photo-batch";

export const Route = createFileRoute("/_authenticated/photo-batch")({
  validateSearch: (search: Record<string, unknown>): { shop?: string } =>
    typeof search["shop"] === "string" ? { shop: search["shop"] } : {},
  component: PhotoBatchPage,
});

type Recognition = {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void;
};
function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Saved = { groups: BatchGroup[]; done: string[] };

/** Small preview (about 240 px) so 100 thumbnails stay light on a budget phone. Falls back to the photo itself. */
async function makeThumb(file: File): Promise<string> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 240 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.7));
    return URL.createObjectURL(blob ?? file);
  } catch {
    return URL.createObjectURL(file);
  }
}

function PhotoBatchPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const { session, ready } = useSession();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const { shop } = Route.useSearch();
  const selected = picked ?? shop;
  const biz = list.find((member) => member.business_id === selected)?.business_id ?? list[0]?.business_id;
  const user = session?.user.id;
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        {!ready || shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} /> : !biz || !user ? (
          <NotMember message={u.noShop} />
        ) : (
          <>
            <ShopPicker list={list} value={biz} onChange={setPicked} />
            <Batch key={`${user}:${biz}`} biz={biz} user={user} />
          </>
        )}
      </main>
    </SiteShell>
  );
}

function Batch({ biz, user }: { biz: string; user: string }) {
  const { t, lang } = useLang();
  const storeKey = captureKey(biz, "product-batch", user);
  // Each photo is stored once under its own key; the batch record holds only the grouping (no photo bytes),
  // so adding the 100th photo is as quick as adding the first.
  const photoKey = (id: string) => `${storeKey}:photo:${id}`;
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());
  const [groups, setGroups] = useState<BatchGroup[]>([{ id: crypto.randomUUID(), photoIds: [] }]);
  const [files, setFiles] = useState<Map<string, File>>(new Map());
  const [done, setDone] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState<{ en: string; te: string } | null>(null);
  const [reply, setReply] = useState("");
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const uploading = useRef(false);
  const picking = useRef(false);
  const [progress, setProgress] = useState("");
  const [finished, setFinished] = useState(false);
  const [failed, setFailed] = useState(false);
  // Reading the labels with AI is the person's choice, remembered on this phone (default: on).
  const [saved, setSaved] = useState<ReaderChoice>(() => { try { return readerChoiceFrom(localStorage.getItem(READER_CHOICE_KEY)); } catch { return "openai"; } });
  function chooseReader(r: ReaderChoice) { setSaved(r); try { localStorage.setItem(READER_CHOICE_KEY, r); } catch { /* storage blocked */ } }
  // Which readers have their key set up (yes/no only). Until a paid key is added, free Gemma is selected.
  const [status, setStatus] = useState<ReaderStatus | null>(null);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = (await supabase.auth.getSession()).data.session?.access_token;
        if (!token) return;
        const res = await fetch("/api/reader-status", { headers: { authorization: `Bearer ${token}` } });
        const json = (await res.json().catch(() => null)) as { ok?: boolean; readers?: ReaderStatus } | null;
        if (active && json?.ok && json.readers) setStatus(json.readers);
      } catch { /* offline: the saved choice is shown unchanged */ }
    })();
    return () => { active = false; };
  }, []);
  const reader = pickReader(saved, status);
  const aiRead = reader !== "off";
  // This shop's Claude share for the month (none shown when the counter is not installed yet).
  const [share, setShare] = useState<{ used: number; monthly_limit: number } | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.rpc("my_claude_read_share", { p_business: biz }).then(({ data }) => { if (active) setShare(data?.[0] ?? null); });
    return () => { active = false; };
  }, [biz, finished]);
  const rec = useRef<Recognition | null>(null);
  // Labels chosen for AI earlier (e.g. before the app was closed) carry on reading as soon as this page opens.
  useEffect(() => { startReading(user, biz); }, [user, biz]);

  // Restore an unsent batch kept on this phone.
  useEffect(() => {
    let active = true;
    void (async () => {
      const v = await loadDraft<Saved>(storeKey);
      const ids = v?.details.groups.flatMap((g) => g.photoIds) ?? [];
      if (v && ids.length) {
        const restored = new Map<string, File>();
        const pics = new Map<string, string>();
        for (const id of ids) {
          const p = await loadDraft<Record<string, never>>(photoKey(id));
          const file = p?.local[0]?.file;
          if (file) { restored.set(id, file); pics.set(id, await makeThumb(file)); }
        }
        if (!active) return;
        // Keep missing sides visible and block uploading until the person replaces or removes them.
        setGroups(v.details.groups);
        setDone(v.details.done ?? []);
        setFiles(restored);
        setThumbs(pics);
        const missing = v.details.groups.some((g) => !(v.details.done ?? []).includes(g.id) && g.photoIds.some((id) => !restored.has(id)));
        if (missing) setNote(u.missingPhoto);
        else if (restored.size) setNote(u.restored);
      }
      if (active) setLoaded(true);
    })();
    return () => { active = false; };
  }, [storeKey]);

  // Keep the batch on the phone after every change, so a closed browser loses nothing.
  useEffect(() => {
    if (!loaded || finished) return;
    void saveDraftLocal<Saved>(storeKey, { id: storeKey, details: { groups, done }, local: [], pickingAt: null }).then((kept) => { if (!kept) setNote(u.localSaveFailed); });
  }, [loaded, finished, groups, done, storeKey]);

  useEffect(() => () => { const r = rec.current; if (r) { r.onresult = null; r.onerror = null; r.onend = null; r.stop(); } }, []);

  const total = photoCount(groups);
  const products = readyGroups(groups).filter((group) => !done.includes(group.id)).length;
  const waitingPhotos = photoCount(groups.filter((group) => !done.includes(group.id)));
  const check = canAddPhoto(groups);

  const groupsRef = useRef(groups);
  useEffect(() => { groupsRef.current = groups; }, [groups]);

  /** Shrinks one photo and keeps it on this phone; returns its id. */
  async function keepPhoto(raw: File, id: string = crypto.randomUUID()): Promise<string> {
    const file = await compressImage(raw, PHOTO);
    const photo: StoredPhoto = { id, side: "batch", file };
    if (!await saveDraftLocal(photoKey(id), { id, details: {}, local: [photo], pickingAt: null })) throw new Error("local_storage");
    const thumb = await makeThumb(file);
    setThumbs((m) => new Map(m).set(id, thumb));
    setFiles((m) => new Map(m).set(id, file));
    return id;
  }

  /** Camera (one photo) goes into the current product. */
  async function addFiles(list: FileList | File[] | null) {
    if (!list?.length || picking.current || uploading.current || done.includes(groupsRef.current.at(-1)?.id ?? "")) return;
    const selected = Array.from(list);
    picking.current = true;
    setPreparing("1/1");
    setNote(null);
    try { for (const raw of selected) {
      if (canAddPhoto(groupsRef.current) !== "ok") break;
      const id = await keepPhoto(raw);
      setGroups((gs) => {
        const next = gs.map((g, i) => (i === gs.length - 1 ? { ...g, photoIds: [...g.photoIds, id] } : g));
        groupsRef.current = next;
        return next;
      });
    } } catch (e) { setNote(e instanceof Error && e.message === "local_storage" ? u.localSaveFailed : u.prepareFailed); }
    finally { picking.current = false; setPreparing(""); }
  }

  // Many photos picked from the gallery or Files: ask how they are arranged, then split them into products.
  const [pending, setPending] = useState<File[] | null>(null);
  const [preparing, setPreparing] = useState("");
  function pickMany(list: FileList | File[] | null) {
    if (!list?.length) return;
    setNote(null);
    const files = inTakenOrder(Array.from(list).filter((f) => f.type.startsWith("image/") || SHARE_IMAGE_TYPES.includes(f.type)));
    if (!files.length) return;
    if (files.length === 1 && !done.includes(groupsRef.current.at(-1)?.id ?? "")) { void addFiles(files); return; }
    setPending(files);
  }
  const fits = (mode: Arrange) => !!pending && arrangeSelection(groupsRef.current, pending.map((_, i) => `p${i}`), mode, () => "x") !== null;
  async function arrange(mode: Arrange) {
    if (picking.current || uploading.current || (mode === "current" && done.includes(groupsRef.current.at(-1)?.id ?? ""))) return;
    const files = pending;
    setPending(null);
    if (!files) return;
    const ids: string[] = files.map(() => crypto.randomUUID());
    const plan = arrangeSelection(groupsRef.current, ids, mode, () => crypto.randomUUID());
    if (!plan) { setNote(u.tooMany); return; }
    picking.current = true;
    const kept = new Set<string>();
    try {
      for (const [i, raw] of files.entries()) {
        setPreparing(`${i + 1}/${files.length}`);
        const id = ids[i]!;
        await keepPhoto(raw, id);
        kept.add(id);
        // Show (and save) products as their photos become ready, so an interruption keeps what is done.
        const next = plan
          .map((g) => ({ ...g, photoIds: g.photoIds.filter((x) => !ids.includes(x) || kept.has(x)) }))
          .filter((g, gi) => g.photoIds.length > 0 || gi === plan.length - 1);
        groupsRef.current = next;
        setGroups(next);
      }
    } catch (e) { setNote(e instanceof Error && e.message === "local_storage" ? u.localSaveFailed : u.prepareFailed); }
    finally {
      picking.current = false;
      setPreparing("");
    }
  }

  function nextProduct() {
    setGroups((gs) => (gs[gs.length - 1]?.photoIds.length ? [...gs, { id: crypto.randomUUID(), photoIds: [] }] : gs));
  }
  async function replaceMissing(id: string, file: File | undefined) {
    if (!file || picking.current || uploading.current) return;
    picking.current = true; setPreparing("1/1");
    try { await keepPhoto(file, id); setNote(u.restored); }
    catch (e) { setNote(e instanceof Error && e.message === "local_storage" ? u.localSaveFailed : u.prepareFailed); }
    finally { picking.current = false; setPreparing(""); }
  }
  function removePhoto(groupId: string, photoId: string) {
    setGroups((gs) => gs.map((g) => (g.id === groupId ? { ...g, photoIds: g.photoIds.filter((x) => x !== photoId) } : g)));
    setFiles((m) => { const n = new Map(m); n.delete(photoId); return n; });
    setThumbs((m) => { const url = m.get(photoId); if (url) URL.revokeObjectURL(url); const n = new Map(m); n.delete(photoId); return n; });
    void clearDraftLocal(photoKey(photoId));
  }

  function decide(text: string) {
    const c = consentFromText(text);
    if (c === "yes") void upload();
    else setNote(c === "no" ? u.waiting : u.unclear);
  }
  function submit(e: FormEvent) { e.preventDefault(); decide(reply); }
  function listen() {
    const R = getRecognition();
    if (!R) { setNote(u.noVoice); return; }
    const r = new R();
    rec.current = r;
    r.lang = lang === "te" ? "te-IN" : "en-IN";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      setHeard(said);
      setReply(said);
      decide(said);
    };
    r.onerror = () => setNote(u.noVoice);
    r.onend = () => setListening(false);
    setListening(true);
    setNote(null);
    setHeard("");
    try { r.start(); } catch { setListening(false); setNote(u.noVoice); }
  }

  async function uploadOnce(path: string, file: File) {
    const bucket = supabase.storage.from("chemist-captures");
    const up = await bucket.upload(path, file, { upsert: false, contentType: file.type });
    if (!up.error || isAlreadyUploaded(up.error as { message?: string; error?: string; statusCode?: string })) return;
    throw up.error;
  }

  // One consent uploads every product. Each product is its own draft, so a retry skips finished ones.
  async function upload() {
    if (uploading.current || picking.current || preparing || pending) return;
    uploading.current = true;
    setBusy(true); setFailed(false); setNote(null);
    const todo = readyGroups(groups).filter((g) => !done.includes(g.id));
    let n = 0;
    setProgress(`0/${todo.length}`);
    try {
      // Validate the complete batch before creating a server draft or clearing any local originals.
      const uploads = todo.map((g) => ({ group: g, files: productFiles(g, files) }));
      // A few products go up at the same time; each product's AI reading starts as soon as it is saved,
      // while the rest are still uploading (shared background reader, lib/label-reader.ts).
      await inParallel(uploads, UPLOAD_AT_ONCE, async ({ group: g, files: originals }) => {
        const details = { ...blankDetails(), back_not_applicable: g.photoIds.length < 2, ...(markFor(reader) ? { ai: markFor(reader)! } : {}) };
        const save = async (photos: CapturePhoto[]) => {
          const { error } = await supabase.rpc("save_chemist_capture", { p_id: g.id, p_business: biz, p_operation: "product", p_photos: photos as never, p_details: JSON.parse(JSON.stringify(details)) });
          if (error) throw error;
        };
        await save([]);
        const sides = sidesFor(g.photoIds.length);
        const photos: CapturePhoto[] = [];
        for (const [i, pid] of g.photoIds.entries()) {
          const file = originals[i]!;
          const path = `${biz}/${g.id}/${pid}.${uploadExtension(file.type)}`;
          await uploadOnce(path, file);
          photos.push({ path, name: file.name, type: file.type, side: sides[i]!, size: file.size });
        }
        await save(photos);
        setDone((d) => [...d, g.id]);
        setProgress(`${++n}/${todo.length}`);
        if (aiRead) startReading(user, biz);
      });
      await Promise.all([...files.keys()].map((id) => clearDraftLocal(photoKey(id))));
      await clearDraftLocal(storeKey);
      for (const url of thumbs.values()) URL.revokeObjectURL(url);
      setThumbs(new Map());
      setFinished(true);
      setGroups([{ id: crypto.randomUUID(), photoIds: [] }]);
      setFiles(new Map());
      setDone([]);
      setReply("");
    } catch (error) {
      setFailed(true);
      if (error instanceof Error && error.message === "missing_photo") setNote(u.missingPhoto);
    } finally {
      uploading.current = false;
      setBusy(false);
      setProgress("");
    }
  }


  if (!loaded) return <Loading />;
  if (finished) {
    return (
      <div role="status" className="space-y-3 rounded-lg border-2 border-primary bg-primary/5 p-4">
        <p className="font-semibold">{t(u.done)}</p>
        <Button asChild className="min-h-12 w-full text-lg"><Link to="/photo-check" search={{ shop: biz }}>{t(checkUi.goCheck)} →</Link></Button>
        <Button variant="outline" className="min-h-12 w-full" onClick={() => setFinished(false)}>{t(u.addMore)}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {note && <p role="status" className="rounded-lg border-2 border-accent bg-accent/15 p-3 font-semibold">{t(note)}</p>}
      <p className="text-lg font-bold">{products} {t(u.waitingProducts)} · {waitingPhotos} {t(u.photosOf)}</p>

      <Button asChild variant="outline" className="min-h-12 w-full">
        <Link to="/photo-check" search={{ shop: biz }}>{t(checkUi.goCheck)} →</Link>
      </Button>

      <ol className="space-y-4">
        {groups.map((g, gi) => (
          <li key={g.id} className="space-y-2 rounded-lg border-2 border-input p-3">
            <p className="font-bold">{t(u.product)} {gi + 1}{done.includes(g.id) ? " ✓" : ""}</p>
            <div className="grid grid-cols-3 gap-2">
              {g.photoIds.map((pid, pi) => (
                <div key={pid} className="relative">
                  <img src={thumbs.get(pid)} alt={`${t(u.product)} ${gi + 1} · ${pi + 1}`} className="h-24 w-full rounded border object-cover" loading="lazy" decoding="async" />
                  {!files.has(pid) && !done.includes(g.id) && <label className="mt-1 flex min-h-12 cursor-pointer items-center rounded border-2 border-input p-2 text-sm font-semibold">
                    {t(u.replaceMissing)}
                    <input type="file" accept="image/*" className="sr-only" disabled={busy || !!preparing} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void replaceMissing(pid, file); }} />
                  </label>}
                  {!busy && !done.includes(g.id) && (
                    <button type="button" aria-label={t(u.remove)} onClick={() => removePhoto(g.id, pid)} className="absolute right-1 top-1 rounded-full bg-background/90 p-1">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ol>

      {check === "product_full" && <p role="alert" className="font-semibold text-destructive">{t(u.productFull)}</p>}
      {check === "batch_full" && <p role="alert" className="font-semibold text-destructive">{t(u.batchFull)}</p>}

      <div className="grid grid-cols-2 gap-2">
        <label className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-3 text-lg font-semibold text-primary-foreground ${busy || preparing || pending || done.includes(groups.at(-1)?.id ?? "") || check !== "ok" ? "pointer-events-none opacity-50" : ""}`}>
          <Camera /> {t(u.takePhoto)}
          <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy || !!preparing || !!pending || done.includes(groups.at(-1)?.id ?? "") || check !== "ok"} onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
        </label>
        <label className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-input px-3 text-center font-semibold ${busy || preparing || check === "batch_full" ? "pointer-events-none opacity-50" : ""}`}>
          <ImagePlus /> {t(u.fromFiles)}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={busy || !!preparing || check === "batch_full"} onChange={(e) => { pickMany(e.target.files); e.target.value = ""; }} />
        </label>
      </div>
      {/* Photos shared from Google Photos, WhatsApp, Gallery, Files... via the phone's Share menu. */}
      {!pending && !preparing && !busy && <SharedFilesBanner max={100} onUse={(shared) => pickMany(shared)} />}
      {preparing && <p role="status" className="font-semibold">{t(u.preparing)} {preparing}</p>}
      {pending && (
        <section role="dialog" aria-label={t(u.arrangeTitle)} className="space-y-3 rounded-lg border-2 border-primary bg-primary/5 p-4">
          <h2 className="text-xl font-bold">{t(u.arrangeTitle)}</h2>
          <p>{pending.length} {t(u.picked)}</p>
          {fits("one") && (
            <Button className="h-auto min-h-12 w-full whitespace-normal" onClick={() => void arrange("one")}>
              {t(u.arrangeOne)} → {pending.length} {t(u.makesProducts)}
            </Button>
          )}
          {fits("two") && (
            <Button className="h-auto min-h-12 w-full whitespace-normal" onClick={() => void arrange("two")}>
              {t(u.arrangeTwo)} → {Math.ceil(pending.length / 2)} {t(u.makesProducts)}
            </Button>
          )}
          {pending.length <= MAX_PHOTOS_PER_PRODUCT && !done.includes(groups.at(-1)?.id ?? "") && fits("current") && (
            <Button variant="outline" className="h-auto min-h-12 w-full whitespace-normal" onClick={() => void arrange("current")}>
              {t(u.arrangeCurrent)}
            </Button>
          )}
          {!fits("one") && !fits("two") && !fits("current") && <p role="alert" className="font-semibold text-destructive">{t(u.tooMany)}</p>}
          <Button variant="ghost" className="w-full" onClick={() => setPending(null)}>{t(u.cancel)}</Button>
        </section>
      )}
      <p className="rounded-lg bg-muted p-3 text-sm">{t(u.shareHelp)}</p>
      {done.includes(groups.at(-1)?.id ?? "") && <p role="status">{t(u.uploadedProduct)}</p>}
      <Button variant="outline" className="min-h-12 w-full text-lg" disabled={busy || !!preparing || !groups[groups.length - 1]?.photoIds.length} onClick={nextProduct}>
        {t(u.nextProduct)} →
      </Button>

      {total > 0 && (
        <section className="space-y-3 rounded-lg border-2 border-primary p-4">
          <h2 className="text-xl font-bold">{t(u.consentTitle)} ({products} · {waitingPhotos})</h2>
          <p className="text-sm">{t(u.consentHelp)}</p>
          <fieldset className="space-y-2 rounded-lg bg-muted p-3 text-sm">
            <legend className="font-semibold">{t(u.readerTitle)}</legend>
            {([["openai", u.readerOpenai], ["claude", u.readerClaude], ["gemma", u.readerGemma], ["compare", compareUi.choice], ["off", u.readerOff]] as const).map(([value, text]) => (
              <label key={value} className="flex min-h-11 items-start gap-3">
                <input type="radio" name="reader" className="mt-0.5 h-5 w-5 shrink-0" checked={reader === value} disabled={busy || (!!status && (value === "openai" || value === "claude") && !status[value])} onChange={() => chooseReader(value)} />
                <span>{t(text)}{status && (value === "openai" || value === "claude") && !status[value] ? <><br /><i>{t(u.notSetUp)}</i></> : null}{(value === "openai" || value === "claude") && share && status?.[value] ? <><br /><b>{shareLeft(share.used, share.monthly_limit)} {t(shareUi.left)}</b></> : null}</span>
              </label>
            ))}
            {(reader === "openai" || reader === "claude" || reader === "compare") && share && shareLeft(share.used, share.monthly_limit) === 0 && (
              <p role="status" className="font-semibold">{t(shareUi.usedUp)}</p>
            )}
            <p className="text-muted-foreground">{t(u.readerNote)}</p>
          </fieldset>
          <Button type="button" className="min-h-12 w-full" disabled={busy || !!preparing || !!pending || listening || !products} onClick={() => void upload()}>
            {t(u.uploadAll)}
          </Button>
          <form onSubmit={submit} className="flex gap-2">
            <input
              className="min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3"
              value={reply}
              placeholder={t(u.replyPlaceholder)}
              disabled={busy || !!preparing || !!pending}
              onChange={(e) => setReply(e.target.value)}
              aria-label={t(u.consentTitle)}
            />
            <Button type="submit" className="min-h-12" disabled={busy || !!preparing || !!pending || !reply.trim()}>{t(u.send)}</Button>
          </form>
          <Button type="button" variant="outline" className="min-h-12 w-full" disabled={busy || !!preparing || !!pending || listening} onClick={listen}>
            <Mic /> {listening ? t(u.listening) : t(u.speak)}
          </Button>
          {heard && <p className="text-sm">{t(u.heard)}: “{heard}”</p>}
          {busy && <p role="status" className="font-semibold">{t(u.uploading)} {progress}</p>}
          {failed && (
            <div role="alert" className="space-y-2">
              <p className="font-semibold text-destructive">{t(u.failed)}</p>
              <Button className="min-h-12 w-full" onClick={() => void upload()}>{t(u.retry)}</Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
