import { createFileRoute } from "@tanstack/react-router";
import { DocPage } from "@/components/site-shell";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { deletionMailto, legalUi as L, SUPPORT_EMAIL } from "@/lib/legal-content";

// Public page (no sign-in needed): Google Play requires a web link where people can ask for account deletion.
export const Route = createFileRoute("/delete-account")({
  head: () => ({
    meta: [
      { title: "Delete your account — Rx Fingertip" },
      {
        name: "description",
        content: "How to delete your Rx Fingertip account, what is deleted and what is kept.",
      },
      { property: "og:title", content: "Delete your Rx Fingertip account" },
      { property: "og:description", content: "Request account deletion; done within 30 days." },
    ],
  }),
  component: DeleteAccountPage,
});

function DeleteAccountPage() {
  const { t } = useLang();
  const { session } = useSession();
  const h2 = "pt-2 text-xl font-bold text-primary";
  return (
    <DocPage title={t(L.deleteTitle)}>
      <p>{t(L.deleteIntro)}</p>
      <h2 className={h2}>{t(L.deleteHowTitle)}</h2>
      <p>{t(L.deleteHow)}</p>
      <a
        href={deletionMailto(session?.user.email)}
        className="inline-flex min-h-12 items-center rounded-xl bg-destructive px-5 font-bold text-destructive-foreground"
      >
        {t(L.deleteButton)}
      </a>
      <p className="text-sm">
        {t(L.deleteOr)}
        <a
          className="break-all font-semibold text-primary underline"
          href={`mailto:${SUPPORT_EMAIL}`}
        >
          {SUPPORT_EMAIL}
        </a>
      </p>
      <h2 className={h2}>{t(L.deleteWhatTitle)}</h2>
      <p>{t(L.deleteWhat)}</p>
      <h2 className={h2}>{t(L.deleteKeepTitle)}</h2>
      <p>{t(L.deleteKeep)}</p>
      <p className="rounded-xl bg-muted p-4 text-sm">{t(L.deleteNow)}</p>
    </DocPage>
  );
}
