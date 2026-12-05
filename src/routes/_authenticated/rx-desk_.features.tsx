// Platform owner console for "నాకు కావాలి" (Rx Desk AI, 5 Dec 2026): every shop's requests and the per-shop feature flags.
// Pipeline: received → understood → (existing_found | plan) → building → testing → security check → approval → active,
// with declined / rolled_back. "Copy brief for a coding agent" gives a ready task text (build behind a flag, tests, RLS,
// no direct production run). Flags only switch REVIEWED, MERGED code on or off per shop / group / everyone, with a version
// and one-step rollback. Database checks is_platform_owner() on every call; this screen just hides itself for others.
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, desk, Notice } from "@/components/rx-desk/desk-shell";
import { errText, Pill, StepTrack } from "@/components/rx-desk/ai-parts";
import { Loading } from "@/components/net-status";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import { REQUEST_STEPS, STEP_TEXT } from "@/lib/rxd-ai";
import { aiError, featureStep, grantFlag, loadFlags, loadRequests, rollbackFlag, setFlag, type FeatureRequest } from "@/lib/rxd-ai-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/features")({
  head: () => ({ meta: [{ title: "Feature requests & flags — Rx Desk" }, { name: "robots", content: "noindex" }] }),
  component: FeaturesPage,
});

function FeaturesPage() {
  const { t } = useLang();
  const { isOwner, checking } = usePlatformOwner();
  const [tab, setTab] = useState<"requests" | "flags">("requests");
  return (
    <DeskShell title="🛠️ Requests & feature flags">
      {checking ? <Loading /> : !isOwner ? <Notice tone="warn" text={t({ en: "Only the platform owner can open this.", te: "ఇది ప్లాట్‌ఫారమ్ యజమాని మాత్రమే తెరవగలరు." })} /> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setTab("requests")} className={`${desk.btn} ${tab === "requests" ? desk.green : desk.ghost}`}>Requests</button>
            <button type="button" onClick={() => setTab("flags")} className={`${desk.btn} ${tab === "flags" ? desk.green : desk.ghost}`}>Flags</button>
          </div>
          {tab === "requests" ? <Requests /> : <Flags />}
        </>
      )}
    </DeskShell>
  );
}

function brief(r: FeatureRequest): string {
  return [
    `Rx Desk feature request ${r.id} (shop ${r.business_id}), received ${r.created_at.slice(0, 10)}.`,
    `Chemist's words (${r.lang}): "${r.text}"`,
    r.problem ? `Business problem: ${r.problem}` : "",
    r.existing_matches.length ? `Existing screens suggested to the chemist: ${r.existing_matches.join(", ")}` : "",
    r.spec ? `Spec:\n${r.spec}` : "",
    "",
    "Build rules: read AGENTS.md, docs/HANDOVER.md and supabase/AGENTS.md first. Reuse existing screens/configurable parts first.",
    `Put new behaviour behind a feature flag key (rxd_features) and switch it on only for this shop (rxd_grant_feature business ${r.business_id}).`,
    "Additive migrations only, RLS on every new table, writes through checked SECURITY DEFINER functions, SQL tests for shop isolation.",
    "bun tests for pure logic, tsc, vite build, scripts/ci-local.sh. Open a PR; nothing runs in production until it is reviewed, merged and the owner approves.",
    "No medicine orders/bills/lists over WhatsApp (rule 00). No paid services without the owner's OK.",
  ].filter(Boolean).join("\n");
}

