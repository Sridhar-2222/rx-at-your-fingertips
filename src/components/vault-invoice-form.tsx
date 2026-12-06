// The Vault invoice form inside Rx Fingertip, for GST sale invoices (Sell → GST invoice) and supplier purchase bills
// (Vault → Purchase bill). A purchase bill can be filled from a photo read by free Google Gemma (owner decision 9 Nov
// 2026); the photo stays in the business's private Vault folder and a photo-read bill is posted only after the person
// ticks "I checked these details against the paper bill" (the database enforces it: post_invoice p_confirm).
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ImagePlus, Share2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { formatINR } from "@/lib/vault/accounting";
import {
  emptyInvoice,
  invoiceIssues,
  suggestTaxes,
  taxableTotal,
  toPayload,
  type InvoiceDraft,
  type InvoiceKind,
} from "@/lib/vault/invoice";
import { iso } from "@/lib/vault/periods";
import {
  attachInvoiceFile,
  postInvoice,
  recentInvoices,
  saveBillPhoto,
  saveInvoice,
  vaultErr,
  type VaultBook,
} from "@/lib/vault/vault-data";
import { issueText, vaultUi } from "@/lib/vault/vault-content";
import { billUseful, phoneAppPrompt, readAppReply, type BillRead } from "@/lib/vault/bill-read";
import { postGemma } from "@/lib/gemma-content";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import type { MyShop } from "@/hooks/use-my-shops";
import { SayList } from "@/components/say-list";
import { supabase } from "@/integrations/supabase/client";
import { matchLines } from "@/lib/stock-say";
import { nextNumber, rateFromMrp } from "@/lib/invoice-say";
import type { SpokenLine } from "@/lib/spoken-list";

const RATES = [0, 5, 12, 18, 28];
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const unclearCls = "border-destructive";
/** Rupees typed as text → paise; empty = 0; NaN for anything that is not an amount. */
const paise = (text: string) => {
  const s = text.replace(/[₹,\s]/g, "");
  if (!s) return 0;
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : NaN;
};
const rupees = (p: number) => (p ? (p / 100).toFixed(2).replace(/\.00$/, "") : "");

const pp = (en: string, te: string) => ({ en, te });
export const billUi = {
  supplier: pp("Supplier name", "సరఫరాదారు పేరు"),
  supplierGstin: pp("Supplier GSTIN", "సరఫరాదారు GSTIN"),
  photoTitle: pp("Read the bill photo", "బిల్లు ఫోటో చదవండి"),
  camera: pp("Camera", "కెమెరా"),
  gallery: pp("Gallery", "గ్యాలరీ"),
  consent: pp("The photo is kept in your shop's private Bharose Store and read by Google Gemma (free).", "ఫోటో మీ షాప్ ప్రైవేట్ భరోసే స్టోర్‌లో ఉంటుంది, Google Gemma (ఉచితం) చదువుతుంది."),
  reading: pp("Reading the bill… (up to a minute)", "బిల్లు చదువుతోంది… (ఒక నిమిషం వరకు)"),
  read: pp("Filled from the photo. Check every field against the paper bill.", "ఫోటో నుండి నింపబడింది. ప్రతి వివరాన్ని కాగితపు బిల్లుతో సరిచూడండి."),
  notRead: pp("Could not read this photo. Type the details, or take a clearer photo.", "ఈ ఫోటో చదవలేకపోయింది. వివరాలు టైప్ చేయండి, లేదా స్పష్టమైన ఫోటో తీయండి."),
  busy: pp("The free reader is busy. Wait a minute and tap Read again.", "ఉచిత రీడర్ బిజీగా ఉంది. ఒక నిమిషం ఆగి మళ్లీ నొక్కండి."),
  notSetUp: pp("Photo reading is not set up yet. Type the details.", "ఫోటో చదవడం ఇంకా సెటప్ కాలేదు. వివరాలు టైప్ చేయండి."),
  readAgain: pp("Read again", "మళ్లీ చదవండి"),
  saveFailed: pp("Could not save the photo. Check the internet and try again.", "ఫోటో సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి."),
  checkRed: pp("Red boxes could not be read clearly.", "ఎరుపు బాక్సులు స్పష్టంగా చదవబడలేదు."),
  checked: pp("I checked these details against the paper bill", "ఈ వివరాలను కాగితపు బిల్లుతో సరిచూశాను"),
  tickFirst: pp("Tick “I checked…” before posting a photo-read bill.", "ఫోటో నుండి చదివిన బిల్లు పోస్ట్ చేసే ముందు “సరిచూశాను” టిక్ చేయండి."),
  askChecked: pp("Did you check this bill against the paper? Post it?", "ఈ బిల్లును కాగితంతో సరిచూశారా? పోస్ట్ చేయాలా?"),
  recentBills: pp("Recent purchase bills", "ఇటీవలి కొనుగోలు బిల్లులు"),
  orApp: pp("Or read it free with your phone's AI app", "లేదా మీ ఫోన్ AI యాప్‌తో ఉచితంగా చదవండి"),
  shareApp: pp("Send to Meta AI / Gemini / ChatGPT / Claude", "Meta AI / Gemini / ChatGPT / Claude కి పంపండి"),
  shareHint: pp("Pick your AI app, send, then copy its whole answer and paste it below.", "మీ AI యాప్ ఎంచుకుని పంపండి, దాని పూర్తి జవాబు కాపీ చేసి కింద పేస్ట్ చేయండి."),
  copied: pp("Instruction copied. Open your AI app, attach the bill photo, paste and send.", "సూచన కాపీ అయింది. AI యాప్ తెరిచి, బిల్లు ఫోటో జత చేసి, పేస్ట్ చేసి పంపండి."),
  pasteHere: pp("Paste the AI app's answer here", "AI యాప్ జవాబు ఇక్కడ పేస్ట్ చేయండి"),
  fillAnswer: pp("Fill from the answer", "జవాబు నుండి నింపండి"),
  badAnswer: pp("That answer has no bill details. Copy the app's whole answer and paste again.", "ఆ జవాబులో బిల్లు వివరాలు లేవు. యాప్ పూర్తి జవాబు కాపీ చేసి మళ్లీ పేస్ట్ చేయండి."),
};

