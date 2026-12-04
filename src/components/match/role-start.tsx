// Opening of a jobs page (owner, 27 Nov 2026: "simple only buttons, no description on opening page, roles only").
// Two big role buttons; "See jobs" is a small third button. Picking a role opens the Join card with that side,
// through sign-in if needed (the wish is kept on this phone, see p.$word.tsx).
// Admin switch (owner: "for me as admin both roles of employee / employer page"): page staff can move their own
// card to the other side and back with one tap; when that side needs approval, staff approve themselves.
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { mx, type MxMember } from "@/lib/mx-data";
import { mxError, sideLabel, type MxPage, type Side } from "@/lib/mx";
import { card, Note, softBtn } from "./ui";

export const SIDE_ICON: Record<Side, string> = { a: "🏢", b: "🙋" };

export function RoleStart({ page, onPick, onJobs }: { page: MxPage; onPick: (side: Side) => void; onJobs: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const big = "grid min-h-28 w-full place-items-center rounded-3xl border-2 border-primary bg-primary/10 px-4 text-2xl font-bold";
  return (
    <section className="space-y-3">
      {(["b", "a"] as Side[]).map((s) => (
        <button key={s} type="button" onClick={() => onPick(s)} className={big}>
          <span><span className="mr-2 text-3xl">{SIDE_ICON[s]}</span>{sideLabel(page, s, te)}</span>
        </button>
      ))}
      <button type="button" onClick={onJobs} className={`${softBtn} w-full`}>
        💼 {t({ en: "See jobs", te: "ఉద్యోగాలు చూడండి" })} ({page.open_posts})
      </button>
    </section>
  );
}

export function StaffSwitch({ page, me, onDone }: { page: MxPage; me: MxMember; onDone: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const other: Side = me.side === "a" ? "b" : "a";
  async function go() {
    setBusy(true); setErr("");
    try {
      const r = await mx.join(page.word, other, { name: me.name, about: me.about ?? "", category: me.category ?? "", area: me.area ?? "", phone: me.phone });
      if (r.status === "waiting") await mx.adminMember(r.id, "approved", null);
      onDone();
    } catch (e) { setErr(mxError(String((e as Error).message), te)); }
    setBusy(false);
  }
  return (
    <section className={`${card} border-dashed`}>
      <p className="font-bold">⚙️ {t({ en: "Admin: you can use both sides", te: "అడ్మిన్: మీరు రెండు వైపులా వాడవచ్చు" })}</p>
      <p className="text-base">{t({ en: "Now", te: "ఇప్పుడు" })}: {SIDE_ICON[me.side]} {sideLabel(page, me.side, te)}</p>
      <button type="button" disabled={busy} onClick={() => void go()} className={`${softBtn} w-full`}>
        🔁 {t({ en: "Switch to", te: "మార్చండి:" })} {SIDE_ICON[other]} {sideLabel(page, other, te)}
      </button>
      {err && <Note bad>{err}</Note>}
    </section>
  );
}
