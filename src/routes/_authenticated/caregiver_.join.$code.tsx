// Family member opens the invite link: sees who and exactly what will be shared, then agrees (step 7b).
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SiteShell } from "@/components/site-shell";
import { Loading } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { cgUi as u, errText } from "@/lib/caregivers";

export const Route = createFileRoute("/_authenticated/caregiver_/join/$code")({
  head: () => ({ meta: [{ title: "Become a family helper" }, { name: "robots", content: "noindex" }] }),
  component: JoinPage,
});

const db = () => supabase as unknown as SupabaseClient;
type Preview = { patient_name: string; label: string; see_doses: boolean; see_appointments: boolean; see_readings: boolean };

function JoinPage() {
  const { code } = Route.useParams();
  const { t } = useLang();
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ["caregiver-preview", code],
    queryFn: async () => { const { data, error } = await db().rpc("preview_caregiver_invite", { p_code: code }); if (error) throw error; return ((data ?? []) as Preview[])[0] ?? null; },
  });
  const accept = useMutation({
    mutationFn: async () => { const { error } = await db().rpc("accept_caregiver_invite", { p_code: code }); if (error) throw error; },
    onSuccess: () => void navigate({ to: "/caregiver" }),
  });
  const p = q.data;
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.joinTitle)}</h1>
        {q.isLoading ? <Loading /> : !p ? <p role="alert" className="text-lg font-semibold">{t(u.badCode)}</p> : (
          <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
            <p className="text-lg">{t(u.joinAsk).replace("{name}", p.patient_name)}</p>
            <ul className="list-disc space-y-1 pl-6 text-lg font-semibold">
              {p.see_doses && <li>{t(u.theirDoses)}</li>}
              {p.see_appointments && <li>{t(u.theirAppointments)}</li>}
              {p.see_readings && <li>{t(u.theirReadings)}</li>}
            </ul>
            <button type="button" disabled={accept.isPending} onClick={() => accept.mutate()} className="min-h-14 w-full rounded-xl bg-primary px-3 text-lg font-bold text-primary-foreground">{t(u.accept)}</button>
            {accept.error && <p role="alert" className="font-semibold text-destructive">{t(u[errText(accept.error)] as { en: string; te: string })}</p>}
            <p className="text-sm text-muted-foreground">{t(u.joinRule)}</p>
          </section>
        )}
      </main>
    </SiteShell>
  );
}
