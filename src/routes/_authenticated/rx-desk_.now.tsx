// Do now (owner, 6 Dec 2026): bill photos and the shortage book, nothing else.
import { createFileRoute } from "@tanstack/react-router";
import { DeskShell } from "@/components/rx-desk/desk-shell";
import { TierButtons } from "@/components/rx-desk/tier-buttons";
import { NOW_BUTTONS } from "@/lib/two-tier";

export const Route = createFileRoute("/_authenticated/rx-desk_/now")({
  head: () => ({ meta: [{ title: "Rx Desk — Rx Fingertip" }] }),
  component: Page,
});

function Page() {
  return (
    <DeskShell>
      <TierButtons items={NOW_BUTTONS} />
    </DeskShell>
  );
}
