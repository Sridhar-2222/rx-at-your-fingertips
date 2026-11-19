// Patient's morning / evening list (owner, 19 Nov 2026, Patient Fingertip step 7). Rules: lib/patient-day.ts.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Volume2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { PhoneReminders } from "@/components/phone-reminders";
import { Loading } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { istDay, type Appt } from "@/lib/appointments";
import type { DoseRow, Med } from "@/lib/medicine-times";
import { buildDay, partNow, pdUi as u, spokenDay, type Part, type RefillMed } from "@/lib/patient-day";

export const Route = createFileRoute("/_authenticated/my-day")({
  head: () => ({ meta: [{ title: "My day" }, { name: "robots", content: "noindex" }] }),
  component: MyDayPage,
});

const db = () => supabase as unknown as SupabaseClient;
async function rows<X>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<X[] | null> {
  try { const { data, error } = await q; return error ? null : ((data ?? []) as X[]); } catch { return null; }
}
const COLOR = { now: "border-red-500", soon: "border-amber-500", fyi: "border-emerald-600" } as const;

function MyDayPage() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const [part, setPart] = useState<Part>(partNow());
  const q = useQuery({
    queryKey: ["my-day", uid, istDay(Date.now())], enabled: !!uid,
    queryFn: async () => {
      const today = istDay(Date.now());
      const [meds, doses, appts, prof] = await Promise.all([
        rows<Med & RefillMed>(db().from("patient_medicines").select("id, name, dose, times, food, prescriber, start_on, end_on, every_days, last_refill").order("name")),
        rows<DoseRow>(db().from("patient_dose_log").select("medicine_id, day, slot, status").eq("day", today)),
        rows<Appt>(db().from("patient_appointments").select("id, kind, title, place, starts_at, purpose, prepare, status").gte("starts_at", new Date(Date.now() - 30 * 86_400_000).toISOString()).order("starts_at").limit(200)),
        rows<{ preferred_name: string | null }>(db().from("patient_profile").select("preferred_name").eq("user_id", uid)),
      ]);
      return { meds: (meds ?? []).map((m) => ({ ...m, times: m.times ?? [] })), doses: doses ?? [], appts: appts ?? [], name: prof?.[0]?.preferred_name ?? "", failed: !meds || !doses || !appts };
    },
  });
  const items = q.data ? buildDay({ part, lang: l, meds: q.data.meds, refills: q.data.meds, doses: q.data.doses, appts: q.data.appts }) : [];
  const say = () => q.data && speakNow(spokenDay(items, part, q.data.name, l), l);
  useEffect(() => { if (q.data) say(); }, [q.data, part]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <div className="grid grid-cols-2 gap-2">
          {(["morning", "evening"] as const).map((x) => <button key={x} type="button" aria-pressed={part === x} onClick={() => setPart(x)} className={`min-h-12 rounded-xl border-2 font-bold ${part === x ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>{x === "morning" ? "🌅" : "🌙"} {t(u[x])}</button>)}
        </div>
        <button type="button" onClick={say} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary font-bold text-primary"><Volume2 aria-hidden className="h-5 w-5" />{t(u.read)}</button>
        {!uid || q.isLoading ? <Loading /> : !items.length ? <p className="rounded-xl bg-secondary p-4 text-lg">{t(u.none)}</p> : (
          <ul className="space-y-2">
            {items.map((i) => (
              <li key={i.id} className={`space-y-2 rounded-xl border-2 border-l-8 bg-card p-3 ${COLOR[i.level]}`}>
                <p className="text-lg font-semibold break-words">{t(i.text)}</p>
                <Link to={i.to as never} className="flex min-h-12 items-center justify-center rounded-lg border-2 border-primary font-bold text-primary">{t(i.action)}</Link>
              </li>
            ))}
          </ul>
        )}
        {q.data?.failed && <p role="alert" className="text-sm text-destructive">{t(u.unread)} <button type="button" onClick={() => void q.refetch()} className="underline">↻</button></p>}
        <PhoneReminders />
        <p className="text-xs text-muted-foreground">{t(u.rule)}</p>
      </main>
    </SiteShell>
  );
}
