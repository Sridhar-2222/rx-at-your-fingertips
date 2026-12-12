import { createFileRoute } from "@tanstack/react-router";
// v117 (owner, 12 Dec 2026): old job-seeker screen; workers now use only the WhatsApp tap flow.
import { WorkerChat } from "@/components/role/worker-chat";

export const Route = createFileRoute("/jobzone_/seeker")({
  head: () => ({ meta: [{ title: "ఉద్యోగం కావాలి" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#0f4d32" }] }),
  component: WorkerChat,
});
