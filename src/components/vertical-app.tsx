import { HomeAction } from "@/components/home-action";
import { benefitUi } from "@/lib/benefit-navigation";
import { HospitalDeskButton } from "@/components/hospital-desk-button";
import { VaultButton } from "@/components/vault-button";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Copy, LogIn, Share2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { SayIt } from "@/components/say-it";
import { ReachGrid } from "@/components/reach-grid";
import { VideoPlayerBox } from "@/components/video-player-box";
import { SpecialDrugReminder } from "@/components/special-drug-reminder";
import { useMyShops } from "@/hooks/use-my-shops";
import { useSession } from "@/hooks/use-session";
import { authUi } from "@/lib/auth-content";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import {
  saveVertical,
  verticalForwardText,
  verticalKind,
  verticalName,
  verticalUi as u,
  verticalUrl,
  verticalPath,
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

const chemistJobs = [
  { to: "/photo-batch", label: { en: "Product photos", te: "మందుల ఫోటోలు" } },
  { to: "/purchase-invoice", label: { en: "Upload purchase bill", te: "కొనుగోలు బిల్లు అప్‌లోడ్" } },
  { to: "/sales-bill", label: { en: "Record sale", te: "అమ్మకం నమోదు" } },
  { to: "/shortages", label: { en: "Order missing stock", te: "కొరత మందులు ఆర్డర్" } },
  { to: "/stock-records", label: { en: "Find stock", te: "స్టాక్ వెతకండి" } },
  { to: "/rx-reading", label: { en: "Read prescription", te: "ప్రిస్క్రిప్షన్ చదవండి" } },
  { to: "/special-drugs", label: { en: "Special category products", te: "ప్రత్యేక వర్గం మందులు" } },
] as const;

function ChemistSpecialReminders({ userId }: { userId: string }) {
  const shops = useMyShops();
  return (
    <div className="mx-auto max-w-2xl space-y-2 px-4">
      {shops.data?.filter((shop) => shop.businesses?.kind === "chemist").map((shop) => (
        <SpecialDrugReminder key={shop.business_id} businessId={shop.business_id} userId={userId} />
      ))}
    </div>
  );
}

/** One vertical's own app: its name, its buttons only, sign-in, and forward. Signed-in people stay in the chosen app. */
export function VerticalApp({ v }: { v: Vertical }) {
  const { t } = useLang();
  const { session, ready } = useSession();
  // This URL is the selected app home, including when the person is already signed in.
  // Choosing a role never changes account type or grants access to its business records.
  useEffect(() => { saveVertical(v); }, [v]);
  if (v === "chemist") return (
    <SiteShell>
      <nav aria-label={t(verticalName.chemist)} className="mx-auto grid max-w-2xl grid-cols-2 gap-3 px-4 py-6">
        {chemistJobs.map(({ to, label }) => (
          <Link key={to} to={to} className="flex min-h-20 items-center justify-center rounded-xl border-2 border-primary px-3 text-center font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring">
            {t(label)}
          </Link>
        ))}
      </nav>
      {session && <ChemistSpecialReminders key={session.user.id} userId={session.user.id} />}
    </SiteShell>
  );
  const kind = verticalKind[v] ?? "patient";
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-primary">{t(verticalName[v])}</h1>
        </div>
        <HomeAction title={benefitUi.ask} icon="voice"><SayIt kind={kind} /></HomeAction>
        <ReachGrid kind={kind} />
        <VaultButton />
        {(v === "hospital" || v === "doctor") && <HospitalDeskButton />}
        {ready && !session && <Link
          to="/auth"
          search={{ next: verticalPath(v) }}
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          <LogIn className="h-5 w-5" aria-hidden /> {t(authUi.signIn)}
        </Link>}
        <VideoPlayerBox />
        <ForwardApp v={v} />
      </div>
    </SiteShell>
  );
}

