// Route-level gate for platform-admin pages (security correction, 7 Dec 2026). The database already re-checks every
// admin action (is_platform_owner inside each admin RPC); this stops the page itself from rendering or starting any
// admin query for anyone else, so an ordinary user sees one plain refusal and nothing of the admin screen.
import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";

const refusal = { en: "This page is for the platform administrator only.", te: "ఈ పేజీ నిర్వాహకుడికి మాత్రమే." };

export function PlatformOwnerOnly({ children }: { children: ReactNode }) {
  const { isOwner, checking } = usePlatformOwner();
  const { t } = useLang();
  if (checking) return <Loader2 className="mx-auto mt-10 size-8 animate-spin text-primary" aria-label="…" />;
  if (!isOwner) return <p role="alert" className="m-4 rounded-xl border-2 p-4 text-lg">{t(refusal)}</p>;
  return <>{children}</>;
}
