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
import { type ReachIcon } from "@/lib/reach-home";
import { benefitUi } from "@/lib/benefit-navigation";
import { sliceGroups } from "@/lib/job-slices";
import { homeUi } from "@/lib/role-home";
import { getColorForRole, type RoleKey } from "@/lib/role-colors";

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

/** Home shows groups; each group has its own URL and job page. */
export function ReachGrid({ kind, role = "chemist" }: { kind: string | null | undefined; role?: RoleKey }) {
  const { t } = useLang();
  const color = getColorForRole(role);
  const groups = sliceGroups(kind).filter((group) => group.jobs.some((job) => job.to));
  if (!groups.length) return null;
  return (
    <nav aria-label={t(homeUi.whatToDo)} className="space-y-3">
      <h2 className="text-lg font-semibold text-muted-foreground">{t(benefitUi.choose)}</h2>
      {kind === "chemist" && <div className="grid gap-2">
        {([
          ["/shop-stock", { en: "Upload stock photos", te: "స్టాక్ ఫోటోలు అప్‌లోడ్ చేయండి" }],
          ["/purchase-invoice", { en: "Upload purchase bill", te: "కొనుగోలు బిల్లు అప్‌లోడ్ చేయండి" }],
          ["/simple", { en: "Upload shortage-list photo", te: "కొరత జాబితా ఫోటో అప్‌లోడ్ చేయండి" }],
        ] as const).map(([to, label]) => (
          <Link key={to} to={to} className={`flex min-h-16 items-center rounded-xl px-4 py-3 text-lg font-bold text-white ${color.bg}`}>
            {t(label)}
          </Link>
        ))}
      </div>}
      <ul className="grid grid-cols-2 gap-3">
        {groups.map((group) => (
          <li key={group.id} className="min-w-0">
            <Link to="/jobs/$group" params={{ group: group.id }}
              className={`flex min-h-24 h-full items-center justify-center rounded-xl border-2 ${color.border} bg-black/40 px-3 py-4 text-center text-lg font-semibold ${color.text} hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors`}>
              {t(group.title)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
