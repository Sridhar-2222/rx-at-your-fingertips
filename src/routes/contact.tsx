import { createFileRoute } from "@tanstack/react-router";
import { DocPage } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { BUSINESS, businessUi as b } from "@/lib/business-identity";
import { SUPPORT_EMAIL } from "@/lib/legal-content";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Rx Fingertip" },
      { name: "description", content: `Rx Fingertip is operated by ${BUSINESS.tradeName}, Karimnagar, Telangana.` },
      { property: "og:title", content: "Contact Rx Fingertip" },
      { property: "og:description", content: `Operated by ${BUSINESS.tradeName}, Karimnagar, Telangana.` },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { lang, t } = useLang();
  return (
    <DocPage title={lang === "te" ? "సంప్రదించండి" : "Contact"}>
      <p>{t(b.operatedBy)}</p>
      <p className="text-xl font-bold">{BUSINESS.tradeName}</p>
      <dl className="space-y-3">
        <div>
          <dt className="font-semibold">{t(b.proprietor)}</dt>
          <dd>{BUSINESS.proprietor} ({BUSINESS.constitution})</dd>
        </div>
        <div>
          <dt className="font-semibold">{t(b.address)}</dt>
          <dd>
            <address className="not-italic">
              {BUSINESS.addressLines.map((line) => <span key={line} className="block">{line}</span>)}
            </address>
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{t(b.gstin)}</dt>
          <dd>{BUSINESS.gstin}</dd>
        </div>
        <div>
          <dt className="font-semibold">{t(b.phone)}</dt>
          <dd><a className="underline" href={`tel:${BUSINESS.phoneTel}`}>{BUSINESS.phone}</a></dd>
        </div>
        <div>
          <dt className="font-semibold">{t(b.adminPhone)}</dt>
          <dd><a className="underline" href={`tel:${BUSINESS.adminPhoneTel}`}>{BUSINESS.adminPhone}</a></dd>
        </div>
        <div>
          <dt className="font-semibold">{t(b.email)}</dt>
          <dd><a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></dd>
        </div>
      </dl>
    </DocPage>
  );
}
