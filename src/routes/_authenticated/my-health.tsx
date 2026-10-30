import { createFileRoute, Link } from "@tanstack/react-router";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { mUi, refillDue, vaultFileOk } from "@/lib/modules";
import { psUi } from "@/lib/patient-shops";
import { RecordShares } from "@/components/vault-share";
import { RefillReorder } from "@/components/refill-reorder";
import { PickupAlerts } from "@/components/pickup-alerts";
import { showReorder } from "@/lib/refill-reorder";
import { mcUi } from "@/lib/med-card";

export const Route = createFileRoute("/_authenticated/my-health")({
  head: () => ({
    meta: [
      { title: "My health space — Rx Fingertip" },
      { name: "description", content: "Private refill reminders and prescription/report vault, visible only to you." },
      { property: "og:title", content: "My health space — Rx Fingertip" },
      { property: "og:description", content: "Private patient space." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HealthPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const today = () => new Date().toISOString().slice(0, 10);

function HealthPage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(mUi.myHealth)}</h1>
        <PickupAlerts />
        <p role="note" className="rounded-xl border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">{t(mUi.myHealthIntro)}</p>
        <div className="grid grid-cols-2 gap-2">
          <Link to="/my-shops" className="flex min-h-12 items-center justify-center rounded-xl border-2 border-primary px-2 text-center font-bold text-primary">{t(psUi.myShops)} →</Link>
          <Link to="/my-medicines" className="flex min-h-12 items-center justify-center rounded-xl border-2 border-primary px-2 text-center font-bold text-primary">{t(mcUi.open)} →</Link>
        </div>
        <Refills />
        <Vault />
      </div>
    </SiteShell>
  );
}

function Refills() {
  const { t } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState({ name: "", dose: "", every: "30", last: today() });
  const [err, setErr] = useState<string | null>(null);
  const meds = useQuery({
    queryKey: ["my-meds"],
    queryFn: async () => {
      const { data, error } = await supabase.from("patient_medicines").select("id, name, dose, every_days, last_refill").order("name");
      if (error) throw error;
      return data;
    },
  });
  const inv = () => qc.invalidateQueries({ queryKey: ["my-meds"] });
  const add = useMutation({
    mutationFn: async () => {
      const every = Number(f.every);
      if (!f.name.trim() || !Number.isInteger(every) || every < 1 || every > 365 || !f.last) throw new Error("invalid");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("patient_medicines").insert({ user_id: u.user!.id, name: f.name.trim(), dose: f.dose.trim() || null, every_days: every, last_refill: f.last });
      if (error) throw error;
    },
    onSuccess: () => { setF({ name: "", dose: "", every: "30", last: today() }); setErr(null); inv(); },
    onError: () => setErr(t(mUi.saveFailed)),
  });
  const refill = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("patient_medicines").update({ last_refill: today() }).eq("id", id); if (error) throw error; }, onSuccess: inv });
  const del = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("patient_medicines").delete().eq("id", id); if (error) throw error; }, onSuccess: inv });
  const due = (d: number) => (d > 0 ? t(mUi.dueIn) : d === 0 ? t(mUi.dueToday) : t(mUi.overdue)).replace("{n}", String(Math.abs(d)));
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(mUi.refills)}</h2>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); add.mutate(); }} className="space-y-2 rounded-2xl border-2 bg-card p-4">
        <label className="block font-semibold">{t(mUi.medicine)}<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} required className={input} /></label>
        <label className="block font-semibold">{t(mUi.dose)}<input value={f.dose} onChange={(e) => setF({ ...f, dose: e.target.value })} maxLength={60} className={input} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">{t(mUi.everyDays)}<input value={f.every} onChange={(e) => setF({ ...f, every: e.target.value })} inputMode="numeric" className={input} /></label>
          <label className="block min-w-0 font-semibold">{t(mUi.lastRefill)}<input type="date" value={f.last} max={today()} onChange={(e) => setF({ ...f, last: e.target.value })} className={input} /></label>
        </div>
        {err && <p role="alert" className="text-destructive">{err}</p>}
        <button disabled={add.isPending} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(mUi.add)}</button>
      </form>
      {meds.error && <p role="alert" className="text-destructive">{t(mUi.loadFailed)}</p>}
      {meds.data?.length === 0 && <p>{t(mUi.empty)}</p>}
      <ul className="space-y-2">
        {meds.data?.map((m) => {
          const d = refillDue(m.last_refill, m.every_days, today());
          return (
            <li key={m.id} className="rounded-xl border bg-card p-3">
              <div className="flex flex-wrap justify-between gap-2"><b className="break-words">{m.name}{m.dose ? ` · ${m.dose}` : ""}</b>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${d <= 3 ? "bg-accent text-accent-foreground" : "bg-secondary"}`}>{due(d)}</span></div>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => refill.mutate(m.id)} className="min-h-11 flex-1 rounded-lg border-2 border-primary text-sm font-semibold text-primary">{t(mUi.refilledToday)}</button>
                <button type="button" onClick={() => del.mutate(m.id)} className="min-h-11 rounded-lg border-2 px-3 text-sm">{t(mUi.remove)}</button>
              </div>
              {showReorder(d) && <RefillReorder med={m} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Vault() {
  const { t } = useLang();
  const qc = useQueryClient();
  const [title, setTitle] = useState(""); const [kind, setKind] = useState("prescription"); const [date, setDate] = useState("");
  const [file, setFile] = useState<File | null>(null); const [consent, setConsent] = useState(false); const [err, setErr] = useState<string | null>(null);
  const recs = useQuery({
    queryKey: ["my-records"],
    queryFn: async () => {
      const { data, error } = await supabase.from("patient_records").select("id, title, kind, record_date, file_path, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const up = useMutation({
    mutationFn: async () => {
      if (!consent) throw new Error("consent");
      if (!file || !vaultFileOk(file)) throw new Error("file");
      if (!title.trim()) throw new Error("invalid");
      const { data: u } = await supabase.auth.getUser();
      const small = await compressImage(file, DOCUMENT);
      const ext = (small.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
      const path = `${u.user!.id}/${crypto.randomUUID()}.${ext}`;
      const s = await supabase.storage.from("patient-vault").upload(path, small, { contentType: small.type });
      if (s.error) throw s.error;
      const { error } = await supabase.from("patient_records").insert({ user_id: u.user!.id, title: title.trim(), kind, record_date: date || null, file_path: path, consent_at: new Date().toISOString() });
      if (error) { await supabase.storage.from("patient-vault").remove([path]); throw error; }
    },
    onSuccess: () => { setTitle(""); setFile(null); setConsent(false); setDate(""); setErr(null); qc.invalidateQueries({ queryKey: ["my-records"] }); },
    onError: (e) => { const m = (e as Error).message; setErr(t(m === "consent" ? mUi.needConsent : m === "file" ? mUi.fileBad : mUi.saveFailed)); },
  });
  const view = async (p: string) => { const { data } = await supabase.storage.from("patient-vault").createSignedUrl(p, 60); if (data) window.open(data.signedUrl, "_blank", "noopener"); };
  const del = useMutation({
    mutationFn: async (r: { id: string; file_path: string }) => {
      const { error } = await supabase.from("patient_records").delete().eq("id", r.id);
      if (error) throw error;
      await supabase.storage.from("patient-vault").remove([r.file_path]);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-records"] }),
  });
  const kindText = (k: string) => t(k === "prescription" ? mUi.prescription : k === "report" ? mUi.report : mUi.other);
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(mUi.vault)}</h2>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); up.mutate(); }} className="space-y-2 rounded-2xl border-2 bg-card p-4">
        <label className="block font-semibold">{t(mUi.title)}<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required className={input} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">{t(mUi.kind)}
            <select value={kind} onChange={(e) => setKind(e.target.value)} className={input}>
              <option value="prescription">{t(mUi.prescription)}</option><option value="report">{t(mUi.report)}</option><option value="other">{t(mUi.other)}</option>
            </select></label>
          <label className="block min-w-0 font-semibold">{t(mUi.date)}<input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className={input} /></label>
        </div>
        <input type="file" accept="application/pdf,image/*" aria-label={t(mUi.upload)} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full min-w-0 text-sm" />
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5" />{t(mUi.consent)}</label>
        {err && <p role="alert" className="text-destructive">{err}</p>}
        <button disabled={up.isPending} className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground">{t(mUi.upload)}</button>
      </form>
      {recs.data?.length === 0 && <p>{t(mUi.empty)}</p>}
      <ul className="space-y-2">
        {recs.data?.map((r) => (
          <li key={r.id} className="rounded-xl border bg-card p-3">
            <b className="break-words">{r.title}</b> <span className="text-sm text-muted-foreground">· {kindText(r.kind)}{r.record_date ? ` · ${r.record_date}` : ""}</span>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => view(r.file_path)} className="min-h-11 flex-1 rounded-lg border-2 border-primary text-sm font-semibold text-primary">{t(mUi.view)}</button>
              <button type="button" onClick={() => { if (confirm(t(mUi.confirmDelete))) del.mutate(r); }} className="min-h-11 rounded-lg border-2 border-destructive px-3 text-sm text-destructive">{t(mUi.delete)}</button>
            </div>
            <RecordShares recordId={r.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}
