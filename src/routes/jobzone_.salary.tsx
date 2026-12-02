import { createFileRoute } from "@tanstack/react-router";
// Employer notebook kept only on this phone (components/role/books.tsx, lib/phone-books.ts).
import { RoleShell } from "@/components/role/role-shell";
import { SalaryBook } from "@/components/role/books";
import { THEMES } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone_/salary")({
  head: () => ({ meta: [{ title: "జీతం లెక్కలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.employer; void th;
  return <RoleShell role="employer" title={{ te: "జీతం లెక్కలు", en: "Salary records" }} guide="హాజరు బట్టి జీతం లెక్క వస్తుంది. ఇచ్చిన మొత్తం రాయండి."><SalaryBook accent={th.accent} accentText={th.accentText} /></RoleShell>;
}
