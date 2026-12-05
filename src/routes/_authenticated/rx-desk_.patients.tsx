// Patient purchase memory (Rx Desk AI, 5 Dec 2026). Only patients in the shop's patient register WITH consent recorded.
// Reading the history: owner/admin, a qualified pharmacist, or the person who recorded the purchase (database RLS).
// A purchase record is not a prescription and not proof the medicine was taken — said on screen.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { aiUi, errText, FeatureGate, Pill } from "@/components/rx-desk/ai-parts";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { bestNamed } from "@/lib/rxd-ai";
import { addPatientPurchase, aiError, deletePatientPurchase, findPatients, loadPatientPurchases, loadStock, today, type PatientRow } from "@/lib/rxd-ai-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/patients")({
  head: () => ({ meta: [{ title: "Patient purchase memory — Rx Desk" }] }),
  component: PatientsPage,
});

const NOTE = {
  en: "A record of what was bought here — not a prescription and not proof the medicine was taken. Follow the current prescription.",
  te: "ఇక్కడ కొన్నదాని రికార్డు మాత్రమే — ప్రిస్క్రిప్షన్ కాదు, మందు వేసుకున్నారని రుజువు కాదు. ప్రస్తుత ప్రిస్క్రిప్షన్ పాటించండి.",
};

