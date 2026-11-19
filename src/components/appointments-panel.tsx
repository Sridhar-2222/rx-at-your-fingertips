// Appointments data + the "tomorrow" panel used by the companion. Rules: lib/appointments.ts.
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Volume2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Loading, LoadFailed } from "@/components/net-status";
import { speakNow } from "@/components/medicine-today";
import { useLang } from "@/lib/i18n";
import { addDays, apUi as u, istDay, onDay, spokenDay, timeText, type Appt } from "@/lib/appointments";

export const apDb = () => supabase as unknown as SupabaseClient;
export function useAppointments() {
  return useQuery({
    queryKey: ["appointments"],
    queryFn: async () => {
      const { data, error } = await apDb().from("patient_appointments").select("id, kind, title, place, starts_at, purpose, prepare, status")
        .gte("starts_at", new Date(Date.now() - 60 * 86_400_000).toISOString()).order("starts_at").limit(200);
      if (error) throw error;
      return (data ?? []) as Appt[];
    },
  });
}

/** Tomorrow's appointments (India date), spoken on tap. */
export function TomorrowAppointments({ onSay }: { onSay?: (s: string) => void }) {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const q = useAppointments();
  if (q.isLoading) return <Loading />;
  if (q.error) return <LoadFailed onRetry={() => void q.refetch()} />;
  const xs = onDay(q.data!, addDays(istDay(Date.now()), 1));
  const say = () => { const s = spokenDay(xs, l, "tomorrow"); if (onSay) onSay(s); else speakNow(s, l); };
  return (
    <div className="space-y-2">
      {xs.length ? (
        <ul className="space-y-2">{xs.map((a) => (
          <li key={a.id} className="rounded-lg border-2 p-3">
            <p className="text-lg font-semibold">{a.title}</p>
            <p className="text-sm">{timeText(a.starts_at, l)}{a.place ? ` · ${a.place}` : ""}</p>
            {a.prepare && <p className="text-sm font-semibold">{l === "te" ? "సిద్ధం: " : "Prepare: "}{a.prepare}</p>}
          </li>))}
        </ul>
      ) : <p>{l === "te" ? "రేపు అపాయింట్‌మెంట్లు లేవు." : "No appointments tomorrow."}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={say} className="flex min-h-11 items-center gap-1 rounded-lg border px-3 font-semibold"><Volume2 aria-hidden className="h-4 w-4" />{t(u.read)}</button>
        <Link to="/appointments" className="flex min-h-11 items-center rounded-lg border-2 border-primary px-3 font-bold text-primary">{t(u.title)}</Link>
      </div>
    </div>
  );
}
