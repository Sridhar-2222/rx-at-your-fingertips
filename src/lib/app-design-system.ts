// App-wide design system - applies to ALL screens, not just home
import { roleColors, type RoleKey } from "./role-colors";

export interface AppDesignConfig {
  role: RoleKey;
  color: (typeof roleColors)[RoleKey];
  gridLayout: "2x2" | "2x3" | "2x5" | "3x3";
  iconSize: "sm" | "md" | "lg";
  spacing: "compact" | "normal" | "spacious";
}

export const appDesignConfigs: Record<RoleKey, AppDesignConfig> = {
  chemist: {
    role: "chemist",
    color: roleColors.chemist,
    gridLayout: "2x5",
    iconSize: "md",
    spacing: "compact",
  },
  distributor: {
    role: "distributor",
    color: roleColors.distributor,
    gridLayout: "2x3",
    iconSize: "md",
    spacing: "normal",
  },
  hospital: {
    role: "hospital",
    color: roleColors.hospital,
    gridLayout: "2x3",
    iconSize: "md",
    spacing: "normal",
  },
  clinic: {
    role: "clinic",
    color: roleColors.clinic,
    gridLayout: "2x3",
    iconSize: "md",
    spacing: "normal",
  },
  patient: {
    role: "patient",
    color: roleColors.patient,
    gridLayout: "2x4",
    iconSize: "md",
    spacing: "normal",
  },
  doctor: {
    role: "doctor",
    color: roleColors.doctor,
    gridLayout: "2x3",
    iconSize: "md",
    spacing: "normal",
  },
  admin: {
    role: "admin",
    color: roleColors.admin,
    gridLayout: "3x3",
    iconSize: "lg",
    spacing: "spacious",
  },
};

export function getAppDesign(role: RoleKey) {
  return appDesignConfigs[role] || appDesignConfigs.chemist;
}

// Tailwind classes for grid layouts
export function gridLayoutClass(layout: string): string {
  const layouts: Record<string, string> = {
    "2x2": "grid-cols-2",
    "2x3": "grid-cols-2",
    "2x4": "grid-cols-2",
    "2x5": "grid-cols-2",
    "3x3": "grid-cols-3",
  };
  return layouts[layout] || "grid-cols-2";
}

// Icon size classes
export function iconSizeClass(size: string): string {
  const sizes: Record<string, string> = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-10 h-10",
  };
  return sizes[size] || "w-8 h-8";
}

// Spacing classes
export function spacingClass(spacing: string): string {
  const spacings: Record<string, string> = {
    compact: "gap-3 p-2",
    normal: "gap-4 p-4",
    spacious: "gap-6 p-6",
  };
  return spacings[spacing] || "gap-4 p-4";
}

// Global app styles - apply to SiteShell header
export function getAppHeaderStyle(role: RoleKey) {
  const config = getAppDesign(role);
  return {
    background: `linear-gradient(135deg, ${config.color.dark} 0%, ${config.color.primary} 100%)`,
    borderBottom: `3px solid ${config.color.primary}`,
  };
}

// Apply to all buttons in app
export function getButtonStyle(role: RoleKey) {
  const config = getAppDesign(role);
  return {
    className: `bg-gradient-to-r from-${config.color.dark} to-${config.color.primary} border-${config.color.primary}`,
  };
}
