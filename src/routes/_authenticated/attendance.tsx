import { createFileRoute, redirect } from "@tanstack/react-router";

// Old URL kept working: the screen now lives under Business (/biz/attendance).
export const Route = createFileRoute("/_authenticated/attendance")({
  beforeLoad: () => { throw redirect({ to: "/biz/$id", params: { id: "attendance" }, replace: true }); },
});
