// My medicine times (owner, 19 Nov 2026, Patient Fingertip step 2): today's ticks + set times per medicine.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { PhoneReminders } from "@/components/phone-reminders";
import { Loading, LoadFailed } from "@/components/net-status";
import { MedicineToday, TimesEditor, useMedsAndLog } from "@/components/medicine-today";
import { useLang } from "@/lib/i18n";
import { doseLine, FOOD_NAME, mtUi as u, SLOT_NAME, SLOTS, type Food, type Slot } from "@/lib/medicine-times";

export const Route = createFileRoute("/_authenticated/medicine-times")({
  head: () => ({ meta: [{ title: "My medicine times" }, { name: "robots", content: "noindex" }] }),
  component: MedicineTimesPage,
});

function MedicineTimesPage() {
  const { t, lang } = useLang();
  const l = lang === "te" ? "te" : "en";
  const q = useMedsAndLog();
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
        <section className="space-y-2">
          <h2 className="text-xl font-bold">{t(u.today)}</h2>
          <MedicineToday />
        </section>
        <section className="space-y-2">
          <h2 className="text-xl font-bold">{t(u.setTimes)}</h2>
          {q.isLoading ? <Loading /> : q.error ? <LoadFailed onRetry={() => void q.refetch()} /> : !q.data!.meds.length ? (
            <p>{t(u.none)} <Link to="/my-records" className="font-semibold underline">{t(u.addMeds)}</Link></p>
          ) : (
            <ul className="space-y-2">
              {q.data!.meds.map((m) => (
                <li key={m.id} className="space-y-2 rounded-xl border-2 bg-card p-3">
                  <p className="text-lg font-semibold break-words">{doseLine(m, l)}</p>
                  <p className="text-sm text-muted-foreground">
                    {m.times.length ? SLOTS.filter((s) => m.times.includes(s)).map((s) => t(SLOT_NAME[s as Slot])).join(", ") : t(u.noTimes).replace(/:$/, "")}
                    {m.food ? ` · ${t(FOOD_NAME[m.food as Food])}` : ""}{m.prescriber ? ` · ${m.prescriber}` : ""}
                  </p>
                  {editing === m.id ? <TimesEditor med={m} onDone={() => setEditing(null)} /> : (
                    <button type="button" onClick={() => setEditing(m.id)} className="min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary">{t(u.edit)}</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        <PhoneReminders />
        <p className="text-sm text-muted-foreground">{t(u.rule)}</p>
      </main>
    </SiteShell>
  );
}
