import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { useAppManifest } from "@/components/app-install";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { botChatWith } from "@/lib/bot-only";
import {
  normalizeCode,
  CHEMIST_DOOR_WORD,
  MEDICINE_MANIFEST,
  clearPendingCode,
  savePendingCode,
  prettyCode,
  psErrorText,
  psUi,
} from "@/lib/patient-shops";

// Public landing page for a shop's join link (shared on WhatsApp; also the QR code target when
// QR_JOIN_ENABLED). Shows the shop name; joining needs sign-in + consent.
export const Route = createFileRoute("/join/$code")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Join a chemist shop — Rx Fingertip" },
      {
        name: "description",
        content: "Join your chemist shop on Rx Fingertip to send medicine lists before you visit.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { t } = useLang();
  useAppManifest(MEDICINE_MANIFEST); // "Add to home screen" from a shop's link installs Bharose Medicine
  const navigate = useNavigate();
  const { code: raw } = Route.useParams();
  const code = normalizeCode(raw);
  const { session, ready } = useSession();
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const shop = useQuery({
    queryKey: ["join-preview", code],
    enabled: !!code,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("preview_join_code", { p_code: code! });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });

  // Only retain a code after the server confirms it belongs to a shop. A code with valid\n  // formatting is not necessarily a valid invitation.
  useEffect(() => {
    if (!code || !ready || session || !shop.data) return;
    savePendingCode(code);
  }, [code, ready, session, shop.data]);

  async function join() {
    if (!code) return;
    setBusy(true);
    setErr(null);
    const { error } = await supabase.rpc("join_shop", { p_code: code, p_consent: consent });
    setBusy(false);
    if (error) {
      setErr(t(psErrorText(error.message)));
      return;
    }
    clearPendingCode();
    navigate({ to: "/my-shops" });
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-md space-y-4 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary">{t(psUi.joinTitle)}</h1>
        {!code || shop.data === null ? (
          <p
            role="alert"
            className="rounded-xl border-2 border-destructive p-3 font-semibold text-destructive"
          >
            {t(psErrorText("bad_code"))}
          </p>
        ) : shop.isPending ? (
          <p aria-live="polite">{t(psUi.checking)}</p>
        ) : shop.error ? (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">{t(psUi.loadFailed)}</p>
            <button
              type="button"
              onClick={() => shop.refetch()}
              className="min-h-11 rounded-lg border-2 px-4 font-semibold"
            >
              {t(psUi.retry)}
            </button>
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border-2 bg-card p-4">
            <p>{t(psUi.shopFor)}</p>
            <p className="break-words text-2xl font-bold">{shop.data.shop_name}</p>
            <p className="font-mono text-lg tracking-widest">{prettyCode(code)}</p>
            {!ready ? null : session ? (
              <>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0"
                  />
                  {t(psUi.joinConsent)}
                </label>
                {err && (
                  <p role="alert" className="text-destructive">
                    {err}
                  </p>
                )}
                <button
                  type="button"
                  disabled={busy || !consent}
                  onClick={join}
                  className="min-h-12 w-full rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-50"
                >
                  {t(psUi.join)}
                </button>
              </>
            ) : (
              <>
                {/* One loop (owner, Approve G): sign in through WhatsApp. The bot answers MY CHEMIST with a signed-in link to
                    My shops, where this saved code is waiting. Email sign-in stays as the backup below. */}
                <a
                  href={botChatWith(CHEMIST_DOOR_WORD)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground"
                >
                  <span aria-hidden="true">📲</span>
                  {t(psUi.joinOnWhatsApp)}
                </a>
                <Link
                  to="/auth"
                  search={{ next: "/my-shops" }}
                  className="flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-primary font-semibold text-primary"
                >
                  {t(psUi.signInToJoin)}
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </SiteShell>
  );
}
