#!/usr/bin/env bash
# Bot checks (smooth-responder-v36): Deno tests, and the bundle built twice must be byte-identical.
# The three KNOWN failures below fail on main too (live v131-r2 source); any OTHER failing test fails this check,
# and a known one that starts passing is reported so it can be removed from the list.
set -uo pipefail
BOT=whatsapp/smooth-responder-v36
KNOWN=(
  "chatflow: the default config reproduces the built-in Hi menu exactly, in both languages"
  "shop status: MY CHEMIST asks the joined shops' hours once, after the link, and still sends ONE reply"
  "shop hours page: the page answer reaches the shop-hours module through the handler"
)
log=$(mktemp)
(cd "$BOT" && NO_COLOR=1 deno test --allow-all --no-check . 2>&1) | tee "$log"
summary=$(grep -E '^(ok|FAILED) \| [0-9]+ passed' "$log" | tail -1)
echo "SUMMARY: $summary"
mapfile -t failed < <(sed -n '/^ FAILURES /,$p' "$log" | sed -n 's/ => .*//p' | sed 's/[[:space:]]*$//' | sort -u)
bad=0
for t in "${failed[@]}"; do
  [ -z "$t" ] && continue
  known=0; for k in "${KNOWN[@]}"; do [ "$t" = "$k" ] && known=1; done
  if [ $known = 1 ]; then echo "known failure (also on main): $t"; else echo "::error::NEW failing bot test: $t"; bad=1; fi
done
for k in "${KNOWN[@]}"; do printf '%s\n' "${failed[@]}" | grep -qxF "$k" || echo "::notice::known failure now passes, remove it from the list: $k"; done
[ -z "$summary" ] && { echo "::error::no Deno test summary"; bad=1; }
node scripts/bundle-bot.mjs "$BOT" >/dev/null 2>&1 && a=$(sha256sum "$BOT/bundle/index.js" | cut -d' ' -f1)
node scripts/bundle-bot.mjs "$BOT" >/dev/null 2>&1 && b=$(sha256sum "$BOT/bundle/index.js" | cut -d' ' -f1)
echo "bundle sha256 build 1: ${a:-none}"; echo "bundle sha256 build 2: ${b:-none}"
if [ -z "${a:-}" ] || [ "$a" != "$b" ]; then echo "::error::bundle not reproducible"; bad=1; fi
if ! git diff --quiet -- "$BOT/bundle/index.js"; then echo "::error::committed bundle/index.js is not the build of this source"; bad=1; fi
exit $bad
