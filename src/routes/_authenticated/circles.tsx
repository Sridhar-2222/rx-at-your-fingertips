// Circles (owner job card, 2 Dec 2026): My Circles | Discover | Chats | Friends on the live Groups chat.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CirclesHub, type Tab } from "@/components/circles/circles-hub";

const TABS: Tab[] = ["mine", "discover", "chats", "friends"];
export const Route = createFileRoute("/_authenticated/circles")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => (TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}),
  head: () => ({ meta: [{ title: "సర్కిల్స్ — Circles" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#7c3aed" }] }),
  component: Page,
});
function Page() {
  const { tab = "mine" } = Route.useSearch();
  const nav = useNavigate();
  return <CirclesHub tab={tab} onTab={(t) => void nav({ to: "/circles", search: { tab: t }, replace: true })} />;
}
