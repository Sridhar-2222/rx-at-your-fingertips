import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ChemistShopPage, btn, btn2, field } from "@/components/chemist-shop-page";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { todayIst } from "@/lib/iso-date";
import { fetchAllExact } from "@/lib/paginate";
import { discountMessage, normalizePhone, parseCustomerList, validOffer, videoMessage, waLink, type Offer } from "@/lib/shop-accounts";
import type { ChemistShop } from "@/lib/shop-accounts-data";

export const Route = createFileRoute("/_authenticated/bulk-reminder")({
  head: () => ({ meta: [
    { title: "Bulk reminder — Rx Fingertip" },
    { name: "description", content: "Send a discount offer or a health video to your shop's customers on WhatsApp, one by one." },
    { property: "og:title", content: "Bulk reminder — Rx Fingertip" },
    { property: "og:description", content: "Calm WhatsApp reminders to customers, sent by you one at a time." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: BulkPage,
});
const p = (en: string, te: string) => ({ en, te });
const ui = {
  title: p("Bulk reminder", "బల్క్ రిమైండర్"), intro: p("Pick customers, write one message, then send it on WhatsApp one customer at a time. Nothing is sent automatically.", "కస్టమర్లను ఎంచుకోండి, ఒక సందేశం రాయండి, ఆపై ఒక్కొక్కరికి వాట్సాప్‌లో పంపండి. ఏదీ ఆటోమేటిక్‌గా పంపబడదు."),
  customers: p("Customers", "కస్టమర్లు"), name: p("Name", "పేరు"), phone: p("Phone", "ఫోన్"), addOne: p("Add customer", "కస్టమర్‌ను చేర్చండి"),
  paste: p("Paste a list (one per line: name, phone)", "జాబితా పేస్ట్ చేయండి (ప్రతి లైన్: పేరు, ఫోన్)"), addList: p("Add list", "జాబితా చేర్చండి"),
  bad: p("Skipped — invalid number or format:", "వదిలేశాం — తప్పు నంబర్ లేదా ఫార్మాట్:"), dup: p("Already in the list:", "ఇప్పటికే జాబితాలో ఉంది:"),
  all: p("Select all", "అన్నీ ఎంచుకోండి"), none: p("No customers yet.", "ఇంకా కస్టమర్లు లేరు."),
  type: p("Message", "సందేశం"), discount: p("Discount offer", "డిస్కౌంట్ ఆఫర్"), video: p("Video to watch", "చూడవలసిన వీడియో"),
  offerText: p("Offer text", "ఆఫర్ టెక్స్ట్"), percent: p("% off", "% తగ్గింపు"), rupees: p("₹ off", "₹ తగ్గింపు"), value: p("Amount", "మొత్తం"), until: p("Valid until", "వరకు చెల్లుతుంది"),
  pick: p("Pick a video", "వీడియో ఎంచుకోండి"), noVideos: p("No published videos yet.", "ఇంకా ప్రచురించిన వీడియోలు లేవు."),
  preview: p("Preview", "ముందుగా చూడండి"), start: p("Start sending", "పంపడం ప్రారంభించండి"), open: p("Open WhatsApp for", "వాట్సాప్ తెరవండి:"), next: p("Next customer", "తర్వాతి కస్టమర్"),
  of: p("of", "లో"), done: p("All done.", "అన్నీ పూర్తయ్యాయి."), stop: p("Stop", "ఆపండి"), failed: p("Could not save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
  invalidMsg: p("Fill the message correctly (offer 1–100% or ₹, date today or later).", "సందేశాన్ని సరిగ్గా నింపండి (ఆఫర్ 1–100% లేదా ₹, ఈ రోజు లేదా తర్వాత తేదీ)."),
  log: p("Recent sends", "ఇటీవల పంపినవి"), watchNote: p("The link opens the Videos page in Rx Fingertip.", "లింక్ Rx Fingertip వీడియోల పేజీని తెరుస్తుంది."),
};

function BulkPage() { return <ChemistShopPage title={ui.title} intro={ui.intro}>{(shop, user) => <Bulk shop={shop} user={user} />}</ChemistShopPage>; }

function Bulk({ shop, user }: { shop: ChemistShop; user: string }) {
  const { t, lang } = useLang(); const qc = useQueryClient(); const biz = shop.business_id; const L = lang === "te" ? "te" : "en";
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [paste, setPaste] = useState(""), [bad, setBad] = useState<string[]>([]), [dups, setDups] = useState<string[]>([]);
  const [sel, setSel] = useState<Set<string>>(new Set()), [kind, setKind] = useState<"discount" | "video">("discount");
  const [offer, setOffer] = useState<Offer>({ text: "", kind: "percent", value: 10, validUntil: todayIst() }), [video, setVideo] = useState("");
  const [queue, setQueue] = useState<{ id: string; name: string; phone: string }[] | null>(null), [idx, setIdx] = useState(0), [sentNow, setSentNow] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["shop-customers", biz], queryFn: async () => {
    const [customers, videos, sends] = await Promise.all([
      fetchAllExact("shop-customers", (a, b) => supabase.from("shop_customers").select("id,name,phone,voided_at", { count: "exact" }).eq("business_id", biz).is("voided_at", null).order("id").range(a, b)),
      supabase.from("edu_videos").select("id,title_en,title_te").eq("published", true).order("created_at", { ascending: false }).limit(100).then(({ data, error }) => { if (error) throw error; return data ?? []; }),
      supabase.from("customer_reminder_sends").select("id,customer_id,kind,sent_at,sent_by").eq("business_id", biz).order("sent_at", { ascending: false }).limit(20).then(({ data, error }) => { if (error) throw error; return data ?? []; }),
    ]);
    return { customers: customers.sort((a, b) => a.name.localeCompare(b.name)), videos, sends };
  } });
  const customers = q.data?.customers ?? [];
  const pickedVideo = q.data?.videos.find((v) => v.id === video);
  const message = (n: string) => kind === "discount" ? discountMessage(offer, shop.name, n, L)
    : pickedVideo ? videoMessage(L === "te" ? pickedVideo.title_te : pickedVideo.title_en, `${typeof window !== "undefined" ? window.location.origin : ""}/learn`, shop.name, n, L) : "";
  const msgOk = kind === "discount" ? validOffer(offer, todayIst()) : !!pickedVideo;
  const known = useMemo(() => new Set(customers.map((c) => c.phone)), [customers]);

  async function addRows(rows: { name: string; phone: string }[]) {
    const fresh = rows.filter((r) => !known.has(r.phone)); setDups(rows.filter((r) => known.has(r.phone)).map((r) => r.name));
    if (!fresh.length) return;
    setBusy(true); setErr(null);
    const { error } = await supabase.from("shop_customers").insert(fresh.map((r) => ({ business_id: biz, name: r.name, phone: r.phone, created_by: user })));
    setBusy(false); if (error) setErr("failed"); else await qc.invalidateQueries({ queryKey: ["shop-customers", biz] });
  }
  async function logSend(c: { id: string; name: string }) {
    const { error } = await supabase.from("customer_reminder_sends").insert({ business_id: biz, customer_id: c.id, kind, message: message(c.name), sent_by: user });
    if (error) setErr("failed"); else setSentNow(true);
  }
  if (q.isPending) return <Loading />; if (q.error) return <LoadFailed onRetry={() => q.refetch()} />;

  if (queue) {
    const c = queue[idx];
    return <section className="space-y-3 rounded-xl border-2 p-4">
      {c ? <>
        <p className="text-lg font-bold">{idx + 1} {t(ui.of)} {queue.length}</p>
        <p className="whitespace-pre-wrap rounded bg-secondary p-3">{message(c.name)}</p>
        <a href={waLink(c.phone, message(c.name))} target="_blank" rel="noopener noreferrer" onClick={() => void logSend(c)} className={`${btn} inline-flex items-center`}>{t(ui.open)} {c.name}</a>
        <div className="flex gap-2"><button type="button" className={btn2} onClick={() => { setIdx(idx + 1); setSentNow(false); }}>{t(ui.next)}{sentNow ? " ✓" : ""}</button><button type="button" className={btn2} onClick={() => setQueue(null)}>{t(ui.stop)}</button></div>
      </> : <><p className="font-bold text-primary">{t(ui.done)}</p><button type="button" className={btn2} onClick={() => { setQueue(null); void qc.invalidateQueries({ queryKey: ["shop-customers", biz] }); }}>OK</button></>}
      {err && <p role="alert" className="text-destructive">{t(ui.failed)}</p>}
    </section>;
  }

  return <div className="space-y-5">
    <section className="space-y-3 rounded-xl border-2 p-4"><h2 className="text-xl font-bold">{t(ui.customers)}</h2>
      <form className="grid gap-2 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); const ph = normalizePhone(phone); if (!ph || !name.trim()) { setBad([`${name} ${phone}`]); return; } setBad([]); void addRows([{ name: name.trim(), phone: ph }]).then(() => { setName(""); setPhone(""); }); }}>
        <input required maxLength={80} placeholder={t(ui.name)} value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <input required inputMode="tel" placeholder={t(ui.phone)} value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
        <button disabled={busy} className={btn}>{t(ui.addOne)}</button>
      </form>
      <details><summary className="min-h-11 cursor-pointer font-semibold">{t(ui.paste)}</summary>
        <textarea rows={5} value={paste} onChange={(e) => setPaste(e.target.value)} className={`${field} py-2`} placeholder={"Ravi, 9876543210"} />
        <button type="button" disabled={busy} className={btn2} onClick={() => { const r = parseCustomerList(paste); setBad(r.bad); void addRows(r.ok).then(() => setPaste("")); }}>{t(ui.addList)}</button>
      </details>
      {bad.length > 0 && <div className="rounded bg-accent/20 p-2 text-sm"><b>{t(ui.bad)}</b><ul>{bad.map((b, i) => <li key={i}>{b}</li>)}</ul></div>}
      {dups.length > 0 && <p className="text-sm">{t(ui.dup)} {dups.join(", ")}</p>}
      {customers.length === 0 ? <p>{t(ui.none)}</p> : <>
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="h-6 w-6" checked={sel.size === customers.length} onChange={(e) => setSel(e.target.checked ? new Set(customers.map((c) => c.id)) : new Set())} />{t(ui.all)} ({sel.size}/{customers.length})</label>
        <ul className="max-h-72 space-y-1 overflow-y-auto">{customers.map((c) => <li key={c.id}><label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-6 w-6" checked={sel.has(c.id)} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(c.id); else n.delete(c.id); setSel(n); }} />{c.name} · +{c.phone}</label></li>)}</ul>
      </>}
    </section>

    <section className="space-y-3 rounded-xl border-2 p-4"><h2 className="text-xl font-bold">{t(ui.type)}</h2>
      <div className="flex gap-2">{(["discount", "video"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={kind === k ? btn : btn2}>{t(ui[k])}</button>)}</div>
      {kind === "discount" ? <div className="grid gap-2 sm:grid-cols-2">
        <input maxLength={200} placeholder={t(ui.offerText)} value={offer.text} onChange={(e) => setOffer({ ...offer, text: e.target.value })} className={`${field} sm:col-span-2`} />
        <select value={offer.kind} onChange={(e) => setOffer({ ...offer, kind: e.target.value as Offer["kind"] })} className={field}><option value="percent">{t(ui.percent)}</option><option value="rupees">{t(ui.rupees)}</option></select>
        <input inputMode="decimal" aria-label={t(ui.value)} value={String(offer.value)} onChange={(e) => setOffer({ ...offer, value: Number(e.target.value) })} className={field} />
        <label className="space-y-1 sm:col-span-2"><span>{t(ui.until)}</span><input type="date" min={todayIst()} value={offer.validUntil} onChange={(e) => setOffer({ ...offer, validUntil: e.target.value })} className={field} /></label>
      </div> : q.data.videos.length === 0 ? <p>{t(ui.noVideos)}</p> : <>
        <select value={video} onChange={(e) => setVideo(e.target.value)} className={field} aria-label={t(ui.pick)}><option value="">{t(ui.pick)}</option>{q.data.videos.map((v) => <option key={v.id} value={v.id}>{L === "te" ? v.title_te : v.title_en}</option>)}</select>
        <p className="text-sm">{t(ui.watchNote)}</p></>}
      <h3 className="font-bold">{t(ui.preview)}</h3>
      {msgOk ? <p className="whitespace-pre-wrap rounded bg-secondary p-3">{message(customers.find((c) => sel.has(c.id))?.name ?? t(ui.name))}</p> : <p className="text-sm">{t(ui.invalidMsg)}</p>}
      <button type="button" disabled={!msgOk || sel.size === 0} className={btn} onClick={() => { setQueue(customers.filter((c) => sel.has(c.id))); setIdx(0); setSentNow(false); setErr(null); }}>{t(ui.start)} ({sel.size})</button>
    </section>

    {q.data.sends.length > 0 && <section className="space-y-1"><h2 className="font-bold">{t(ui.log)}</h2><ul className="text-sm">{q.data.sends.map((s) => <li key={s.id}>{new Date(s.sent_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · {customers.find((c) => c.id === s.customer_id)?.name ?? "—"} · {t(ui[s.kind as "discount" | "video"] ?? ui.discount)}</li>)}</ul></section>}
    {err && <p role="alert" className="text-destructive">{t(ui.failed)}</p>}
  </div>;
}
