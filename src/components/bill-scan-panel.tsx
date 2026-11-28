// Bill photos from the gallery → total (owner decisions 26 Nov 2026; Session B: gallery search, voice command, upload panel).
// Shown only on /sales-bill and /purchase-invoice. Each photo goes to the read-bill function (Google Gemini; the person
// agreed once on this phone); totals come from lib/bill-totals.ts. Nothing is saved and nothing goes to WhatsApp.
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { spokenSummary, totalBills, type Bill, type DayTotals } from "@/lib/bill-totals";
import { CONSENT_KEY, forKind, inRange, lastDays, parseCommand, READ_AT_ONCE, REASON_TEXT, scanUi as u, todayIst, toBill, type Range, type ScanKind } from "@/lib/bill-scan";

const READABLE = ["image/jpeg", "image/png", "image/webp"];
export const agreed = () => { try { return localStorage.getItem(CONSENT_KEY) === "yes"; } catch { return false; } };

function base64(file: File): Promise<string> {
  return new Promise((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, ""));
    r.onerror = () => bad(r.error);
    r.readAsDataURL(file);
  });
}

export type Stop = "signin" | "busy" | "not_ready" | null;

/** One photo → read-bill answer → Bill, or a reason it failed. */
export async function readOne(f: File): Promise<{ bill: Bill | null; stop: Stop }> {
  const small = await compressImage(f, DOCUMENT);
  const mime = small.type.toLowerCase();
  if (!READABLE.includes(mime)) return { bill: null, stop: null };
  // The app's own route (Google Gemini via the existing free chain). No Supabase function or secret needed.
  const { data: sess } = await supabase.auth.getSession();
  const token = sess.session?.access_token ?? "";
  const res = await fetch("/api/read-bill", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ image_base64: await base64(small), mime }),
  });
  if (!res.ok) {
    return { bill: null, stop: res.status === 401 ? "signin" : res.status === 429 ? "busy" : res.status === 503 ? "not_ready" : null };
  }
  return { bill: toBill(await res.json(), f.lastModified), stop: null };
}

