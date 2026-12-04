// Photo bills: several purchase bills at once (owner decision: user-friendly end to end). Each photo is kept in the
// business's private Vault folder, read by the free Google reader through /api/vault-bill-read, and added up with the
// shared rules in lib/bill-totals.ts. Nothing is posted here: the person checks and posts each bill in the form below.
import { useState } from "react";
import { UploadChoices } from "@/components/upload-choices";
import { useLang } from "@/lib/i18n";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { postGemma } from "@/lib/gemma-content";
import { billUseful, type BillRead } from "@/lib/vault/bill-read";
import { saveBillPhoto, type VaultBook } from "@/lib/vault/vault-data";
import type { MyShop } from "@/hooks/use-my-shops";
import { spokenSummary, totalBills, type Bill, type DayTotals, type Reason } from "@/lib/bill-totals";
import { istDate } from "@/lib/bill-totals";

const p = (en: string, te: string) => ({ en, te });
const ui = {
  title: p("Photo bills", "బిల్లుల ఫోటోలు"),
  hint: p(
    "Take live photos with the camera, or pick gallery photos, one bill at a time. Each bill is read and added up here. Check the marked bills, then post them below.",
    "కెమెరాతో నేరుగా ఫోటో తీయండి, లేదా గ్యాలరీ ఫోటోలు ఎంచుకోండి, ఒకసారి ఒక బిల్లు. ప్రతి బిల్లు ఇక్కడ చదివి కలుపబడుతుంది. గుర్తు పెట్టిన బిల్లులు చూసి, తర్వాత కింద పోస్ట్ చేయండి.",
  ),
  reading: p("Reading bill {n} of {m}…", "బిల్లు {n}/{m} చదువుతోంది…"),
  total: p("Total of the bills read", "చదివిన బిల్లుల మొత్తం"),
  check: p("Check these", "వీటిని చూడండి"),
  failed: p("Not read as a purchase bill. Take a clear photo of the whole bill page (printed or handwritten), or type it below. Product photos go to Photo Desk, not here.", "ఇది కొనుగోలు బిల్లుగా చదవలేదు. మొత్తం బిల్లు పేజీ స్పష్టంగా ఫోటో తీయండి (ముద్రించినది లేదా చేతిరాత), లేదా కింద టైప్ చేయండి. ప్రొడక్ట్ ఫోటోలు ఇక్కడ కాదు, Photo Desk లో."),
  listen: p("Read the total aloud", "మొత్తం చదివి వినిపించండి"),
  reasons: {
    unsure: p("reader not sure", "చదవడంలో అనుమానం"),
    no_total: p("no total", "మొత్తం లేదు"),
    items_mismatch: p("items do not add to total", "వస్తువులు మొత్తానికి సరిపోవు"),
    no_date: p("no date", "తేదీ లేదు"),
    duplicate: p("same bill number and day as another", "అదే బిల్లు నంబర్, తేదీ మరొకటిలో ఉంది"),
  } satisfies Record<Reason, { en: string; te: string }>,
};
const money = (n: number) => `₹${n.toFixed(2).replace(/\.00$/, "")}`;
const today = () => istDate(new Date().toISOString()) ?? "1970-01-01";

/** A purchase bill read from the Vault route (rates before tax, paise) as a shared-rules Bill. Line amounts include GST. */
function toBill(r: BillRead): Bill {
  return {
    kind: "purchase",
    bill_no: r.number || null,
    bill_date: r.date || null,
    items: r.items.map((i) => ({
      name: i.description,
      qty: i.qty,
      amount: Math.round(i.qty * i.ratePaise * (1 + (i.gstRate ?? 0) / 100)) / 100,
    })),
    total: r.totalPaise > 0 ? r.totalPaise / 100 : null,
    unsure: r.unclear.length > 0,
  };
}

type Row = { id: number; label: string; read?: BillRead; failed?: boolean };

export function BillScan({ shop: _shop, book }: { shop: MyShop; book: VaultBook }) {
  const { lang, t } = useLang();
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState<{ n: number; m: number } | null>(null);
  const [totals, setTotals] = useState<DayTotals | null>(null);

  async function readPhotos(files: File[]) {
    const list = files.slice(0, 20);
    if (!list.length || busy) return;
    const start = rows.length;
    const next: Row[] = [];
    for (let i = 0; i < list.length; i++) {
      setBusy({ n: i + 1, m: list.length });
      const id = start + i;
      try {
        const file = await compressImage(list[i]!, DOCUMENT);
        const fileId = await saveBillPhoto(book.businessId, file);
        const r = await postGemma<{ bill: BillRead }>("/api/vault-bill-read", { file: fileId, consent: true });
        next.push(r.ok && billUseful(r.data.bill) ? { id, label: `#${id + 1}`, read: r.data.bill } : { id, label: `#${id + 1}`, failed: true });
      } catch {
        next.push({ id, label: `#${id + 1}`, failed: true });
      }
    }
    setBusy(null);
    const all = [...rows, ...next];
    setRows(all);
    const bills = all.filter((r) => r.read).map((r) => toBill(r.read!));
    const dates = bills.map((b) => b.bill_date).filter((d): d is string => !!d).sort();
    const from = dates[0] ?? today();
    const to = dates[dates.length - 1] ?? today();
    setTotals(totalBills(bills, from, to));
  }

  function readAloud() {
    if (!totals || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(spokenSummary(totals, lang)));
  }

  return (
    <section className="space-y-4 rounded-2xl border-2 border-primary/30 bg-card p-4">
      <h2 className="text-xl font-bold text-primary">{t(ui.title)}</h2>
      <p className="text-base text-muted-foreground">{t(ui.hint)}</p>
      <UploadChoices multiple showHint={false} disabled={!!busy} onFiles={(f) => void readPhotos(f)} />
      {busy && <p className="font-semibold">{t(ui.reading).replace("{n}", String(busy.n)).replace("{m}", String(busy.m))}</p>}

      {rows.length > 0 && (
        <div className="space-y-2">
          {rows.map((r) => {
            if (r.failed) return <p key={r.id} className="rounded-lg bg-destructive/10 p-3 text-sm">{r.label}: {t(ui.failed)}</p>;
            const b = r.read!;
            return (
              <p key={r.id} className="rounded-lg border p-3 text-sm">
                {r.label} · {b.number || "—"} · {b.date || "—"} · <strong>{money(b.totalPaise / 100)}</strong>
                {b.unclear.length > 0 && <span className="text-destructive"> · {t(ui.reasons.unsure)}</span>}
              </p>
            );
          })}
        </div>
      )}

      {totals && (
        <div className="space-y-2 rounded-xl bg-secondary/60 p-4">
          <p className="text-lg font-bold">{t(ui.total)}: {money(totals.total)} ({totals.count})</p>
          {totals.needsCheck.length > 0 && (
            <p className="text-sm">
              <strong>{t(ui.check)}:</strong>{" "}
              {totals.needsCheck.map((c) => `#${c.index + 1} (${t(ui.reasons[c.reason])})`).join("; ")}
            </p>
          )}
          <button type="button" onClick={readAloud} className="min-h-12 rounded-lg border-2 border-primary px-4 font-semibold text-primary">
            {t(ui.listen)}
          </button>
        </div>
      )}
    </section>
  );
}
