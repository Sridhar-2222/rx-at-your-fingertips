import { createFileRoute, Link } from "@tanstack/react-router";
import { DocPage } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { businessUi } from "@/lib/business-identity";
import { legalUi as L, SUPPORT_EMAIL } from "@/lib/legal-content";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Rx Fingertip" },
      {
        name: "description",
        content:
          "What Rx Fingertip collects, how it is used and protected, and how to delete your account.",
      },
      { property: "og:title", content: "Rx Fingertip Privacy Policy" },
      {
        property: "og:description",
        content: "What we collect, who can see it, and how to delete your account.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const { t } = useLang();
  const h2 = "pt-2 text-xl font-bold text-primary";
  return (
    <DocPage title={t(L.privacyTitle)}>
      <p>{t(businessUi.operatedLine)}</p>
      <p className="rounded-xl border-l-4 border-accent bg-muted p-4 text-sm font-semibold">
        {t(L.draftNote)}
      </p>
      <h2 className={h2}>{t(L.whoTitle)}</h2>
      <p>
        {t(L.who)}
        <a
          className="break-all font-semibold text-primary underline"
          href={`mailto:${SUPPORT_EMAIL}`}
        >
          {SUPPORT_EMAIL}
        </a>
      </p>
      <h2 className={h2}>{t(L.collectTitle)}</h2>
      <ul className="list-disc space-y-1 pl-5">
        {L.collect.map((x) => (
          <li key={x.en}>{t(x)}</li>
        ))}
      </ul>
      <h2 className={h2}>{t(L.useTitle)}</h2>
      <p>{t(L.use)}</p>
      <h2 className={h2}>{t(L.shareTitle)}</h2>
      <ul className="list-disc space-y-1 pl-5">
        {L.share.map((x) => (
          <li key={x.en}>{t(x)}</li>
        ))}
      </ul>
      <h2 className={h2}>{t(L.securityTitle)}</h2>
      <p>{t(L.security)}</p>
      <h2 className={h2}>{t(L.rightsTitle)}</h2>
      <p>{t(L.rights)}</p>
      <Link
        to="/delete-account"
        className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary px-4 font-bold text-primary"
      >
        {t(L.deleteLink)}
      </Link>
    </DocPage>
  );
}
