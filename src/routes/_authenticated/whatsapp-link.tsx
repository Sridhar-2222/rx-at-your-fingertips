import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { MessageCircle, Send, ShieldCheck } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { WHATSAPP_BOT_NUMBER } from "@/lib/launch-flags";
import { linkMessageUrl, maskNumber, waLinkUi as w } from "@/lib/wa-link-content";

export const Route = createFileRoute("/_authenticated/whatsapp-link")({
  head: () => ({
    meta: [
      { title: "Use Fingertip on WhatsApp — Rx Fingertip" },
      {
        name: "description",
        content: "Link your WhatsApp to order medicines and save prescriptions by message.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WhatsAppLinkPage,
});

const btn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold disabled:opacity-60";

function WhatsAppLinkPage() {
  const { t } = useLang();
  const qc = useQueryClient();
  const link = useQuery({
    queryKey: ["wa-link"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wa_links")
        .select("wa_number, linked_at")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const getCode = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_wa_link_code");
      if (error) throw error;
      return data;
    },
    onSuccess: (c) => {
      setFailed(false);
      setCode(c);
    },
    onError: () => setFailed(true),
  });
  const unlink = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("unlink_my_whatsapp");
      if (error) throw error;
    },
    onSuccess: () => {
      setFailed(false);
      setCode(null);
      void qc.invalidateQueries({ queryKey: ["wa-link"] });
    },
    onError: () => setFailed(true),
  });

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <BackHome />
        <header className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MessageCircle aria-hidden className="h-8 w-8" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-primary sm:text-3xl">
              {t(w.title)}
            </h1>
            <p className="text-muted-foreground">{t(w.intro)}</p>
          </div>
        </header>

        <section className="space-y-3 rounded-2xl border-2 bg-card p-4" aria-live="polite">
          {link.isLoading ? (
            <Loading />
          ) : link.error ? (
            <LoadFailed onRetry={() => void link.refetch()} />
          ) : link.data ? (
            <>
              <p className="text-lg">
                {t(w.linkedAs)}: <b className="tabular-nums">{maskNumber(link.data.wa_number)}</b>{" "}
                ✅
              </p>
              <p className="text-sm text-muted-foreground">
                {new Date(link.data.linked_at).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Kolkata",
                })}{" "}
                — {t(w.notYou)}
              </p>
              <button
                type="button"
                disabled={unlink.isPending}
                onClick={() => {
                  if (window.confirm(t(w.confirmUnlink))) unlink.mutate();
                }}
                className={`${btn} border-2 border-destructive text-destructive`}
              >
                {t(w.unlink)}
              </button>
            </>
          ) : (
            <>
              <p className="font-semibold">{t(w.notLinked)}</p>
              {code ? (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-muted-foreground">{t(w.yourCode)}</p>
                  <p className="text-4xl font-extrabold tracking-[0.3em] tabular-nums text-primary">
                    {code}
                  </p>
                  <p
                    role="note"
                    className="rounded-xl border-2 border-destructive bg-destructive/10 p-3 text-sm font-semibold text-destructive"
                  >
                    {t(w.neverShare)}
                  </p>
                  <a
                    href={linkMessageUrl(WHATSAPP_BOT_NUMBER, code)}
                    target="_blank"
                    rel="noreferrer"
                    className={`${btn} w-full bg-primary text-primary-foreground`}
                  >
                    <Send aria-hidden className="h-5 w-5" />
                    {t(w.sendCode)}
                  </a>
                  <p className="text-sm text-muted-foreground">{t(w.sendHint)}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void link.refetch()}
                      className={`${btn} border-2 border-primary text-primary`}
                    >
                      {t(w.check)}
                    </button>
                    <button
                      type="button"
                      disabled={getCode.isPending}
                      onClick={() => getCode.mutate()}
                      className={`${btn} border-2 border-input`}
                    >
                      {t(w.newCode)}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={getCode.isPending}
                  onClick={() => getCode.mutate()}
                  className={`${btn} w-full bg-primary text-primary-foreground`}
                >
                  {t(w.getCode)}
                </button>
              )}
            </>
          )}
          {failed && (
            <p role="alert" className="font-semibold text-destructive">
              {t(w.failed)}
            </p>
          )}
        </section>

        <section className="space-y-2 rounded-2xl border bg-card p-4">
          <h2 className="text-lg font-bold text-primary">{t(w.whatTitle)}</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t(w.whatForward)}</li>
            <li>{t(w.whatOrder)}</li>
            <li>{t(w.whatPhoto)}</li>
            <li>{t(w.whatShop)}</li>
            <li>{t(w.whatUnlink)}</li>
          </ul>
        </section>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          {t(w.privacy)}
        </p>
        <p className="rounded-xl border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">
          {t(w.testMode)}
        </p>
      </div>
    </SiteShell>
  );
}
