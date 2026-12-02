import { createFileRoute } from "@tanstack/react-router";
// Employer notebook kept only on this phone (components/role/books.tsx, lib/phone-books.ts).
import { RoleShell } from "@/components/role/role-shell";
import { AttendanceBook } from "@/components/role/books";
import { THEMES } from "@/lib/role-shell";

export const Route = createFileRoute("/jobzone_/attendance")({
  head: () => ({ meta: [{ title: "హాజరు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.employer; void th;
  return <RoleShell role="employer" title={{ te: "హాజరు", en: "Attendance" }} guide="ప్రతి రోజు వచ్చారా రాలేదా నొక్కండి."><AttendanceBook  /></RoleShell>;
}
