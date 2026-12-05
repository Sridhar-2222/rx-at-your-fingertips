// My standing instructions (Rx Desk AI, 5 Dec 2026): the owner says an instruction once ("don't order X without my
// approval", "tell me above ₹5000", "check expiry every Saturday", "remind staff about returns"); the app shows what it
// understood, the owner saves it, and it is used by Check before buying, the AI-noticed list and staff screens.
// Review, change and revoke any time; revoked instructions stay as history. Staff can read them, never change them.
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { aiUi, errText, FeatureGate, Pill, SayBox } from "@/components/rx-desk/ai-parts";
import { Loading } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { parseRule, RULE_KIND_TEXT, ruleProblem, WEEKDAYS, type OwnerRule, type RuleKind, type RuleParams } from "@/lib/rxd-ai";
import { aiError, loadRules, revokeRule, saveRule } from "@/lib/rxd-ai-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/rules")({
  head: () => ({ meta: [{ title: "My standing instructions — Rx Desk" }] }),
  component: RulesPage,
});

function RulesPage() {
  const { t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  const biz = shop?.business_id;
  return (
    <DeskShell title={`📌 ${t({ en: "My standing instructions", te: "నా శాశ్వత సూచనలు" })}`}>
      {shops.isLoading ? <Loading /> : !biz ? <Notice tone="warn" text={t({ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." })} /> : (
        <>
          <DeskShopPicker list={list} value={biz} onChange={setPicked} />
          <FeatureGate business={biz} feature="owner_rules"><Rules business={biz} isAdmin={isAdmin} /></FeatureGate>
        </>
      )}
    </DeskShell>
  );
}

type Draft = { id: string | null; kind: RuleKind; text: string; params: RuleParams };

function describe(r: { kind: RuleKind; params: RuleParams }, lang: "en" | "te"): string {
  const p = r.params;
  if (r.kind === "needs_approval") return `${RULE_KIND_TEXT.needs_approval[lang]}: ${p.product}`;
  if (r.kind === "purchase_limit") return `${RULE_KIND_TEXT.purchase_limit[lang]}: ₹${p.rupees}`;
  if (r.kind === "weekly_check") return `${RULE_KIND_TEXT.weekly_check[lang]}: ${p.what} · ${WEEKDAYS[p.weekday ?? 0]![lang]}`;
  if (r.kind === "remind_staff") return `${RULE_KIND_TEXT.remind_staff[lang]}: ${p.what}${p.weekday !== undefined ? ` · ${WEEKDAYS[p.weekday]![lang]}` : ""}`;
  return RULE_KIND_TEXT.note[lang];
}

function Rules({ business, isAdmin }: { business: string; isAdmin: boolean }) {
  const { lang, t } = useLang();
  const qc = useQueryClient();
  const rules = useQuery({ queryKey: ["rxd-rules", business], queryFn: () => loadRules(business) });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [showOld, setShowOld] = useState(false);
  const save = useMutation({ mutationFn: (d: Draft) => saveRule(business, d.id, d.kind, d.text, d.params), onSuccess: () => { setDraft(null); void qc.invalidateQueries({ queryKey: ["rxd-rules", business] }); } });
  const revoke = useMutation({ mutationFn: (id: string) => revokeRule(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["rxd-rules", business] }) });
  const all = rules.data ?? [];
  const active = all.filter((r) => r.active);
  const old = all.filter((r) => !r.active);
  const problem = draft ? ruleProblem(draft.kind, draft.params) : null;
  return (
    <>
      {isAdmin ? (
        <SayBox title={{ en: "Tell me an instruction", te: "ఒక సూచన చెప్పండి" }}
          hint={{ en: "“Don't order Augmentin without my approval” · “Tell me above ₹5000” · “Check expiry every Saturday”", te: "“నా అనుమతి లేకుండా Augmentin ఆర్డర్ వద్దు” · “₹5000 దాటితే చెప్పు” · “ప్రతి శనివారం ఎక్స్‌పైరీ తనిఖీ”" }}
          onSubmit={(s) => setDraft({ id: null, ...parseRule(s) })} />
      ) : <Notice text={t({ en: "The owner's instructions for this shop. Only the owner can change them.", te: "ఈ షాప్ కోసం యజమాని సూచనలు. యజమాని మాత్రమే మార్చగలరు." })} />}
      {draft && isAdmin ? (
        <section className={`${desk.card} space-y-3 ${desk.should}`}>
          <p className="font-bold">{t({ en: "I understood:", te: "నాకు అర్థమైంది:" })}</p>
          <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as RuleKind, params: e.target.value === "note" ? {} : draft.params })} className={desk.input} aria-label={t({ en: "Kind", te: "రకం" })}>
            {(Object.keys(RULE_KIND_TEXT) as RuleKind[]).map((k) => <option key={k} value={k}>{RULE_KIND_TEXT[k][lang]}</option>)}
          </select>
          {draft.kind === "needs_approval" ? <input value={draft.params.product ?? ""} onChange={(e) => setDraft({ ...draft, params: { product: e.target.value } })} className={desk.input} placeholder={t({ en: "Product", te: "ఉత్పత్తి" })} aria-label={t({ en: "Product", te: "ఉత్పత్తి" })} /> : null}
          {draft.kind === "purchase_limit" ? <input value={draft.params.rupees ?? ""} inputMode="numeric" onChange={(e) => setDraft({ ...draft, params: { rupees: Number(e.target.value) || 0 } })} className={desk.input} placeholder="₹" aria-label="₹" /> : null}
          {draft.kind === "weekly_check" || draft.kind === "remind_staff" ? (
            <div className="grid grid-cols-2 gap-2">
              <select value={draft.params.what ?? ""} onChange={(e) => setDraft({ ...draft, params: { ...draft.params, what: e.target.value } })} className={desk.input} aria-label={t({ en: "What", te: "ఏమిటి" })}>
                <option value="">—</option>
                {(draft.kind === "weekly_check" ? ["expiry", "stock", "returns", "dues"] : ["returns", "expiry", "shortage", "closing", "other"]).map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
              <select value={draft.params.weekday ?? ""} onChange={(e) => { const v = e.target.value; const { weekday: _w, ...rest } = draft.params; setDraft({ ...draft, params: v === "" ? rest : { ...rest, weekday: Number(v) } }); }} className={desk.input} aria-label={t({ en: "Day", te: "రోజు" })}>
                <option value="">{draft.kind === "remind_staff" ? t({ en: "Every day", te: "ప్రతి రోజు" }) : "—"}</option>
                {WEEKDAYS.map((d, i) => <option key={i} value={i}>{d[lang]}</option>)}
              </select>
            </div>
          ) : null}
          <input value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} className={desk.input} aria-label={t({ en: "Instruction in your words", te: "మీ మాటల్లో సూచన" })} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDraft(null)} className={`${desk.btn} ${desk.ghost}`}>✕</button>
            <button type="button" disabled={!!problem || draft.text.trim().length < 3 || save.isPending} onClick={() => save.mutate(draft)} className={`${desk.btn} ${desk.green}`}>{save.isPending ? "…" : t(aiUi.save)}</button>
          </div>
          {save.error ? <Notice tone="bad" text={errText(aiError(save.error), t)} /> : null}
        </section>
      ) : null}
      {rules.isLoading ? <Loading /> : rules.error ? <Notice tone="warn" text={errText(aiError(rules.error), t)} /> : (
        <ul className="space-y-2">
          {active.map((r) => <RuleRow key={r.id} r={r} isAdmin={isAdmin} onEdit={() => setDraft({ id: r.id, kind: r.kind, text: r.text, params: r.params })} onRevoke={() => { if (window.confirm(t({ en: "Stop this instruction?", te: "ఈ సూచనను ఆపాలా?" }))) revoke.mutate(r.id); }} />)}
          {!active.length ? <p className={`text-sm ${desk.soft}`}>{t({ en: "No instructions yet.", te: "ఇంకా సూచనలు లేవు." })}</p> : null}
        </ul>
      )}
      {old.length ? (
        <>
          <button type="button" onClick={() => setShowOld((v) => !v)} className={`text-sm font-bold ${desk.soft}`}>{showOld ? "▾" : "▸"} {t({ en: "Stopped instructions", te: "ఆపిన సూచనలు" })} ({old.length})</button>
          {showOld ? <ul className="space-y-2 opacity-70">{old.map((r) => <RuleRow key={r.id} r={r} isAdmin={false} />)}</ul> : null}
        </>
      ) : null}
    </>
  );
}

function RuleRow({ r, isAdmin, onEdit, onRevoke }: { r: OwnerRule; isAdmin: boolean; onEdit?: () => void; onRevoke?: () => void }) {
  const { lang, t } = useLang();
  return (
    <li className={`${desk.card} space-y-1`}>
      <p className="font-semibold">“{r.text}”</p>
      <p className={`text-sm ${desk.soft}`}>{describe(r, lang)}</p>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={desk.soft}>{r.created_at?.slice(0, 10)}</span>
        {!r.active ? <Pill tone="bad">{t({ en: "stopped", te: "ఆపారు" })} {r.revoked_at?.slice(0, 10)}</Pill> : null}
        {isAdmin && r.active ? <><button type="button" onClick={onEdit} className="font-bold text-[#2fbf71]">{t({ en: "Change", te: "మార్చు" })}</button><button type="button" onClick={onRevoke} className="font-bold text-[#f08a75]">{t({ en: "Stop", te: "ఆపు" })}</button></> : null}
      </div>
    </li>
  );
}
