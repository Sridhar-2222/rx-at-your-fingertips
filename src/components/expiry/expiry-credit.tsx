// Expiry Credit Tracking form (Build 1.4): simple two-part form for chemist to record expiry credits from distributors.
import { useRef, useState } from 'react';
import { Camera, ImagePlus } from 'lucide-react';
import { SiteShell } from '@/components/site-shell';
import { Button } from '@/components/ui/button';
import { BackHome } from '@/components/task-nav';
import { useLang } from '@/lib/i18n';
import { useSession } from '@/hooks/use-session';
import { useMyShops, ShopPicker } from '@/hooks/use-my-shops';
import { compressImage, PHOTO } from '@/lib/image-compress';
import { blankCredit, checkReceivedProblem, checkSentProblem, creditUi as u, type ExpiryCredit } from '@/lib/expiry-credit';
import { Loading, LoadFailed } from '@/components/net-status';

export function ExpiryCreditPage() {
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
          : !session || !biz ? <div className="text-center text-muted-foreground">{t({ en: 'No chemist shop', te: 'చెమిస్ట్ దుకాణం లేదు' })}</div>
          : <><ShopPicker list={list} value={biz} onChange={setPicked} /><CreditForm key={`${session.user.id}:${biz}`} user={session.user.id} biz={biz} /></>}
      </div>
    </SiteShell>
  );
}

function CreditForm({ user, biz }: { user: string; biz: string }) {
  const { t } = useLang();
  const [credit, setCredit] = useState<ExpiryCredit>(blankCredit());
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const sentProblem = checkSentProblem(credit.sent);
  const recvProblem = checkReceivedProblem(credit.received);
  const canSubmit = !sentProblem && !recvProblem;

  const setSentField = (k: keyof ExpiryCredit['sent']) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setCredit((c) => ({ ...c, sent: { ...c.sent, [k]: e.target.value } }));
  const setRecvField = (k: keyof ExpiryCredit['received']) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setCredit((c) => ({ ...c, received: { ...c.received, [k]: e.target.value } }));

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const small = await compressImage(file, PHOTO);
      const reader = new FileReader();
      reader.onload = (ev) => {
        const data = ev.target?.result;
        if (typeof data === 'string') {
          setCredit((c) => ({ ...c, sent: { ...c.sent, photo: data } }));
        }
      };
      reader.readAsDataURL(small);
    } catch (err) {
      console.error('Photo error:', err);
    }
  }

  async function submit() {
    if (!canSubmit || busy) return;
    setBusy(true);
    try {
      // Store in localStorage as a simple record (no server call for now)
      const records = JSON.parse(localStorage.getItem(`rxf-expiry-credits:${biz}`) ?? '[]') as typeof credit[];
      records.push({ ...credit, sent: { ...credit.sent, photo: null } }); // Don't store photo data
      localStorage.setItem(`rxf-expiry-credits:${biz}`, JSON.stringify(records));
      setSubmitted(true);
      setCredit(blankCredit());
      setTimeout(() => setSubmitted(false), 2500);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {submitted ? <p role="status" className="rounded-lg bg-foreground px-3 py-2 text-center text-sm text-background">{t(u.saved)}</p> : null}

      {/* Part 1: Stock sent */}
      <div className="space-y-3 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">{t(u.sent)}</h2>
        <Field label={t(u.item)} value={credit.sent.item} onChange={setSentField('item')} bad={sentProblem === 'item'} />
        <div className="grid grid-cols-2 gap-2">
          <Field label={t(u.batch)} value={credit.sent.batch} onChange={setSentField('batch')} bad={sentProblem === 'batch'} />
          <Field label={t(u.qty)} value={credit.sent.qty} onChange={setSentField('qty')} inputMode="numeric" bad={sentProblem === 'qty'} />
        </div>
        <Field label={t(u.mrp)} value={credit.sent.mrp} onChange={setSentField('mrp')} placeholder="Optional" />

        {/* Photo preview and buttons */}
        <div className="space-y-2">
          {credit.sent.photo !== null ? (
            <img src={credit.sent.photo} alt="Stock photo" className="h-40 w-full rounded-lg bg-muted object-contain" />
          ) : (
            <div className="h-40 w-full rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted" />
          )}
          <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
          <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => camera.current?.click()}>
              <Camera className="mr-2 h-4 w-4" />{t(u.photo)}
            </Button>
            <Button variant="outline" size="sm" onClick={() => gallery.current?.click()}>
              <ImagePlus className="mr-2 h-4 w-4" />Gallery
            </Button>
          </div>
        </div>
      </div>

      {/* Part 2: Credit received */}
      <div className="space-y-3 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">{t(u.received)}</h2>
        <Field label={t(u.amount)} value={credit.received.amount} onChange={setRecvField('amount')} inputMode="numeric" bad={recvProblem === 'amount'} />
        <Field label={t(u.date)} value={credit.received.date} onChange={setRecvField('date')} type="date" bad={recvProblem === 'date'} />
        <label className="block text-sm font-semibold">
          {t(u.notes)}
          <textarea
            value={credit.received.notes}
            onChange={setRecvField('notes')}
            placeholder="Distributor name, reason if rejected, etc."
            className="mt-1 block min-h-20 w-full rounded-lg border bg-background px-3 py-2 text-base"
          />
        </label>
      </div>

      {/* Submit */}
      <Button
        className="h-12 w-full text-base"
        disabled={busy || !canSubmit}
        onClick={() => void submit()}
      >
        {busy ? t(u.submitting) : !sentProblem && !recvProblem ? t(u.submit) : t(sentProblem === 'item' ? u.needItem : sentProblem === 'batch' ? u.needBatch : sentProblem === 'qty' ? u.needQty : recvProblem === 'amount' ? u.needAmount : u.needDate)}
      </Button>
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
