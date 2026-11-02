import { createFileRoute } from "@tanstack/react-router";
import { DocPage, SoonBadge } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Rx Fingertip" },
      { name: "description", content: "Contact details for Rx Fingertip will be published soon." },
      { property: "og:title", content: "Contact Rx Fingertip" },
      { property: "og:description", content: "Contact details coming soon." },
    ],
  }),
  component: function ContactPage() {
    const { lang } = useLang();
    return (
      <DocPage title={lang === "te" ? "సంప్రదించండి" : "Contact"}>
        <SoonBadge />
        <p>
          {lang === "te"
            ? "అధికారిక సంప్రదింపు వివరాలు (ఫోన్, ఇమెయిల్, చిరునామా) త్వరలో ఇక్కడ ప్రచురించబడతాయి."
            : "Official contact details (phone, email, address) will be published here soon."}
        </p>
      </DocPage>
    );
  },
});
