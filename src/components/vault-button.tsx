import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { vaultUi } from "@/lib/vault-hub";

/** The big Vault button shown in every app (chemist, distributor, patient, doctor, hospital). */
export function VaultButton() {
  const { t } = useLang();
  return (
    <Link
      to="/vault"
      className="flex min-h-16 items-center justify-center gap-3 rounded-2xl border-2 border-primary bg-primary/5 text-xl font-bold text-primary"
    >
      <Lock aria-hidden className="h-6 w-6" /> {t(vaultUi.button)}
    </Link>
  );
}
