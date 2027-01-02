// Sales bills, simple (owner, 28 Nov 2026): add photos → read by itself → counted, or listed to try again.
// Read bills stay on this phone only; photos are not kept. Reader and consent are the existing ones (bill-scan-panel).
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { agreed, readOne, type Stop } from "@/components/bill-scan-panel";
import { supabase } from "@/integrations/supabase/client";
import { loadWatchItems } from "@/lib/special-drug-data";
import { lineId, specialLines } from "@/lib/special-from-bills";
import { useLang } from "@/lib/i18n";
import { CONSENT_KEY, READ_AT_ONCE, scanUi } from "@/lib/bill-scan";
import { countsAsRead, keptTotals, loadKept, mergeBills, nextMissed, saveKept, simpleUi as u, type Missed } from "@/lib/simple-bills";
import type { Bill } from "@/lib/bill-totals";
import type { ScanKind } from "@/lib/bill-scan";
import { computerUi, saveToAccount, setSyncedCount, syncedCount, unsynced, type SaveState } from "@/lib/read-bills";

function Thumbs({ files }: { files: File[] }) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((x) => URL.revokeObjectURL(x)), [urls]);
  return <div className="flex flex-wrap gap-2">{urls.map((x) => <img key={x} src={x} alt="" className="h-16 w-16 rounded-lg border object-cover" />)}</div>;
}

// Purchase bills only: lines that match the chemist's special-drug list are saved online (drug, quantity, date, invoice no.).
async function saveSpecial(biz: string, bills: Bill[]): Promise<number> {
  try {
    const watch = await loadWatchItems(biz);
    const lines = specialLines(bills, watch);
    for (const l of lines) {
      const id = await lineId(biz, l);
      const { error } = await supabase.from("special_watch_purchases").upsert(
        { id, business_id: biz, item_id: l.item_id, invoice_no: l.bill_no, bought_on: l.bought_on, qty_bought: l.qty },
        { onConflict: "id", ignoreDuplicates: true });
      if (error) return 0;
    }
    return lines.length;
  } catch { return 0; }
}

