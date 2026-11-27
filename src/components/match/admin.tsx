// Operator screen for a Match page: counts, waiting members first (approve / block), mark fee paid, page settings
// (names, labels, categories, approvals, fee, UPI), helpers. Only page staff or the platform owner reach this.
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { mx, type MxAdmin, type MxMember } from "@/lib/mx-data";
import { feePaid, indiaToday, mxError, pageShareText, pageUrl, sideLabel, validUpi, type MxPage } from "@/lib/mx";
import { shareText } from "@/lib/share-text";
import { bigBtn, card, Field, input, ListEditor, MxPhoto, Note, softBtn } from "./ui";

export function AdminPanel({ page, onPageChange }: { page: MxPage; onPageChange: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [data, setData] = useState<MxAdmin | null>(null);
  const [view, setView] = useState<"members" | "settings">("members");
  const [err, setErr] = useState("");
  async function load() { try { setData(await mx.admin(page.id)); setErr(""); } catch (e) { setErr(mxError((e as Error).message, te)); } }
  useEffect(() => { void load(); }, [page.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err && !data) return <Note bad>{err}</Note>;
  if (!data) return <p className="text-center">…</p>;
  const c = data.counts;
  const tiles: [string, number][] = [
    [t({ en: "Waiting", te: "వేచి ఉన్నవారు" }), c.waiting], [sideLabel(page, "a", te), c.a], [sideLabel(page, "b", te), c.b],
    [t({ en: "Open posts", te: "తెరిచిన పోస్టులు" }), c.open_posts], [t({ en: "Applications", te: "దరఖాస్తులు" }), c.applications], [t({ en: "Hired", te: "ఉద్యోగం పొందినవారు" }), c.hired],
  ];
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(([label, n]) => (
          <div key={label} className="rounded-xl border-2 p-2 text-center"><p className="text-2xl font-bold">{n}</p><p className="text-xs">{label}</p></div>
        ))}
      </div>
      <button type="button" className={bigBtn} onClick={() => shareText(pageShareText(page, pageUrl(window.location.origin, page.word), te))}>
        {t({ en: "📤 Forward the page link", te: "📤 పేజీ లింక్ పంపండి" })}
      </button>
      {page.categories.length === 0 && view === "members" && (
        <button type="button" onClick={() => setView("settings")} className="w-full rounded-2xl border-2 border-primary bg-primary/10 p-3 text-left text-base font-semibold">
          {t({ en: "👉 First step: add the roles for this page (pharmacist, nurse, admin…) in Settings", te: "👉 మొదట: సెట్టింగ్స్‌లో ఈ పేజీ పాత్రలు చేర్చండి (ఫార్మసిస్ట్, నర్స్, అడ్మిన్…)" })}
        </button>
      )}
      <div className="grid grid-cols-2 gap-2">
        {(["members", "settings"] as const).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} className={`min-h-12 rounded-xl border-2 ${view === v ? "border-primary bg-primary/10 font-bold" : ""}`}>
            {v === "members" ? t({ en: "👥 Members", te: "👥 సభ్యులు" }) : t({ en: "⚙️ Settings", te: "⚙️ సెట్టింగ్స్" })}
          </button>
        ))}
      </div>
      {err && <Note bad>{err}</Note>}
      {view === "members" ? <Members page={page} data={data} onChange={load} /> : <Settings page={page} staff={data.staff} onChange={() => { onPageChange(); void load(); }} />}
    </section>
  );
}

