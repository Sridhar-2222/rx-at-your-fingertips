// Shortage photo → clean list (owner, 23 Nov 2026). Camera or gallery → /api/shortage-read (mode "print", free Google
// key) → the photo stays on top, the list below is editable, one item per line. Copy and Print work for anyone signed
// in; with a chemist shop (biz) "Add all" saves the lines to its shortage list (normal RLS insert). Nothing else saved.
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { printCounts, printLines, printText, printUi as u, toShortageRows, type PrintRead } from "@/lib/shortage-print";

type Msg = { en: string; te: string };
const big =
  "flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-primary px-3 text-lg font-bold text-primary-foreground active:scale-[0.98]";
const PRINT_CSS =
  "@media print{body *{visibility:hidden!important}#shortage-print,#shortage-print *{visibility:visible!important}#shortage-print{position:absolute;left:0;top:0;width:100%;padding:16px;font-size:14pt;white-space:pre-wrap}}";

export function ShortagePhotoRead({ biz }: { biz?: string | undefined }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [read, setRead] = useState<PrintRead | null>(null);
  const [msg, setMsg] = useState<{ m: Msg; bad: boolean; retry?: boolean } | null>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  async function readPhoto(f: File) {
    setBusy(true);
    setMsg(null);
    try {
      const { data: s } = await supabase.auth.getSession();
      const form = new FormData();
      form.set("mode", "print");
      form.set("photo", f, "shortage.jpg");
      let res: Response;
      try {
        res = await fetch("/api/shortage-read", { method: "POST", body: form, headers: { authorization: `Bearer ${s.session?.access_token ?? ""}` } });
      } catch {
        setMsg({ m: u.failed, bad: true, retry: true });
        return;
      }
      const body = (await res.json().catch(() => null)) as { ok?: boolean; read?: PrintRead; error?: string } | null;
      if (!res.ok || !body?.ok || !body.read) {
        const e = body?.error;
        setMsg({ m: e === "not_configured" ? u.notSetUp : e === "quota" ? u.quota : u.failed, bad: true, retry: e !== "not_configured" });
        return;
      }
      if (!body.read.items.length) { setMsg({ m: u.nothing, bad: true }); return; }
      setRead(body.read);
      setText(printLines(body.read.items).join("\n"));
      setArmed(false);
    } finally {
      setBusy(false);
    }
  }

  async function picked(files: FileList | null) {
    const raw = files?.[0];
    if (!raw) return;
    const f = await compressImage(raw, DOCUMENT);
    if (url) URL.revokeObjectURL(url);
    setFile(f);
    setUrl(URL.createObjectURL(f));
    setRead(null);
    setText("");
    await readPhoto(f);
  }

  async function copy() {
    const out = printText(text, "");
    if (!out) return;
    try { await navigator.clipboard.writeText(out); setMsg({ m: u.copied, bad: false }); }
    catch { setMsg({ m: u.failed, bad: true }); }
  }

  async function addAll() {
    if (!biz) return;
    const rows = toShortageRows(text);
    if (!rows.length) return;
    if (rows.some((r) => r.check) && !armed) { setArmed(true); setMsg({ m: u.addAnyway, bad: true }); return; }
    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("signed_out");
      const { error } = await supabase.from("shortage_items").insert(
        rows.map((r) => ({ business_id: biz, product_name: r.name, qty: r.qty, note: r.note || null, created_by: uid })),
      );
      if (error) throw error;
      setMsg({ m: u.added, bad: false });
      setArmed(false);
      void qc.invalidateQueries({ queryKey: ["shortages", biz] });
    } catch {
      setMsg({ m: u.saveFailed, bad: true });
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const out = printText(text, "");
    if (!out) return;
    try {
      if (typeof navigator.share === "function") { await navigator.share({ text: out }); return; }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    await copy();
  }

  const c = printCounts(text);
  const icon = "flex min-h-16 items-center justify-center rounded-2xl border-2 border-primary text-3xl disabled:opacity-40";
  return (
    <section className="space-y-3">
      <style>{PRINT_CSS}</style>
      <div className="grid grid-cols-2 gap-2">
        <label className={big + " min-h-24 text-5xl"} aria-label={t(u.camera)}>
          📷
          <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy}
            onChange={(e) => { const fl = e.target.files; void picked(fl).finally(() => { e.target.value = ""; }); }} />
        </label>
        <label className={big + " min-h-24 text-5xl"} aria-label={t(u.gallery)}>
          🖼️
          <input type="file" accept="image/*" className="sr-only" disabled={busy}
            onChange={(e) => { const fl = e.target.files; void picked(fl).finally(() => { e.target.value = ""; }); }} />
        </label>
      </div>
      {busy && <p role="status" aria-label={t(u.reading)} className="flex justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden /></p>}
      {msg && (
        <div role="status" className={`flex items-center justify-between gap-2 rounded-xl p-3 font-semibold ${msg.bad ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
          <span>{t(msg.m)}</span>
          {msg.retry && file && <button type="button" aria-label={t(u.tryAgain)} onClick={() => void readPhoto(file)} className="min-h-11 min-w-11 rounded-lg border-2 border-current text-xl">🔄</button>}
        </div>
      )}
      {read && (
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-2">
            <button type="button" aria-label={t(u.share)} onClick={() => void share()} disabled={!c.items} className={icon}>📤</button>
            <button type="button" aria-label={t(u.copy)} onClick={() => void copy()} disabled={!c.items} className={icon}>📋</button>
            <button type="button" aria-label={t(u.print)} onClick={() => window.print()} disabled={!c.items} className={icon}>🖨️</button>
            {biz
              ? <button type="button" aria-label={t(u.addAll)} onClick={() => void addAll()} disabled={busy || !c.items} className={icon + " bg-primary text-primary-foreground"}>✅</button>
              : <span />}
          </div>
          <textarea value={text} onChange={(e) => { setText(e.target.value); setArmed(false); }} rows={Math.min(30, Math.max(6, c.items + 1))}
            spellCheck={false} aria-label={t(u.photoTitle)} className="w-full rounded-lg border-2 border-input bg-background p-3 font-mono text-base leading-8" />
          <pre id="shortage-print" className="hidden print:block">{printText(text, "")}</pre>
        </div>
      )}
      {url && (
        <a href={url} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border bg-black">
          <img src={url} alt="" className="mx-auto max-h-[28rem] w-full object-contain" />
        </a>
      )}
    </section>
  );
}
