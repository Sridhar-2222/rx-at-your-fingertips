import { createFileRoute } from "@tanstack/react-router";
import { DocPage } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { businessUi } from "@/lib/business-identity";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use (draft) — Rx Fingertip" },
      { name: "description", content: "Draft terms of use for Rx Fingertip, pending review." },
      { property: "og:title", content: "Rx Fingertip Terms (draft)" },
      { property: "og:description", content: "Draft — pending review." },
    ],
  }),
  component: () => {
    const te = useLang().lang === "te";
    return (
      <DocPage title={te ? "వినియోగ నిబంధనలు" : "Terms of Use"}>
        <p className="rounded-xl border-l-4 border-accent bg-muted p-4 font-semibold">
          {te ? "ముసాయిదా — సమీక్ష పెండింగ్‌లో ఉంది. ఇవి తుది నిబంధనలు కావు." : "DRAFT — pending review. These are not final terms."}
        </p>
        {te ? (
          <>
            <p>ఈ వెబ్‌సైట్ ప్రస్తుతం సమాచారం కోసం మాత్రమే. ఇది వైద్య సలహా ఇవ్వదు; ఏ మందు అయినా డాక్టర్ లేదా ఫార్మసిస్ట్ సలహాతో మాత్రమే వాడండి.</p>
            <p>ఇక్కడ వివరించిన ఫీచర్లు ప్రణాళికలో ఉన్నాయి మరియు మారవచ్చు.</p>
            <p>{businessUi.operatedLine.te}</p>
          </>
        ) : (
          <>
            <p>This website is currently for information only. It does not give medical advice; use any medicine only on the advice of a doctor or pharmacist.</p>
            <p>Features described here are planned and may change.</p>
            <p>{businessUi.operatedLine.en}</p>
          </>
        )}
      </DocPage>
    );
  },
});
