import { createFileRoute } from "@tanstack/react-router";
import { DocPage } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy (draft) — Rx Fingertip" },
      { name: "description", content: "Draft privacy policy for Rx Fingertip, pending legal review." },
      { property: "og:title", content: "Rx Fingertip Privacy Policy (draft)" },
      { property: "og:description", content: "Draft — pending legal review." },
    ],
  }),
  component: () => {
    const te = useLang().lang === "te";
    return (
      <DocPage title={te ? "గోప్యతా విధానం" : "Privacy Policy"}>
        <p className="rounded-xl border-l-4 border-accent bg-muted p-4 font-semibold">
          {te ? "ముసాయిదా — న్యాయ సమీక్ష పెండింగ్‌లో ఉంది. ఇది తుది విధానం కాదు." : "DRAFT — pending legal review. This is not a final policy."}
        </p>
        {te ? (
          <>
            <p>ప్రస్తుతం ఈ వెబ్‌సైట్ ఖాతాలు సృష్టించదు మరియు మీ వ్యక్తిగత లేదా వైద్య సమాచారాన్ని సేకరించదు.</p>
            <p>భవిష్యత్తులో లాగిన్, ఆర్డర్లు లేదా ఆరోగ్య రికార్డులు ప్రారంభించినప్పుడు, ఏ సమాచారం సేకరిస్తామో, ఎలా ఉపయోగిస్తామో మరియు మీ హక్కులు ఏమిటో ఈ విధానం వివరిస్తుంది. వర్తించే భారతీయ చట్టాలకు అనుగుణంగా ఇది నవీకరించబడుతుంది.</p>
          </>
        ) : (
          <>
            <p>At present this website does not create accounts and does not collect your personal or medical information.</p>
            <p>When login, ordering or health records are introduced, this policy will explain what information is collected, how it is used and what your rights are. It will be updated in line with applicable Indian law.</p>
          </>
        )}
      </DocPage>
    );
  },
});
