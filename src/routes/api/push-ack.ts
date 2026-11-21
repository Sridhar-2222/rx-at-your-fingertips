import { createFileRoute } from "@tanstack/react-router";
import { answerReminder } from "@/lib/push-send.server";
// A reminder's "Taken" / "Later" button (sent by public/sw.js). The signed token names one dose for today only;
// no sign-in needed on a locked phone. See src/lib/push-send.server.ts answerReminder.
export const Route = createFileRoute("/api/push-ack")({ server: { handlers: { POST: ({ request }) => answerReminder(request) } } });
