import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { onReaderState, type ReaderState } from "@/lib/label-reader";
import { checkUi as u } from "@/lib/photo-check";

/** A quiet line on every screen while the background reader works, so the chemist can carry on with other jobs. */
export function ReadingPill() {
  const { t } = useLang();
  const { session } = useSession();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [s, setS] = useState<ReaderState | null>(null);
  useEffect(() => onReaderState(setS), []);
  // Only the reader of the person signed in now, and not on Check & confirm itself (that page shows it all).
  if (!s || !session || s.user !== session.user.id || path === "/photo-check") return null;
  if (!s.active && !s.paused) return null;
  return (
    <div role="status" className="border-b bg-muted/70">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-1.5 text-sm">
        <span>{s.paused ? t(u.paused) : `${t(u.background)}: ${s.left} ${t(u.left)}`}</span>
        <Link to="/photo-check" className="min-h-9 shrink-0 content-center font-semibold text-primary underline">{t(u.openCheck)}</Link>
      </div>
    </div>
  );
}
