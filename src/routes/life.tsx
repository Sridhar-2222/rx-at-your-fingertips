import { createFileRoute } from "@tanstack/react-router";
// Life — Family Halls: one clean home for children, youngsters, couples, parents and grandparents. FingerTrips sits
// inside it. Independent from Sanatana AI — Temple. Data and rules: lib/life.ts.
import { Icon, RoleShell, type Tile } from "@/components/role/role-shell";
import { Person } from "@/components/role/art";
import { HALLS, type HallId } from "@/lib/life";

export const Route = createFileRoute("/life")({
  head: () => ({ meta: [{ title: "జీవితం — కుటుంబ హాళ్లు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }, { name: "theme-color", content: "#7a3b52" }] }),
  component: Page,
});
const GESTURE: Record<HallId, "wave" | "phone" | "hug" | "thumbs" | "namaste"> = { children: "wave", youngsters: "phone", couples: "hug", parents: "thumbs", grandparents: "namaste" };
function Page() {
  const tiles: Tile[] = [
    ...HALLS.map((h) => ({ te: h.te, en: h.en, icon: <Person gesture={GESTURE[h.id]} className="h-10 w-10" />, href: `/life/${h.id}`, color: "#fff" })),
    { te: "ఫింగర్‌ట్రిప్స్", en: "FingerTrips · journey safety", icon: <Icon name="pin" />, href: "/family", big: true },
  ];
  return <RoleShell role="life" homeHere title={{ te: "జీవితం — కుటుంబ హాళ్లు", en: "Life — Family Halls" }} tiles={tiles}
    guide="మీ హాల్ ఎంచుకోండి. ప్రయాణ భద్రత కోసం ఫింగర్‌ట్రిప్స్." />;
}
