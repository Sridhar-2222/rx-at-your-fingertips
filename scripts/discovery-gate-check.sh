#!/usr/bin/env bash
# Builds twice and checks that staged temple-discovery names ship ONLY when VITE_TEMPLE_DISCOVERY_PREVIEW=on.
set -euo pipefail
names='Puruhutika|Manikyamba|Ksheerarama|Grishneshwar'
npx vite build >/dev/null 2>&1
off=$(grep -rlE "$names" dist .output 2>/dev/null | wc -l || true)
VITE_TEMPLE_DISCOVERY_PREVIEW=on npx vite build >/dev/null 2>&1
on=$(grep -rlE "$names" dist .output 2>/dev/null | wc -l || true)
echo "files with staged names: default build=$off, preview build=$on"
npx vite build >/dev/null 2>&1   # leave the default build behind
[ "$off" -eq 0 ] && [ "$on" -gt 0 ]
