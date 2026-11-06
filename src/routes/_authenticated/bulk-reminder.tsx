import { createFileRoute, redirect } from "@tanstack/react-router";

// Old URL kept working: the screen now lives under Business (/biz/reminder).
export const Route = createFileRoute("/_authenticated/bulk-reminder")({
  beforeLoad: () => { throw redirect({ to: "/biz/$id", params: { id: "reminder" }, replace: true }); },
});
