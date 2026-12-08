import { createFileRoute } from "@tanstack/react-router";
import { DocPage } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { businessUi } from "@/lib/business-identity";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Rx Fingertip" },
      { name: "description", content: "What Rx Fingertip is and who it is for." },
      { property: "og:title", content: "About Rx Fingertip" },
      { property: "og:description", content: "A mobile-first medicine app for Indian chemists, distributors, patients, hospitals and doctors." },
    ],
  }),
  component: () => {
    const { lang } = useLang();
    return lang === "te" ? (
      <DocPage title="మా గురించి">
        <p>Rx Fingertip అనేది భారతదేశంలోని కెమిస్టులు, ఫార్మా డిస్ట్రిబ్యూటర్లు, రోగులు, ఆసుపత్రులు మరియు డాక్టర్ల కోసం మొబైల్-ఫస్ట్ యాప్.</p>
        <p>మందుల శోధన, ఆర్డర్లు, GST బిల్లింగ్ మరియు పార్టీ ఖాతాలను సులభతరం చేయడమే మా లక్ష్యం. యాప్ ఇంకా నిర్మాణ దశలో ఉంది; ఫీచర్లు దశలవారీగా అందుబాటులోకి వస్తాయి.</p>
        <p>{businessUi.operatedLine.te}</p>
      </DocPage>
    ) : (
      <DocPage title="About">
        <p>Rx Fingertip is a mobile-first app for chemists, pharma distributors, patients, hospitals and doctors in India.</p>
        <p>Our aim is to make medicine search, ordering, GST billing and party accounts simple. The app is still being built; features will become available step by step.</p>
        <p>{businessUi.operatedLine.en}</p>
      </DocPage>
    );
  },
});
