import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LoadError } from "@/components/load-error";
import { useLang } from "@/lib/i18n";
import { appPointerText } from "@/lib/app-pointer";
import { psUi } from "@/lib/patient-shops";
import { cardDate, cardText, mcUi, sortMeds, type CardMed } from "@/lib/med-card";

// Patient's own medicines on one printable page. Reads only the patient's own rows (owner-only RLS).
export const Route = createFileRoute("/_authenticated/my-medicines")({
  head: () => ({
    meta: [{ title: "My medicines card — Rx Fingertip" }, { name: "robots", content: "noindex" }],
  }),
  component: MedCardPage,
});

const today = () => new Date().toISOString().slice(0, 10);

function MedCardPage() {
  const { t, lang } = useLang();
  const [msg, setMsg] = useState<string | null>(null);
  const data = useQuery({
    queryKey: ["med-card"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const [meds, prof] = await Promise.all([
        supabase
          .from("patient_medicines")
          .select("name, dose, every_days, last_refill")
          .order("name"),
        supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("user_id", u.user!.id)
          .maybeSingle(),
      ]);
      if (meds.error) throw meds.error;
      return {
        meds: (meds.data ?? []) as CardMed[],
        name: prof.data?.full_name ?? "",
        phone: prof.data?.phone ?? "",
      };
    },
  });
  const meds = sortMeds(data.data?.meds ?? []);
  async function share() {
    if (!data.data) return;
    // The medicine list stays in the app; the share only points to it (owner rule, 26 Nov 2026).
    const text = appPointerText(lang, t(mcUi.title), null, window.location.origin, "/my-medicines");
    try {
      if (navigator.share) {
        await navigator.share({ title: t(mcUi.title), text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setMsg(t(mcUi.copied));
    } catch {
      /* user cancelled the share sheet */
    }
  }
  const th = "border-b-2 border-black p-2 text-left text-sm";
  const td = "border-b border-black/20 p-2 align-top";
  return (
    <div className="min-h-screen bg-muted print:min-h-0 print:bg-white">
      <div className="mx-auto flex max-w-md flex-wrap items-center justify-between gap-2 p-4 print:hidden">
        <Link
          to="/my-health"
          className="inline-flex min-h-11 items-center rounded-lg border-2 bg-background px-4 font-semibold"
        >
          {t(mcUi.back)}
        </Link>
        {data.data && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={share}
              className="min-h-11 rounded-lg border-2 border-primary bg-background px-3 font-semibold text-primary"
            >
              {t(mcUi.share)}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-11 rounded-lg bg-primary px-4 font-bold text-primary-foreground"
            >
              {t(mcUi.print)}
            </button>
          </div>
        )}
      </div>
      {msg && (
        <p
          role="status"
          className="mx-auto max-w-md px-4 pb-2 font-semibold text-primary print:hidden"
        >
          {msg}
        </p>
      )}
      <p className="mx-auto max-w-md px-4 pb-2 text-sm text-muted-foreground print:hidden">
        {t(mcUi.intro)}
      </p>
      {data.isPending && (
        <p className="p-4 text-center" aria-live="polite">
          {t(psUi.loading)}
        </p>
      )}
      {data.error && (
        <div className="p-4">
          <LoadError onRetry={() => data.refetch()} />
        </div>
      )}
      {data.data && (
        <article className="mx-auto mb-8 max-w-md space-y-3 rounded-2xl border-4 border-primary bg-white p-4 text-black print:mb-0 print:max-w-none print:rounded-none print:border-0 print:p-0">
          <header className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-xl font-bold">{t(mcUi.title)}</h1>
            <p className="text-sm">
              {t(mcUi.updated)} {cardDate(today())}
            </p>
          </header>
          {(data.data.name || data.data.phone) && (
            <p className="break-words text-sm">
              {data.data.name && (
                <>
                  <b>{t(mcUi.name)}:</b> {data.data.name}{" "}
                </>
              )}
              {data.data.phone && (
                <>
                  <b>{t(mcUi.phone)}:</b> {data.data.phone}
                </>
              )}
            </p>
          )}
          {meds.length === 0 ? (
            <p className="rounded-lg bg-muted p-3">{t(mcUi.none)}</p>
          ) : (
            <table className="w-full table-fixed border-collapse">
              <thead>
                <tr>
                  <th className={`${th} w-[40%]`}>{t(mcUi.medicine)}</th>
                  <th className={`${th} w-[30%]`}>{t(mcUi.dose)}</th>
                  <th className={th}>{t(mcUi.every)}</th>
                </tr>
              </thead>
              <tbody>
                {meds.map((m, i) => (
                  <tr key={i}>
                    <td className={`${td} break-words font-semibold`}>{m.name}</td>
                    <td className={`${td} break-words`}>{m.dose ?? "—"}</td>
                    <td className={`${td} text-sm`}>
                      {t(mcUi.days).replace("{n}", String(m.every_days))}
                      <br />
                      <span className="text-xs">
                        {t(mcUi.lastRefill)}: {cardDate(m.last_refill)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="text-xs">{t(mcUi.disclaimer)}</p>
        </article>
      )}
    </div>
  );
}
