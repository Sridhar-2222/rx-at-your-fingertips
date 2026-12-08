import { createFileRoute } from "@tanstack/react-router";
import { pinSignIn } from "@/lib/wa-go.server";
// WhatsApp number + PIN sign-in (src/lib/pin.ts). POST only.
export const Route = createFileRoute("/api/pin")({ server: { handlers: { POST: ({ request }) => pinSignIn(request) } } });
