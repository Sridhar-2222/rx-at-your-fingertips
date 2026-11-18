// Quick photos (pilot, owner request 9 Nov 2026): take photos, nothing else. Each photo = one product. It is kept on
// the phone first, uploaded in the background (2 at a time) and read in the background (Gemma first, then the
// phone's own OCR; lib/label-reader.ts pilotOutcome). "End session" lists only the photos to take again.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ImagePlus } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Loading, LoadFailed } from "@/components/net-status";
import { NotMember } from "@/components/task-nav";
import { useMyShops, ShopPicker } from "@/hooks/use-my-shops";
import { useSession } from "@/hooks/use-session";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import { speakConfirm } from "@/lib/voice-confirm";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, PHOTO } from "@/lib/image-compress";
import { uploadExtension } from "@/lib/document-upload";
import { blankDetails, isAlreadyUploaded, type CapturePhoto } from "@/lib/chemist-capture";
import { captureKey, clearDraftLocal, loadDraft, saveDraftLocal } from "@/lib/capture-store";
import { onReaderEvent, startReading } from "@/lib/label-reader";
import type { AiMark } from "@/lib/photo-check";
import { keepOnNewSession, pilotPhotoPath, PILOT_SESSION_KEY, PILOT_UPLOAD_AT_ONCE, countStates, pilotMark, pilotState, pilotUi as u, readerCounts, type PilotState } from "@/lib/photo-pilot";

export const Route = createFileRoute("/_authenticated/photo-pilot")({ component: PhotoPilotPage });

function PhotoPilotPage() {
  const { t } = useLang();
  const shops = useMyShops();
  const { session, ready } = useSession();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === "chemist");
  const biz = picked ?? list[0]?.business_id;
  const user = session?.user.id;
  return (
    <SiteShell>
      <main data-voice-state={!ready || shops.isLoading ? "loading" : shops.error ? "error" : !user ? "signed-out" : !biz ? "no-shop" : undefined} className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        {!ready || shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} /> : !biz || !user ? (
          <NotMember setupTo="/welcome" message={{ en: "Join a chemist shop to take product photos.", te: "ఉత్పత్తి ఫోటోల కోసం ఒక కెమిస్ట్ షాప్‌లో చేరండి." }} />
        ) : (
          <>
            {list.length > 1 && <ShopPicker list={list} value={biz} onChange={setPicked} />}
            <Pilot key={`${user}:${biz}`} biz={biz} user={user} />
          </>
        )}
      </main>
    </SiteShell>
  );
}

type Item = { id: string; thumb: string | null; state: PilotState; mark?: AiMark | undefined };

