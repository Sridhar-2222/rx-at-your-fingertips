// Role-based color system for all apps
export const roleColors = {
  chemist: {
    primary: "#17a2b8",      // Teal - medicine
    light: "#20c997",
    dark: "#0c5460",
    name: "Rx Chemist",
    bg: "bg-cyan-600",
    text: "text-cyan-400",
    border: "border-cyan-500",
  },
  distributor: {
    primary: "#ff9800",      // Orange - supply
    light: "#ffb74d",
    dark: "#e65100",
    name: "Rx Distributor",
    bg: "bg-orange-600",
    text: "text-orange-400",
    border: "border-orange-500",
  },
  hospital: {
    primary: "#2196f3",      // Blue - healthcare
    light: "#64b5f6",
    dark: "#1565c0",
    name: "Rx Hospital",
    bg: "bg-blue-600",
    text: "text-blue-400",
    border: "border-blue-500",
  },
  clinic: {
    primary: "#2196f3",      // Blue - same as hospital
    light: "#64b5f6",
    dark: "#1565c0",
    name: "Rx Doctor",
    bg: "bg-blue-600",
    text: "text-blue-400",
    border: "border-blue-500",
  },
  patient: {
    primary: "#4caf50",      // Green - wellness
    light: "#81c784",
    dark: "#2e7d32",
    name: "Rx Patient",
    bg: "bg-green-600",
    text: "text-green-400",
    border: "border-green-500",
  },
  doctor: {
    primary: "#9c27b0",      // Purple - clinical
    light: "#ba68c8",
    dark: "#6a1b9a",
    name: "Rx Doctor",
    bg: "bg-purple-600",
    text: "text-purple-400",
    border: "border-purple-500",
  },
  admin: {
    primary: "#f44336",      // Red - authority
    light: "#ef5350",
    dark: "#c62828",
    name: "Bharose Admin",
    bg: "bg-red-600",
    text: "text-red-400",
    border: "border-red-500",
  },
} as const;

export type RoleKey = keyof typeof roleColors;

export function getColorForRole(role: RoleKey | string) {
  return roleColors[role as RoleKey] || roleColors.chemist;
}

export function roleThemeClass(role: RoleKey | string) {
  const color = getColorForRole(role);
  return {
    primary: color.primary,
    bg: color.bg,
    text: color.text,
    border: color.border,
    bgGradient: `linear-gradient(135deg, ${color.dark} 0%, ${color.primary} 100%)`,
  };
}