function Members({ page, data, onChange }: { page: MxPage; data: MxAdmin; onChange: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const today = indiaToday();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = data.members.filter((m) => words.every((w) => [m.name, m.about, m.category, m.area, m.phone].join(" ").toLowerCase().includes(w)));
  async function act(m: MxMember, status: string | null, paid: string | null) {
    setErr("");
    try { await mx.adminMember(m.id, status, paid); onChange(); } catch (e) { setErr(mxError((e as Error).message, te)); }
  }
  const plusMonth = () => { const d = new Date(`${today}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 10); };
  return (
    <div className="space-y-2">
      <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "🔎 Name, phone, area", te: "🔎 పేరు, ఫోన్, ప్రాంతం" })} />
      {err && <Note bad>{err}</Note>}
      {shown.length === 0 && <p className="text-muted-foreground">{t({ en: "No members yet. Forward the page link.", te: "ఇంకా సభ్యులు లేరు. పేజీ లింక్ పంపండి." })}</p>}
      {shown.map((m) => (
        <div key={m.id} className={`${card} ${m.status === "waiting" ? "border-primary" : ""} ${m.status === "blocked" ? "opacity-60" : ""}`}>
          <div className="flex items-center gap-3">
            <MxPhoto path={m.photo_path} name={m.name} size={44} />
            <p className="text-lg font-bold">{m.name} <span className="text-sm font-normal">· {sideLabel(page, m.side, te)}{m.code ? ` · ${m.code}` : ""}</span></p>
          </div>
          <p>{[m.category, m.area].filter(Boolean).join(" · ")}</p>
          {m.about && <p className="text-muted-foreground">{m.about}</p>}
          <p className="text-sm">
            {m.status === "waiting" ? t({ en: "⏳ Waiting", te: "⏳ వేచి ఉంది" }) : m.status === "blocked" ? t({ en: "⛔ Blocked", te: "⛔ ఆపారు" }) : t({ en: "✓ Approved", te: "✓ అనుమతించారు" })}
            {page.fee_side === m.side && (feePaid(m.paid_until, today) ? ` · ${t({ en: "Paid until", te: "చెల్లింపు వరకు" })} ${m.paid_until}` : ` · ${t({ en: "Fee not paid", te: "ఫీజు చెల్లించలేదు" })}`)}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={`tel:${m.phone.replace(/[^0-9+]/g, "")}`} className={`${softBtn} grid place-items-center`}>📞</a>
            {m.status !== "approved" && <button type="button" className={`${softBtn} border-primary bg-primary text-primary-foreground`} onClick={() => act(m, "approved", null)}>{t({ en: "Approve", te: "అనుమతించండి" })}</button>}
            {m.status !== "blocked" && <button type="button" className={softBtn} onClick={() => act(m, "blocked", null)}>{t({ en: "Block", te: "ఆపండి" })}</button>}
            {page.fee_side === m.side && <button type="button" className={softBtn} onClick={() => act(m, null, plusMonth())}>{t({ en: "Paid 1 month", te: "1 నెల చెల్లించారు" })}</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Settings({ page, staff, onChange }: { page: MxPage; staff: MxAdmin["staff"]; onChange: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [s, setS] = useState({
    name: page.name, name_te: page.name_te ?? "", a_label: page.a_label, a_label_te: page.a_label_te ?? "", b_label: page.b_label, b_label_te: page.b_label_te ?? "",
    categories: page.categories, area: page.area ?? "", approve_a: page.approve_a, approve_b: page.approve_b, show_phone: page.show_phone ?? true, show_cert: page.show_cert ?? true,
    fee_side: page.fee_side ?? "", fee_note: page.fee_note ?? "", upi_id: page.upi_id ?? "",
  });
  const [helper, setHelper] = useState("");
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const set = (k: keyof typeof s, v: string | boolean | string[]) => setS((o) => ({ ...o, [k]: v }));
  async function save() {
    if (s.upi_id.trim() && !validUpi(s.upi_id)) return setMsg({ text: t({ en: "UPI id looks wrong (name@bank).", te: "UPI ఐడీ సరిగా లేదు (name@bank)." }), bad: true });
    try {
      await mx.settings(page.id, s);
      setMsg({ text: t({ en: "Saved.", te: "సేవ్ అయింది." }), bad: false });
      onChange();
    } catch (e) { setMsg({ text: mxError((e as Error).message, te), bad: true }); }
  }
  async function addHelper() {
    try { await mx.addStaff(page.id, helper.trim(), "helper"); setHelper(""); setMsg({ text: t({ en: "Helper added.", te: "సహాయకులను చేర్చారు." }), bad: false }); onChange(); }
    catch (e) { setMsg({ text: mxError((e as Error).message, te), bad: true }); }
  }
  const tick = (k: "approve_a" | "approve_b" | "show_phone" | "show_cert", label: string) => (
    <label className="flex min-h-12 items-center gap-3 text-base"><input type="checkbox" className="h-6 w-6" checked={s[k]} onChange={(e) => set(k, e.target.checked)} />{label}</label>
  );
  return (
    <div className="space-y-3">
      <div className={card}>
        <Field label={t({ en: "Page name (English / Telugu)", te: "పేజీ పేరు (ఇంగ్లీష్ / తెలుగు)" })}>
          <div className="grid grid-cols-2 gap-2"><input className={input} value={s.name} maxLength={60} onChange={(e) => set("name", e.target.value)} /><input className={input} value={s.name_te} maxLength={60} onChange={(e) => set("name_te", e.target.value)} /></div>
        </Field>
        <Field label={t({ en: "Posting side (English / Telugu)", te: "పోస్ట్ చేసే వైపు (ఇంగ్లీష్ / తెలుగు)" })}>
          <div className="grid grid-cols-2 gap-2"><input className={input} value={s.a_label} maxLength={30} onChange={(e) => set("a_label", e.target.value)} /><input className={input} value={s.a_label_te} maxLength={30} onChange={(e) => set("a_label_te", e.target.value)} /></div>
        </Field>
        <Field label={t({ en: "Applying side (English / Telugu)", te: "దరఖాస్తు వైపు (ఇంగ్లీష్ / తెలుగు)" })}>
          <div className="grid grid-cols-2 gap-2"><input className={input} value={s.b_label} maxLength={30} onChange={(e) => set("b_label", e.target.value)} /><input className={input} value={s.b_label_te} maxLength={30} onChange={(e) => set("b_label_te", e.target.value)} /></div>
        </Field>
        <Field label={t({ en: "Roles / job types on this page", te: "ఈ పేజీలోని పాత్రలు / ఉద్యోగ రకాలు" })}><ListEditor items={s.categories} onChange={(v) => set("categories", v)} /></Field>
        <Field label={t({ en: "Area", te: "ప్రాంతం" })}><input className={input} value={s.area} maxLength={60} onChange={(e) => set("area", e.target.value)} /></Field>
        {tick("approve_a", t({ en: `Approve ${page.a_label} before they post`, te: `${sideLabel(page, "a", true)} పోస్ట్ చేసే ముందు అనుమతించాలి` }))}
        {tick("approve_b", t({ en: `Approve ${page.b_label} before they apply`, te: `${sideLabel(page, "b", true)} దరఖాస్తు ముందు అనుమతించాలి` }))}
        {tick("show_phone", t({ en: "Employers see the phone number as soon as someone applies (off: only when the person shares it)", te: "దరఖాస్తు చేయగానే యజమానులకు ఫోన్ కనిపిస్తుంది (ఆఫ్: వ్యక్తి పంచుకున్నప్పుడే)" }))}
        {tick("show_cert", t({ en: "Employers see the experience certificate as soon as someone applies (off: after shortlist)", te: "దరఖాస్తు చేయగానే యజమానులకు అనుభవ సర్టిఫికెట్ కనిపిస్తుంది (ఆఫ్: ఎంపిక తర్వాత)" }))}
      </div>
      <div className={card}>
        <p className="font-bold">{t({ en: "Fee (optional)", te: "ఫీజు (ఐచ్ఛికం)" })}</p>
        <div className="grid grid-cols-3 gap-2">
          {([["", { en: "Free", te: "ఉచితం" }], ["a", { en: page.a_label, te: sideLabel(page, "a", true) }], ["b", { en: page.b_label, te: sideLabel(page, "b", true) }]] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => set("fee_side", v)} className={`min-h-12 rounded-xl border-2 text-sm ${s.fee_side === v ? "border-primary bg-primary/10 font-bold" : ""}`}>{t(l)}</button>
          ))}
        </div>
        {s.fee_side && <>
          <Field label={t({ en: "Fee note, e.g. ₹100 a month", te: "ఫీజు వివరం, ఉదా: నెలకు ₹100" })}><input className={input} value={s.fee_note} maxLength={200} onChange={(e) => set("fee_note", e.target.value)} /></Field>
          <Field label={t({ en: "Your UPI id (members pay you directly)", te: "మీ UPI ఐడీ (సభ్యులు నేరుగా మీకు చెల్లిస్తారు)" })}><input className={input} value={s.upi_id} maxLength={100} onChange={(e) => set("upi_id", e.target.value)} /></Field>
          <p className="text-sm text-muted-foreground">{t({ en: "After a member pays, tap “Paid 1 month” on their card.", te: "సభ్యులు చెల్లించాక వారి కార్డ్‌పై “1 నెల చెల్లించారు” నొక్కండి." })}</p>
        </>}
      </div>
      <button type="button" className={bigBtn} onClick={save}>{t({ en: "Save settings", te: "సెట్టింగ్స్ సేవ్ చేయండి" })}</button>
      <div className={card}>
        <p className="font-bold">{t({ en: "People who run this page", te: "ఈ పేజీని నడిపేవారు" })}</p>
        {staff.map((x) => <p key={x.email} className="text-sm">{x.email} · {x.role === "operator" ? t({ en: "Operator", te: "నిర్వాహకులు" }) : t({ en: "Helper", te: "సహాయకులు" })}</p>)}
        <div className="flex gap-2">
          <input className={input} value={helper} type="email" placeholder={t({ en: "Helper's sign-in email", te: "సహాయకుల లాగిన్ ఈమెయిల్" })} onChange={(e) => setHelper(e.target.value)} />
          <button type="button" className={softBtn} disabled={!helper.includes("@")} onClick={addHelper}>{t({ en: "Add", te: "చేర్చండి" })}</button>
        </div>
      </div>
      {msg && <Note bad={msg.bad}>{msg.text}</Note>}
    </div>
  );
}
