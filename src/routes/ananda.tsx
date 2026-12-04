import { createFileRoute } from "@tanstack/react-router";
// Ananda Vedika: common happiness and games module for every role (owner job card, 3 Dec 2026). Tests: lib/ananda.test.ts.
import { AnandaScreen } from "@/components/ananda/ananda-screen";

export const Route = createFileRoute("/ananda")({
  head: () => ({ meta: [{ title: "ఆనంద వేదిక · Ananda Vedika" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: AnandaScreen,
});
