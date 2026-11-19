import { createFileRoute } from "@tanstack/react-router";
import { sendDueReminders } from "@/lib/push-send.server";
// Scheduler-only (Bearer PUSH_CRON_SECRET). See src/lib/push-send.server.ts.
export const Route = createFileRoute("/api/push-send")({ server: { handlers: { POST: ({ request }) => sendDueReminders(request) } } });
