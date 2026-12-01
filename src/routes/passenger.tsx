import { createFileRoute } from "@tanstack/react-router";
// Passenger screen (owner, 1 Dec 2026): same personalization component as the driver screen; booking stays in WhatsApp.
import { useEffect } from "react";
import { BOT_CHAT_URL } from "@/lib/bot-only";
import { TravelPersonal } from "@/components/driver/travel-personal";

export const Route = createFileRoute("/passenger")({
  head: () => ({
    meta: [
      { title: "ప్రయాణికుడు" },
      { name: "robots", content: "noindex" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: PassengerPage,
});

function PassengerPage() {
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">ప్రయాణికుడు</h1>
      <TravelPersonal role="passenger" />
      <a className="block rounded-xl bg-green-700 p-3 text-center text-lg font-semibold text-white" href={BOT_CHAT_URL}>WhatsApp కి తిరిగి వెళ్ళండి</a>
    </main>
  );
}
