import { createFileRoute } from "@tanstack/react-router";
import { roomRequest } from "@/lib/ananda-room.server";
// Ananda Vedika rooms (migration 20261203200000). POST only.
export const Route = createFileRoute("/api/ananda-room")({ server: { handlers: { POST: ({ request }) => roomRequest(request) } } });
