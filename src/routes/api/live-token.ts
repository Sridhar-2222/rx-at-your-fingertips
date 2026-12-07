import { createFileRoute } from "@tanstack/react-router";
import { liveToken } from "@/lib/biz-exec/live-token.server";
// BX-2: short-lived, locked Gemini Live token for one business's talk page (see src/lib/biz-exec/live-voice.ts).
// OFF unless BIZ_LIVE_VOICE=on and LIVE_VOICE_DAILY_CAP are set; POST only.
export const Route = createFileRoute("/api/live-token")({ server: { handlers: { POST: ({ request }) => liveToken(request) } } });
