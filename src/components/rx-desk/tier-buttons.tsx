// Big one-symbol, one-phrase buttons for the two-tier chemist home (owner, 6 Dec 2026).
import { desk } from "@/components/rx-desk/desk-shell";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { useLang } from "@/lib/i18n";
import { ui, type TierButton } from "@/lib/two-tier";

const big = "flex min-h-20 w-full items-center gap-4 rounded-2xl border border-[#2c3d37] bg-[#16201d] px-5 text-xl font-extrabold";

export function TierButtons({ items, first = false }: { items: TierButton[]; first?: boolean }) {
  const { lang, t } = useLang();
  return (
    <div className="space-y-3">
      {items.map((b, i) =>
        b.to ? (
          <ToolLink key={b.id} to={b.to} className={`${big} ${first && i === 0 ? "border-[#2fbf71] bg-[#2fbf71] text-[#06120c]" : "hover:border-[#2fbf71]"}`}>
            <span className="text-3xl" aria-hidden>{b.icon}</span>
            <span>{b.label[lang]}</span>
          </ToolLink>
        ) : (
          <div key={b.id} className={`${big} border-dashed opacity-60`}>
            <span className="text-3xl" aria-hidden>{b.icon}</span>
            <span className="flex-1">{b.label[lang]}</span>
            <span className={`text-xs font-bold ${desk.soft}`}>{t(ui.soon)}</span>
          </div>
        ),
      )}
    </div>
  );
}
