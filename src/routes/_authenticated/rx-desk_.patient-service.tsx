// Patient service (owner, 6 Dec 2026): reminders, offers, own buttons.
import { createFileRoute } from "@tanstack/react-router";
import { DeskShell } from "@/components/rx-desk/desk-shell";
import { TierButtons } from "@/components/rx-desk/tier-buttons";
import { PATIENT_BUTTONS } from "@/lib/two-tier";

export const Route = createFileRoute("/_authenticated/rx-desk_/patient-service")({
  head: () => ({ meta: [{ title: "Rx Desk — Rx Fingertip" }] }),
  component: Page,
});

function Page() {
  return (
    <DeskShell>
      <TierButtons items={PATIENT_BUTTONS} />
    </DeskShell>
  );
}
