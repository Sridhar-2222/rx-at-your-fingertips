import { createFileRoute } from "@tanstack/react-router";
import { RoleNav } from "@/components/role/role-shell";
import { KidsCorner } from "@/components/kids/kids-corner";

// Kids' Corner on the screen (owner, 30 Nov 2026). Public: no sign-in, nothing about the child is sent anywhere.
// Stays open in bot-only mode (lib/bot-only.ts KEPT_SECTIONS) so the WhatsApp Kids' Corner can link here.
// ?s=<screen> keeps the open screen in the address, so the phone's Back / Forward move between Kids' screens.
export const Route = createFileRoute("/kids")({
  validateSearch: (s: Record<string, unknown>): { s?: string } => (typeof s["s"] === "string" && s["s"].length <= 12 ? { s: s["s"] } : {}),
  head: () => ({
    meta: [
      { title: "Kids' Corner — Fingertip" },
      { name: "description", content: "Riddles, counting, drawing, music and real things to do. Played with a parent. Nothing leaves this phone." },
    ],
  }),
  component: KidsPage,
});

function KidsPage() {
  return (
    <>
    <RoleNav role="kids" />
    <main className="min-h-screen bg-gradient-to-b from-sky-50 via-amber-50 to-emerald-50 px-4 py-4 text-slate-900">
      <div className="mx-auto max-w-md">
        <KidsCorner />
      </div>
    </main>
    </>
  );
}
