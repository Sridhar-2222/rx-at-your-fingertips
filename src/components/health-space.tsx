import { benefitUi, type HealthTask } from "@/lib/benefit-navigation";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { mUi, refillDue } from "@/lib/modules";
import { psUi } from "@/lib/patient-shops";
import { VitalCheck } from "@/components/vital-check";
import { PatientVault } from "@/components/patient-vault";
import { WaLinkedNotice } from "@/components/wa-linked-notice";
import { PatientCommunication } from "@/components/patient-communication";
import { PatientSearch } from "@/components/patient-search";
import { patientHomeUi } from "@/lib/patient-home";
import { useSession } from "@/hooks/use-session";
import { Loading, LoadFailed } from "@/components/net-status";
import { RefillReorder } from "@/components/refill-reorder";
import { PickupAlerts } from "@/components/pickup-alerts";
import { showReorder } from "@/lib/refill-reorder";
import { mcUi } from "@/lib/med-card";

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const today = () => new Date().toISOString().slice(0, 10);

/** The full health space: records, vital check, refills and more. Patients reach it from My Records;
 * business staff use it as their personal vault. */
export function HealthSpace({ showSearch = true, task }: { showSearch?: boolean; task?: HealthTask | undefined }) {
  const { t } = useLang();
  const [moreOpen, setMoreOpen] = useState(false);
  const { session, ready } = useSession();
  return (
    <div className="space-y-6">
      {/* Page flip (owner, 22 Nov 2026): the menu shows only the buttons; a tapped one opens alone, with Back. */}
      {!task ? (
        <nav aria-label={t(benefitUi.choose)} className="grid gap-3">
          {(["records", "health", "reminders", "more"] as const).map((value) => (
            <Link key={value} to="/my-records" search={{ task: value }}
              className="flex min-h-16 items-center justify-between rounded-2xl border-2 border-primary bg-card px-5 text-xl font-bold text-primary">
              <span>{t(benefitUi[value])}</span><span aria-hidden>→</span>
            </Link>
          ))}
        </nav>
      ) : (
        <div className="space-y-3">
          <Link to="/my-records" search={{}} className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary px-4 font-bold text-primary">
            ← {t({ en: "Back", te: "వెనక్కి" })}
          </Link>
          <h1 className="text-3xl font-bold text-primary">{t(benefitUi[task])}</h1>
        </div>
      )}
      {showSearch && task === "more" && <PatientSearch />}
      {!ready ? (
        <Loading />
      ) : session ? (
        <div key={session.user.id} className="space-y-6">
          {!task && <WaLinkedNotice userId={session.user.id} />}
          {task === "records" && <PatientVault userId={session.user.id} compact initiallyOpen initialKind="report" />}
          {task === "health" && <VitalCheck userId={session.user.id} />}
          {task === "reminders" && <Refills />}
          {task === "more" && <details open className="border-t pt-2" onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
            <summary className="min-h-12 cursor-pointer py-3 font-semibold text-primary">
              {t(patientHomeUi.more)}
            </summary>
            {moreOpen && (
              <div className="space-y-4 py-3">
                <Link
                  to="/my-shops"
                  className="flex min-h-12 items-center font-semibold text-primary underline"
                >
                  {t(psUi.myShops)} →
                </Link>
                <Link
                  to="/my-medicines"
                  className="flex min-h-12 items-center font-semibold text-primary underline"
                >
                  {t(mcUi.open)} →
                </Link>
                <PatientCommunication userId={session.user.id} />
                <PickupAlerts />
                <details className="border-t pt-2">
                  <summary className="min-h-12 cursor-pointer py-3 font-semibold text-primary">
                    {t(mUi.refills)}
                  </summary>
                  <Refills />
                </details>
              </div>
            )}
          </details>}
        </div>
      ) : (
        <LoadFailed onRetry={() => window.location.reload()} />
      )}
      {task && task !== "more" && (() => {
        const order = ["records", "health", "reminders", "more"] as const;
        const next = order[order.indexOf(task) + 1]!;
        return (
          <Link to="/my-records" search={{ task: next }} onClick={() => window.scrollTo({ top: 0 })}
            className="flex min-h-14 w-full items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">
            {t({ en: "Next", te: "తర్వాత" })}: {t(benefitUi[next])} →
          </Link>
        );
      })()}
    </div>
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
      const { data, error } = await supabase
        .from("patient_medicines")
        .select("id, name, dose, every_days, last_refill")
        .order("name");
      if (error) throw error;
      return data;
    },
  });
  const inv = () => qc.invalidateQueries({ queryKey: ["my-meds"] });
  const add = useMutation({
    mutationFn: async () => {
      const every = Number(f.every);
      if (!f.name.trim() || !Number.isInteger(every) || every < 1 || every > 365 || !f.last)
        throw new Error("invalid");
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("signin");
      const { error } = await supabase.from("patient_medicines").insert({
        user_id: u.user.id,
        name: f.name.trim(),
        dose: f.dose.trim() || null,
        every_days: every,
        last_refill: f.last,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setF({ name: "", dose: "", every: "30", last: today() });
      setErr(null);
      inv();
    },
    onError: () => setErr(t(mUi.saveFailed)),
  });
  const refill = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("patient_medicines")
        .update({ last_refill: today() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: inv,
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("patient_medicines").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: inv,
  });
  const due = (d: number) =>
    (d > 0 ? t(mUi.dueIn) : d === 0 ? t(mUi.dueToday) : t(mUi.overdue)).replace(
      "{n}",
      String(Math.abs(d)),
    );
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold text-primary">{t(mUi.refills)}</h2>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          add.mutate();
        }}
        className="space-y-2 rounded-2xl border-2 bg-card p-4"
      >
        <label className="block font-semibold">
          {t(mUi.medicine)}
          <input
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            maxLength={120}
            required
            className={input}
          />
        </label>
        <label className="block font-semibold">
          {t(mUi.dose)}
          <input
            value={f.dose}
            onChange={(e) => setF({ ...f, dose: e.target.value })}
            maxLength={60}
            className={input}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">
            {t(mUi.everyDays)}
            <input
              value={f.every}
              onChange={(e) => setF({ ...f, every: e.target.value })}
              inputMode="numeric"
              className={input}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(mUi.lastRefill)}
            <input
              type="date"
              value={f.last}
              max={today()}
              onChange={(e) => setF({ ...f, last: e.target.value })}
              className={input}
            />
          </label>
        </div>
        {err && (
          <p role="alert" className="text-destructive">
            {err}
          </p>
        )}
        <button
          disabled={add.isPending}
          className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground"
        >
          {t(mUi.add)}
        </button>
      </form>
      {meds.error && (
        <p role="alert" className="text-destructive">
          {t(mUi.loadFailed)}
        </p>
      )}
      {meds.data?.length === 0 && <p>{t(mUi.empty)}</p>}
      <ul className="space-y-2">
        {meds.data?.map((m) => {
          const d = refillDue(m.last_refill, m.every_days, today());
          return (
            <li key={m.id} className="rounded-xl border bg-card p-3">
              <div className="flex flex-wrap justify-between gap-2">
                <b className="break-words">
                  {m.name}
                  {m.dose ? ` · ${m.dose}` : ""}
                </b>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${d <= 3 ? "bg-accent text-accent-foreground" : "bg-secondary"}`}
                >
                  {due(d)}
                </span>
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => refill.mutate(m.id)}
                  className="min-h-11 flex-1 rounded-lg border-2 border-primary text-sm font-semibold text-primary"
                >
                  {t(mUi.refilledToday)}
                </button>
                <button
                  type="button"
                  onClick={() => del.mutate(m.id)}
                  className="min-h-11 rounded-lg border-2 px-3 text-sm"
                >
                  {t(mUi.remove)}
                </button>
              </div>
              {showReorder(d) && <RefillReorder med={m} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

