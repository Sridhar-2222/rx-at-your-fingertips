// Expiry Register, step 1: shelf walk + check (rules and texts in src/lib/shelf-walk.ts).
// Photos become ordinary product photo drafts; the existing background reader fills name/batch/expiry;
// a person checks each row against its photo and taps Add (confirm_chemist_capture). Buttons only, no instruction text.
import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, ImagePlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { SiteShell } from '@/components/site-shell';
import { Button } from '@/components/ui/button';
import { Loading, LoadFailed } from '@/components/net-status';
import { BackHome, NotMember } from '@/components/task-nav';
import { useMyShops, ShopPicker } from '@/hooks/use-my-shops';
import { useSession } from '@/hooks/use-session';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { compressImage, PHOTO } from '@/lib/image-compress';
import { isAlreadyUploaded, type CapturePhoto } from '@/lib/chemist-capture';
import { loadProductDrafts } from '@/lib/product-drafts';
import { pilotPhotoPath, pilotState } from '@/lib/photo-pilot';
import { onReaderEvent, startReading } from '@/lib/label-reader';
import {
  band, checkProblem, clampShelf, confirmDetails, fieldsOf, indiaToday, isWalk, requeue, sameInStock, walkCounts, walkDetails, walkKey, walkUi as u,
  type CheckFields,
} from '@/lib/shelf-walk';

type Row = { id: string; photos: CapturePhoto[]; details: Record<string, unknown> };
type Flash = { en: string; te: string } | null;

export function ShelfWalkPage() {
  const { t } = useLang();
  const { session, ready } = useSession();
  const shops = useMyShops();
  const [picked, setPicked] = useState('');
  const list = (shops.data ?? []).filter((s) => s.businesses?.kind === 'chemist');
  const biz = picked || list[0]?.business_id || '';
  return (
    <SiteShell>
      <div className="mx-auto max-w-xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-2xl font-bold">{t(u.title)}</h1>
        {!ready || shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => void shops.refetch()} />
          : !session || !biz ? <NotMember setupTo="/welcome" message={u.notMember} />
          : <><ShopPicker list={list} value={biz} onChange={setPicked} /><Walk key={`${session.user.id}:${biz}`} user={session.user.id} biz={biz} /></>}
      </div>
    </SiteShell>
  );
}

async function upload(path: string, file: File) {
  const up = await supabase.storage.from('chemist-captures').upload(path, file, { upsert: false, contentType: file.type });
  if (up.error && !isAlreadyUploaded(up.error as { message?: string; error?: string; statusCode?: string })) throw up.error;
}
async function save(id: string, biz: string, photos: CapturePhoto[], details: Record<string, unknown>) {
  const { error } = await supabase.rpc('save_chemist_capture', { p_id: id, p_business: biz, p_operation: 'product', p_photos: photos as never, p_details: JSON.parse(JSON.stringify(details)) });
  if (error) throw error;
}
async function photoOf(id: string, biz: string, file: File): Promise<CapturePhoto> {
  const small = await compressImage(file, PHOTO);
  const path = pilotPhotoPath(biz, id, crypto.randomUUID(), 'jpg');
  await upload(path, small);
  return { path, name: small.name || 'photo.jpg', type: small.type || 'image/jpeg', side: 'front', size: small.size };
}

