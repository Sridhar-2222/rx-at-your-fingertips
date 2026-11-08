import { useState } from "react";
import { FileUp, ImagePlus, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  bulkUi as u,
  parseShortageText,
  SHORTAGE_META_PROMPT,
  shortageRowsToLines,
  type ShortageLine,
} from "@/lib/shortage-bulk";
import { parseCsv } from "@/lib/modules";

type Msg = { en: string; te: string };
const pick =
  "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-2 text-sm font-semibold text-primary";

/** Shortage list: add many lines from a photo (via the Meta AI app), an Excel/CSV/text file, or pasted text. */
export function ShortageBulkAdd({ biz }: { biz: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [lines, setLines] = useState<ShortageLine[] | null>(null);
  const [msg, setMsg] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);

  const show = (found: ShortageLine[]) => {
    setLines(found);
    setMsg(found.length ? null : u.nothing);
  };

  async function onPhoto(f: File | undefined) {
    if (!f) return;
    setMsg(null);
    try {
      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [f], text: SHORTAGE_META_PROMPT })
      ) {
        await navigator.share({ files: [f], text: SHORTAGE_META_PROMPT });
        return;
      }
      throw new Error("no_share");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(SHORTAGE_META_PROMPT);
      } catch {
        /* clipboard blocked */
      }
      setMsg(u.noShare);
    }
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    setMsg(null);
    try {
      if (/\.xlsx$/i.test(f.name)) {
        const { default: readXlsx } = await import("read-excel-file/browser");
        show(shortageRowsToLines(((await readXlsx(f))[0]?.data ?? []) as unknown[][]));
      } else if (/\.csv$/i.test(f.name) || f.type === "text/csv") {
        show(shortageRowsToLines(parseCsv(await f.text())));
      } else if (/\.txt$/i.test(f.name) || f.type === "text/plain") {
        const body = await f.text();
        setText(body);
        show(parseShortageText(body));
      } else setMsg(u.badFile);
    } catch {
      setMsg(u.badFile);
    }
  }

  async function addAll() {
    if (!lines?.length || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("signed_out");
      const { error } = await supabase.from("shortage_items").insert(
        lines.map((l) => ({
          business_id: biz,
          product_name: l.name,
          qty: l.qty,
          note: l.note || null,
          created_by: uid,
        })),
      );
      if (error) throw error;
      setLines(null);
      setText("");
      setMsg(u.added);
      void qc.invalidateQueries({ queryKey: ["shortages", biz] });
    } catch {
      setMsg({
        en: "Could not save. Check the internet and try again.",
        te: "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="rounded-2xl border-2 bg-card p-4">
      <summary className="min-h-11 cursor-pointer text-lg font-bold text-primary">
        {t(u.title)}
      </summary>
      <div className="mt-3 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className={pick}>
            <ImagePlus aria-hidden size={18} /> {t(u.photo)}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label={t(u.photo)}
              onChange={(e) => {
                void onPhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <label className={pick}>
            <FileUp aria-hidden size={18} /> {t(u.file)}
            <input
              type="file"
              accept=".xlsx,.csv,.txt,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              aria-label={t(u.file)}
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p className="text-sm text-muted-foreground">{t(u.photoHow)}</p>
        <label className="block font-semibold">
          {t(u.paste)}
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setLines(null);
            }}
            rows={5}
            maxLength={20000}
            className="mt-1 w-full min-w-0 rounded-lg border-2 border-input bg-background p-2"
          />
        </label>
        <button
          type="button"
          disabled={!text.trim()}
          onClick={() => show(parseShortageText(text))}
          className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary disabled:opacity-50"
        >
          {t(u.read)}
        </button>
        {lines && lines.length > 0 && (
          <div className="space-y-2">
            <p className="font-semibold">{t(u.check)}</p>
            <ul className="space-y-1">
              {lines.map((l, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm"
                >
                  <span className="min-w-0 break-words">
                    <b>{l.name}</b> × {l.qty}
                    {l.note ? ` — ${l.note}` : ""}
                  </span>
                  <button
                    type="button"
                    aria-label={t(u.remove)}
                    onClick={() => setLines(lines.filter((_, j) => j !== i))}
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border"
                  >
                    <X aria-hidden size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={busy}
              onClick={() => void addAll()}
              className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50"
            >
              {t(u.addAll)} ({lines.length})
            </button>
          </div>
        )}
        {msg && (
          <p role="status" className="font-semibold">
            {t(msg)}
          </p>
        )}
      </div>
    </details>
  );
}
