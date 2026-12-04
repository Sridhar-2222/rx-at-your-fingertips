// Staff of the shop: add a person (existing add_business_member, as "staff") and mark who is a qualified pharmacist.
// Only a marked pharmacist can be given regulated duties (Schedule H/H1 register). The owner marks; nothing is assumed.
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { errText } from "@/components/rx-desk/task-cards";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { deskUi, type T } from "@/lib/rx-desk";
import { addStaffByEmail, isSetupMissing, loadStaff, setPharmacist } from "@/lib/rx-desk-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/staff-list")({
  head: () => ({ meta: [{ title: "Staff — Rx Desk" }] }),
  component: StaffPage,
});

function StaffPage() {
  const { lang, t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  const biz = shop?.business_id;
  const qc = useQueryClient();
  const staff = useQuery({ queryKey: ["rxd-staff", biz], queryFn: () => loadStaff(biz!), enabled: !!biz && isAdmin });
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ tone: "info" | "bad"; text: T } | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["rxd-staff", biz] });
  const mark = useMutation({ mutationFn: (x: { user: string; on: boolean }) => setPharmacist(biz!, x.user, x.on), onSuccess: refresh, onError: (e) => setMsg({ tone: "bad", text: errText(e) }) });
  const add = useMutation({
    mutationFn: () => addStaffByEmail(biz!, email),
    onSuccess: () => { setEmail(""); setMsg({ tone: "info", text: { en: "Added as staff.", te: "సిబ్బందిగా జోడించారు." } }); refresh(); },
    onError: () => setMsg({ tone: "bad", text: { en: "Could not add. The person must sign in to Rx Fingertip once with this email first.", te: "జోడించలేకపోయాం. ఆ వ్యక్తి ముందు ఈ ఈమెయిల్‌తో ఒక్కసారి సైన్ ఇన్ కావాలి." } }),
  });
  return (
    <DeskShell title={lang === "te" ? "సిబ్బంది" : "Staff"}>
      {shops.isLoading ? <Loading /> : !shop ? <Notice tone="warn" text={t(deskUi.noShop)} /> : !isAdmin ? <Notice tone="warn" text={t(deskUi.staffOnlyAssigned)} /> : (
        <>
          <DeskShopPicker list={list} value={shop.business_id} onChange={setPicked} />
          {staff.isLoading ? <Loading /> : staff.error ? (isSetupMissing(staff.error) ? <Notice tone="warn" text={t(deskUi.notOn)} /> : <LoadFailed onRetry={() => staff.refetch()} />) : (
            <ul className="space-y-2">
              {(staff.data ?? []).map((s) => (
                <li key={s.user_id} className={`${desk.card} flex items-center justify-between gap-3`}>
                  <span><span className="block font-bold">{s.name}</span><span className={`text-xs ${desk.soft}`}>{s.role}</span></span>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5 accent-[#2fbf71]" checked={s.pharmacist} disabled={mark.isPending} onChange={(e) => mark.mutate({ user: s.user_id, on: e.target.checked })} />
                    {t(deskUi.pharmacist)}
                  </label>
                </li>
              ))}
            </ul>
          )}
          <p className={`text-xs ${desk.soft}`}>{lang === "te" ? "ఫార్మసిస్ట్ అని గుర్తించే ముందు వారి రిజిస్ట్రేషన్ సర్టిఫికెట్ చూడండి." : "Check their pharmacist registration certificate before marking."}</p>
          <form className={`${desk.card} space-y-2`} onSubmit={(e) => { e.preventDefault(); setMsg(null); add.mutate(); }}>
            <p className="font-extrabold">{lang === "te" ? "ఒక ఉద్యోగిని జోడించండి" : "Add an employee"}</p>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={desk.input} />
            <button type="submit" disabled={add.isPending} className={`${desk.btn} ${desk.green} w-full`}>＋ {lang === "te" ? "జోడించండి" : "Add"}</button>
          </form>
          {msg ? <Notice tone={msg.tone} text={t(msg.text)} /> : null}
        </>
      )}
    </DeskShell>
  );
}
