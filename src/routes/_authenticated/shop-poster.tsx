import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMyShops } from "@/hooks/use-my-shops";
import { LoadError } from "@/components/load-error";
import { useLang } from "@/lib/i18n";
import { QR_JOIN_ENABLED } from "@/lib/launch-flags";
import { joinUrl, prettyCode, psUi, qrSvg } from "@/lib/patient-shops";
import { isShopId, POSTER_STEPS, posterUi } from "@/lib/shop-poster";

// Printable counter poster for a chemist shop: QR code, 8-letter code and 3 steps in Telugu AND English.
// The poster is built around the QR code, so until launch (QR_JOIN_ENABLED false) it goes back to /patient-orders.
export const Route = createFileRoute("/_authenticated/shop-poster")({
  validateSearch: (s: Record<string, unknown>): { shop?: string } =>
    isShopId(s["shop"]) ? { shop: s["shop"] } : {},
  beforeLoad: () => {
    if (!QR_JOIN_ENABLED) throw redirect({ to: "/patient-orders" });
  },
  head: () => ({
    meta: [{ title: "Shop QR poster — Rx Fingertip" }, { name: "robots", content: "noindex" }],
  }),
  component: PosterPage,
});

function PosterPage() {
  const { t } = useLang();
  const { shop } = Route.useSearch();
  const mine = useMyShops();
  const admin = (mine.data ?? []).filter(
    (s) => s.businesses?.kind === "chemist" && (s.role === "owner" || s.role === "admin"),
  );
  const biz = admin.find((s) => s.business_id === shop) ?? admin[0];
  const code = useQuery({
    queryKey: ["join-code", biz?.business_id],
    enabled: !!biz,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("shop_join_code", {
        p_business: biz!.business_id,
      });
      if (error) throw error;
      return data;
    },
  });
  const url = code.data ? joinUrl(window.location.origin, code.data) : "";
  return (
    <div className="min-h-screen bg-muted print:min-h-0 print:bg-white">
      <div className="mx-auto flex max-w-md items-center justify-between gap-2 p-4 print:hidden">
        <Link
          to="/patient-orders"
          className="inline-flex min-h-11 items-center rounded-lg border-2 bg-background px-4 font-semibold"
        >
          {t(posterUi.back)}
        </Link>
        {code.data && (
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-11 rounded-lg bg-primary px-4 font-bold text-primary-foreground"
          >
            {t(posterUi.print)}
          </button>
        )}
      </div>
      {mine.isPending || (biz && code.isPending) ? (
        <p className="p-4 text-center" aria-live="polite">
          {t(psUi.loading)}
        </p>
      ) : mine.error || code.error ? (
        <div className="p-4">
          <LoadError onRetry={() => (mine.error ? mine.refetch() : code.refetch())} />
        </div>
      ) : !biz ? (
        <p className="mx-4 rounded-xl bg-background p-4">{t(posterUi.notAllowed)}</p>
      ) : (
        <>
          <p className="mx-auto max-w-md px-4 pb-2 text-sm text-muted-foreground print:hidden">
            {t(posterUi.printHint)}
          </p>
          <article className="poster mx-auto mb-8 max-w-md space-y-3 rounded-2xl border-4 border-primary bg-white p-5 text-center text-black print:mb-0 print:max-w-none print:space-y-2 print:rounded-none print:border-0 print:p-0">
            <p className="text-sm font-bold uppercase tracking-wide text-primary">Rx Fingertip</p>
            <h1 className="break-words text-2xl font-bold print:text-xl">{biz.businesses?.legal_name}</h1>
            <div lang="te">
              <p className="text-xl font-bold">{posterUi.headline.te}</p>
            </div>
            <p lang="en" className="text-lg font-semibold">
              {posterUi.headline.en}
            </p>
            <div
              role="img"
              aria-label={t(psUi.qrAlt).replace("{shop}", biz.businesses?.legal_name ?? "")}
              className="mx-auto w-64 max-w-full print:w-48"
              dangerouslySetInnerHTML={{ __html: qrSvg(url, 8) }}
            />
            <ol className="space-y-2 text-left print:space-y-1">
              {POSTER_STEPS.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span lang="te" className="block font-bold">
                      {s.te}
                    </span>
                    <span lang="en" className="block text-sm">
                      {s.en}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="rounded-xl border-2 border-dashed border-black p-2">
              <p className="text-sm">
                <span lang="te">{posterUi.orCode.te}</span> /{" "}
                <span lang="en">{posterUi.orCode.en}</span>
              </p>
              <p className="font-mono text-3xl font-bold tracking-widest">
                {prettyCode(code.data!)}
              </p>
            </div>
            <p className="text-xs">
              <span lang="te">{posterUi.free.te}</span>
              <br />
              <span lang="en">{posterUi.free.en}</span>
            </p>
          </article>
        </>
      )}
    </div>
  );
}
