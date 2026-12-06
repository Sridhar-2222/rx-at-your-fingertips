// Benefits Tracker. Estimated and realised are kept apart and never added together. "Realised" linked to a task needs that
// task verified (database rule). Time saved from verified tasks is shown as an ESTIMATE only. Nothing is invented: every
// rupee shown was typed by the owner/admin with a note saying where it came from.
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { errText } from "@/components/rx-desk/task-cards";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import {
  BENEFIT_KINDS, deskUi, hoursText, paiseFrom, rupeesFromPaise, type BenefitKind, type T,
} from "@/lib/rx-desk";
import { deleteBenefit, isSetupMissing, loadBenefits, recordBenefit } from "@/lib/rx-desk-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/benefits")({
  validateSearch: (s: Record<string, unknown>): { task?: string | undefined } => ({ task: typeof s["task"] === "string" && /^[0-9a-f-]{36}$/i.test(s["task"]) ? s["task"] : undefined }),
  head: () => ({ meta: [{ title: "Benefits — Rx Desk" }] }),
  component: BenefitsPage,
});

function BenefitsPage() {
  const { lang, t } = useLang();
  const { task } = Route.useSearch();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  const biz = shop?.business_id;
  const qc = useQueryClient();
  const rows = useQuery({ queryKey: ["rxd-benefits", biz], queryFn: () => loadBenefits(biz!), enabled: !!biz && isAdmin });
  const [kind, setKind] = useState<BenefitKind>("saving");
  const [basis, setBasis] = useState<"estimated" | "realised">("realised");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ tone: "info" | "bad"; text: T } | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["rxd-benefits", biz] }); void qc.invalidateQueries({ queryKey: ["rxd-brief", biz] }); };
  const isTime = kind === "time_saved";
  const save = useMutation({
    mutationFn: () => {
      const paise = isTime ? null : paiseFrom(amount);
      const minutes = isTime ? Number.parseInt(amount, 10) : null;
      if ((!isTime && !paise) || (isTime && !(minutes! > 0))) throw new Error("bad_evidence");
      return recordBenefit(biz!, kind, basis, paise, minutes, task ?? null, note.trim());
    },
    onSuccess: () => { setAmount(""); setNote(""); setMsg({ tone: "info", text: { en: "Saved.", te: "సేవ్ అయింది." } }); refresh(); },
    onError: (e) => setMsg({ tone: "bad", text: errText(e) }),
  });
  const del = useMutation({ mutationFn: (id: string) => deleteBenefit(id), onSuccess: refresh, onError: (e) => setMsg({ tone: "bad", text: errText(e) }) });

  const off = isSetupMissing(rows.error);
  return (
    <DeskShell title={`₹ ${t(deskUi.benefits)}`}>
      {shops.isLoading ? <Loading /> : !shop ? <Notice tone="warn" text={t(deskUi.noShop)} /> : !isAdmin ? <Notice tone="warn" text={t(deskUi.staffOnlyAssigned)} /> : (
        <>
          <DeskShopPicker list={list} value={shop.business_id} onChange={setPicked} />
          {rows.isLoading ? <Loading /> : off ? <Notice tone="warn" text={t(deskUi.notOn)} /> : rows.error ? <LoadFailed onRetry={() => rows.refetch()} /> : null}

          {!off ? (
            <form className={`${desk.card} space-y-3`} onSubmit={(e) => { e.preventDefault(); setMsg(null); save.mutate(); }}>
              <p className="font-extrabold">{lang === "te" ? "లాభం నమోదు చేయండి" : "Record a benefit"}{task ? (lang === "te" ? " (ఈ పనికి)" : " (for this task)") : ""}</p>
              <select value={kind} onChange={(e) => setKind(e.target.value as BenefitKind)} className={desk.input}>
                {BENEFIT_KINDS.map((k) => <option key={k.id} value={k.id}>{k.title[lang]}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                {(["realised", "estimated"] as const).map((b) => (
                  <button key={b} type="button" onClick={() => setBasis(b)} className={`${desk.btn} ${basis === b ? desk.green : desk.ghost} text-sm`}>{t(b === "realised" ? deskUi.realised : deskUi.estimated)}</button>
                ))}
              </div>
              <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={isTime ? (lang === "te" ? "నిమిషాలు" : "Minutes") : "₹"} className={desk.input} required />
              <input value={note} onChange={(e) => setNote(e.target.value)} minLength={3} maxLength={300} required placeholder={lang === "te" ? "ఎక్కడ నుండి?" : "Where from?"} className={desk.input} />
              <button type="submit" disabled={save.isPending} className={`${desk.btn} ${desk.green} w-full`}>✓ {lang === "te" ? "సేవ్" : "Save"}</button>
            </form>
          ) : null}
          {msg ? <Notice tone={msg.tone} text={t(msg.text)} /> : null}

          {rows.data?.length ? (
            <section className="space-y-2">
              <h2 className="font-extrabold">{lang === "te" ? "నమోదులు" : "Entries"}</h2>
              {rows.data.slice(0, 50).map((r) => (
                <div key={r.id} className={`${desk.card} flex items-start justify-between gap-2 text-sm`}>
                  <span>
                    <b>{r.kind === "time_saved" ? hoursText(r.minutes ?? 0, lang) : rupeesFromPaise(r.amount_paise ?? 0)}</b> · {t(r.basis === "realised" ? deskUi.realised : deskUi.estimated)}
                    <span className={`block ${desk.soft}`}>{BENEFIT_KINDS.find((k) => k.id === r.kind)?.title[lang]} — {r.note}</span>
                  </span>
                  <button type="button" onClick={() => { if (confirm(lang === "te" ? "తొలగించాలా?" : "Delete?")) del.mutate(r.id); }} className={`text-xs underline ${desk.soft}`}>{lang === "te" ? "తొలగించు" : "Delete"}</button>
                </div>
              ))}
            </section>
          ) : null}
        </>
      )}
    </DeskShell>
  );
}