function Walk({ user, biz }: { user: string; biz: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'walk' | 'check'>('walk');
  const [shelf, setShelf] = useState(() => { try { return clampShelf(Number(localStorage.getItem(walkKey(user, biz)) ?? 1)); } catch { return 1; } });
  const [saving, setSaving] = useState(0);
  const [failed, setFailed] = useState<File[]>([]);
  const [added, setAdded] = useState(0);
  const [flash, setFlash] = useState<Flash>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const key = ['shelf-walk', biz, user];
  const drafts = useQuery({
    queryKey: key,
    queryFn: async () => (await loadProductDrafts(supabase, biz, user)).map((d) => ({ id: d.id, photos: (d.photos as unknown as CapturePhoto[]) ?? [], details: (d.details as Record<string, unknown>) ?? {} })).filter((d) => isWalk(d.details)) as Row[],
  });
  const stock = useQuery({
    queryKey: ['shelf-walk-stock', biz],
    queryFn: async () => {
      const { data, error } = await supabase.from('shop_stock_entries').select('product_name, batch').eq('business_id', biz).limit(5000);
      if (error) throw error;
      return data ?? [];
    },
  });
  useEffect(() => { try { localStorage.setItem(walkKey(user, biz), String(shelf)); } catch { /* private window */ } }, [user, biz, shelf]);
  useEffect(() => { startReading(user, biz); return onReaderEvent(() => void qc.invalidateQueries({ queryKey: key })); }, [user, biz]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!flash) return; const h = setTimeout(() => setFlash(null), 2500); return () => clearTimeout(h); }, [flash]);

  async function addFiles(files: File[]) {
    const left: File[] = [];
    for (const file of files) {
      setSaving((n) => n + 1);
      const id = crypto.randomUUID();
      const details = walkDetails(shelf) as unknown as Record<string, unknown>;
      try {
        await save(id, biz, [], details);
        await save(id, biz, [await photoOf(id, biz, file)], details);
      } catch { left.push(file); }
      setSaving((n) => n - 1);
    }
    setFailed(left);
    setFlash(left.length ? u.failed : u.saved);
    startReading(user, biz);
    void qc.invalidateQueries({ queryKey: key });
  }
  function picked(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length) void addFiles(files);
  }

  const rows = drafts.data ?? [];
  const c = walkCounts(rows);
  const toCheck = rows.filter((r) => { const s = pilotState(r.details); return s === 'read' || s === 'redo'; });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2" role="tablist">
        {(['walk', 'check'] as const).map((k) => (
          <Button key={k} role="tab" aria-selected={tab === k} variant={tab === k ? 'default' : 'outline'} className="h-12 text-base" onClick={() => setTab(k)}>
            {t(k === 'walk' ? u.walk : u.check)}{k === 'check' && toCheck.length ? ` (${toCheck.length})` : ''}
          </Button>
        ))}
      </div>
      {flash ? <p role="status" className="rounded-lg bg-foreground px-3 py-2 text-center text-sm text-background">{t(flash)}</p> : null}
      {drafts.isLoading ? <Loading /> : drafts.error ? <LoadFailed onRetry={() => void drafts.refetch()} /> : tab === 'walk' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Num v={String(rows.length + saving)} l={t(u.photos)} />
            <Num v={String(c.read)} l={t(u.read)} />
            <Num v={String(c.reading + saving)} l={t(u.reading)} />
          </div>
          <div className="flex items-center justify-between rounded-2xl border bg-card p-3">
            <Button variant="outline" size="icon" className="h-12 w-12" aria-label={t(u.prev)} onClick={() => setShelf((s) => clampShelf(s - 1))}><ChevronLeft /></Button>
            <span className="text-xl font-bold">{t(u.shelf)} {shelf}</span>
            <Button variant="outline" size="icon" className="h-12 w-12" aria-label={t(u.next)} onClick={() => setShelf((s) => clampShelf(s + 1))}><ChevronRight /></Button>
          </div>
          <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={picked} />
          <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={picked} />
          <Button className="h-20 w-full text-xl" onClick={() => camera.current?.click()}><Camera className="mr-2 h-7 w-7" />{t(u.take)}</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-12 text-base" onClick={() => gallery.current?.click()}><ImagePlus className="mr-2" />{t(u.gallery)}</Button>
            <Button variant="outline" className="h-12 text-base" onClick={() => setShelf((s) => clampShelf(s + 1))}>{t(u.next)}</Button>
          </div>
          {failed.length ? <Button variant="destructive" className="h-12 w-full" onClick={() => void addFiles(failed)}>{t(u.tryAgain)} ({failed.length})</Button> : null}
          {c.redo ? <Button variant="outline" className="h-12 w-full border-destructive text-destructive" onClick={() => setTab('check')}>{t(u.retake)} ({c.redo})</Button> : null}
          <Link to="/stock-records" className="block text-center font-semibold text-primary underline">{t(u.stock)}{added ? ` · +${added}` : ''}</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {!toCheck.length ? <p className="text-center text-muted-foreground">{t(u.nothing)}</p> : toCheck.map((r) => (
            <CheckRow key={r.id} row={r} biz={biz} stock={stock.data ?? []} onDone={(msg) => { if (msg === u.added) setAdded((n) => n + 1); setFlash(msg); void qc.invalidateQueries({ queryKey: key }); void qc.invalidateQueries({ queryKey: ['shelf-walk-stock', biz] }); startReading(user, biz); }} />
          ))}
        </div>
      )}
    </div>
  );
}

