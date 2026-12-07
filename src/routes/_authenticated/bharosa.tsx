import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { SayIt } from "@/components/say-it";
import { BHAROSA_NAV, BHAROSA_TILES } from "@/lib/bharosa-screen";

export const Route = createFileRoute("/_authenticated/bharosa")({
  head: () => ({
    meta: [
      { title: "భరోసా AI — Bharose AI" },
      { name: "description", content: "Patient front door: speak, type or photograph what you need." },
    ],
  }),
  component: BharosaPatientScreen,
});

/** Patient opening screen (owner, 7 Dec 2026: black background, built alongside the pilot).
 *  The mic, text and photo entry is the existing Say it component (speech → rules → existing screens).
 *  Tiles open only existing screens; a tile with no screen says "Not built yet" and has no link. */
function BharosaPatientScreen() {
  return (
    <SiteShell>
      <main className="bharosa-screen mx-auto flex min-h-[80vh] w-full max-w-md flex-col gap-5 bg-background px-4 py-6 text-foreground">
        <header className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Bharose AI</p>
          <h1 className="text-3xl font-bold text-foreground">మీ ఆరోగ్యం</h1>
          <p className="text-lg text-foreground">మీకు ఏం సహాయం కావాలి?</p>
        </header>

        <SayIt kind="patient" />

        <ul className="grid grid-cols-2 gap-3">
          {BHAROSA_TILES.map((tile) => (
            <li key={tile.id}>
              {tile.to ? (
                <Link
                  to={tile.to}
                  className="flex min-h-[76px] items-center rounded-2xl border border-border bg-card p-3 text-left text-base font-semibold text-card-foreground"
                >
                  {tile.te}
                </Link>
              ) : (
                <div
                  aria-disabled="true"
                  className="flex min-h-[76px] flex-col justify-center rounded-2xl border border-border bg-card p-3 text-left text-base text-muted-foreground"
                >
                  <span className="font-semibold">{tile.te}</span>
                  <span className="text-xs">Not built yet</span>
                </div>
              )}
            </li>
          ))}
        </ul>

        <nav aria-label="Main" className="mt-auto grid grid-cols-4 border-t border-border">
          {BHAROSA_NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex min-h-14 items-center justify-center text-sm font-semibold text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </main>
    </SiteShell>
  );
}
