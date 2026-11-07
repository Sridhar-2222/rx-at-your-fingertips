import { useEffect, useState } from "react";
import { ClipboardPaste, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import type { ReadFields } from "@/lib/chemist-capture";
import { META_BATCH_MAX, metaBatchPrompt, metaUi, parseMetaBatch } from "@/lib/meta-ai-reading";

type Item = { id: string; path: string };
type Msg = { en: string; te: string };

/**
 * Free reading of several product labels with the chemist's own Meta AI app: one share of up to 10 label photos with a
 * numbered instruction, one pasted reply. The app makes no AI call. Each product's answer goes to onFill, which fills
 * only empty fields; nothing reaches stock until the person confirms that product.
 */
export function MetaAiBatch({ items, onFill }: { items: Item[]; onFill: (id: string, fields: ReadFields) => void }) {
  const { t } = useLang();
  // The round is frozen when photos are sent, so the reply always maps to the products that were sent.
  const [round, setRound] = useState<Item[] | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const [result, setResult] = useState<{ filled: number; missing: number[] } | null>(null);
  const shown = round ?? items.slice(0, META_BATCH_MAX);
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    let active = true;
    void Promise.all(shown.map(async (it) => [it.id, (await supabase.storage.from("chemist-captures").createSignedUrl(it.path, 600)).data?.signedUrl] as const))
      .then((pairs) => { if (active) setThumbs(new Map(pairs.filter((x): x is readonly [string, string] => !!x[1]))); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.map((x) => x.id).join(",")]);

  if (!shown.length) return null;

  async function send() {
    setBusy(true);
    setMsg(metaUi.preparing);
    setResult(null);
    const sending = shown;
    try {
      const files: File[] = [];
      for (const [i, it] of sending.entries()) {
        const { data, error } = await supabase.storage.from("chemist-captures").createSignedUrl(it.path, 120);
        if (error || !data?.signedUrl) throw new Error("photo");
        const blob = await (await fetch(data.signedUrl)).blob();
        files.push(new File([blob], `${i + 1}.jpg`, { type: blob.type || "image/jpeg" }));
      }
      const text = metaBatchPrompt(files.length);
      if (typeof navigator.canShare !== "function" || !navigator.canShare({ files, text })) {
        setMsg(metaUi.batchCannotShare);
        return;
      }
      try { await navigator.clipboard.writeText(text); } catch { /* some apps drop shared text; the copy is a backup */ }
      setRound(sending);
      await navigator.share({ files, text });
      setMsg(null);
    } catch (e) {
      setMsg((e as Error)?.name === "AbortError" ? null : metaUi.batchCannotShare);
    } finally {
      setBusy(false);
    }
  }

  function fill() {
    const sent = round ?? shown;
    const parsed = parseMetaBatch(reply, sent.length);
    if (!parsed.some((r) => r.ok)) { setMsg(metaUi.notReply); setResult(null); return; }
    setRound(sent); // keep showing the products this reply was for, even after they fill
    const missing: number[] = [];
    parsed.forEach((r, i) => { if (r.ok) onFill(sent[i]!.id, r.fields); else missing.push(i + 1); });
    setResult({ filled: parsed.filter((r) => r.ok).length, missing });
    setMsg(metaUi.filled);
  }

  function next() {
    setRound(null);
    setReply("");
    setResult(null);
    setMsg(null);
  }

  const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold disabled:opacity-60";
  return (
    <div className="space-y-3 pt-2 text-sm">
      <p>{t(metaUi.batchHow)}</p>
      <ol className="flex flex-wrap gap-2">
        {shown.map((it, i) => (
          <li key={it.id} className="relative">
            {thumbs.get(it.id) ? <img src={thumbs.get(it.id)} alt="" className="h-16 w-16 rounded border object-cover" /> : <div className="h-16 w-16 rounded border bg-muted" />}
            <span className="absolute left-0 top-0 rounded-br bg-primary px-1.5 text-xs font-bold text-primary-foreground">{i + 1}</span>
          </li>
        ))}
      </ol>
      <button type="button" disabled={busy} onClick={() => void send()} className={`${btn} w-full bg-primary text-primary-foreground`}>
        <Send aria-hidden className="h-4 w-4" />
        {busy ? t(metaUi.preparing) : t(metaUi.batchSend)}
      </button>
      <label className="block font-semibold">
        {t(metaUi.reply)}
        <textarea value={reply} onChange={(e) => { setReply(e.target.value); setResult(null); }} rows={6} maxLength={20000}
          className="mt-1 w-full min-w-0 rounded-lg border-2 border-input bg-background p-2 font-mono text-xs" />
      </label>
      <button type="button" disabled={!reply.trim()} onClick={fill} className={`${btn} w-full border-2 border-primary text-primary`}>
        <ClipboardPaste aria-hidden className="h-4 w-4" />
        {t(metaUi.fill)}
      </button>
      <p className="text-muted-foreground">{t(metaUi.onlyEmpty)} {t(metaUi.privacy)}</p>
      {msg && <p role="status" className="font-semibold">{t(msg)}</p>}
      {result && (
        <div className="space-y-2">
          <p className="font-semibold">{t(metaUi.batchFilled)}: {result.filled} {t(metaUi.batchOf)} {shown.length}</p>
          {result.missing.length > 0 && <p className="text-muted-foreground">{t(metaUi.batchMissing)}: {result.missing.join(", ")}</p>}
          <button type="button" onClick={next} className={`${btn} w-full border-2 border-primary text-primary`}>{t(metaUi.batchNext)}</button>
        </div>
      )}
    </div>
  );
}
