#!/usr/bin/env bash
# Temple discovery preview gate (#780; supervisor 7641905772 / 7642975295).
# Cleans the output, builds with the gate unset, "off" and "on", and scans EVERY output file (client and server) for
# every staged record's id, canonical id, English name, Telugu name and locality, every group id/name, and its serialized
# JSON form. Any grep error (status > 1) or a missing output folder fails the check. OFF builds must contain none of them;
# the ON build must contain them (proves the scan can see the data).
set -euo pipefail
fail() { echo "FAIL: $*"; exit 1; }
words=$(bun -e '
import { DISCOVERY_TEMPLES as T, DISCOVERY_GROUPS as G } from "./src/lib/temple-discovery-data";
const w = new Set<string>();
for (const t of T) for (const x of [t.id, t.canonical, t.en, t.te, t.locality, JSON.stringify(t.canonical)]) w.add(x);
for (const g of G) for (const x of [g.id, g.en, g.te]) w.add(x);
for (const x of w) if (x.length >= 6) console.log(x);')
[ -n "$words" ] || fail "no staged words"
# A word that other, already public pages also use cannot prove a leak. It is left out and printed; each record still
# has its own id and canonical id in the scan.
keep="$(mktemp)"; skipped=()
while IFS= read -r w; do
  set +e; grep -rlF --exclude='temple-discovery*' --exclude='discover.tsx' --exclude='discover-closed.tsx' --exclude='routeTree.gen.ts' -- "$w" src >/dev/null; st=$?; set -e
  case $st in 0) skipped+=("$w") ;; 1) printf '%s\n' "$w" >> "$keep" ;; *) fail "grep error $st while checking src for: $w" ;; esac
done <<< "$words"
echo "scanning $(wc -l < "$keep") words; left out (used on other pages): ${skipped[*]:-none}"
build() { rm -rf dist .output; env -u VITE_TEMPLE_DISCOVERY_PREVIEW ${1:+VITE_TEMPLE_DISCOVERY_PREVIEW=$1} npx vite build >/dev/null 2>&1 || fail "build ($1) failed"; }
scan() {
  local dirs=(); for d in dist .output; do [ -d "$d" ] && dirs+=("$d"); done
  [ ${#dirs[@]} -gt 0 ] || fail "no build output folder"
  set +e; out=$(grep -rlF -f "$keep" "${dirs[@]}"); st=$?; set -e
  [ $st -le 1 ] || fail "grep error $st while scanning output"
  [ -z "$out" ] && echo 0 || echo "$out" | wc -l
}
build ""; a=$(scan)
build off; b=$(scan)
build on; c=$(scan)
build ""   # leave a default build behind
rm -f "$keep"
echo "files with staged data: unset=$a off=$b on=$c"
[ "$a" -eq 0 ] || fail "staged data in the default build"
[ "$b" -eq 0 ] || fail "staged data in the gate-off build"
[ "$c" -gt 0 ] || fail "scan found nothing in the preview build (scan is blind)"
echo "ok: no staged data in normal builds"
