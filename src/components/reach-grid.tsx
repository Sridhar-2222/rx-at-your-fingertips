import { Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Boxes,
  Building2,
  Calculator,
  ChartColumn,
  ClipboardList,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  HeartPulse,
  Hospital,
  LifeBuoy,
  Megaphone,
  Pill,
  Receipt,
  ShoppingCart,
  Stethoscope,
  Store,
  Truck,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { reachColumns, visibleReachAreas, type ReachIcon } from "@/lib/reach-home";
import { areaBenefit, benefitUi, itemSearch } from "@/lib/benefit-navigation";
import { homeUi } from "@/lib/role-home";

export const REACH_ICONS: Record<ReachIcon, LucideIcon> = {
  users: Users,
  megaphone: Megaphone,
  building: Building2,
  wallet: Wallet,
  store: Store,
  boxes: Boxes,
  truck: Truck,
  receipt: Receipt,
  "shopping-cart": ShoppingCart,
  "arrow-left-right": ArrowLeftRight,
  folder: FolderOpen,
  "bar-chart": ChartColumn,
  calculator: Calculator,
  "file-text": FileText,
  hospital: Hospital,
  pill: Pill,
  "heart-pulse": HeartPulse,
  "life-buoy": LifeBuoy,
  "graduation-cap": GraduationCap,
  clipboard: ClipboardList,
  stethoscope: Stethoscope,
  globe: Globe,
  "user-cog": UserCog,
};

const COLS = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" } as const;

/** The role's Reach buttons as a grid of large tiles (3 × 3 for nine, one full-width tile for the doctor). */
export function ReachGrid({ kind }: { kind: string | null | undefined }) {
  const { t } = useLang();
  const areas = visibleReachAreas(kind);
  if (areas.length === 0) return null;
  const cols = areas.length === 1 ? 1 : 2;
  const single = cols === 1;
  return (
    <nav aria-label={t(homeUi.whatToDo)}>
      <h2 className="mb-3 text-lg font-semibold text-muted-foreground">{t(benefitUi.choose)}</h2>
      <ul className={`grid gap-3 ${COLS[cols]}`}>
        {areas.map((a) => {
          const Icon = REACH_ICONS[a.icon];
          const actions = a.items.filter((i) => i.to);
          const direct = actions.length === 1 ? actions[0] : null;
          return (
            <li key={a.id} className="min-w-0">
              <Link
                to={direct?.to ?? "/reach/$area"}
                search={direct ? itemSearch(a, direct) : {}}
                params={{ area: a.id }}
                className={`flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-primary/15 bg-card text-center shadow-sm transition hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${single ? "min-h-40 p-6" : "min-h-36 p-3 sm:min-h-40 sm:p-4"}`}
              >
                <span
                  className={`flex items-center justify-center rounded-full bg-primary/10 text-primary ${single ? "h-16 w-16" : "h-11 w-11 sm:h-12 sm:w-12"}`}
                >
                  <Icon aria-hidden className={single ? "h-9 w-9" : "h-6 w-6"} />
                </span>
                <span
                  className={`block break-words font-bold leading-tight text-primary ${single ? "text-2xl" : "text-base sm:text-lg"}`}
                >
                  {t(areaBenefit(a))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

