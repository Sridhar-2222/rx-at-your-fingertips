// Save to Vault moved to Fingertip Vault (owner, 9 Nov 2026: "we have a separate vault app"). Phones that still run the
// older service worker land here after sharing; send them to the Fingertip Vault save screen.
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/customer-app_/save")({
  beforeLoad: () => { throw redirect({ to: "/vault/save", replace: true }); },
});
