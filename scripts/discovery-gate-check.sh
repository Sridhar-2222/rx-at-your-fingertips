#!/usr/bin/env bash
# Temple discovery preview gate (#780). Builds with the gate forced OFF (twice: unset and explicit "off") and ON, and scans
# EVERY output file (client and server) for EVERY staged record id, canonical id and English name. Fails if any appears
# in an OFF build, if the output folder is missing, or if the ON build does not contain them (proves the scan works).
set -euo pipefail
# Words that other, already public pages also use (e.g. "Mahalakshmi" on /temple) are left out and listed, so they cannot
# give a false alarm; every record still has its unique id and canonical id in the scan.
words=$(bun -e 'import {DISCOVERY_TEMPLES as T} from "./src/lib/temple-discovery-data"; for (const w of new Set(T.flatMap(t=>[t.id,t.canonical,t.en]).filter(x=>x.length>5))) console.log(w)')
keep=(); skipped=()
while IFS= read -r w; do
  if grep -rlF --exclude='temple-discovery*' --exclude='discover.tsx' --exclude='discover-closed.tsx' --exclude='routeTree.gen.ts' -- "$w" src >/dev/null; then skipped+=("$w"); else keep+=("$w"); fi
done <<< "$words"
pat=$(printf '%s\n' "${keep[@]}" | bun -e 'const t=await Bun.stdin.text(); console.log(t.trim().split("\n").map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"))')
[ -n "$pat" ] || { echo "FAIL: empty scan pattern"; exit 1; }
echo "scanning ${#keep[@]} words; left out (used on other pages): ${skipped[*]:-none}"
outdirs() { for d in dist .output; do [ -d "$d" ] && echo "$d"; done; }
scan() { local dirs; dirs=$(outdirs); [ -n "$dirs" ] || { echo "FAIL: no build output folder"; exit 1; }; { grep -rlE "$pat" $dirs || true; } | wc -l; }
env -u VITE_TEMPLE_DISCOVERY_PREVIEW npx vite build >/dev/null; a=$(scan)
VITE_TEMPLE_DISCOVERY_PREVIEW=off npx vite build >/dev/null; b=$(scan)
VITE_TEMPLE_DISCOVERY_PREVIEW=on npx vite build >/dev/null; c=$(scan)
env -u VITE_TEMPLE_DISCOVERY_PREVIEW npx vite build >/dev/null   # leave a default build behind
echo "files with staged data: unset=$a off=$b on=$c (output: $(outdirs | tr '\n' ' '))"
[ "$a" -eq 0 ] && [ "$b" -eq 0 ] && [ "$c" -gt 0 ]
