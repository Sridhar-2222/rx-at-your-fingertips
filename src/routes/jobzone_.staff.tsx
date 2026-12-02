import { createFileRoute } from "@tanstack/react-router";
// Employer notebook kept only on this phone (components/role/books.tsx, lib/phone-books.ts).
import { RoleShell } from "@/components/role/role-shell";
import { StaffBook } from "@/components/role/books";
import { THEMES } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone_/staff")({
  head: () => ({ meta: [{ title: "నా సిబ్బంది" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.employer; void th;
  return <RoleShell role="employer" title={{ te: "నా సిబ్బంది", en: "My staff" }} guide="పనివారి పేర్లు, రోజు కూలీ రాయండి."><StaffBook accent={th.accent} accentText={th.accentText} /></RoleShell>;
}