export function BillScanPanel({ kind }: { kind: ScanKind }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const [range, setRange] = useState<Range>(() => lastDays(todayIst(), 30));
  const [ok, setOk] = useState(agreed);
  const [all, setAll] = useState<File[]>([]);
  const [heard, setHeard] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ done: number; of: number } | null>(null);
  const [result, setResult] = useState<{ r: DayTotals; failed: number; otherKind: number } | null>(null);
  const [stopNote, setStopNote] = useState<Stop>(null);
  const stopRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const speakNext = useRef(false);
  const found = inRange(all, range);

  const voice = useListen(l, (s) => {
    setHeard(s);
    const c = parseCommand(s, todayIst());
    if (!c) return;
    setRange({ from: c.from, to: c.to });
    setResult(null);
    speakNext.current = true;
  });

  function speak(text: string) {
    try {
      speechSynthesis.cancel();
      const m = new SpeechSynthesisUtterance(text);
      m.lang = l === "te" ? "te-IN" : "en-IN";
      speechSynthesis.speak(m);
    } catch { /* no speech on this phone */ }
  }

  async function run() {
    const files = found.picked;
    if (!files.length) return;
    stopRef.current = false; setStopNote(null); setResult(null); setBusy({ done: 0, of: files.length });
    const bills: Bill[] = []; let failed = 0; let next = 0; let done = 0; let stop: Stop = null;
    const worker = async () => {
      while (!stopRef.current && !stop && next < files.length) {
        const f = files[next++]!;
        const r = await readOne(f).catch(() => ({ bill: null, stop: null as Stop }));
        if (r.stop) { stop = r.stop; break; }
        if (r.bill) bills.push(r.bill); else failed++;
        setBusy({ done: ++done, of: files.length });
      }
    };
    await Promise.all(Array.from({ length: READ_AT_ONCE }, worker));
    setBusy(null);
    if (stop) { setStopNote(stop); return; }
    const { use, otherKind } = forKind(bills, kind);
    const r = totalBills(use, range.from, range.to);
    setResult({ r, failed, otherKind });
    if (speakNext.current) { speakNext.current = false; speak(spokenSummary(r, l)); }
  }

  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary/30 p-3">
      <h2 className="text-xl font-bold text-primary">🧾 {t(u.title[kind])}</h2>

      {!ok ? (
        <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-amber-950">
          <p className="font-semibold">{t(u.consent)}</p>
          <Button onClick={() => { try { localStorage.setItem(CONSENT_KEY, "yes"); } catch { /* private mode */ } setOk(true); }}>{t(u.agree)}</Button>
        </div>
      ) : (
        <>
          <Button type="button" variant="secondary" className="min-h-12 w-full text-lg" onClick={() => (voice.listening ? voice.stop() : voice.listen())}>
            {voice.listening ? t(u.listening) : t(u.say)}
          </Button>
          <OnlineAsk v={voice} />
          {heard !== null && (
            <p className="text-sm">{t(u.heard)}: “{heard}”{!parseCommand(heard, todayIst()) && <> · {t(u.notUnderstood)}</>}</p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm">{t(u.from)}
              <Input type="date" value={range.from} max={range.to} onChange={(e) => { if (e.target.value) { setRange({ ...range, from: e.target.value }); setResult(null); } }} />
            </label>
            <label className="text-sm">{t(u.to)}
              <Input type="date" value={range.to} min={range.from} max={todayIst()} onChange={(e) => { if (e.target.value) { setRange({ ...range, to: e.target.value }); setResult(null); } }} />
            </label>
          </div>

          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);   // copy before clearing: the FileList is live
            e.target.value = "";
            if (picked.length) { setAll(picked); setResult(null); }
          }} />
          <Button type="button" variant="outline" className="min-h-12 w-full text-lg" disabled={!!busy} onClick={() => fileRef.current?.click()}>{t(u.gallery)}</Button>

          {all.length > 0 && (
            <div className="space-y-1 text-sm">
              <div className="text-base font-bold">{found.picked.length} {t(u.found)}</div>
              {found.skipped > 0 && <div>{found.skipped} {t(u.outside)}</div>}
              {found.tooMany > 0 && <div className="font-semibold text-red-800">{found.tooMany} {t(u.tooMany)}</div>}
            </div>
          )}

          {busy ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-muted p-3 font-bold">
              <span>{t(u.reading)} {busy.done}/{busy.of}</span>
              <Button size="sm" variant="outline" onClick={() => { stopRef.current = true; }}>{t(u.stop)}</Button>
            </div>
          ) : found.picked.length > 0 && (
            <Button className="min-h-12 w-full text-lg" onClick={() => void run()}>{t(u.read)} ({found.picked.length})</Button>
          )}

          {stopNote && (
            <div role="alert" className="rounded-xl bg-red-50 p-3 font-semibold text-red-900">
              {t(stopNote === "signin" ? u.signIn : stopNote === "busy" ? u.busy : u.notReady)}
            </div>
          )}

          {result && (
            <div className="space-y-2 rounded-xl bg-green-50 p-3 text-green-950">
              <p className="text-lg font-bold">{spokenSummary(result.r, l)}</p>
              <Button size="sm" variant="secondary" onClick={() => speak(spokenSummary(result.r, l))}>{t(u.readAloud)}</Button>
              {Object.keys(result.r.byDay).length > 0 && (
                <ul className="text-sm">
                  {Object.entries(result.r.byDay).map(([d, v]) => <li key={d}>{d}: ₹{v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</li>)}
                </ul>
              )}
              <div className="text-sm">
                {result.r.notBills > 0 && <div>{result.r.notBills} {t(u.notBills)}</div>}
                {result.otherKind > 0 && <div>{result.otherKind} {t(u.otherKind[kind])}</div>}
                {result.failed > 0 && <div>{result.failed} {t(u.failed)}</div>}
              </div>
              {result.r.needsCheck.length > 0 && (
                <div className="space-y-1 rounded-lg bg-amber-100 p-2 text-sm text-amber-950">
                  <div className="font-bold">⚠️ {t(u.check)}</div>
                  {result.r.needsCheck.map((c, i) => (
                    <div key={i}>{c.date ?? t(u.noDate)} · {c.bill_no ?? "—"} · {c.amount != null ? `₹${c.amount}` : "—"} · {t(REASON_TEXT[c.reason] ?? u.check)}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
