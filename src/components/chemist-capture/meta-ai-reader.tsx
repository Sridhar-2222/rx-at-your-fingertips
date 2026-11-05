import { useState } from "react";
import { ClipboardPaste, Copy, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import type { ReadFields } from "@/lib/chemist-capture";
import {
  META_PROMPT,
  metaUi,
  parseMetaReply,
  whatsappTextLink,
  type MetaKind,
} from "@/lib/meta-ai-reading";

type Msg = { en: string; te: string };

/**
 * Free reading with the chemist's own Meta AI in WhatsApp: share photo + fixed instruction, paste the reply back.
 * Never shown for sales slips (patient names). Parsed values go to onFill, which fills only empty fields.
 */
export function MetaAiReader({
  kind,
  paths,
  photosPending,
  disabled,
  onFill,
}: {
  kind: MetaKind;
  paths: string[];
  photosPending: boolean;
  disabled: boolean;
  onFill: (fields: ReadFields) => void;
}) {
  const { t } = useLang();
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const [result, setResult] = useState<{ items: number; unclear: string[] } | null>(null);
  const prompt = META_PROMPT[kind];

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setMsg(metaUi.copied);
    } catch {
      setMsg(null);
    }
  }

  async function send() {
    if (photosPending || paths.length === 0) {
      setMsg(metaUi.savePhotosFirst);
      return;
    }
    setBusy(true);
    setMsg(metaUi.preparing);
    try {
      const files: File[] = [];
      for (const [i, path] of paths.slice(0, 4).entries()) {
        const { data, error } = await supabase.storage
          .from("chemist-captures")
          .createSignedUrl(path, 120);
        if (error || !data?.signedUrl) throw new Error("photo");
        const blob = await (await fetch(data.signedUrl)).blob();
        const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
        files.push(new File([blob], `bill-${i + 1}.${ext}`, { type: blob.type || "image/jpeg" }));
      }
      if (typeof navigator.canShare === "function" && navigator.canShare({ files, text: prompt })) {
        await navigator.share({ files, text: prompt });
        setMsg(null);
      } else {
        await copyPrompt();
        window.open(whatsappTextLink(prompt), "_blank", "noopener");
        setMsg(metaUi.noShare);
      }
    } catch (e) {
      // Share sheet closed by the person is not an error; anything else falls back to the text link.
      if ((e as Error)?.name === "AbortError") setMsg(null);
      else {
        window.open(whatsappTextLink(prompt), "_blank", "noopener");
        setMsg(metaUi.noShare);
      }
    } finally {
      setBusy(false);
    }
  }

  function fill() {
    const r = parseMetaReply(kind, reply);
    if (!r.ok) {
      setResult(null);
      setMsg(metaUi.notReply);
      return;
    }
    onFill(r.fields);
    setResult({ items: r.items, unclear: r.unclear });
    setMsg(metaUi.filled);
  }

  const btn =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold disabled:opacity-60";
  return (
    <section className="space-y-3 rounded-lg border-2 border-dashed border-primary p-3 text-sm">
      <h3 className="text-base font-bold text-primary">{t(metaUi.title)}</h3>
      <p>{t(metaUi.how)}</p>
      <p className="text-muted-foreground">{t(metaUi.privacy)}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => void send()}
          className={`${btn} bg-primary text-primary-foreground`}
        >
          <Send aria-hidden className="h-4 w-4" />
          {busy ? t(metaUi.preparing) : t(metaUi.send)}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void copyPrompt()}
          className={`${btn} border-2 border-primary text-primary`}
        >
          <Copy aria-hidden className="h-4 w-4" />
          {t(metaUi.copyPrompt)}
        </button>
      </div>
      <label className="block font-semibold">
        {t(metaUi.reply)}
        <textarea
          value={reply}
          onChange={(e) => {
            setReply(e.target.value);
            setResult(null);
          }}
          rows={5}
          maxLength={20000}
          disabled={disabled}
          className="mt-1 w-full min-w-0 rounded-lg border-2 border-input bg-background p-2 font-mono text-xs"
        />
      </label>
      <button
        type="button"
        disabled={disabled || !reply.trim()}
        onClick={fill}
        className={`${btn} w-full border-2 border-primary text-primary`}
      >
        <ClipboardPaste aria-hidden className="h-4 w-4" />
        {t(metaUi.fill)}
      </button>
      <p className="text-muted-foreground">{t(metaUi.onlyEmpty)}</p>
      {msg && (
        <p
          role={msg === metaUi.notReply ? "alert" : "status"}
          className={`font-semibold ${msg === metaUi.notReply ? "text-destructive" : ""}`}
        >
          {t(msg)}
        </p>
      )}
      {result && kind === "purchase" && (
        <p className="font-semibold">
          {result.items} {t(metaUi.items)}
        </p>
      )}
      {result && result.unclear.length > 0 && (
        <p className="font-semibold text-destructive">
          {t(metaUi.unclear)} {result.unclear.join("; ")}
        </p>
      )}
    </section>
  );
}