type ItemText = { description: string; qty: string; rate: string; gst: number };
// Owner, 22 Nov 2026: new lines start at 5% (most medicines since the Sept 2025 GST change); change per line.
const blankItem = (): ItemText => ({ description: "", qty: "1", rate: "", gst: 5 });

export function InvoiceForm({ shop, book, kind = "sale" }: { shop: MyShop; book: VaultBook; kind?: InvoiceKind }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const manager = shop.role === "owner" || shop.role === "admin";
  const [party, setParty] = useState("");
  const [gstin, setGstin] = useState("");
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(iso(new Date()));
  const [items, setItems] = useState<ItemText[]>([blankItem()]);
  const [tax, setTax] = useState({ cgst: "", sgst: "", igst: "", total: "" });
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  // Purchase bill photo: the saved Vault file, the reading state, unclear fields and the "I checked" tick.
  const [fileId, setFileId] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [readNote, setReadNote] = useState<{ en: string; te: string } | null>(null);
  const [unclear, setUnclear] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [answer, setAnswer] = useState("");
  const [engine, setEngine] = useState<"gemma" | "phone_app">("gemma");
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const purchase = kind === "purchase";
  // Unclear fields: swap the normal border colour for red (both on one element would let the normal one win).
  const cls = (base: string, k: string) => (unclear.includes(k) ? base.replace("border-input", unclearCls) : base);

  function fillFrom(b: BillRead) {
    setParty(b.supplier);
    setGstin(b.gstin);
    setNumber(b.number);
    if (b.date) setDate(b.date);
    if (b.items.length)
      setItems(b.items.map((x) => ({ description: x.description, qty: String(x.qty || 1), rate: rupees(x.ratePaise), gst: x.gstRate ?? 12 })));
    setTax({ cgst: rupees(b.cgstPaise), sgst: rupees(b.sgstPaise), igst: rupees(b.igstPaise), total: rupees(b.totalPaise) });
    setUnclear(b.unclear.map((k) => (k === "supplier_gstin" ? "gstin" : k)));
  }
  async function readFile(id: string) {
    setReading(true); setReadNote(null);
    const r = await postGemma<{ bill: BillRead }>("/api/vault-bill-read", { file: id, consent: true });
    setReading(false);
    if (r.ok && billUseful(r.data.bill)) { fillFrom(r.data.bill); setEngine("gemma"); setReadNote(billUi.read); return; }
    setReadNote(!r.ok && (r.error === "quota" || r.error === "timeout" || r.error === "provider_error") ? billUi.busy
      : !r.ok && r.error === "not_configured" ? billUi.notSetUp : billUi.notRead);
  }
  // Free option 2: the phone's own AI app. The app makes no AI call; the person sends and pastes back.
  async function sendToApp() {
    const text = phoneAppPrompt();
    try {
      if (photoFile && typeof navigator.canShare === "function" && navigator.canShare({ files: [photoFile], text })) {
        await navigator.share({ files: [photoFile], text });
        setReadNote(billUi.shareHint);
        return;
      }
    } catch { /* cancelled or not allowed: fall back to copying */ }
    try { await navigator.clipboard.writeText(text); setReadNote(billUi.copied); } catch { setReadNote(billUi.copied); }
  }
  function fillFromAnswer() {
    const b = readAppReply(answer);
    if (!b) { setReadNote(billUi.badAnswer); return; }
    fillFrom(b); setEngine("phone_app"); setReadNote(billUi.read); setAnswer("");
  }
  async function takePhoto(list: File[]) {
    const raw = list[0];
    if (!raw || reading) return;
    setMsg(null); setReadNote(null); setChecked(false);
    try {
      setReading(true);
      const file = await compressImage(raw, DOCUMENT);
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      setPhotoUrl(URL.createObjectURL(file));
      setPhotoFile(file);
      const id = await saveBillPhoto(book.businessId, file);
      setFileId(id);
      await readFile(id);
    } catch {
      setReading(false);
      setReadNote(billUi.saveFailed);
    }
  }

  const draft: InvoiceDraft = useMemo(() => {
    const base = emptyInvoice(kind, date);
    const n = (s: string) => (Number.isNaN(paise(s)) ? 0 : paise(s));
    return {
      ...base,
      number,
      date,
      party: { name: party, gstin: gstin || null },
      items: items.map((i) => ({
        description: i.description,
        qty: Number(i.qty) || 0,
        ratePaise: n(i.rate),
        gstRate: i.gst,
      })),
      cgstPaise: n(tax.cgst),
      sgstPaise: n(tax.sgst),
      igstPaise: n(tax.igst),
      totalPaise: n(tax.total),
    };
  }, [kind, party, gstin, number, date, items, tax]);
  const badMoney = [tax.cgst, tax.sgst, tax.igst, tax.total, ...items.map((i) => i.rate)].some(
    (s) => Number.isNaN(paise(s)),
  );
  const issues = invoiceIssues(draft, book.gstin);

  function fillTax() {
    const s = suggestTaxes(draft, book.gstin);
    if (!s) return;
    setTax({
      cgst: rupees(s.cgst),
      sgst: rupees(s.sgst),
      igst: rupees(s.igst),
      total: rupees(taxableTotal(draft) + s.cgst + s.sgst + s.igst),
    });
  }
  const setItem = (i: number, patch: Partial<ItemText>) =>
    setItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  // Sale bills: taxes and total follow the items by themselves (no "Fill tax" tap). They can still be typed over.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!purchase) fillTax(); }, [purchase, items, gstin, book.gstin]);

  const recent = useQuery({
    queryKey: ["vault-invoices", book.bookId, kind],
    queryFn: () => recentInvoices(book.bookId, kind),
  });
  // Sale bills: the next bill number is filled in from the last one.
  useEffect(() => {
    if (!purchase && !number && recent.data) setNumber(nextNumber(recent.data[0]?.number));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchase, recent.data]);
  // Say the items: "Dolo 650 2, Pan 40 1" → item rows; the rate comes from the stock MRP (before tax), to check.
  const stock = useQuery({
    queryKey: ["invoice-stock", shop.business_id],
    enabled: !purchase,
    queryFn: async () => {
      const { data, error } = await supabase.from("shop_stock_entries").select("id, product_name, batch, quantity, mrp").eq("business_id", shop.business_id).limit(1000);
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, quantity: Number(r.quantity), mrp: r.mrp == null ? null : Number(r.mrp) }));
    },
  });
  function sayItems(lines: SpokenLine[]): boolean {
    const rows = stock.data ?? [];
    const made = matchLines(lines, rows, "sale").map(({ line, row }): ItemText => {
      const gst = blankItem().gst;
      const mrp = row ? rows.find((r) => r.id === row.id)?.mrp : null;
      return { description: row?.product_name ?? line.name, qty: String(line.qty), rate: rateFromMrp(mrp, gst), gst };
    });
    const kept = items.filter((x) => x.description.trim());
    setItems([...kept, ...made]);
    return true;
  }
  const save = useMutation({
    mutationFn: async () => {
      const ocr = !!fileId;
      const id = await saveInvoice(book.bookId, toPayload(draft, ocr ? { engine, unclear } : undefined), ocr ? "ocr" : "manual");
      if (fileId) await attachInvoiceFile(id, fileId);
      if (manager) await postInvoice(id, ocr ? checked : false);
      return id;
    },
    onSuccess: () => {
      setMsg(manager ? vaultUi.posted : vaultUi.staffCannotPost);
      setParty("");
      setGstin("");
      setNumber("");
      setItems([blankItem()]);
      setTax({ cgst: "", sgst: "", igst: "", total: "" });
      setFileId(null); setUnclear([]); setChecked(false); setReadNote(null); setPhotoFile(null); setAnswer(""); setEngine("gemma");
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      setPhotoUrl(null);
      qc.invalidateQueries({ queryKey: ["vault-invoices", book.bookId] });
      qc.invalidateQueries({ queryKey: ["vault-report"] });
    },
    onError: (e: Error) => {
      const k = vaultErr(e.message);
      setMsg(
        k === "notAllowed"
          ? vaultUi.notAllowed
          : k === "hasIssues"
            ? vaultUi.hasIssues
            : k === "confirmRequired"
              ? billUi.tickFirst
            : k === "badGstin"
              ? vaultUi.badGstin
              : vaultUi.failed,
      );
      qc.invalidateQueries({ queryKey: ["vault-invoices", book.bookId] });
    },
  });
  const post = useMutation({
    mutationFn: (id: string) => postInvoice(id, purchase),
    onSuccess: () => {
      setMsg(vaultUi.posted);
      qc.invalidateQueries({ queryKey: ["vault-invoices", book.bookId] });
      qc.invalidateQueries({ queryKey: ["vault-report"] });
    },
    onError: (e: Error) =>
      setMsg(vaultErr(e.message) === "hasIssues" ? vaultUi.hasIssues : vaultErr(e.message) === "confirmRequired" ? billUi.tickFirst : vaultUi.failed),
  });

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          save.mutate();
        }}
        className="space-y-3 rounded-2xl border-2 bg-card p-4"
      >
        {purchase && (
          <section className="space-y-2 rounded-xl bg-secondary p-3">
            <h2 className="font-bold">{t(billUi.photoTitle)}</h2>
            <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; void takePhoto(f); }} />
            <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; void takePhoto(f); }} />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={reading} onClick={() => camera.current?.click()} className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-60">
                <Camera aria-hidden className="h-5 w-5" />{t(billUi.camera)}
              </button>
              <button type="button" disabled={reading} onClick={() => gallery.current?.click()} className="flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-primary font-bold text-primary disabled:opacity-60">
                <ImagePlus aria-hidden className="h-5 w-5" />{t(billUi.gallery)}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">{t(billUi.consent)}</p>
            {photoUrl && <img src={photoUrl} alt="" className="max-h-96 w-full rounded-lg bg-background object-contain" />}
            {reading && <p role="status" className="font-semibold">{t(billUi.reading)}</p>}
            {readNote && !reading && <p role="status" className="font-semibold">{t(readNote)}</p>}
            {fileId && !reading && readNote !== billUi.read && (
              <button type="button" onClick={() => void readFile(fileId)} className="min-h-11 rounded-lg border-2 border-primary px-3 text-sm font-semibold text-primary">{t(billUi.readAgain)}</button>
            )}
            {unclear.length > 0 && <p className="text-sm font-semibold text-destructive">{t(billUi.checkRed)}</p>}
            {fileId && !reading && (
              <div className="space-y-2 border-t pt-2">
                <p className="text-sm font-semibold">{t(billUi.orApp)}</p>
                <button type="button" onClick={() => void sendToApp()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary px-3 text-sm font-bold text-primary">
                  <Share2 aria-hidden className="h-5 w-5 shrink-0" />{t(billUi.shareApp)}
                </button>
                <label className="block text-sm font-semibold">
                  {t(billUi.pasteHere)}
                  <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={3} maxLength={20000} className="mt-1 w-full rounded-lg border-2 border-input bg-background p-2 font-mono text-xs" />
                </label>
                {answer.trim() && (
                  <button type="button" onClick={fillFromAnswer} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(billUi.fillAnswer)}</button>
                )}
              </div>
            )}
          </section>
        )}
        {!purchase && (
          <SayList title={{ en: "🎤 Say the items", te: "🎤 వస్తువులు చెప్పండి" }} action={{ en: "Add to bill", te: "బిల్లులో చేర్చండి" }} onAction={sayItems} />
        )}
        <label className="block font-semibold">
          {t(purchase ? billUi.supplier : vaultUi.customer)}
          <input
            value={party}
            onChange={(e) => setParty(e.target.value)}
            maxLength={120}
            className={cls(input, "supplier")}
          />
        </label>
        <label className="block font-semibold">
          {t(purchase ? billUi.supplierGstin : vaultUi.gstinOptional)}
          <input
            value={gstin}
            onChange={(e) => setGstin(e.target.value.toUpperCase())}
            maxLength={15}
            className={`${cls(input, "gstin")} font-mono`}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">
            {t(vaultUi.number)}
            <input
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              maxLength={40}
              className={cls(input, "number")}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(vaultUi.date)}
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={cls(input, "date")}
            />
          </label>
        </div>
        {items.map((it, i) => (
          <fieldset key={i} className="space-y-2 rounded-xl border p-3">
            <label className="block font-semibold">
              {t(vaultUi.item)} {i + 1}
              <input
                value={it.description}
                onChange={(e) => setItem(i, { description: e.target.value })}
                maxLength={200}
                className={input}
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block min-w-0 font-semibold">
                {t(vaultUi.qty)}
                <input
                  inputMode="decimal"
                  value={it.qty}
                  onChange={(e) => setItem(i, { qty: e.target.value })}
                  className={input}
                />
              </label>
              <label className="block min-w-0 font-semibold">
                {t(vaultUi.rate)}
                <input
                  inputMode="decimal"
                  value={it.rate}
                  onChange={(e) => setItem(i, { rate: e.target.value })}
                  className={input}
                />
              </label>
              <label className="block min-w-0 font-semibold">
                {t(vaultUi.gstRate)}
                <select
                  value={it.gst}
                  onChange={(e) => setItem(i, { gst: Number(e.target.value) })}
                  className={input}
                >
                  {[...new Set([...RATES, it.gst])].sort((a, b) => a - b).map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => setItems(items.filter((_, j) => j !== i))}
                className="min-h-11 rounded-lg border-2 border-destructive px-3 text-sm font-semibold text-destructive"
              >
                {t(vaultUi.remove)}
              </button>
            )}
          </fieldset>
        ))}
        <button
          type="button"
          onClick={() => setItems([...items, blankItem()])}
          className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary"
        >
          {t(vaultUi.addItem)}
        </button>
{purchase && (
        <button
          type="button"
          onClick={fillTax}
          className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary"
        >
          {t(vaultUi.fillTax)}
        </button>
        )}
        <div className="grid grid-cols-3 gap-2">
          {(["cgst", "sgst", "igst"] as const).map((k) => (
            <label key={k} className="block min-w-0 font-semibold">
              {t(vaultUi[k])}
              <input
                inputMode="decimal"
                value={tax[k]}
                onChange={(e) => setTax({ ...tax, [k]: e.target.value })}
                className={cls(input, k)}
              />
            </label>
          ))}
        </div>
        <label className="block font-semibold">
          {t(vaultUi.total)}
          <input
            inputMode="decimal"
            value={tax.total}
            onChange={(e) => setTax({ ...tax, total: e.target.value })}
            className={`${cls(input, "total")} text-lg font-bold`}
          />
        </label>
        {issues.length === 0 && !badMoney ? (
          <p className="font-semibold text-green-700">{t(vaultUi.allGood)}</p>
        ) : (
          <ul className="space-y-1">
            {(badMoney ? ["bad_amount"] : issues).map((x) => (
              <li key={x} className="font-semibold text-destructive">
                • {t(issueText(x))}
              </li>
            ))}
          </ul>
        )}
        {fileId && manager && (
          <label className="flex items-start gap-3 rounded-xl border-2 border-primary p-3 font-semibold">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1 h-6 w-6 shrink-0" />
            {t(billUi.checked)}
          </label>
        )}
        <button
          disabled={save.isPending || reading || issues.length > 0 || badMoney || (!!fileId && manager && !checked)}
          className="min-h-12 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50"
        >
          {t(manager ? vaultUi.post : vaultUi.save)}
        </button>
        {msg && (
          <p role="status" className="font-semibold">
            {t(msg)}
          </p>
        )}
      </form>

      {(recent.data?.length ?? 0) > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold text-primary">{t(purchase ? billUi.recentBills : vaultUi.recent)}</h2>
          <ul className="divide-y rounded-xl border">
            {recent.data!.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="min-w-0">
                  {r.number} · {r.invoice_date}
                </span>
                <span className="flex items-center gap-2">
                  <span className="tabular-nums font-semibold">
                    {formatINR(Number(r.total_paise))}
                  </span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">
                    {t(r.status === "posted" ? vaultUi.postedTag : vaultUi.draft)}
                  </span>
                  {manager && r.status === "draft" && (
                    <button
                      type="button"
                      onClick={() => { if (!purchase || window.confirm(t(billUi.askChecked))) post.mutate(r.id); }}
                      className="min-h-11 rounded-lg border-2 border-primary px-3 text-sm font-semibold text-primary"
                    >
                      {t(vaultUi.post)}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