function Num({ v, l }: { v: string; l: string }) {
  return <div className="rounded-xl border bg-card p-2"><div className="text-xl font-bold">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>;
}

function Thumb({ path }: { path?: string | undefined }) {
  const url = useQuery({
    queryKey: ['capture-photo', path], enabled: !!path, staleTime: 240_000,
    queryFn: async () => { const { data, error } = await supabase.storage.from('chemist-captures').createSignedUrl(path!, 300); if (error) throw error; return data.signedUrl; },
  });
  return url.data ? <img src={url.data} alt="" className="h-40 w-full rounded-lg bg-muted object-contain" /> : <div className="h-40 w-full rounded-lg bg-muted" />;
}

function CheckRow({ row, biz, stock, onDone }: { row: Row; biz: string; stock: { product_name: string; batch: string | null }[]; onDone: (m: { en: string; te: string }) => void }) {
  const { t } = useLang();
  const [f, setF] = useState<CheckFields>(() => fieldsOf(row.details));
  const [busy, setBusy] = useState(false);
  const retakeInput = useRef<HTMLInputElement>(null);
  const redo = pilotState(row.details) === 'redo';
  const problem = checkProblem(f);
  const b = band(f.expiry_date, indiaToday());
  const dup = sameInStock(f, stock);
  const set = (k: keyof CheckFields) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function add() {
    if (problem || busy) return;
    setBusy(true);
    const { error } = await supabase.rpc('confirm_chemist_capture', { p_id: row.id, p_details: JSON.parse(JSON.stringify(confirmDetails(row.details, f))), p_verified: true });
    setBusy(false);
    onDone(error ? u.failed : u.added);
  }
  async function retake(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busy) return;
    setBusy(true);
    try { await save(row.id, biz, [await photoOf(row.id, biz, file)], requeue({ ...row.details, ...f })); onDone(u.saved); }
    catch { onDone(u.failed); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-2 rounded-2xl border bg-card p-3">
      <Thumb path={row.photos[0]?.path} />
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-muted px-2 py-1">{String(row.details['bin'] ?? '')}</span>
        {b === 'soon' ? <span className="rounded-full bg-amber-100 px-2 py-1 text-amber-900">{t(u.soon)}</span> : null}
        {b === 'expired' ? <span className="rounded-full bg-red-100 px-2 py-1 text-red-900">{t(u.expired)}</span> : null}
        {dup ? <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-900">{t(u.dup)}</span> : null}
      </div>
      <Field label={t(u.name)} value={f.product_name} onChange={set('product_name')} bad={problem === 'name'} />
      <div className="grid grid-cols-2 gap-2">
        <Field label={t(u.batch)} value={f.batch} onChange={set('batch')} />
        <Field label={t(u.qty)} value={f.quantity} onChange={set('quantity')} bad={problem === 'quantity'} inputMode="numeric" />
      </div>
      <Field label={t(u.expiry)} value={f.expiry_date} onChange={set('expiry_date')} bad={problem === 'expiry'} type="date" />
      <input ref={retakeInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={retake} />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className={`h-12 ${redo ? 'border-destructive text-destructive' : ''}`} disabled={busy} onClick={() => retakeInput.current?.click()}><Camera className="mr-2" />{t(u.retake)}</Button>
        <Button className="h-12" disabled={busy || !!problem} onClick={() => void add()}>{busy ? t(u.saving) : problem ? t(problem === 'name' ? u.needName : problem === 'expiry' ? u.needExpiry : u.needQty) : t(u.add)}</Button>
      </div>
    </div>
  );
}

function Field({ label, bad, ...rest }: { label: string; bad?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input {...rest} className={`mt-1 block h-11 w-full rounded-lg border bg-background px-3 text-base ${bad ? 'border-destructive' : ''}`} />
    </label>
  );
}