function Requests() {
  const { t } = useLang();
  const qc = useQueryClient();
  const reqs = useQuery({ queryKey: ["rxd-requests-all"], queryFn: () => loadRequests(null) });
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState({ status: "understood", note: "", problem: "", spec: "", key: "" });
  const [copied, setCopied] = useState("");
  const step = useMutation({ mutationFn: (id: string) => featureStep(id, form.status, form.note, form.problem, form.spec, form.key), onSuccess: () => { setOpen(null); void qc.invalidateQueries({ queryKey: ["rxd-requests-all"] }); } });
  const grant = useMutation({ mutationFn: ({ key, biz }: { key: string; biz: string }) => grantFlag(key, biz, true) });
  if (reqs.isLoading) return <Loading />;
  if (reqs.error) return <Notice tone="warn" text={errText(aiError(reqs.error), t)} />;
  return (
    <ul className="space-y-3">
      {(reqs.data ?? []).map((r) => (
        <li key={r.id} className={`${desk.card} space-y-2`}>
          <p className="font-semibold">“{r.text}”</p>
          <StepTrack status={r.status} />
          <p className={`text-xs ${desk.soft}`}>{r.business_id.slice(0, 8)} · {r.created_at.slice(0, 16).replace("T", " ")} · {r.lang}{r.feature_key ? ` · flag ${r.feature_key}` : ""}{r.rating ? ` · ${"⭐".repeat(r.rating)}` : ""}</p>
          {r.feedback ? <p className="text-sm">💬 {r.feedback}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setOpen(open === r.id ? null : r.id); setForm({ status: r.status === "received" ? "understood" : r.status, note: "", problem: r.problem ?? "", spec: r.spec ?? "", key: r.feature_key ?? "" }); }} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>Move step</button>
            <button type="button" onClick={() => { void navigator.clipboard.writeText(brief(r)).then(() => setCopied(r.id)); }} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>{copied === r.id ? "Copied ✓" : "Copy brief for a coding agent"}</button>
            {r.feature_key ? <button type="button" disabled={grant.isPending} onClick={() => grant.mutate({ key: r.feature_key!, biz: r.business_id })} className={`${desk.btn} ${desk.ghost} min-h-10 text-sm`}>Switch on for this shop</button> : null}
          </div>
          {open === r.id ? (
            <div className="space-y-2 rounded-xl border border-[#2c3d37] p-3">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={desk.input} aria-label="Step">
                {REQUEST_STEPS.map((s) => <option key={s} value={s}>{STEP_TEXT[s].en}</option>)}
              </select>
              <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={desk.input} placeholder="Note the chemist will see" aria-label="Note" />
              <textarea value={form.problem} onChange={(e) => setForm({ ...form, problem: e.target.value })} rows={2} className={`${desk.input} py-2`} placeholder="Underlying business problem" aria-label="Problem" />
              <textarea value={form.spec} onChange={(e) => setForm({ ...form, spec: e.target.value })} rows={5} className={`${desk.input} py-2`} placeholder="Specification" aria-label="Spec" />
              <input value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value.toLowerCase() })} className={desk.input} placeholder="feature flag key (needed for Active)" aria-label="Flag key" />
              <button type="button" disabled={step.isPending} onClick={() => step.mutate(r.id)} className={`${desk.btn} ${desk.green} w-full`}>Save step</button>
              {step.error ? <Notice tone="bad" text={aiError(step.error)} /> : null}
            </div>
          ) : null}
        </li>
      ))}
      {grant.isSuccess ? <Notice text="Switched on for that shop ✓" /> : null}
      {!(reqs.data ?? []).length ? <p className={`text-sm ${desk.soft}`}>No requests yet.</p> : null}
    </ul>
  );
}

