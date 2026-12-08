// "Your Bharose AI Store is ready" (owner, 27 Nov 2026: "Both of them are provided a vault"). The jobs page and the
// Vault share one sign-in, so joining a page already gives the person a Vault; this card shows them the door.
import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import type { Side } from "@/lib/mx";
import { card } from "./ui";

export function VaultReady({ side }: { side: Side }) {
  const { t } = useLang();
  const btn = "grid min-h-12 place-items-center rounded-xl border-2 border-primary px-3 text-center font-semibold";
  return (
    <section className={`${card} bg-primary/5`}>
      <p className="text-lg font-bold">🔐 {t({ en: "Your Bharose Store is ready", te: "మీ Bharose Store సిద్ధంగా ఉంది" })}</p>
      <p className="text-base">{side === "b"
        ? t({ en: "Your resume, photo and certificate stay with you for every job. Keep other papers, links and notes there too — private to you.", te: "మీ రెజ్యూమ్, ఫోటో, సర్టిఫికెట్ ప్రతి ఉద్యోగానికి మీతోనే ఉంటాయి. ఇతర పత్రాలు, లింకులు, నోట్స్ కూడా అక్కడ ఉంచుకోండి — మీకు మాత్రమే." })
        : t({ en: "Keep your firm's bills, papers and customers in your Business Bharose Store — free, on your phone.", te: "మీ సంస్థ బిల్లులు, పత్రాలు, కస్టమర్లను బిజినెస్ భరోసే స్టోర్‌లో ఉంచుకోండి — ఉచితం, మీ ఫోన్‌లో." })}</p>
      <div className="grid grid-cols-2 gap-2">
        <Link to="/vault" className={btn}>{t({ en: "Open my Bharose Store", te: "నా భరోసే స్టోర్ తెరవండి" })}</Link>
        {side === "a"
          ? <Link to="/business-app" className={btn}>{t({ en: "Business Bharose Store", te: "బిజినెస్ భరోసే స్టోర్" })}</Link>
          : <Link to="/vault/saved" className={btn}>{t({ en: "Save papers", te: "పత్రాలు దాచుకోండి" })}</Link>}
      </div>
    </section>
  );
}
