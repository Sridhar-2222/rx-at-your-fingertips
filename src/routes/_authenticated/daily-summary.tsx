import { createFileRoute, redirect } from "@tanstack/react-router";

// Old URL kept working: the screen now lives under Business (/biz/summary).
export const Route = createFileRoute("/_authenticated/daily-summary")({
  beforeLoad: () => { throw redirect({ to: "/biz/$id", params: { id: "summary" }, replace: true }); },
});
