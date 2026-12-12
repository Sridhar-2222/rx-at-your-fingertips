// v117 (owner, 12 Dec 2026: "Yes, do all three"): the old job-seeker resume page (Door A) is gone. Workers use only the
// WhatsApp tap flow (👷 నాకు పని కావాలి); this address shows one "Open in WhatsApp" button. Old ?p= links land here too.
import { createFileRoute } from "@tanstack/react-router";
import { WorkerChat } from "@/components/role/worker-chat";

export const Route = createFileRoute("/_authenticated/work_/me")({
  head: () => ({ meta: [{ title: "నాకు పని కావాలి" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  validateSearch: (s: Record<string, unknown>): { p?: string } => (typeof s["p"] === "string" ? { p: s["p"] } : {}),
  component: WorkerChat,
});
