import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome, NotMember } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { ShopPicker, useMyShops } from "@/hooks/use-my-shops";
import { blankReminder, reminderProblem, todayIst, toRow } from "@/lib/hospital-reminders";

export const Route = createFileRoute("/_authenticated/patient-reminders")({
  head: () => ({ meta: [{ title: "Patient reminders — Rx Fingertip" }] }),
  component: PatientRemindersPage,
});

// The table is new (20261128090000) and not in the generated types yet.
const db = () => supabase as unknown as SupabaseClient;
const KINDS = ["hospital", "clinic"];
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

type Patient = { id: string; name: string | null; phone: string | null };
type Reminder = { id: string; patient_id: string; note: string; due_on: string; status: string };

function PatientRemindersPage() {
  const shops = useMyShops();
  const [picked, setPicked] = useState<string | null>(null);
  const list = (shops.data ?? []).filter((s) => KINDS.includes(s.businesses?.kind ?? ""));
  const shop = list.find((s) => s.business_id === picked) ?? list[0];
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        {shops.isLoading ? <Loading /> : shops.error ? <LoadFailed onRetry={() => shops.refetch()} /> : !shop ? (
          <NotMember message={{ en: "Only hospital or clinic staff can set patient reminders.", te: "ఆసుపత్రి/క్లినిక్ సిబ్బంది మాత్రమే రిమైండర్లు పెట్టగలరు." }} setupTo="/welcome" />
        ) : (
          <>
            <ShopPicker list={list} value={shop.business_id} onChange={setPicked} />
            <Reminders key={shop.business_id} businessId={shop.business_id} />
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Reminders({ businessId }: { businessId: string }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(blankReminder());
  const patients = useQuery({
    queryKey: ["rem-patients", businessId],
    queryFn: async () => {
      const { data, error } = await db().from("patient_register").select("id, name, phone").eq("business_id", businessId).order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as Patient[];
    },
  });
  const reminders = useQuery({
    queryKey: ["rem-list", businessId],
    queryFn: async () => {
      const { data, error } = await db().from("hospital_reminders").select("id, patient_id, note, due_on, status").eq("business_id", businessId).in("status", ["open", "sent"]).order("due_on").limit(200);
      if (error) throw error;
      return (data ?? []) as Reminder[];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["rem-list", businessId] });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await db().from("hospital_reminders").insert(toRow(businessId, form));
      if (error) throw error;
    },
    onSuccess: () => { setForm(blankReminder()); refresh(); },
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().from("hospital_reminders").update({ status: "cancelled" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  if (patients.isLoading || reminders.isLoading) return <Loading />;
  if (patients.error) return <LoadFailed onRetry={() => patients.refetch()} />;
  if (reminders.error) return <LoadFailed onRetry={() => reminders.refetch()} />;
  const who = (id: string) => { const p = patients.data?.find((x) => x.id === id); return p?.name || p?.phone || "Patient"; };
  const problem = reminderProblem(form);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Patient reminders</h1>
      <label className="block space-y-1"><span className="font-semibold">Patient</span>
        <select className={input} value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}>
          <option value="">Pick a patient</option>
          {(patients.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name || p.phone || "Patient"}{p.name && p.phone ? ` · ${p.phone}` : ""}</option>)}
        </select></label>
      <label className="block space-y-1"><span className="font-semibold">Reminder</span>
        <input className={input} placeholder="Review visit" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
      <label className="block space-y-1"><span className="font-semibold">Date</span>
        <input className={input} type="date" min={todayIst()} value={form.due_on} onChange={(e) => setForm({ ...form, due_on: e.target.value })} /></label>
      {form.note && problem && <p className="font-semibold text-destructive">{problem}</p>}
      {add.isError && <p className="font-semibold text-destructive">Could not save. Try again.</p>}
      <button type="button" disabled={!!problem || add.isPending}
        className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50"
        onClick={() => add.mutate()}>Save reminder</button>
      <p className="text-sm text-muted-foreground">Saved here. WhatsApp sending is switched on separately.</p>
      <ul className="space-y-2">
        {(reminders.data ?? []).map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border-2 border-input p-3">
            <div className="min-w-0"><p className="font-semibold">{who(r.patient_id)}</p><p>{r.note} · {r.due_on}{r.status === "sent" ? " · sent" : ""}</p></div>
            {r.status === "open" && <button type="button" className="min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary" onClick={() => cancel.mutate(r.id)}>Cancel</button>}
          </li>
        ))}
        {!reminders.data?.length && <li className="text-muted-foreground">No reminders yet.</li>}
      </ul>
    </div>
  );
}
