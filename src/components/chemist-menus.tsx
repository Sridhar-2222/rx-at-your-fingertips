import { useEffect, useRef } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  FolderLock,
  Globe,
  House,
  Package,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { chemistFeatureId, featureUi } from "@/lib/features";
import { MedicineSearch } from "@/components/medicine-search";
import { LocalVideoPlayer } from "@/components/local-video-player";
import {
  CHEMIST_MENUS,
  SCREEN_NAME,
  menuFromHash,
  menuUi,
  readyCount,
  type ChemistMenu,
  type MenuKey,
} from "@/lib/chemist-menus";

const ICON: Record<MenuKey, LucideIcon> = {
  patient: Users,
  stockist: Truck,
  stock: Package,
  billing: Receipt,
  purchase: ShoppingCart,
  vault: FolderLock,
  reports: TrendingUp,
  rx: FileText,
  globe: Globe,
};

/** Chemist home: nine big menu tiles (3 × 3). A tile opens its submenu at /pharmacy#<key>. */
export function ChemistMenus() {
  const location = useLocation();
  const menu = menuFromHash(location.hash);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (menu) top.current?.scrollIntoView({ block: "start" });
  }, [menu]);
  return (
    <div ref={top} className="scroll-mt-4">
      {menu ? <SubMenu menu={menu} /> : <Dashboard />}
    </div>
  );
}

function Dashboard() {
  const { t } = useLang();
  return (
    <div className="space-y-5">
      <MedicineSearch />
      <nav aria-label={t(menuUi.dashboard)}>
        <ul className="grid grid-cols-3 gap-2 sm:gap-3">
          {CHEMIST_MENUS.map((m) => {
            const Icon = ICON[m.key];
            return (
              <li key={m.key} className="min-w-0">
                <Link
                  to="/pharmacy"
                  hash={m.key}
                  className="flex h-full min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-border bg-background px-1.5 py-3 text-center hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-36"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Icon aria-hidden className="h-6 w-6" strokeWidth={2.25} />
                  </span>
                  <span className="text-[13px] font-extrabold leading-tight break-words text-primary sm:text-base">
                    {t(m.title)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <Link
        to="/features"
        className="flex min-h-12 items-center justify-between gap-2 rounded-xl border-2 border-border px-4 font-bold text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t(featureUi.allLink)}
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
      </Link>
      <LocalVideoPlayer />
    </div>
  );
}

function SubMenu({ menu }: { menu: ChemistMenu }) {
  const { t } = useLang();
  const Icon = ICON[menu.key];
  return (
    <section aria-labelledby="submenu-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/pharmacy"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-bold text-primary hover:underline"
        >
          <ArrowLeft aria-hidden className="h-5 w-5" />
          {t(menuUi.back)}
        </Link>
        <Link
          to="/pharmacy"
          aria-label={t(menuUi.dashboard)}
          className="grid h-11 w-11 place-items-center rounded-full border-2 border-border text-primary hover:border-primary"
        >
          <House aria-hidden className="h-5 w-5" />
        </Link>
      </div>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <Icon aria-hidden className="h-6 w-6" strokeWidth={2.25} />
        </span>
        <div className="min-w-0">
          <h3 id="submenu-title" className="text-2xl font-extrabold leading-tight text-primary">
            {t(menu.title)}
          </h3>
          <p className="text-sm text-muted-foreground">
            {t(menu.hint)} · {readyCount(menu)}/{menu.items.length} {t(menuUi.ready)}
          </p>
        </div>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {menu.items.map((item) => (
          <li key={item.title.en}>
            <Link
              to="/feature/$role/$id"
              params={{ role: "chemist", id: chemistFeatureId(menu.key, item.title.en) }}
              className={
                item.to
                  ? "flex min-h-16 items-center gap-3 rounded-xl border-2 border-primary/30 bg-background p-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  : "flex min-h-16 items-center gap-3 rounded-xl border-2 border-dashed border-border bg-muted/40 p-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              }
            >
              <span className="min-w-0 flex-1">
                <span className={item.to ? "block text-lg font-bold leading-snug text-primary" : "block text-lg font-bold leading-snug text-muted-foreground"}>
                  {t(item.title)}
                </span>
                <span className="block text-sm leading-snug text-muted-foreground">
                  {item.to ? `${t(menuUi.opens)}: ${t(SCREEN_NAME[item.to])}` : t(menuUi.notBuilt)}
                </span>
              </span>
              <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
