import { createFileRoute } from "@tanstack/react-router";
// Driver: own earnings notebook, kept only on this phone (lib/phone-books.ts). The chat never shows fares.
import { RoleShell } from "@/components/role/role-shell";
import { EarningsBook } from "@/components/role/books";
import { THEMES } from "@/lib/role-shell";
export const Route = createFileRoute("/driver_/earnings")({
  head: () => ({ meta: [{ title: "నా సంపాదన" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.driver;
  return <RoleShell role="driver" title={{ te: "నా సంపాదన", en: "My earnings" }} guide="ప్రతి రైడ్ తర్వాత ఎంత వచ్చిందో రాయండి. ఈ ఫోన్‌లోనే ఉంటుంది."><EarningsBook who="driver" accent={th.accent} accentText={th.accentText} /></RoleShell>;
}
