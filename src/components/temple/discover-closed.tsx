// Shown when the discovery preview gate is off (every normal build): no staged temple data, just a way back.
import { PALETTES } from "@/lib/sanatana";
import { Card, SOFT, vars } from "./space/space-ui";

export const DISCOVERY_PARENT = "/temple/space";

export function DiscoveryClosed() {
  return (
    <div lang="te" style={vars(PALETTES.home)} className="min-h-screen bg-[var(--bg)] px-4 py-6 text-[var(--text)]">
      <Card className="mx-auto max-w-xl space-y-3" >
        <h1 className="text-2xl font-bold">తీర్థయాత్రల జాబితా</h1>
        <div data-discovery-closed>ఈ జాబితా ఇంకా సమీక్షలో ఉంది. త్వరలో వస్తుంది. · This list is still under review.</div>
        <a className={SOFT} href={DISCOVERY_PARENT}>🏠 Temple Circles</a>
      </Card>
    </div>
  );
}
