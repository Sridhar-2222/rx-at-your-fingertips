import { useEffect, useMemo, useRef, useState } from "react";
import {
  answerDocumentQuestion,
  createBusinessDocument,
  deleteBusinessDocument,
  listBusinessDocuments,
  MAX_BATCH_FILES,
  saveBusinessDocument,
  suggestTotalFromOcr,
  validateBusinessDocument,
  type BusinessDocument,
  type BusinessDocumentKind,
} from "@/lib/business-document-vault";

type Lang = "en" | "te";
const copy = {
  title: { en: "Business document Vault", te: "వ్యాపార పత్రాల వాల్ట్" },
  subtitle: { en: "Save bills and bank records together. Search by supplier, type or category.", te: "బిల్లులు, బ్యాంకు రికార్డులను భద్రపరచండి. సరఫరాదారు, రకం లేదా వర్గంతో వెతకండి." },
  local: { en: "Files stay in this browser on this device. They are not synced to another phone or sent to an AI service.", te: "ఫైళ్ళు ఈ పరికరంలోని ఈ బ్రౌజర్‌లోనే ఉంటాయి. మరో ఫోన్‌కు పంపబడవు; AI సేవకు పంపబడవు." },
  choose: { en: "Choose up to 20 photos or PDFs", te: "20 వరకు ఫోటోలు లేదా PDFలు ఎంచుకోండి" },
  kind: { en: "Record type", te: "రికార్డు రకం" },
  purchase: { en: "Purchase", te: "కొనుగోలు" }, sale: { en: "Sale", te: "అమ్మకం" }, bank: { en: "Bank transaction", te: "బ్యాంకు లావాదేవీ" }, other: { en: "Other document", te: "ఇతర పత్రం" },
  party: { en: "Supplier / customer / bank", te: "సరఫరాదారు / కస్టమర్ / బ్యాంకు" },
  category: { en: "Category, e.g. construction materials", te: "వర్గం, ఉదా: నిర్మాణ సామగ్రి" },
  date: { en: "Bill or transaction date", te: "బిల్లు లేదా లావాదేవీ తేదీ" },
  amount: { en: "Amount (₹)", te: "మొత్తం (₹)" },
  confirmAmount: { en: "I checked this amount on the original", te: "అసలు పత్రంలో ఈ మొత్తాన్ని సరిచూశాను" },
  read: { en: "Read text on this device", te: "ఈ పరికరంలో అక్షరాలు చదవండి" },
  reading: { en: "Reading…", te: "చదువుతోంది…" },
  extracted: { en: "Text read from the document (please check it)", te: "పత్రం నుంచి చదివిన అక్షరాలు (దయచేసి సరిచూడండి)" },
  search: { en: "Ask or search your saved records", te: "మీ రికార్డులను అడగండి లేదా వెతకండి" },
  searchHint: { en: "Examples: total purchases from Sri Lakshmi this month · construction materials · bank transactions this month", te: "ఉదాహరణలు: ఈ నెలలో శ్రీ లక్ష్మి నుంచి మొత్తం కొనుగోళ్లు · నిర్మాణ సామగ్రి · ఈ నెల బ్యాంకు లావాదేవీలు" },
  ask: { en: "Find records", te: "రికార్డులు వెతకండి" },
  results: { en: "Results", te: "ఫలితాలు" },
  open: { en: "Open original", te: "అసలు పత్రం తెరవండి" },
  remove: { en: "Delete", te: "తొలగించండి" },
  saved: { en: "Saved on this device", te: "ఈ పరికరంలో భద్రపరిచాం" },
  unconfirmed: { en: "not confirmed", te: "నిర్ధారించలేదు" },
  empty: { en: "No documents saved yet.", te: "ఇంకా పత్రాలు భద్రపరచలేదు." },
  ocrFailed: { en: "Text reading failed. The file is still saved; enter details yourself.", te: "అక్షరాలు చదవడం విఫలమైంది. ఫైల్ భద్రంగా ఉంది; వివరాలు చేతితో నమోదు చేయండి." },
  saveFailed: { en: "Could not save in this browser. Check device storage and try again.", te: "ఈ బ్రౌజర్‌లో భద్రపరచలేకపోయాం. పరికర నిల్వను చూసి మళ్ళీ ప్రయత్నించండి." },
  invalid: { en: "Only non-empty photos and PDFs up to 20 MB each are accepted.", te: "20 MB లోపు ఉన్న ఫోటోలు, PDFలు మాత్రమే అంగీకరిస్తాం." },
  batch: { en: "Choose no more than 20 files at a time.", te: "ఒకేసారి 20 ఫైళ్ళకు మించి ఎంచుకోకండి." },
  uploading: { en: "Saving files…", te: "ఫైళ్ళను భద్రపరుస్తోంది…" },
} satisfies Record<string, { en: string; te: string }>;

