// Find my information (owner, 19 Nov 2026, Patient Fingertip step 5). Rules: lib/my-info.ts. Read-only.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Search, Volume2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { CAT_NAME, CATS, collect, filter, miUi as u, PERIOD_NAME, PERIODS, spoken, type Cat, type DoseRow, type Period, type RecordRow } from "@/lib/my-info";
import type { Med } from "@/lib/medicine-times";
import type { Row as ReadingRow } from "@/lib/readings";
import type { Appt } from "@/lib/appointments";

export const Route = createFileRoute("/_authenticated/my-info")({
  head: () => ({ meta: [{ title: "Find my information" }, { name: "robots", content: "noindex" }] }),
  component: MyInfoPage,
});

const db = () => supabase as unknown as SupabaseClient;
async function rows<X>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<X[] | null> {
  try { const { data, error } = await q; if (error) return null; return (data ?? []) as X[]; } catch { return null; }
}

function MyInfoPage() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const [cat, setCat] = useState<Cat | null>(null);
  const [period, setPeriod] = useState<Period>(30);
  const [q, setQ] = useState("");
  useEffect(() => {
    try { const c = new URLSearchParams(window.location.search).get("c"); if (c && (CATS as readonly string[]).includes(c)) setCat(c as Cat); } catch { /* ignore */ }
    speakNow(t(u.ask), l);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const data = useQuery({
    queryKey: ["my-info", uid], enabled: !!uid,
    queryFn: async () => {
      const since = new Date(Date.now() - 365 * 86_400_000).toISOString();
      const [meds, doses, readings, appts, records] = await Promise.all([
        rows<Med>(db().from("patient_medicines").select("id, name, dose, times, food, prescriber, start_on, end_on").order("name")),
        rows<DoseRow>(db().from("patient_dose_log").select("medicine_id, day, slot, status").gte("day", since.slice(0, 10)).limit(2000)),
        rows<ReadingRow>(db().from("vital_readings").select("id, metric, value, value_secondary, unit, meal_context, observed_at, source").gte("observed_at", since).order("observed_at", { ascending: false }).limit(1000)),
        rows<Appt>(db().from("patient_appointments").select("id, kind, title, place, starts_at, purpose, prepare, status").order("starts_at", { ascending: false }).limit(500)),
        rows<RecordRow>(db().from("patient_records").select("id, title, kind, record_date, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(500)),
      ]);
      const unread: Cat[] = [];
      if (!meds || !doses) unread.push("medicines");
      if (!readings) unread.push("readings");
      if (!appts) unread.push("appointments");
      if (!records) unread.push("records");
      return { meds: (meds ?? []).map((m) => ({ ...m, times: m.times ?? [] })), doses: doses ?? [], readings: readings ?? [], appts: appts ?? [], records: records ?? [], unread };
    },
  });
  const all = useMemo(() => (data.data ? collect(data.data, l) : []), [data.data, l]);
  const shown = filter(all, { cat, period, q });
  const chip = (on: boolean) => `min-h-11 rounded-full border-2 px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`;

  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <p className="text-lg">{t(u.ask)}</p>
        <ul className="flex flex-wrap gap-2">
          {[null, ...CATS].map((c) => <li key={c ?? "all"}><button type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={chip(cat === c)}>{c ? t(CAT_NAME[c]) : t(u.all)}</button></li>)}
        </ul>
        <ul className="flex flex-wrap gap-2">
          {PERIODS.map((x) => <li key={x}><button type="button" aria-pressed={period === x} onClick={() => setPeriod(x)} className={chip(period === x)}>{t(PERIOD_NAME[x])}</button></li>)}
        </ul>
        <label className="flex items-center gap-2 rounded-lg border-2 border-input bg-background px-3">
          <Search aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(u.search)} aria-label={t(u.search)} className="min-h-12 w-full min-w-0 bg-transparent outline-none" />
        </label>
        <button type="button" onClick={() => speakNow(spoken(shown, l), l)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary font-bold text-primary"><Volume2 aria-hidden className="h-5 w-5" />{t(u.read)} ({shown.length})</button>
        {!uid || data.isLoading ? <Loading /> : !shown.length ? <p className="text-muted-foreground">{t(u.none)}</p> : (
          <ul className="divide-y rounded-xl border">
            {shown.slice(0, 200).map((i) => (
              <li key={i.key} className="flex items-start justify-between gap-3 px-3 py-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{t(CAT_NAME[i.cat])}</p>
                  <p className="font-semibold break-words">{i.title}</p>
                  {i.detail && <p className="text-sm break-words">{i.detail}</p>}
                </div>
                <Link to={i.to as never} className="shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold">{t(u.open)}</Link>
              </li>
            ))}
          </ul>
        )}
        {data.data && data.data.unread.length > 0 && (
          <p role="alert" className="text-sm text-destructive">{t(u.unread)} {data.data.unread.map((c) => t(CAT_NAME[c])).join(", ")} · <button type="button" onClick={() => void data.refetch()} className="underline">{t(u.retry)}</button></p>
        )}
        <p className="text-xs text-muted-foreground">{t(u.privacy)}</p>
      </main>
    </SiteShell>
  );
}
