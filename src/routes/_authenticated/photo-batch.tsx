import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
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
import { startReading } from "@/lib/label-reader";
import { arrangeSelection, batchUi as u, inParallel, markFor, productFiles, UPLOAD_AT_ONCE, inTakenOrder, MAX_PHOTOS_PER_PRODUCT, readyGroups, sidesFor, type Arrange, type BatchGroup } from "@/lib/photo-batch";

export const Route = createFileRoute("/_authenticated/photo-batch")({
  validateSearch: (search: Record<string, unknown>): { shop?: string } =>
    typeof search["shop"] === "string" ? { shop: search["shop"] } : {},
  component: PhotoBatchPage,
});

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
            {list.length > 1 && <ShopPicker list={list} value={biz} onChange={setPicked} />}
            <Batch key={`${user}:${biz}`} biz={biz} user={user} />
          </>
        )}
      </main>
    </SiteShell>
  );
}

function Batch({ biz, user }: { biz: string; user: string }) {
  const { t } = useLang();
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
  const [busy, setBusy] = useState(false);
  const uploading = useRef(false);
  const lastReadChoice = useRef(false);
  const picking = useRef(false);
  const [progress, setProgress] = useState("");
  const [finished, setFinished] = useState(false);
  const [failed, setFailed] = useState(false);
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


  const products = readyGroups(groups).filter((group) => !done.includes(group.id)).length;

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

  // Many photos picked from the gallery or Files: ask how they are arranged, then split them into products.
  const [pending, setPending] = useState<File[] | null>(null);
  const [preparing, setPreparing] = useState("");
  function pickMany(list: FileList | File[] | null) {
    if (!list?.length) return;
    setNote(null);
    const files = inTakenOrder(Array.from(list).filter((f) => f.type.startsWith("image/") || SHARE_IMAGE_TYPES.includes(f.type)));
    if (!files.length) return;
    if (files.length === 1) { void arrange("one", files); return; }
    setPending(files);
  }
  const fits = (mode: Arrange) => !!pending && arrangeSelection(groupsRef.current, pending.map((_, i) => `p${i}`), mode, () => "x") !== null;
  async function arrange(mode: Arrange, selection = pending) {
    if (picking.current || uploading.current || (mode === "current" && done.includes(groupsRef.current.at(-1)?.id ?? ""))) return;
    const files = selection;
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

  async function retake(groupId: string, id: string, file: File | undefined) {
    if (!file || picking.current || uploading.current) return;
    picking.current = true; setPreparing("1/1");
    try {
      const replacement = await keepPhoto(file);
      const next = groupsRef.current.map((g) => g.id === groupId
        ? { ...g, photoIds: g.photoIds.map((photo) => photo === id ? replacement : photo) }
        : g);
      if (!await saveDraftLocal<Saved>(storeKey, { id: storeKey, details: { groups: next, done }, local: [], pickingAt: null })) {
        discardPhoto(replacement);
        throw new Error("local_storage");
      }
      groupsRef.current = next;
      setGroups(next);
      setNote(null);
      discardPhoto(id);
    }
    catch (e) { setNote(e instanceof Error && e.message === "local_storage" ? u.localSaveFailed : u.prepareFailed); }
    finally { picking.current = false; setPreparing(""); }
  }
  function removePhoto(groupId: string, photoId: string) {
    setGroups((gs) => gs.map((g) => (g.id === groupId ? { ...g, photoIds: g.photoIds.filter((x) => x !== photoId) } : g)));
    discardPhoto(photoId);
  }
  function discardPhoto(photoId: string) {
    setFiles((m) => { const n = new Map(m); n.delete(photoId); return n; });
    setThumbs((m) => { const url = m.get(photoId); if (url) URL.revokeObjectURL(url); const n = new Map(m); n.delete(photoId); return n; });
    void clearDraftLocal(photoKey(photoId));
  }

  async function uploadOnce(path: string, file: File) {
    const bucket = supabase.storage.from("chemist-captures");
    const up = await bucket.upload(path, file, { upsert: false, contentType: file.type });
    if (!up.error || isAlreadyUploaded(up.error as { message?: string; error?: string; statusCode?: string })) return;
    throw up.error;
  }

  // One consent uploads every product. Each product is its own draft, so a retry skips finished ones.
  async function uploadBatch(readWithGemini = false) {
    if (uploading.current || picking.current || preparing || pending || !products) return;
    uploading.current = true;
    lastReadChoice.current = readWithGemini;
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
        const ai = readWithGemini ? markFor("gemma") : null;
        const details = { ...blankDetails(), back_not_applicable: g.photoIds.length < 2, ...(ai ? { ai } : {}) };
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
        if (readWithGemini) startReading(user, biz);
      });
      await Promise.all([...files.keys()].map((id) => clearDraftLocal(photoKey(id))));
      await clearDraftLocal(storeKey);
      for (const url of thumbs.values()) URL.revokeObjectURL(url);
      setThumbs(new Map());
      setFinished(true);
      setGroups([{ id: crypto.randomUUID(), photoIds: [] }]);
      setFiles(new Map());
      setDone([]);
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
  const blocked = busy || !!preparing || !!pending;
  const camera = { en: "Take photo", te: "ఫోటో తీయండి" };
  const gallery = { en: "Photos", te: "ఫోటోలు" };
  const results = { en: "Results", te: "ఫలితాలు" };
  const upload = { en: "Upload", te: "అప్‌లోడ్" };
  const read = { en: "Upload & read with Google AI", te: "అప్‌లోడ్ చేసి Google AIతో చదవండి" };
  const retakeLabel = { en: "Retake", te: "మళ్లీ తీయండి" };
  const picker = "flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-input px-3 text-center font-semibold focus-within:ring-2 focus-within:ring-ring";

  return (
    <div className="space-y-3">
      {note && <p role="status" className="rounded-lg border p-2">{t(note)}</p>}
      {finished ? (
        <>
          <p role="status" className="font-semibold">{t({ en: "Uploaded", te: "అప్‌లోడ్ అయింది" })}</p>
          <Button className="min-h-14 w-full" onClick={() => setFinished(false)}>{t(u.addMore)}</Button>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className={picker}>
              <Camera aria-hidden /> {t(camera)}
              <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={blocked}
                onChange={(e) => { pickMany(e.target.files); e.target.value = ""; }} />
            </label>
            <label className={picker}>
              <ImagePlus aria-hidden /> {t(gallery)}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={blocked}
                onChange={(e) => { pickMany(e.target.files); e.target.value = ""; }} />
            </label>
          </div>
          <Button className="min-h-14 w-full" disabled={blocked || !products} onClick={() => void uploadBatch(failed && lastReadChoice.current)}>
            {busy ? `${t(u.uploading)} ${progress}` : t(failed ? u.retry : upload)}
          </Button>
          {products > 0 && !failed && (
            <Button variant="outline" className="min-h-12 w-full" disabled={blocked} onClick={() => void uploadBatch(true)}>
              {t(read)}
            </Button>
          )}
          {!blocked && <SharedFilesBanner max={100} onUse={(shared) => pickMany(shared)} />}
          {preparing && <p role="status">{t(u.preparing)} {preparing}</p>}
          {failed && <p role="alert">{t({ en: "Upload incomplete", te: "అప్‌లోడ్ పూర్తి కాలేదు" })}</p>}
          {pending && (
            <section aria-label={t(u.arrangeTitle)} className="grid gap-2">
              {fits("one") && <Button onClick={() => void arrange("one")}>{t(u.arrangeOne)}</Button>}
              {fits("two") && <Button onClick={() => void arrange("two")}>{t(u.arrangeTwo)}</Button>}
              {pending.length <= MAX_PHOTOS_PER_PRODUCT && !done.includes(groups.at(-1)?.id ?? "") && fits("current") && (
                <Button variant="outline" onClick={() => void arrange("current")}>{t(u.arrangeCurrent)}</Button>
              )}
              <Button variant="outline" onClick={() => setPending(null)}>{t(u.cancel)}</Button>
            </section>
          )}
        </>
      )}
      {!busy && <Button asChild variant="outline" className="min-h-12 w-full">
        <Link to="/photo-check" search={{ shop: biz }}>{t(results)} →</Link>
      </Button>}
      <ul className="space-y-2">
        {groups.filter((group) => !done.includes(group.id) && group.photoIds.length > 0).map((group) => (
          <li key={group.id} className="grid grid-cols-2 gap-2 rounded-lg border p-2 sm:grid-cols-4">
            {group.photoIds.map((id) => (
              <div key={id} className="space-y-1">
                {thumbs.get(id) && <img src={thumbs.get(id)} alt="" className="h-20 w-full rounded object-cover" loading="lazy" />}
                <div className="flex items-center gap-1">
                  <label className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded border text-sm focus-within:ring-2">
                    {t(retakeLabel)}
                    <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={blocked}
                      onChange={(e) => { void retake(group.id, id, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  <Button type="button" variant="ghost" size="icon" disabled={blocked} aria-label={t(u.remove)} onClick={() => removePhoto(group.id, id)}>
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