export function SimpleBills({ kind, biz }: { kind: ScanKind; biz?: string }) {
  const { t } = useLang();
  const [ok, setOk] = useState(agreed);
  const [kept, setKept] = useState<Bill[]>(() => loadKept(kind));
  const [failed, setFailed] = useState<Missed<File>[]>([]);
  const [unable, setUnable] = useState<File[]>([]);
  const [busy, setBusy] = useState<{ done: number; of: number } | null>(null);
  const [stopNote, setStopNote] = useState<Stop>(null);
  const [asking, setAsking] = useState(false);
  const [special, setSpecial] = useState(0);
  // Owner, 8 Dec 2026: read bills are also saved to the shop's account so they can be sent to a computer.
  const [saved, setSaved] = useState<SaveState | null>(null);
  async function sync(all: Bill[]) {
    if (!biz) return;
    const todo = unsynced(all, syncedCount(biz, kind));
    const r = await saveToAccount(biz, kind, todo);
    if (r === "saved") setSyncedCount(biz, kind, all.length);
    setSaved(r);
  }
  useEffect(() => { if (biz && kept.length) void sync(kept); /* once per shop: bills read earlier on this phone */ }, [biz]); // eslint-disable-line react-hooks/exhaustive-deps
  const fileRef = useRef<HTMLInputElement>(null);
  const totals = useMemo(() => keptTotals(kept), [kept]);

  async function readAll(files: File[]) {
    if (!files.length) return;
    setStopNote(null); setBusy({ done: 0, of: files.length });
    const good: Bill[] = []; const bad: File[] = []; let next = 0; let done = 0; let stop: Stop = null;
    const worker = async () => {
      while (!stop && next < files.length) {
        const f = files[next++]!;
        const r = await readOne(f).catch(() => ({ bill: null, stop: null as Stop }));
        if (r.stop) { stop = r.stop; bad.push(f); break; }
        if (countsAsRead(r.bill, kind)) good.push(r.bill); else bad.push(f);
        setBusy({ done: ++done, of: files.length });
      }
    };
    await Promise.all(Array.from({ length: READ_AT_ONCE }, worker));
    bad.push(...files.slice(next));
    if (kind === "purchase" && biz && good.length) void saveSpecial(biz, good).then((n) => n && setSpecial((c) => c + n));
    const all = mergeBills(kept, good);
    const m = stop ? { retry: bad.map((file) => ({ file, tries: failed.find((x) => x.file === file)?.tries ?? 0 })), unable: [] as Missed<File>[] } : nextMissed(failed, bad);
    if (good.length) void sync(all);
    setKept(all); saveKept(kind, all); setFailed([...failed.filter((x) => !files.includes(x.file)), ...m.retry]); setUnable((cur) => [...cur, ...m.unable.map((x) => x.file)]); setBusy(null); setStopNote(stop);
  }

  const money = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  return (
    <section className="space-y-4">
      {!ok && (
        <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-amber-950">
          <p className="font-semibold">{t(scanUi.consent)}</p>
          <Button onClick={() => { try { localStorage.setItem(CONSENT_KEY, "yes"); } catch { /* private mode */ } setOk(true); }}>{t(scanUi.agree)}</Button>
        </div>
      )}
      {ok && (
        <>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
            onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void readAll(files); }} />
          <Button className="min-h-14 w-full text-lg" disabled={!!busy} onClick={() => setAsking(true)}>{t(u.add)}</Button>
          <AlertDialog open={asking} onOpenChange={setAsking}>
            <AlertDialogContent>
              <AlertDialogTitle>📷 {t(u.add).replace("📷 ", "")}</AlertDialogTitle>
              <AlertDialogDescription className="text-base text-foreground">{t(u.before)}</AlertDialogDescription>
              <AlertDialogFooter>
                <AlertDialogCancel>{t(u.cancel)}</AlertDialogCancel>
                <AlertDialogAction onClick={() => fileRef.current?.click()}>{t(u.go)}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {special > 0 && <p role="status" className="rounded-xl bg-amber-50 p-3 font-semibold text-amber-950">💊 {special} {t(u.specialSaved)} <a className="underline" href="/special-drugs">{t(u.specialOpen)}</a></p>}
          {busy && <p role="status" className="font-bold">{t(u.reading)} {busy.done}/{busy.of}</p>}
          {stopNote && <p role="alert" className="rounded-xl bg-red-50 p-3 font-semibold text-red-900">{t(stopNote === "signin" ? scanUi.signIn : stopNote === "busy" ? scanUi.busy : scanUi.notReady)}</p>}
          {totals && totals.count > 0 && (
            <div className="space-y-1 rounded-xl bg-green-50 p-3 text-green-950">
              <p className="text-lg font-bold">✅ {totals.count} {t(u.read)}</p>
              <p className="text-2xl font-bold">{t(u.total)}: {money(totals.total)}</p>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span>{saved === "saved" ? <>☁️ {t(computerUi.inAccount)} · <a className="font-semibold underline" href="/computer-export">{t(computerUi.toComputer)}</a></> : saved === "phone_only" ? t(computerUi.phoneOnly) : t(u.onPhone)}</span>
                <Button size="sm" variant="outline" onClick={() => { setKept([]); saveKept(kind, []); if (biz) setSyncedCount(biz, kind, 0); setSaved(null); }}>{t(u.clear)}</Button>
              </div>
            </div>
          )}
          {failed.length > 0 && !busy && (
            <div className="space-y-2 rounded-xl bg-red-50 p-3 text-red-900">
              <p className="text-lg font-bold">❌ {failed.length} {t(u.failed)}</p>
              <Thumbs files={failed.map((m) => m.file)} />
              <Button className="min-h-12 w-full" onClick={() => void readAll(failed.map((m) => m.file))}>{t(u.again)}</Button>
            </div>
          )}
          {unable.length > 0 && !busy && (
            <div role="alert" className="space-y-2 rounded-xl border-2 border-red-700 bg-red-50 p-3 text-red-900">
              <p className="text-lg font-bold">⛔ {unable.length} — {t(u.unable)}</p>
              <Thumbs files={unable} />
              <p className="font-semibold">{t(u.clearOnly)}</p>
              <Button size="sm" variant="outline" onClick={() => setUnable([])}>{t(u.clear)}</Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
