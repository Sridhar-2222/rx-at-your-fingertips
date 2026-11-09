// Joining a business from its QR or code (owner, 9 Nov 2026). The person sees the business's name, logo and tags,
// and joins only by ticking the agreement (link_business with consent). The code is in the path, so it survives
// the sign-in screen.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { useAppManifest } from "@/components/app-install";
import { useLang } from "@/lib/i18n";
import { bizUi as u, cleanCode, joinBusiness, previewBusiness } from "@/lib/biz-app";
import { BizBadge } from "@/components/biz-badge";

export const Route = createFileRoute("/_authenticated/customer-app_/join/$code")({
  head: () => ({ meta: [{ title: "Join — Fingertip Customer" }, { name: "robots", content: "noindex" }] }),
  component: JoinPage,
});

function JoinPage() {
  const { t } = useLang();
  useAppManifest("/apps/customer.webmanifest");
  const { code: raw } = Route.useParams();
  const code = cleanCode(raw);
  const navigate = useNavigate();
  const [agree, setAgree] = useState(false);
  const preview = useQuery({ queryKey: ["biz-app", "preview", code], queryFn: () => previewBusiness(code), enabled: !!code });
  const join = useMutation({ mutationFn: () => joinBusiness(code), onSuccess: () => void navigate({ to: "/customer-app", replace: true }) });
  return (
    <SiteShell>
      <main className="mx-auto max-w-md space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.joinTitle)}</h1>
        {preview.isLoading ? <Loading /> : preview.error ? <LoadFailed onRetry={() => void preview.refetch()} /> : !preview.data ? (
          <p role="alert" className="font-semibold text-destructive">{t(u.notFound)}</p>
        ) : (
          <div className="space-y-4 rounded-2xl border-2 bg-card p-4">
            <div className="flex items-center gap-3">
              <BizBadge b={{ name: preview.data.business_name, logo: preview.data.logo }} size={64} />
              <div className="min-w-0">
                <p className="text-xl font-bold">{preview.data.business_name}</p>
                <p className="text-sm text-muted-foreground">{[preview.data.tags.join(" · "), preview.data.area].filter(Boolean).join(" — ")}</p>
              </div>
            </div>
            <label className="flex items-start gap-3 rounded-xl border-2 border-primary p-3 font-semibold">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-6 w-6 shrink-0" />
              {t(u.agree)}
            </label>
            <button type="button" disabled={!agree || join.isPending} onClick={() => join.mutate()} className="min-h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50">{t(u.join)}</button>
            {join.error && <p role="alert" className="font-semibold text-destructive">{t(u.failed)}</p>}
          </div>
        )}
      </main>
    </SiteShell>
  );
}
