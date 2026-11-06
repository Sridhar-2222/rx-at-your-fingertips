import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChemistShopPage, btn, field } from "@/components/chemist-shop-page";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { todayIst } from "@/lib/iso-date";
import { attendanceFor, attendanceLabel, attendanceShort, monthDays, type Mark } from "@/lib/shop-accounts";
import { isAdminRole, loadActivity, loadMarks, loadStaff, monthEnd, monthOf, type ChemistShop } from "@/lib/shop-accounts-data";

export const Route = createFileRoute("/_authenticated/attendance")({
  head: () => ({ meta: [
    { title: "Staff attendance — Rx Fingertip" },
    { name: "description", content: "Staff attendance from the bills each person entered, with owner marks for days without billing." },
    { property: "og:title", content: "Staff attendance — Rx Fingertip" },
    { property: "og:description", content: "Month grid of who was present, from bills entered and owner marks." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: AttendancePage,
});
const p = (en: string, te: string) => ({ en, te });
const ui = {
  title: p("Staff attendance", "సిబ్బంది హాజరు"), intro: p("Present = entered at least one sales slip or purchase bill that day. Owner/admin can mark days without billing.", "హాజరు = ఆ రోజు కనీసం ఒక అమ్మకం స్లిప్ లేదా కొనుగోలు బిల్లు నమోదు చేశారు. బిల్లింగ్ లేని రోజులను యజమాని/అడ్మిన్ గుర్తించవచ్చు."),
  month: p("Month", "నెల"), mark: p("Mark", "గుర్తించండి"), reason: p("Reason (for example cleaning, delivery)", "కారణం (ఉదా. శుభ్రపరచడం, డెలివరీ)"), save: p("Save mark", "సేవ్"),
  failed: p("Could not save. Try again.", "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."), bills: p("bills", "బిల్లులు"), first: p("first", "మొదటి"), last: p("last", "చివరి"), manual: p("marked by owner", "యజమాని గుర్తించారు"), tap: p("Tap a day to see details or mark it.", "వివరాలు చూడడానికి లేదా గుర్తించడానికి రోజును తాకండి."),
};
const time = (ts: string | null) => ts ? new Date(ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "";

function AttendancePage() { return <ChemistShopPage title={ui.title} intro={ui.intro}>{(shop, user) => <Grid shop={shop} user={user} />}</ChemistShopPage>; }

function Grid({ shop, user }: { shop: ChemistShop; user: string }) {
  const { t } = useLang(); const qc = useQueryClient(); const biz = shop.business_id; const admin = isAdminRole(shop.role); const today = todayIst();
  const [month, setMonth] = useState(monthOf(today)), [cell, setCell] = useState<{ staff: string; day: string } | null>(null);
  const [mark, setMark] = useState<Mark["mark"]>("present"), [reason, setReason] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(false);
  const from = `${month}-01`, to = monthEnd(month);
  const q = useQuery({ queryKey: ["attendance", biz, month], queryFn: async () => {
    const [staff, acts, marks] = await Promise.all([loadStaff(biz), loadActivity(biz, from, to), loadMarks(biz, from, to)]);
    return { staff: admin ? staff : staff.filter((s) => s.user_id === user), acts, marks: marks as unknown as Mark[] };
  } });
  if (q.isPending) return <Loading />; if (q.error) return <LoadFailed onRetry={() => q.refetch()} />;
  const days = monthDays(month, today); const { staff, acts, marks } = q.data;
  const sel = cell ? attendanceFor(cell.staff, cell.day, acts, marks) : null;
  return <div className="space-y-4">
    <label className="block space-y-1"><span className="font-semibold">{t(ui.month)}</span><input type="month" value={month} max={monthOf(today)} onChange={(e) => e.target.value && setMonth(e.target.value)} className={field} /></label>
    <p className="text-sm">{t(ui.tap)} P = {t(attendanceLabel.present)}, A = {t(attendanceLabel.absent)}, L = {t(attendanceLabel.leave)}, – = {t(attendanceLabel.none)}</p>
    <div className="overflow-x-auto"><table className="border-collapse text-sm"><thead><tr><th className="sticky left-0 bg-background p-1 text-left">&nbsp;</th>{days.map((d) => <th key={d} className="p-1">{d.slice(8)}</th>)}</tr></thead>
      <tbody>{staff.map((s) => <tr key={s.user_id}><th className="sticky left-0 max-w-32 truncate bg-background p-1 text-left">{s.name}</th>{days.map((d) => { const a = attendanceFor(s.user_id, d, acts, marks); return <td key={d} className="p-0.5">
        <button type="button" onClick={() => { setCell({ staff: s.user_id, day: d }); setReason(""); setErr(false); }} className={`h-9 w-9 rounded font-bold ${a.status === "present" ? "bg-primary text-primary-foreground" : a.status === "none" ? "bg-muted" : "bg-accent text-accent-foreground"} ${a.source === "manual" ? "ring-2 ring-foreground" : ""}`} aria-label={`${s.name} ${d} ${t(attendanceLabel[a.status])}`}>{attendanceShort[a.status]}</button>
      </td>; })}</tr>)}</tbody></table></div>
    {cell && sel && <section className="space-y-2 rounded-xl border-2 p-4">
      <h2 className="font-bold">{staff.find((s) => s.user_id === cell.staff)?.name} · {cell.day}</h2>
      <p>{t(attendanceLabel[sel.status])}{sel.source === "manual" && ` (${t(ui.manual)}: ${sel.reason})`}</p>
      {sel.bills > 0 && <p>{sel.bills} {t(ui.bills)} · {t(ui.first)} {time(sel.first_at)} · {t(ui.last)} {time(sel.last_at)}</p>}
      {admin && <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (busy || reason.trim().length < 2) { setErr(true); return; } setBusy(true); setErr(false);
        void supabase.rpc("mark_staff_attendance", { p_business: biz, p_staff: cell.staff, p_day: cell.day, p_mark: mark, p_reason: reason.trim() }).then(({ error }) => { setBusy(false); if (error) setErr(true); else void qc.invalidateQueries({ queryKey: ["attendance", biz] }); }); }}>
        <select value={mark} onChange={(e) => setMark(e.target.value as Mark["mark"])} className={field} aria-label={t(ui.mark)}>{(["present", "absent", "leave"] as const).map((m) => <option key={m} value={m}>{t(attendanceLabel[m])}</option>)}</select>
        <input required minLength={2} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t(ui.reason)} className={field} />
        <button disabled={busy} className={btn}>{t(ui.save)}</button>
        {err && <p role="alert" className="text-destructive">{t(ui.failed)}</p>}
      </form>}
    </section>}
  </div>;
}
