import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { ccUi, normCode, savePending } from "@/lib/chemist-code";

// The link a chemist sends (…/c/MEGA-4821). It keeps the code on this phone and opens My chemist, which asks the
// person to sign in first if needed. Nothing is looked up or saved here.
export const Route = createFileRoute("/c/$code")({
  ssr: false,
  head: () => ({ meta: [{ title: "My chemist — Fingertip" }, { name: "robots", content: "noindex" }] }),
  component: CodeLinkPage,
});

function CodeLinkPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { code: raw } = Route.useParams();
  useEffect(() => {
    const code = normCode(raw);
    if (code) savePending(code);
    void navigate({ to: "/my-chemist", replace: true });
  }, [raw, navigate]);
  return <SiteShell><p className="mx-auto max-w-3xl px-4 py-8 text-lg font-semibold">{t(ccUi.opening)}</p></SiteShell>;
}
