import { createFileRoute, redirect } from "@tanstack/react-router";

// Old URL kept working: the screen now lives under Business (/biz/monthly).
export const Route = createFileRoute("/_authenticated/accounts")({
  beforeLoad: () => { throw redirect({ to: "/biz/$id", params: { id: "monthly" }, replace: true }); },
});
