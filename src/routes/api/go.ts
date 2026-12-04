import { createFileRoute } from "@tanstack/react-router";
import { openGoLink } from "@/lib/wa-go.server";
// One-time signed-in link from the WhatsApp bot (see src/lib/wa-go.ts). POST only, so a link preview never uses it.
export const Route = createFileRoute("/api/go")({ server: { handlers: { POST: ({ request }) => openGoLink(request) } } });
