// Bring the shop in from a list: Excel/CSV file, printed list pasted as text, or a photo of the handwritten stock register
// sent to the person's OWN Meta AI app (the app makes no AI call) and the reply pasted back. Lines are shown for checking;
// nothing is saved until "Add all". Rows are saved as "not yet counted" (owner checks them in Stock review).
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { addStockLine } from "@/lib/rxd-ai-data";
import { parseStockText, STOCK_META_PROMPT, stockRowsToLines, type StockLine } from "@/lib/stock-list";
import { compositionKey } from "@/lib/rxd-ai";
import { desk, Notice } from "./desk-shell";

export function StockListImport({ business }: { business: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const file = useRef<HTMLInputElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const [lines, setLines] = useState<(StockLine & { on: boolean })[]>([]);
  const [source, setSource] = useState<"excel" | "list" | "register">("list");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const show = (l: StockLine[], s: typeof source) => { setSource(s); setLines(l.map((x) => ({ ...x, on: true }))); setNote(l.length ? "" : t({ en: "No product lines found.", te: "ఉత్పత్తి వరుసలు కనబడలేదు." })); };
  async function readFile(f: File) {
    const files = [f];
    const name = files[0]!.name.toLowerCase();
    if (name.endsWith(".xlsx")) {
      const { default: readXlsx } = await import("read-excel-file/browser");
      show(stockRowsToLines(((await readXlsx(f))[0]?.data ?? []) as unknown[][]), "excel");
    } else show(parseStockText(await f.text()), name.endsWith(".csv") ? "excel" : "list");
  }
  async function sendPhoto(f: File) {
    try {
      if (navigator.canShare?.({ files: [f], text: STOCK_META_PROMPT })) { await navigator.share({ files: [f], text: STOCK_META_PROMPT }); setNote(t({ en: "Paste Meta AI's reply below.", te: "Meta AI సమాధానాన్ని కింద పేస్ట్ చేయండి." })); return; }
      await navigator.clipboard.writeText(STOCK_META_PROMPT);
      setNote(t({ en: "Instruction copied. Send the photo with it to your Meta AI app, then paste the reply below.", te: "సూచన కాపీ అయింది. ఫోటోతో మీ Meta AI యాప్‌కు పంపి, సమాధానం కింద పేస్ట్ చేయండి." }));
    } catch { /* person closed the share list */ }
  }
  const todo = lines.filter((l) => l.on);
  const save = useMutation({
    mutationFn: async () => {
      let ok = 0; let bad = 0;
      for (const l of todo) { try { await addStockLine(business, l, source); ok++; } catch { bad++; } }
      return { ok, bad };
    },
    onSuccess: (r) => { setLines([]); setText(""); setNote(`${t({ en: "Added", te: "చేర్చాం" })} ${r.ok}${r.bad ? ` · ${t({ en: "failed", te: "విఫలం" })} ${r.bad}` : ""}`); void qc.invalidateQueries({ queryKey: ["rxd-stock", business] }); void qc.invalidateQueries({ queryKey: ["rxd-library", business] }); },
  });
  return (
    <section className={`${desk.card} space-y-3`}>
      <h2 className="text-lg font-extrabold">📋 {t({ en: "Add many from a list", te: "జాబితా నుండి చాలా చేర్చండి" })}</h2>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => file.current?.click()} className={`${desk.btn} ${desk.ghost}`}>📊 {t({ en: "Excel / CSV file", te: "ఎక్సెల్ / CSV" })}</button>
        <button type="button" onClick={() => photo.current?.click()} className={`${desk.btn} ${desk.ghost}`}>📷 {t({ en: "Register photo → Meta AI", te: "రిజిస్టర్ ఫోటో → Meta AI" })}</button>
      </div>
      <input ref={file} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void readFile(f); }} />
      <input ref={photo} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void sendPhoto(f); }} />
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className={`${desk.input} py-2`}
        placeholder={t({ en: "Or paste a list / Meta AI reply: Dolo 650 | 10 | 32 | DL12 | 06/27 | A3", te: "లేదా జాబితా / Meta AI సమాధానం పేస్ట్: Dolo 650 | 10 | 32 | DL12 | 06/27 | A3" })} aria-label={t({ en: "Paste a list", te: "జాబితా పేస్ట్" })} />
      <button type="button" disabled={!text.trim()} onClick={() => show(parseStockText(text), /\?/.test(text) ? "register" : "list")} className={`${desk.btn} ${desk.ghost} w-full`}>{t({ en: "Read the list", te: "జాబితా చదవండి" })}</button>
      {note ? <Notice text={note} /> : null}
      {lines.length ? (
        <>
          <ul className="max-h-96 space-y-1 overflow-y-auto">
            {lines.map((l, i) => (
              <li key={i}>
                <label className="flex items-start gap-2 rounded-lg bg-[#0b110f] px-2 py-2 text-sm">
                  <input type="checkbox" checked={l.on} onChange={(e) => setLines((s) => s.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} className="mt-1 h-5 w-5" />
                  <span><b>{l.name}</b> · {l.qty ?? "?"} {l.mrp != null ? `· ₹${l.mrp}` : ""} {l.batch ? `· ${l.batch}` : ""} {l.expiry ? `· ${l.expiry.slice(0, 7)}` : ""} {l.rack ? `· ${l.rack}` : ""}
                    {l.ingredients.length ? <span className={`block text-xs ${desk.soft}`}>{compositionKey(l.ingredients)} ({t({ en: "to be verified", te: "ధృవీకరించాలి" })})</span> : null}</span>
                </label>
              </li>
            ))}
          </ul>
          <button type="button" disabled={!todo.length || save.isPending} onClick={() => save.mutate()} className={`${desk.btn} ${desk.green} w-full`}>
            {save.isPending ? "…" : `${t({ en: "Add all", te: "అన్నీ చేర్చండి" })} (${todo.length})`}
          </button>
          <p className={`text-xs ${desk.soft}`}>{t({ en: "Saved as “not yet counted”; compositions wait for a pharmacist's check.", te: "“ఇంకా లెక్కించలేదు”గా సేవ్; కూర్పులు ఫార్మసిస్ట్ తనిఖీ కోసం వేచి ఉంటాయి." })}</p>
        </>
      ) : null}
    </section>
  );
}
