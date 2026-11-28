import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { shareText } from "@/lib/share-text";
import { careTilesFor, careUi, patientVaultText } from "@/lib/care-home";

const tile =
  "flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-primary/20 p-3 text-center shadow-sm active:scale-[0.98]";

/** Rx Fingertip Care tiles (plan step 4) on top of a hospital, clinic or pharmacy home. */
export function CareTiles({ kind, shop }: { kind: string | null | undefined; shop: string }) {
  const { t, lang } = useLang();
  const [note, setNote] = useState<string | null>(null);
  const tiles = careTilesFor(kind);
  if (!tiles.length) return null;
  async function giveVault() {
    const origin = typeof window !== "undefined" ? window.location.origin : undefined;
    const r = await shareText(patientVaultText(shop, lang === "te" ? "te" : "en", origin));
    setNote(r === "copied" ? t(careUi.copied) : r === "shared" ? t(careUi.sent) : null);
  }
  return (
    <div className="space-y-2">
      <ul className="grid grid-cols-2 gap-3">
        {tiles.map((x) => (
          <li key={x.id}>
            {x.to ? (
              <Link to={x.to} search={x.search ?? {}} className={`${tile} ${x.tone}`}>
                <span aria-hidden className="text-4xl leading-none">{x.emoji}</span>
                <span className="font-bold leading-tight text-primary">{t(x.label)}</span>
              </Link>
            ) : (
              <button type="button" onClick={() => void giveVault()} className={`${tile} ${x.tone}`}>
                <span aria-hidden className="text-4xl leading-none">{x.emoji}</span>
                <span className="font-bold leading-tight text-primary">{t(x.label)}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {note && <p role="status" className="text-center font-semibold text-primary">✓ {note}</p>}
    </div>
  );
}
