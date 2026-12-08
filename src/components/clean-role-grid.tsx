import { Link } from "@tanstack/react-router";
import { LucideIcon } from "lucide-react";
import { getColorForRole, type RoleKey } from "@/lib/role-colors";

export interface GridItem {
  id: string;
  name: string;
  icon: LucideIcon;
  href: string;
  comingSoon?: boolean;
}

interface CleanRoleGridProps {
  items: GridItem[];
  role: RoleKey;
  columns?: number;
}

export function CleanRoleGrid({ items, role, columns = 2 }: CleanRoleGridProps) {
  const color = getColorForRole(role);
  const gridClass = columns === 2 ? "grid-cols-2" : "grid-cols-3";

  return (
    <div className={`grid ${gridClass} gap-4 p-4`}>
      {items.map((item) => {
        const Icon = item.icon;

        if (item.comingSoon) {
          return (
            <div
              key={item.id}
              className={`aspect-square rounded-lg border-2 ${color.border} bg-black/40 flex flex-col items-center justify-center p-4 opacity-50`}
            >
              <Icon className={`w-8 h-8 ${color.text} mb-2`} />
              <span className="text-sm font-medium text-center text-white">{item.name}</span>
              <span className="text-xs text-gray-400 mt-1">Coming soon</span>
            </div>
          );
        }

        return (
          <Link
            key={item.id}
            to={item.href}
            className={`aspect-square rounded-lg border-2 ${color.border} hover:bg-black/60 bg-black/40 flex flex-col items-center justify-center p-4 transition-colors`}
          >
            <Icon className={`w-8 h-8 ${color.text} mb-2`} />
            <span className="text-sm font-medium text-center text-white">{item.name}</span>
          </Link>
        );
      })}
    </div>
  );
}
