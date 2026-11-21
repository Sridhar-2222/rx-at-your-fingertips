// My medicine reminders (owner, 19 Nov 2026 step 2; 21 Nov 2026: "a single button or two clicks gives him a
// reminder"). Top: the question from a reminder (?ask=&slot=), then name → time → Save, my reminders, today's ticks,
// and this phone's reminder switch with a test button.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { PhoneReminders } from "@/components/phone-reminders";
import { MedicineToday } from "@/components/medicine-today";
import { AskTaken, MyReminders, QuickReminder, SayAllReminders } from "@/components/quick-reminder";
import { useLang } from "@/lib/i18n";
import { mtUi as u } from "@/lib/medicine-times";

const id = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined);
const slot = (v: unknown) => (typeof v === "string" && /^(morning|afternoon|evening|night)$/.test(v) ? v : undefined);

export const Route = createFileRoute("/_authenticated/medicine-times")({
  head: () => ({ meta: [{ title: "My medicine reminders" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { ask?: string | undefined; slot?: string | undefined } => ({ ask: id(s["ask"]), slot: slot(s["slot"]) }),
  component: MedicineTimesPage,
});

function MedicineTimesPage() {
  const { t } = useLang();
  const { ask, slot: askSlot } = Route.useSearch();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(0);
  return (
    <SiteShell>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {ask && askSlot && <AskTaken medicineId={ask} slot={askSlot} onDone={() => void navigate({ to: "/medicine-times", search: {}, replace: true })} />}
        <SayAllReminders onSaved={() => setSaved((n) => n + 1)} />
        <QuickReminder onSaved={() => setSaved((n) => n + 1)} />
        <MyReminders />
        <section className="space-y-2">
          <h2 className="text-xl font-bold">{t(u.today)}</h2>
          <MedicineToday />
        </section>
        <PhoneReminders refresh={saved} />
      </main>
    </SiteShell>
  );
}
