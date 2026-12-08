import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { JyotishaPage } from "@/components/temple/open/open-pages";

// Sanatani AI · open page: astronomy and astrology (owner, 8 Dec 2026). Today's sky worked out on the phone and the
// public list of jyotisha / astronomy / muhurta / panchanga consultants. No sign-in. "/temple" prefix stays open in bot-only mode.
export const Route = createFileRoute("/temple_/jyotisha")({
  head: () => ({
    meta: [
      { title: "ఖగోళం · జ్యోతిష్యం · Temple Circles" },
      { name: "description", content: "Today's sunrise, sunset and moon phase, and jyotisha, astronomy, muhurtam and panchangam consultants." },
      { name: "theme-color", content: "#f6eee8" },
    ],
  }),
  component: () => (
    <SiteShell brand={{ name: { en: "Temple Circles", te: "Temple Circles" }, to: "/temple/space" }}>
      <JyotishaPage />
    </SiteShell>
  ),
});
