// Family member's view (owner, 19 Nov 2026, step 7b): only what the patient chose to share; read-only.
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Volume2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { cgUi as u, weekLines, type View } from "@/lib/caregivers";
import { timeText } from "@/lib/appointments";
import { rowText, type Row } from "@/lib/readings";

export const Route = createFileRoute("/_authenticated/caregiver")({
  head: () => ({ meta: [{ title: "People I help" }, { name: "robots", content: "noindex" }] }),
  component: CaregiverPage,
});

const db = () => supabase as unknown as SupabaseClient;
type P = { link_id: string; patient_name: string };

function CaregiverPage() {
  const { t } = useLang();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["caregiver-patients"], queryFn: async () => { const { data, error } = await db().rpc("caregiver_patients"); if (error) throw error; return (data ?? []) as P[]; } });
  const [pick, setPick] = useState<string | null>(null);
  const cur = list.data?.find((x) => x.link_id === pick) ?? list.data?.[0];
  const leave = useMutation({ mutationFn: async (id: string) => { const { error } = await db().rpc("end_caregiver", { p_id: id }); if (error) throw error; }, onSuccess: () => void qc.invalidateQueries({ queryKey: ["caregiver-patients"] }) });
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.caringFor)}</h1>
        {list.isLoading ? <Loading /> : list.error ? <LoadFailed onRetry={() => void list.refetch()} /> : !cur ? <p>{t(u.caringNone)}</p> : (
          <>
            {list.data!.length > 1 && (
              <div className="flex flex-wrap gap-2">{list.data!.map((x) => <button key={x.link_id} type="button" aria-pressed={x.link_id === cur.link_id} onClick={() => setPick(x.link_id)} className={`min-h-11 rounded-full border-2 px-3 font-semibold ${x.link_id === cur.link_id ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{x.patient_name}</button>)}</div>
            )}
            <PatientView key={cur.link_id} link={cur.link_id} />
            <button type="button" onClick={() => leave.mutate(cur.link_id)} className="text-sm underline">{t(u.leave)}</button>
          </>
        )}
      </main>
    </SiteShell>
  );
}

function PatientView({ link }: { link: string }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const q = useQuery({ queryKey: ["caregiver-view", link], queryFn: async () => { const { data, error } = await db().rpc("caregiver_view", { p_link: link }); if (error) throw error; return data as View; } });
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <LoadFailed onRetry={() => void q.refetch()} />;
  const v = q.data;
  const week = v.see_doses ? weekLines(v, l) : [];
  const say = () => speakNow([v.patient_name, ...week.slice(0, 1).map((w) => `${l === "te" ? "ఈ రోజు మందులు" : "Today's medicines"}: ${w.text}.`), ...(v.appointments ?? []).slice(0, 2).map((a) => `${a.title}, ${timeText(a.starts_at, l)}.`)].join(" "), l);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">{v.patient_name}</h2>
        <button type="button" onClick={say} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><Volume2 aria-hidden className="h-4 w-4" />🔊</button>
      </div>
      <section className="space-y-2 rounded-2xl border-2 bg-card p-3">
        <h3 className="text-lg font-bold">💊 {t(u.week)}</h3>
        {!v.see_doses ? <p className="text-muted-foreground">{t(u.notShared)}</p> : !week.length ? <p>{t(u.noTicks)}</p> : (
          <ul className="divide-y">{week.map((w) => <li key={w.day} className="flex justify-between gap-2 py-2"><span className="font-semibold">{new Date(w.day).toLocaleDateString(l === "te" ? "te-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short" })}</span><span className={w.notRecorded ? "text-amber-700" : ""}>{w.text}</span></li>)}</ul>
        )}
      </section>
      <section className="space-y-2 rounded-2xl border-2 bg-card p-3">
        <h3 className="text-lg font-bold">📅 {t(u.upcoming)}</h3>
        {!v.see_appointments ? <p className="text-muted-foreground">{t(u.notShared)}</p> : !(v.appointments ?? []).length ? <p>—</p> : (
          <ul className="space-y-1">{v.appointments!.map((a, i) => <li key={i}><span className="font-semibold">{a.title}</span> · {timeText(a.starts_at, l)}{a.place ? ` · ${a.place}` : ""}{a.prepare ? ` · ${a.prepare}` : ""}</li>)}</ul>
        )}
      </section>
      <section className="space-y-2 rounded-2xl border-2 bg-card p-3">
        <h3 className="text-lg font-bold">🩸 {t(u.readingsTitle)}</h3>
        {!v.see_readings ? <p className="text-muted-foreground">{t(u.notShared)}</p> : !(v.readings ?? []).length ? <p>—</p> : (
          <ul className="space-y-1">{v.readings!.slice(0, 20).map((r, i) => <li key={i}>{rowText({ ...r, id: String(i), source: "" } as Row, l)} · {new Date(r.observed_at).toLocaleString(l === "te" ? "te-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</li>)}</ul>
        )}
      </section>
      <p className="text-sm text-muted-foreground">{t(u.viewRule)}</p>
    </div>
  );
}