function Flags() {
  const { t } = useLang();
  const qc = useQueryClient();
  const f = useQuery({ queryKey: ["rxd-flags"], queryFn: loadFlags });
  const [nf, setNf] = useState({ key: "", title: "", scope: "selected" });
  const [shopId, setShopId] = useState<Record<string, string>>({});
  const done = () => qc.invalidateQueries({ queryKey: ["rxd-flags"] });
  const set = useMutation({ mutationFn: (x: { key: string; title: string; scope: string; enabled: boolean; v: boolean }) => setFlag(x.key, x.title, x.scope, x.enabled, "", x.v), onSuccess: done });
  const back = useMutation({ mutationFn: (key: string) => rollbackFlag(key), onSuccess: done });
  const grant = useMutation({ mutationFn: ({ key, biz, on }: { key: string; biz: string; on: boolean | null }) => grantFlag(key, biz, on), onSuccess: done });
  if (f.isLoading) return <Loading />;
  if (f.error) return <Notice tone="warn" text={errText(aiError(f.error), t)} />;
  const err = set.error ?? back.error ?? grant.error;
  return (
    <>
      {err ? <Notice tone="bad" text={aiError(err)} /> : null}
      <ul className="space-y-3">
        {f.data!.flags.map((x) => {
          const gs = f.data!.grants.filter((g) => g.feature_key === x.key);
          return (
            <li key={x.key} className={`${desk.card} space-y-2`}>
              <div className="flex flex-wrap items-center gap-2"><b>{x.title}</b><Pill>{x.key}</Pill><Pill tone={x.enabled ? "good" : "bad"}>{x.enabled ? "on" : "off"}</Pill><Pill>{x.scope}</Pill><Pill>v{x.version}{x.prev_version ? ` (prev v${x.prev_version})` : ""}</Pill></div>
              <div className="flex flex-wrap gap-2 text-sm">
                <button type="button" onClick={() => set.mutate({ key: x.key, title: x.title, scope: x.scope, enabled: !x.enabled, v: false })} className={`${desk.btn} ${desk.ghost} min-h-10`}>{x.enabled ? "Switch off (master)" : "Switch on (master)"}</button>
                <button type="button" onClick={() => set.mutate({ key: x.key, title: x.title, scope: x.scope === "universal" ? "selected" : "universal", enabled: x.enabled, v: false })} className={`${desk.btn} ${desk.ghost} min-h-10`}>{x.scope === "universal" ? "Make selected-only" : "Make universal"}</button>
                <button type="button" onClick={() => set.mutate({ key: x.key, title: x.title, scope: x.scope, enabled: x.enabled, v: true })} className={`${desk.btn} ${desk.ghost} min-h-10`}>New version</button>
                {x.prev_version ? <button type="button" onClick={() => back.mutate(x.key)} className={`${desk.btn} ${desk.ghost} min-h-10`}>Roll back</button> : null}
              </div>
              {gs.length ? <ul className="text-xs">{gs.map((g) => <li key={g.target_kind + g.target}>{g.target_kind} {g.target.slice(0, 8)} · {g.enabled ? "on" : "off"} <button type="button" onClick={() => grant.mutate({ key: x.key, biz: g.target, on: null })} className="text-[#f08a75]">remove</button></li>)}</ul> : null}
              <div className="flex gap-2">
                <input value={shopId[x.key] ?? ""} onChange={(e) => setShopId({ ...shopId, [x.key]: e.target.value.trim() })} className={desk.input} placeholder="shop id (uuid)" aria-label="Shop id" />
                <button type="button" onClick={() => grant.mutate({ key: x.key, biz: shopId[x.key] ?? "", on: true })} className={`${desk.btn} ${desk.ghost}`}>On</button>
                <button type="button" onClick={() => grant.mutate({ key: x.key, biz: shopId[x.key] ?? "", on: false })} className={`${desk.btn} ${desk.ghost}`}>Off</button>
              </div>
            </li>
          );
        })}
      </ul>
      <section className={`${desk.card} space-y-2`}>
        <p className="font-bold">＋ New flag (for reviewed, merged code)</p>
        <input value={nf.key} onChange={(e) => setNf({ ...nf, key: e.target.value.toLowerCase() })} className={desk.input} placeholder="key_like_this" aria-label="Key" />
        <input value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} className={desk.input} placeholder="Title" aria-label="Title" />
        <button type="button" disabled={!/^[a-z0-9_]{3,40}$/.test(nf.key) || nf.title.length < 2} onClick={() => set.mutate({ key: nf.key, title: nf.title, scope: "selected", enabled: true, v: false })} className={`${desk.btn} ${desk.green} w-full`}>Create (selected shops only)</button>
      </section>
    </>
  );
}