function PatientsPage() {
  const { t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  const biz = shop?.business_id;
  return (
    <DeskShell title={`🧑‍⚕️ ${t({ en: "Patient purchase memory", te: "రోగి కొనుగోలు జ్ఞాపకం" })}`}>
      {shops.isLoading ? <Loading /> : !biz ? <Notice tone="warn" text={t({ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." })} /> : (
        <>
          <DeskShopPicker list={list} value={biz} onChange={setPicked} />
          <FeatureGate business={biz} feature="patient_memory"><Patients business={biz} isAdmin={isAdmin} /></FeatureGate>
        </>
      )}
    </DeskShell>
  );
}

function Patients({ business, isAdmin }: { business: string; isAdmin: boolean }) {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<PatientRow | null>(null);
  const found = useQuery({ queryKey: ["rxd-patients", business, q], queryFn: () => findPatients(business, q), enabled: !sel });
  if (sel) return <PatientHistory business={business} patient={sel} isAdmin={isAdmin} onBack={() => setSel(null)} />;
  return (
    <>
      <section className={`${desk.card} space-y-2`}>
        <input value={q} onChange={(e) => setQ(e.target.value)} className={desk.input} placeholder={t({ en: "Patient name or phone", te: "రోగి పేరు లేదా ఫోన్" })} aria-label={t({ en: "Patient name or phone", te: "రోగి పేరు లేదా ఫోన్" })} />
        <Link to="/patient-register" className={`text-sm font-bold text-[#2fbf71]`}>＋ {t({ en: "New patient (patient register, with consent)", te: "కొత్త రోగి (సమ్మతితో రోగి రిజిస్టర్)" })}</Link>
      </section>
      {found.isLoading ? <Loading /> : found.error ? <LoadFailed onRetry={() => found.refetch()} /> : (
        <ul className="space-y-2">
          {(found.data ?? []).map((p) => (
            <li key={p.id}>
              <button type="button" disabled={!p.consent_at} onClick={() => setSel(p)} className={`${desk.card} block w-full text-left disabled:opacity-60`}>
                <b>{p.name || t({ en: "(no name)", te: "(పేరు లేదు)" })}</b> {p.age ? `· ${p.age}` : ""} {p.phone ? <span className={desk.soft}>· {p.phone}</span> : null}
                {!p.consent_at ? <span className="block text-xs text-[#f0c75e]">{t({ en: "No consent recorded — add it in the patient register first.", te: "సమ్మతి నమోదు కాలేదు — ముందు రోగి రిజిస్టర్‌లో చేర్చండి." })}</span> : null}
              </button>
            </li>
          ))}
          {!(found.data ?? []).length ? <p className={`text-sm ${desk.soft}`}>{t({ en: "No patient found.", te: "రోగి కనబడలేదు." })}</p> : null}
        </ul>
      )}
    </>
  );
}

function monthsAgo(d: string, now: string) {
  const a = new Date(d + "T00:00:00Z"); const b = new Date(now + "T00:00:00Z");
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
}

function PatientHistory({ business, patient, isAdmin, onBack }: { business: string; patient: PatientRow; isAdmin: boolean; onBack: () => void }) {
  const { lang, t } = useLang();
  const qc = useQueryClient();
  const key = ["rxd-pp", business, patient.id];
  const hist = useQuery({ queryKey: key, queryFn: () => loadPatientPurchases(business, patient.id) });
  const stock = useQuery({ queryKey: ["rxd-stock", business], queryFn: () => loadStock(business), staleTime: 60_000 });
  const [product, setProduct] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState("strip");
  const [on, setOn] = useState(today());
  const add = useMutation({
    mutationFn: () => {
      const s = stock.data ? bestNamed(product, stock.data, 0.8)[0] : undefined;
      return addPatientPurchase(business, patient.id, product.trim(), Number(qty), unit, on, null, s?.id ?? null, "");
    },
    onSuccess: () => { setProduct(""); setQty("1"); void qc.invalidateQueries({ queryKey: key }); },
  });
  const del = useMutation({ mutationFn: (id: string) => deletePatientPurchase(id), onSuccess: () => qc.invalidateQueries({ queryKey: key }) });
  const now = today();
  const availability = (name: string) => {
    if (!stock.data) return null;
    const rows = bestNamed(name, stock.data, 0.8);
    if (!rows.length) return { text: t({ en: "not in stock records", te: "స్టాక్ రికార్డుల్లో లేదు" }), tone: "soft" as const };
    const n = rows.reduce((a, r) => a + Number(r.quantity || 0), 0);
    return n > 0 ? { text: `${t({ en: "in stock", te: "స్టాక్‌లో" })} ${n}`, tone: "good" as const } : { text: t({ en: "out of stock", te: "స్టాక్ లేదు" }), tone: "bad" as const };
  };
  const rows = hist.data ?? [];
  return (
    <>
      <button type="button" onClick={onBack} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>← {t({ en: "Patients", te: "రోగులు" })}</button>
      <section className={`${desk.card} space-y-1`}>
        <h2 className="text-xl font-extrabold">{patient.name || "—"}</h2>
        {rows.length ? <p className="text-sm">{t({ en: "Last purchase", te: "చివరి కొనుగోలు" })}: <b>{rows[0]!.sold_on}</b> ({rows[0]!.product_name}, {rows[0]!.qty} {rows[0]!.unit ?? ""})</p> : null}
        <p className={`text-xs ${desk.soft}`}>{NOTE[lang]}</p>
      </section>
      <form className={`${desk.card} space-y-2`} onSubmit={(e) => { e.preventDefault(); if (product.trim().length >= 2 && Number(qty) > 0) add.mutate(); }}>
        <p className="font-bold">＋ {t({ en: "Record a purchase", te: "కొనుగోలు నమోదు" })}</p>
        <input value={product} onChange={(e) => setProduct(e.target.value)} className={desk.input} placeholder={t({ en: "Product", te: "ఉత్పత్తి" })} aria-label={t({ en: "Product", te: "ఉత్పత్తి" })} />
        <div className="grid grid-cols-3 gap-2">
          <input value={qty} inputMode="decimal" onChange={(e) => setQty(e.target.value)} className={desk.input} aria-label={t({ en: "Quantity", te: "పరిమాణం" })} />
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className={desk.input} aria-label={t({ en: "Unit", te: "యూనిట్" })}>
            {["strip", "tablet", "capsule", "bottle", "tube", "pack", "vial", "unit"].map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
          <input type="date" value={on} max={now} onChange={(e) => setOn(e.target.value)} className={desk.input} aria-label={t({ en: "Date", te: "తేదీ" })} />
        </div>
        <button type="submit" disabled={add.isPending} className={`${desk.btn} ${desk.green} w-full`}>{add.isPending ? "…" : t(aiUi.save)}</button>
        {add.error ? <Notice tone="bad" text={errText(aiError(add.error), t)} /> : null}
      </form>
      {hist.isLoading ? <Loading /> : hist.error ? <Notice tone="warn" text={errText(aiError(hist.error), t)} /> : (
        <ul className="space-y-2">
          {rows.map((r) => {
            const av = availability(r.product_name);
            const m = monthsAgo(r.sold_on, now);
            return (
              <li key={r.id} className={`${desk.card} space-y-1`}>
                <div className="flex flex-wrap items-center gap-2"><b>{r.product_name}</b> <span>{r.qty} {r.unit ?? ""}</span>{av ? <Pill tone={av.tone}>{av.text}</Pill> : null}</div>
                <p className={`text-sm ${desk.soft}`}>{r.sold_on} · {m <= 0 ? t({ en: "this month", te: "ఈ నెల" }) : `${m} ${t({ en: "month(s) ago", te: "నెలల క్రితం" })}`}</p>
                {isAdmin ? <button type="button" onClick={() => { if (window.confirm(t({ en: "Delete this record?", te: "ఈ రికార్డు తొలగించాలా?" }))) del.mutate(r.id); }} className="text-xs text-[#f08a75]">{t({ en: "Delete", te: "తొలగించు" })}</button> : null}
              </li>
            );
          })}
          {!rows.length ? <p className={`text-sm ${desk.soft}`}>{t({ en: "No purchases recorded for this patient yet (or you may not have permission to see them).", te: "ఈ రోగికి ఇంకా కొనుగోళ్లు నమోదు కాలేదు (లేదా చూసే అనుమతి లేకపోవచ్చు)." })}</p> : null}
        </ul>
      )}
    </>
  );
}
