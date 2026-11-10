import { HomeAction } from "@/components/home-action";
import { benefitUi } from "@/lib/benefit-navigation";
import { HospitalDeskButton } from "@/components/hospital-desk-button";
import { VaultButton } from "@/components/vault-button";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Copy, LogIn, Share2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { SayIt } from "@/components/say-it";
import { ReachGrid } from "@/components/reach-grid";
import { VideoPlayerBox } from "@/components/video-player-box";
import { supabase } from "@/integrations/supabase/client";
import { authUi } from "@/lib/auth-content";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import {
  saveVertical,
  verticalBlurb,
  verticalForwardText,
  verticalKind,
  verticalName,
  verticalUi as u,
  verticalUrl,
  type Vertical,
} from "@/lib/verticals";

/** Forward one vertical's app: Share list / WhatsApp, or copy the link. */
export function ForwardApp({ v, compact = false }: { v: Vertical; compact?: boolean }) {
  const { t, lang } = useLang();
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  return (
    <div className={compact ? "flex flex-wrap gap-2" : "grid grid-cols-1 gap-2 sm:grid-cols-2"}>
      <button
        type="button"
        onClick={() => void shareText(verticalForwardText(v, lang, origin))}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 font-bold text-white"
      >
        <Share2 className="h-5 w-5" aria-hidden /> {t(u.forward)}
      </button>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(verticalUrl(v, origin)).then(() => setCopied(true));
        }}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-primary px-4 font-semibold text-primary"
      >
        <Copy className="h-5 w-5" aria-hidden /> {t(copied ? u.copied : u.copy)}
      </button>
    </div>
  );
}

/** One vertical's own app: its name, its buttons only, sign-in, and forward. Signed-in people go to their home. */
export function VerticalApp({ v }: { v: Vertical }) {
  const { t } = useLang();
  const navigate = useNavigate();
  useEffect(() => {
    saveVertical(v);
    let live = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (live && data.session)
        void navigate({ to: v === "patient" ? "/my-health" : "/pharmacy", replace: true });
    });
    return () => {
      live = false;
    };
  }, [v, navigate]);
  const kind = verticalKind[v] ?? "patient";
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-primary">{t(verticalName[v])}</h1>
          <p>{t(verticalBlurb[v])}</p>
        </div>
        <HomeAction title={benefitUi.ask} icon="voice"><SayIt kind={kind} /></HomeAction>
        <ReachGrid kind={kind} />
        <VaultButton />
        {(v === "hospital" || v === "doctor") && <HospitalDeskButton />}
        <Link
          to="/auth"
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          <LogIn className="h-5 w-5" aria-hidden /> {t(authUi.signIn)}
        </Link>
        <VideoPlayerBox />
        <p className="rounded-lg bg-secondary p-3 text-sm">{t(u.install)}</p>
        <ForwardApp v={v} />
      </div>
    </SiteShell>
  );
}

