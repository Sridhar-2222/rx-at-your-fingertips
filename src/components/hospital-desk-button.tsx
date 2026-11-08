import { Link } from "@tanstack/react-router";
import { Building2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { ui } from "@/lib/hospital-desk";

/** Big button to the Hospital desk (departments, OP, Lab, Radiology, Pharmacy, IP, follow-ups). */
export function HospitalDeskButton() {
  const { t } = useLang();
  return (
    <Link
      to="/hospital-desk"
      className="flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-primary text-xl font-bold text-primary-foreground"
    >
      <Building2 aria-hidden className="h-6 w-6" /> {t(ui.button)}
    </Link>
  );
}