function Pilot({ biz, user }: { biz: string; user: string }) {
  const { t, lang } = useLang();
  const { isOwner } = usePlatformOwner();
  const sessionKey = `${PILOT_SESSION_KEY}:${user}:${biz}`;
  const localKey = (id: string) => `${captureKey(biz, "product-pilot", user)}:${id}`;
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const queue = useRef<string[]>([]);
  const running = useRef(0);
  const retakeFor = useRef<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const setState = useCallback((id: string, patch: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x))), []);
  const saveIds = useCallback((ids: string[]) => { try { localStorage.setItem(sessionKey, JSON.stringify(ids)); } catch { /* storage blocked */ } }, [sessionKey]);

  // Uploads one kept photo as its own product draft, marked for the pilot readers. Retries quietly when offline.
  const uploadOne = useCallback(async (id: string) => {
    const kept = await loadDraft<Record<string, never>>(localKey(id));
    const file = kept?.local[0]?.file;
    if (!file) return;
    // Same photo -> same path on every retry; a retake keeps a new photo id (older drafts used the capture id).
    const path = pilotPhotoPath(biz, id, kept.local[0]!.id, uploadExtension(file.type));
    const up = await supabase.storage.from("chemist-captures").upload(path, file, { upsert: false, contentType: file.type });
    if (up.error && !isAlreadyUploaded(up.error as { message?: string; error?: string; statusCode?: string })) throw up.error;
    const photos: CapturePhoto[] = [{ path, name: file.name, type: file.type, side: "front", size: file.size }];
    const details = { ...blankDetails(), back_not_applicable: true, ai: pilotMark() };
    const { error } = await supabase.rpc("save_chemist_capture", { p_id: id, p_business: biz, p_operation: "product", p_photos: photos as never, p_details: JSON.parse(JSON.stringify(details)) });
    if (error) throw error;
    await clearDraftLocal(localKey(id));
    setState(id, { state: "reading", mark: details.ai });
    startReading(user, biz);
  }, [biz, user, setState]); // eslint-disable-line react-hooks/exhaustive-deps

  const pump = useCallback(() => {
    while (running.current < PILOT_UPLOAD_AT_ONCE && queue.current.length) {
      const id = queue.current.shift()!;
      running.current++;
      void uploadOne(id)
        .catch(() => { setTimeout(() => { queue.current.push(id); pump(); }, 30_000); })
        .finally(() => { running.current--; pump(); });
    }
  }, [uploadOne]);

  // Reopened page: show this session's photos again, upload any still on the phone, keep reading.
  useEffect(() => {
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem(sessionKey) ?? "[]"); } catch { ids = []; }
    setItems(ids.map((id) => ({ id, thumb: null, state: "saving" })));
    void (async () => {
      const { data } = ids.length ? await supabase.from("chemist_capture_drafts").select("id, details").in("id", ids) : { data: [] };
      const found = new Map((data ?? []).map((d) => [d.id, d.details as Record<string, unknown>]));
      for (const id of ids) {
        if (found.has(id)) setState(id, { state: pilotState(found.get(id)), mark: found.get(id)?.["ai"] as AiMark });
        else if (await loadDraft(localKey(id))) { queue.current.push(id); }
      }
      pump();
      startReading(user, biz);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Live updates from the background reader.
  useEffect(() => onReaderEvent((e) => {
    if (e.status === "done" || e.status === "failed") setState(e.id, { state: pilotState({ ai: e.mark, product_name: e.fields?.product_name ?? "" }), mark: e.mark });
  }), [setState]);

  async function addPhotos(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    try {
      for (const raw of files) {
        const replace = retakeFor.current;
        retakeFor.current = null;
        const id = replace ?? crypto.randomUUID();
        const file = await compressImage(raw, PHOTO);
        const photoId = crypto.randomUUID();
        if (!(await saveDraftLocal(localKey(id), { id, details: {}, local: [{ id: photoId, side: "front", file }], pickingAt: null }))) continue;
        const thumb = URL.createObjectURL(file);
        setItems((xs) => {
          const next = replace ? xs.map((x) => (x.id === id ? { id, thumb, state: "saving" as const } : x)) : [...xs, { id, thumb, state: "saving" as const }];
          saveIds(next.map((x) => x.id));
          return next;
        });
        queue.current.push(id);
        pump();
      }
    } finally { setBusy(false); }
  }

  function retake(id: string) { retakeFor.current = id; camera.current?.click(); }
  function newSession() {
    const keep = keepOnNewSession(items);
    for (const x of items) if (x.thumb && !keep.includes(x)) URL.revokeObjectURL(x.thumb);
    setItems(keep); saveIds(keep.map((x) => x.id));
  }

  const c = countStates(items.map((x) => x.state));
  const redo = items.filter((x) => x.state === "redo");
  const readers = readerCounts(items.map((x) => x.mark));
  // Voice Confirm: speak once when a batch finishes uploading, and when photos need retaking.
  const pending = c.saving;
  const lastPending = useRef(0);
  const lastRedo = useRef(0);
  useEffect(() => {
    if (lastPending.current > 0 && pending === 0 && items.length > 0) speakConfirm("photos_uploaded", { count: items.length - redo.length }, lang);
    lastPending.current = pending;
  }, [pending, items.length, redo.length, lang]);
  useEffect(() => {
    if (redo.length > lastRedo.current) speakConfirm("photos_retake", { count: redo.length }, lang);
    lastRedo.current = redo.length;
  }, [redo.length, lang]);

  return (
    <div className="space-y-5">
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; void addPhotos(f); }} />
      <input ref={gallery} type="file" accept="image/*" multiple hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; void addPhotos(f); }} />
      <button type="button" onClick={() => { retakeFor.current = null; camera.current?.click(); }} disabled={busy}
        className="flex min-h-40 w-full flex-col items-center justify-center gap-3 rounded-3xl bg-primary text-2xl font-bold text-primary-foreground active:scale-[.98] disabled:opacity-60">
        <Camera aria-hidden className="h-12 w-12" />{t(u.take)}
      </button>
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => gallery.current?.click()} disabled={busy}><ImagePlus aria-hidden className="mr-2 h-5 w-5" />{t(u.gallery)}</Button>
      {items.length > 0 && (
        <>
          <ul className="grid grid-cols-2 gap-3 text-center" aria-live="polite">
            <li className="rounded-2xl bg-green-100 p-4 text-green-900"><p className="text-3xl font-bold">{c.read}</p><p>{t(u.read)}</p></li>
            <li className="rounded-2xl bg-muted p-4"><p className="text-3xl font-bold">{c.reading + c.saving}</p><p>{t(u.reading)}</p></li>
          </ul>
          {redo.length > 0 && (
            <section className="space-y-3 rounded-2xl bg-red-100 p-3" role="status">
              <h2 className="text-xl font-bold text-red-900">{t(u.redo)} ({redo.length})</h2>
              <ul className="grid grid-cols-2 gap-3">
                {redo.map((x) => (
                  <li key={x.id} className="space-y-2 rounded-2xl bg-white p-2">
                    {x.thumb ? <img src={x.thumb} alt="" className="aspect-square w-full rounded-xl object-cover" /> : <div className="aspect-square w-full rounded-xl bg-muted" />}
                    <Button type="button" className="min-h-12 w-full" onClick={() => retake(x.id)} disabled={busy}><Camera aria-hidden className="mr-2 h-4 w-4" />{t(u.retake)}</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {isOwner && Object.keys(readers).length > 0 && (
            <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">{t(u.readers)}: {Object.entries(readers).map(([k, n]) => `${k} ${n}`).join(" · ")}</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" size="lg" variant="outline" onClick={newSession}>{t(u.newSession)}</Button>
            <Button asChild size="lg"><Link to="/photo-check">{t(u.confirm)}</Link></Button>
          </div>
        </>
      )}
      <Link to="/simple" className="block py-3 text-center text-muted-foreground underline">{t(u.back)}</Link>
    </div>
  );
}