const box = "min-h-12 w-full rounded-lg border-2 border-input bg-background px-3";
const button = "inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-primary px-3 font-semibold text-primary disabled:opacity-60";
const kinds: BusinessDocumentKind[] = ["purchase", "sale", "bank", "other"];

export function BusinessDocumentVault({ ownerId, lang }: { ownerId: string; lang: Lang }) {
  const t = (key: keyof typeof copy) => copy[key][lang];
  const inputRef = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<BusinessDocument[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyOcr, setBusyOcr] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setDocuments([]);
    setAsked("");
    setQuestion("");
    void listBusinessDocuments(ownerId).then(rows => { if (active) setDocuments(rows); })
      .catch(() => { if (active) setError(copy.saveFailed[lang]); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [ownerId, lang]);

  const answer = useMemo(() => asked ? answerDocumentQuestion(documents, asked) : null, [documents, asked]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    if (files.length > MAX_BATCH_FILES) { setError(t("batch")); return; }
    setSaving(true);
    try {
      for (const file of Array.from(files)) {
        if (!validateBusinessDocument(file)) { setError(t("invalid")); continue; }
        const row = createBusinessDocument(ownerId, file);
        await saveBusinessDocument(row);
        setDocuments(current => [row, ...current]);
      }
    } catch { setError(t("saveFailed")); }
    finally { setSaving(false); if (inputRef.current) inputRef.current.value = ""; }
  }

  async function edit(id: string, patch: Partial<BusinessDocument>) {
    const existing = documents.find(d => d.id === id);
    if (!existing || existing.ownerId !== ownerId) return;
    const next = { ...existing, ...patch };
    if (patch.amount !== undefined && (patch.amount === null || !Number.isFinite(patch.amount))) next.amountConfirmed = false;
    setDocuments(rows => rows.map(d => d.id === id ? next : d));
    setError("");
    try { await saveBusinessDocument(next); }
    catch { setError(t("saveFailed")); setDocuments(rows => rows.map(d => d.id === id ? existing : d)); }
  }

  async function readText(row: BusinessDocument) {
    if (!row.mimeType.startsWith("image/")) return;
    setBusyOcr(row.id); setError("");
    let worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>> | undefined;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng");
      const result = await worker.recognize(row.file);
      const text = result.data.text.slice(0, 30_000);
      const suggested = suggestTotalFromOcr(text);
      await edit(row.id, { extractedText: text, ...(row.amount === null && suggested !== null ? { amount: suggested, amountConfirmed: false } : {}) });
    } catch { setError(t("ocrFailed")); }
    finally { if (worker) await worker.terminate().catch(() => {}); setBusyOcr(null); }
  }

  async function remove(row: BusinessDocument) {
    if (!window.confirm(`${t("remove")}: ${row.fileName}?`)) return;
    try { await deleteBusinessDocument(ownerId, row.id); setDocuments(rows => rows.filter(d => d.id !== row.id)); }
    catch { setError(t("saveFailed")); }
  }

  function openOriginal(row: BusinessDocument) {
    const url = URL.createObjectURL(row.file);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  return <section className="space-y-4 rounded-xl border-2 border-primary/20 bg-card p-4" aria-label={t("title")}>
    <div><h2 className="text-2xl font-bold text-primary">{t("title")}</h2><p className="mt-1">{t("subtitle")}</p></div>
    <p className="rounded-lg bg-secondary p-3 text-sm">{t("local")}</p>
    <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-xl bg-primary px-4 text-center font-bold text-primary-foreground">
      {saving ? t("uploading") : t("choose")}
      <input ref={inputRef} type="file" accept="image/*,application/pdf" multiple disabled={saving} className="sr-only" onChange={e => void onFiles(e.currentTarget.files)} />
    </label>
    {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 font-semibold text-destructive">{error}</p>}
    <form className="space-y-2 rounded-xl border p-3" onSubmit={e => { e.preventDefault(); setAsked(question.trim()); }}>
      <label className="block font-semibold">{t("search")}<input className={box} value={question} onChange={e => setQuestion(e.target.value)} /></label>
      <p className="text-xs text-muted-foreground">{t("searchHint")}</p>
      <button className="min-h-12 w-full rounded-lg bg-primary px-4 font-bold text-primary-foreground">{t("ask")}</button>
    </form>
    {answer && <section className="space-y-2 rounded-xl border-2 border-accent p-3" aria-live="polite"><h3 className="font-bold">{t("results")}: {answer.answer}</h3><DocumentList lang={lang} documents={answer.records} onOpen={openOriginal} onDelete={remove} /></section>}
    {!loaded ? <p role="status">…</p> : documents.length === 0 ? <p>{t("empty")}</p> : <ul className="space-y-3">{documents.map(row => <li key={row.id} className="space-y-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><strong className="min-w-0 break-all">{row.fileName}</strong><span className="text-xs text-muted-foreground">{t("saved")}</span></div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="font-semibold">{t("kind")}<select className={box} value={row.kind} onChange={e => void edit(row.id, { kind: e.target.value as BusinessDocumentKind })}>{kinds.map(k => <option key={k} value={k}>{t(k)}</option>)}</select></label>
        <label className="font-semibold">{t("party")}<input className={box} maxLength={160} value={row.party} onChange={e => void edit(row.id, { party: e.target.value })} /></label>
        <label className="font-semibold">{t("category")}<input className={box} maxLength={120} value={row.category} onChange={e => void edit(row.id, { category: e.target.value })} /></label>
        <label className="font-semibold">{t("date")}<input className={box} type="date" value={row.documentDate} onChange={e => void edit(row.id, { documentDate: e.target.value })} /></label>
        <label className="font-semibold">{t("amount")}<input className={box} type="number" min="0" step="0.01" value={row.amount ?? ""} onChange={e => void edit(row.id, { amount: e.target.value === "" ? null : Number(e.target.value), amountConfirmed: false })} /></label>
      </div>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={row.amountConfirmed} disabled={row.amount === null} onChange={e => void edit(row.id, { amountConfirmed: e.target.checked })} />{t("confirmAmount")}</label>
      {row.mimeType.startsWith("image/") && <button type="button" disabled={busyOcr === row.id} onClick={() => void readText(row)} className={button}>{busyOcr === row.id ? t("reading") : t("read")}</button>}
      {row.extractedText && <label className="block font-semibold">{t("extracted")}<textarea className={`${box} min-h-28 py-2`} maxLength={30_000} value={row.extractedText} onChange={e => void edit(row.id, { extractedText: e.target.value })} /></label>}
      <div className="flex flex-wrap gap-2"><button type="button" onClick={() => openOriginal(row)} className={button}>{t("open")}</button><button type="button" onClick={() => void remove(row)} className="min-h-11 rounded-lg border-2 border-destructive px-3 font-semibold text-destructive">{t("remove")}</button></div>
    </li>)}</ul>}
  </section>;
}

function DocumentList({ lang, documents, onOpen, onDelete }: { lang: Lang; documents: BusinessDocument[]; onOpen: (d: BusinessDocument) => void; onDelete: (d: BusinessDocument) => void }) {
  return <ul className="space-y-2">{documents.map(d => <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary p-3"><span className="min-w-0 break-all">{d.documentDate || "—"} · {d.party || d.fileName} · ₹{d.amount?.toLocaleString("en-IN") ?? "?"}{d.amount !== null && !d.amountConfirmed ? ` (${lang === "te" ? "నిర్ధారించలేదు" : "not confirmed"})` : ""}</span><div className="flex gap-2"><button type="button" onClick={() => onOpen(d)} className="min-h-11 underline">{lang === "te" ? "అసలు తెరవండి" : "Open original"}</button><button type="button" onClick={() => onDelete(d)} className="min-h-11 text-destructive underline">{lang === "te" ? "తొలగించండి" : "Delete"}</button></div></li>)}</ul>;
}
