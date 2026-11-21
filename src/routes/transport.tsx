import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Ambulance, ArrowLeft, Car, Hospital, Phone, Truck } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { useAppManifest } from "@/components/app-install";
import { Group, HospitalNumbers } from "@/components/transport-content";
import { TripVoice, TripsWaiting } from "@/components/transport-trips";
import { useCareListings } from "@/hooks/use-care-listings";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import { sideList } from "@/lib/care-listings";

// Rx Transport (owner, 21 Nov 2026: "plain app for laymen… only after login details… voice and simple tap… no dark
// colours"). Four big tiles, one word each. 108/102 work without sign-in (safety); lists open after sign-in.
const BRAND = { name: { en: "Rx Transport", te: "Rx రవాణా" }, to: "/transport" as const };
type Tile = "auto" | "goods" | "ambulance" | "hospital";
const p = (en: string, te: string) => ({ en, te });
const TILES: { id: Tile; label: { en: string; te: string }; tone: string; Icon: typeof Car }[] = [
  { id: "auto", label: p("Auto", "ఆటో"), tone: "bg-[#fff1df] text-[#9a5b12]", Icon: Car },
  {
    id: "goods",
    label: p("Goods vehicle", "సరుకు వాహనం"),
    tone: "bg-[#e7f4ec] text-[#2f7a50]",
    Icon: Truck,
  },
  {
    id: "ambulance",
    label: p("Ambulance", "అంబులెన్స్"),
    tone: "bg-[#fde8e6] text-[#b4473b]",
    Icon: Ambulance,
  },
  {
    id: "hospital",
    label: p("Hospital", "ఆసుపత్రి"),
    tone: "bg-[#e6effb] text-[#36609e]",
    Icon: Hospital,
  },
];

export const Route = createFileRoute("/transport")({
  head: () => ({
    meta: [
      { title: "Rx Transport" },
      { name: "description", content: "Auto, goods vehicle, ambulance, hospital — tap to call." },
    ],
  }),
  component: TransportPage,
});

function TransportPage() {
  const { t } = useLang();
  useAppManifest("/apps/transport.webmanifest");
  const { session, ready } = useSession();
  const [open, setOpen] = useState<Tile | null>(null);
  if (open)
    return (
      <SiteShell brand={BRAND}>
        <Detail
          tile={open}
          signedIn={!!session}
          userId={session?.user.id ?? ""}
          ready={ready}
          back={() => setOpen(null)}
        />
      </SiteShell>
    );
  return (
    <SiteShell brand={BRAND}>
      <div className="mx-auto max-w-md px-4 pt-6">
        {session && <TripVoice userId={session.user.id} />}
      </div>
      <div className="mx-auto grid max-w-md grid-cols-2 gap-4 px-4 py-6">
        {TILES.map(({ id, label, tone, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setOpen(id)}
            className={`flex aspect-square flex-col items-center justify-center gap-3 rounded-3xl ${tone} text-xl font-bold shadow-sm`}
          >
            <Icon aria-hidden className="h-14 w-14" />
            {t(label)}
          </button>
        ))}
      </div>
    </SiteShell>
  );
}

function Detail({
  tile,
  signedIn,
  userId,
  ready,
  back,
}: {
  tile: Tile;
  signedIn: boolean;
  userId: string;
  ready: boolean;
  back: () => void;
}) {
  const { t } = useLang();
  const data = useCareListings();
  const rows = data.data ?? [];
  const label = TILES.find((x) => x.id === tile)!.label;
  const call = (n: string, l: { en: string; te: string }) => (
    <a
      href={telHref(n) ?? undefined}
      className="flex min-h-16 items-center gap-3 rounded-2xl bg-[#fde8e6] px-4 text-[#9c3a30]"
    >
      <Phone aria-hidden className="h-6 w-6" />
      <span className="text-3xl font-bold">{n}</span>
      <span className="font-semibold">{t(l)}</span>
    </a>
  );
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-6">
      <button
        type="button"
        onClick={back}
        className="flex min-h-12 items-center gap-2 rounded-full border px-4 font-semibold"
      >
        <ArrowLeft aria-hidden className="h-5 w-5" />
        {t(p("Back", "వెనక్కి"))}
      </button>
      <h1 className="font-display text-3xl font-semibold">{t(label)}</h1>
      {tile === "ambulance" && (
        <div className="space-y-3">
          {call("108", p("Free", "ఉచితం"))}
          {call("102", p("Mother & child", "తల్లి & బిడ్డ"))}
        </div>
      )}
      {!ready ? null : !signedIn ? (
        <Link
          to="/auth"
          search={{ next: "/transport" }}
          className="flex min-h-14 items-center justify-center rounded-2xl bg-primary px-4 text-lg font-bold text-primary-foreground"
        >
          {t(p("Sign in to see numbers", "నంబర్లు చూడటానికి సైన్ ఇన్"))}
        </Link>
      ) : tile === "hospital" ? (
        <HospitalNumbers />
      ) : tile === "auto" ? (
        <>
          <h2 className="font-display text-2xl font-semibold">
            {t(p("Passengers waiting", "వేచి ఉన్న ప్రయాణికులు"))}
          </h2>
          <TripsWaiting userId={userId} />
          <h2 className="pt-4 font-display text-2xl font-semibold">{t(p("Autos", "ఆటోలు"))}</h2>
          <Group
            icon={null}
            title=""
            rows={sideList(rows, "transport", 50)}
            loading={data.isPending}
            link="transport"
          />
        </>
      ) : (
        <Group
          icon={null}
          title=""
          rows={sideList(
            rows,
            tile === "goods" ? "heavy_vehicle" : "ambulance",
            50,
          )}
          loading={data.isPending}
          link={tile === "ambulance" ? "emergency" : "transport"}
        />
      )}
    </div>
  );
}
