import { createFileRoute } from "@tanstack/react-router";
// v117 (owner, 12 Dec 2026): old job-seeker screen; workers now use only the WhatsApp tap flow.
import { WorkerChat } from "@/components/role/worker-chat";

export const Route = createFileRoute("/jobzone_/games")({
  head: () => ({ meta: [{ title: "ఆటలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: WorkerChat,
});
