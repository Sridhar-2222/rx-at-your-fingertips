// The owner's daily briefing (Telugu / English), built only from the shop's own records; read aloud on request
// by the phone's own voice. A source that could not be read is named, not hidden.
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { ToolLink } from "@/components/rx-desk/voice-bar";
import { speakNow } from "@/components/medicine-today";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { deskUi, spokenBriefing } from "@/lib/rx-desk";
import { loadBriefing } from "@/lib/rx-desk-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/brief")({
  head: () => ({ meta: [{ title: "Today's briefing — Rx Desk" }] }),
  component: BriefPage,
});

function BriefPage() {
  const { lang, t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  const biz = shop?.business_id;
  const name = shop?.businesses?.legal_name ?? "";
  const brief = useQuery({ queryKey: ["rxd-brief", biz], queryFn: () => loadBriefing(biz!, name, isAdmin), enabled: !!biz && isAdmin, staleTime: 60_000 });
  return (
    <DeskShell title={t(deskUi.brief)}>
      {shops.isLoading ? <Loading /> : !shop ? <Notice tone="warn" text={t(deskUi.noShop)} /> : !isAdmin ? <Notice tone="warn" text={t(deskUi.staffOnlyAssigned)} /> : (
        <>
          <DeskShopPicker list={list} value={shop.business_id} onChange={setPicked} />
          {brief.isLoading ? <Loading /> : brief.error || !brief.data ? <LoadFailed onRetry={() => brief.refetch()} /> : (
            <>
              <button type="button" onClick={() => speakNow(spokenBriefing(brief.data.sections, lang, name), lang)} className={`${desk.btn} ${desk.green} w-full`}>🔊 {lang === "te" ? "వినిపించండి" : "Read it to me"}</button>
              {brief.data.sections.map((s) => (
                <section key={s.id} className={`${desk.card} space-y-2`}>
                  <h2 className="font-extrabold">{s.title[lang]}</h2>
                  {s.lines.length ? (
                    <ul className="space-y-2">{s.lines.map((l, i) => (
                      <li key={i} className={`rounded-lg bg-[#0b110f] px-3 py-2 text-sm ${l.level === "must" ? desk.must : l.level === "should" ? desk.should : desk.info}`}>
                        {l.to ? <ToolLink to={l.to}>{l.text[lang]} →</ToolLink> : l.text[lang]}
                      </li>
                    ))}</ul>
                  ) : <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "ఏమీ లేదు." : "Nothing here."}</p>}
                </section>
              ))}
              {brief.data.unread.length ? <Notice tone="warn" text={`${t(deskUi.couldNotRead)}: ${brief.data.unread.map((u) => u[lang]).join(", ")}`} /> : null}
            </>
          )}
        </>
      )}
    </DeskShell>
  );
}
