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
import { sliceGroups } from "@/lib/job-slices";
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

/** Small jobs are visible separately; unbuilt jobs stay in an optional planning fold. */
export function ReachGrid({ kind }: { kind: string | null | undefined }) {
  const { t } = useLang();
  const groups = sliceGroups(kind);
  if (!groups.length) return null;
  return (
    <nav aria-label={t(homeUi.whatToDo)} className="space-y-5">
      <h2 className="text-lg font-semibold text-muted-foreground">{t(benefitUi.choose)}</h2>
      {groups.map((group) => {
        const ready = group.jobs.filter((job) => job.to);
        const planned = group.jobs.filter((job) => !job.to);
        return (
          <section key={group.id} aria-labelledby={group.id + "-heading"} className="space-y-2">
            <h3 id={group.id + "-heading"} className="font-bold text-primary">{t(group.title)}</h3>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ready.map((job) => (
                <li key={job.id} className="min-w-0">
                  <Link to={job.to!} search={job.search}
                    className="flex min-h-16 h-full items-center rounded-xl border-2 border-primary/20 bg-card px-4 py-3 text-lg font-semibold text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {t(job.title)}
                  </Link>
                </li>
              ))}
            </ul>
            {planned.length > 0 && <details className="rounded-xl border p-3 text-sm">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t({ en: "Planned jobs", te: "తరువాత సిద్ధం చేసే పనులు" })} ({planned.length})</summary>
              <ul className="space-y-2">{planned.map((job) => <li key={job.id}>{t(job.title)} · {t({ en: "Not built yet", te: "ఇంకా సిద్ధం కాలేదు" })}</li>)}</ul>
            </details>}
          </section>
        );
      })}
    </nav>
  );
}
