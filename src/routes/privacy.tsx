import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Rx Fingertip" },
      {
        name: "description",
        content: "How Rx Fingertip protects and uses your information.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <h1 className="text-3xl font-bold text-primary">Privacy</h1>
        <p>
          Your information is stored securely and is used only to run your shop or your health
          records. Only you and the people you allow can see it. We never sell your information.
          Patient health records are kept separately with stricter protection. You can ask us to
          show, correct or delete your information at any time.
        </p>
        <p>
          Contact: Sri Vasudeva Medical Agencies, Karimnagar,
          <br />
          Phone: [PHONE], Email: [EMAIL]
        </p>
      </div>
    </SiteShell>
  );
}
