// v119 (owner, 12 Dec 2026): the worker details page (contact, name, area, live location, when) after the work type in WhatsApp.
// WhatsApp tap flow (👷 నాకు పని కావాలి); this address shows one "Open in WhatsApp" button. Old ?p= links land here too.
import { createFileRoute } from "@tanstack/react-router";
import { WorkerDetails } from "@/components/role/worker-details";

export const Route = createFileRoute("/_authenticated/work_/me")({
  head: () => ({ meta: [{ title: "నాకు పని కావాలి" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  validateSearch: (s: Record<string, unknown>): { p?: string } => (typeof s["p"] === "string" ? { p: s["p"] } : {}),
  component: WorkerDetails,
});
