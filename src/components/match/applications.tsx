// Side B (workers): my applications (employer phone once shortlisted or hired), withdraw, and "free today".
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { mx, type MxMine } from "@/lib/mx-data";
import { APP_STATUS, mxError, type MxPage } from "@/lib/mx";
import { card, MxPhoto, Note, softBtn } from "./ui";

export function MyApplications({ page, mine, onChange }: { page: MxPage; mine: MxMine; onChange: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [err, setErr] = useState("");
  const free = mine.me?.free_today === true;
  async function run(f: () => Promise<unknown>) {
    setErr("");
    try { await f(); onChange(); } catch (e) { setErr(mxError((e as Error).message, te)); }
  }
  return (
    <section className="space-y-3">
      {mine.me?.status === "approved" && (
        <button type="button" onClick={() => run(() => mx.freeToday(page.id, !free))}
          className={`min-h-14 w-full rounded-2xl border-2 text-lg font-bold ${free ? "border-green-700 bg-green-100 text-green-900" : "border-primary"}`}>
          {free ? t({ en: "✅ I am free today (tap to undo)", te: "✅ ఈ రోజు ఖాళీగా ఉన్నాను (రద్దుకు నొక్కండి)" }) : t({ en: "🙋 I am free today", te: "🙋 ఈ రోజు ఖాళీగా ఉన్నాను" })}
        </button>
      )}
      <h2 className="text-xl font-bold">{t({ en: "My applications", te: "నా దరఖాస్తులు" })}</h2>
      {err && <Note bad>{err}</Note>}
      {mine.applications.length === 0 && <p className="text-muted-foreground">{t({ en: "None yet. Open Jobs and tap Apply.", te: "ఇంకా లేవు. ఉద్యోగాలు తెరిచి దరఖాస్తు నొక్కండి." })}</p>}
      {mine.applications.map((a) => (
        <article key={a.id} className={`${card} ${a.status === "withdrawn" || a.status === "rejected" ? "opacity-60" : ""}`}>
          <div className="flex items-center gap-3">
            <MxPhoto path={a.by_photo} name={a.by_name} size={44} />
            <div className="min-w-0">
              <h3 className="text-lg font-bold">{a.title}</h3>
              <p>{[a.by_name, a.area, a.pay].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          {a.by_about && <p className="text-sm text-muted-foreground">{a.by_about}</p>}
          <p className="font-semibold">{t(APP_STATUS[a.status] ?? APP_STATUS["applied"]!)}</p>
          <div className="flex flex-wrap gap-2">
            {a.phone && <a href={`tel:${a.phone.replace(/[^0-9+]/g, "")}`} className={`${softBtn} grid place-items-center border-primary`}>📞 {a.phone}</a>}
            {(a.status === "applied" || a.status === "shortlisted" || a.status === "hired") && !page.show_phone && (
              <button type="button" className={`${softBtn} ${a.phone_shared ? "" : "border-primary"}`} onClick={() => run(() => mx.sharePhone(a.id, !a.phone_shared))}>
                {a.phone_shared ? t({ en: "✓ Number shared (tap to stop)", te: "✓ నంబర్ పంచుకున్నారు (ఆపడానికి నొక్కండి)" }) : t({ en: "📞 Share my number", te: "📞 నా నంబర్ పంచుకోండి" })}
              </button>
            )}
            {(a.status === "applied" || a.status === "shortlisted") && (
              <button type="button" className={softBtn} onClick={() => run(() => mx.setApplication(a.id, "withdrawn"))}>{t({ en: "Withdraw", te: "వెనక్కి తీసుకోండి" })}</button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
