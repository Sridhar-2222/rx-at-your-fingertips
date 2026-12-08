import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { ConsultantPageScreen } from "@/components/temple/consult/consult-screen";

// One consultant's shareable page (Sanatani Consultations). Public; never shows a phone number.
export const Route = createFileRoute("/temple_/c/$word")({
  head: () => ({
    meta: [
      { title: "సంప్రదింపులు · Temple Circles" },
      { name: "theme-color", content: "#eef3f1" },
    ],
  }),
  component: function Page() {
    const { word } = Route.useParams();
    return (
      <SiteShell brand={{ name: { en: "Temple Circles", te: "Temple Circles" }, to: "/temple/space" }}>
        <ConsultantPageScreen word={word.toLowerCase()} />
      </SiteShell>
    );
  },
});
