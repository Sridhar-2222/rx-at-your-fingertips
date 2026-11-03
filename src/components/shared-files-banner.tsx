import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { listShared, removeShared, type SharedFile } from "@/lib/shared-files";
import { sharedUi } from "@/lib/shared-files-content";

/**
 * Offers files that were shared into the app from the phone's Share menu. The person taps once to add them to this
 * page's own picker; the page then runs its usual checks and its usual confirm step. Nothing is uploaded here.
 */
export function SharedFilesBanner({ onUse, max = 10, disabled = false }: { onUse: (files: File[]) => void; max?: number; disabled?: boolean }) {
  const { t } = useLang();
  const [items, setItems] = useState<SharedFile[]>([]);
  useEffect(() => {
    let live = true;
    void listShared().then((rows) => {
      if (live) setItems(rows);
    });
    return () => {
      live = false;
    };
  }, []);
  const used = items.slice(0, Math.max(0, max));
  if (!used.length) return null;
  const left = items.length - used.length;
  const count = used.length === 1 ? t(sharedUi.bannerOne) : t(sharedUi.bannerMany).replace("{n}", String(used.length));
  return (
    <div role="status" className="space-y-2 rounded-lg border-2 border-primary bg-primary/5 p-3">
      <p className="flex items-center gap-2 font-semibold">
        <Share2 aria-hidden size={18} />
        {count}
      </p>
      <ul className="space-y-1 text-sm">
        {used.map((s) => (
          <li key={s.id} className="break-all">
            {s.file.name}
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">{t(sharedUi.confirmNote)}</p>
      {left > 0 && <p className="text-sm">{t(sharedUi.bannerLeft).replace("{n}", String(left))}</p>}
      <Button
        className="min-h-12 w-full"
        disabled={disabled}
        onClick={() => {
          const ids = used.map((s) => s.id);
          onUse(used.map((s) => s.file));
          void removeShared(ids);
          setItems((cur) => cur.filter((s) => !ids.includes(s.id)));
        }}
      >
        {t(sharedUi.bannerUse)}
      </Button>
    </div>
  );
}
