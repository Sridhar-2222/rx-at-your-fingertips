#!/usr/bin/env bash
# Bot checks (smooth-responder-v36): Deno tests, and the bundle built twice must be byte-identical and equal the commit.
# FAILS CLOSED: Deno exit status must be exactly 0 (no failures) or exactly 1 (test failures); anything else is an
# abnormal end. No summary line, fewer than MIN_TESTS tests, a parsed failure list that does not match the summary's
# failed count, any failing test not in KNOWN, or any type error beyond the known baseline fails the job. The three KNOWN failures also fail on main
# (live v131-r2 source); a known one that starts passing is reported so it can be removed from the list.
set -uo pipefail
BOT=whatsapp/smooth-responder-v36
MIN_TESTS=514   # 511 passed + 3 known failures at v133r4 (main has 491); raise it when tests are added, never lower it silently
# Typecheck: production code (index.ts and every file it imports) + the Pharma test files. Known baseline = exactly one error.
TYPECHECK=(index.ts chemai.ts pharma.ts pharma_test.ts pharma_handler_test.ts chemai_test.ts entry_register_test.ts)
TYPE_BASELINE="TS2871 later.ts:87"
KNOWN=(
  "chatflow: the default config reproduces the built-in Hi menu exactly, in both languages"
  "shop status: MY CHEMIST asks the joined shops' hours once, after the link, and still sends ONE reply"
  "shop hours page: the page answer reaches the shop-hours module through the handler"
)
bad=0
log=$(mktemp)
(cd "$BOT" && NO_COLOR=1 deno test --allow-all --no-check . 2>&1) > "$log"
status=$?
cat "$log"
echo "deno exit status: $status"
summary=$(grep -E '^(ok|FAILED) \| [0-9]+ passed( \([0-9]+ steps\))? \| [0-9]+ failed' "$log" | tail -1)
echo "SUMMARY: ${summary:-<none>}"
if [ -z "$summary" ]; then echo "::error::no Deno test summary line (incomplete run)"; exit 1; fi
passed=$(sed -E 's/^[A-Z a-z]+\| ([0-9]+) passed.*/\1/' <<<"$summary")
failedN=$(sed -E 's/.*\| ([0-9]+) failed.*/\1/' <<<"$summary")
echo "parsed: passed=$passed failed=$failedN"
if ! [[ "$passed" =~ ^[0-9]+$ && "$failedN" =~ ^[0-9]+$ ]]; then echo "::error::could not parse the summary"; exit 1; fi
if [ $((passed + failedN)) -eq 0 ]; then echo "::error::zero tests ran"; exit 1; fi
if [ $((passed + failedN)) -lt "$MIN_TESTS" ]; then echo "::error::only $((passed + failedN)) tests ran, expected at least $MIN_TESTS"; bad=1; fi
if [ "$status" -ne 0 ] && [ "$status" -ne 1 ]; then echo "::error::abnormal Deno exit status $status (only 0 or 1 accepted)"; bad=1; fi
mapfile -t failed < <(sed -n '/^ FAILURES /,$p' "$log" | sed -n 's/ => .*//p' | sed 's/[[:space:]]*$//' | grep -v '^$' | sort -u)
echo "failure names parsed: ${#failed[@]}"
if [ "${#failed[@]}" -ne "$failedN" ]; then echo "::error::parsed ${#failed[@]} failure names but the summary says $failedN failed"; bad=1; fi
if [ "$failedN" -eq 0 ] && [ "$status" -ne 0 ]; then echo "::error::deno exited $status with no failed tests"; bad=1; fi
if [ "$failedN" -gt 0 ] && [ "$status" -ne 1 ]; then echo "::error::failures reported but deno exited $status (expected exactly 1)"; bad=1; fi
for t in "${failed[@]}"; do
  known=0; for k in "${KNOWN[@]}"; do [ "$t" = "$k" ] && known=1; done
  if [ $known = 1 ]; then echo "known failure (also on main): $t"; else echo "::error::NEW failing bot test: $t"; bad=1; fi
done
for k in "${KNOWN[@]}"; do printf '%s\n' "${failed[@]}" | grep -qxF "$k" || echo "::notice::known failure now passes, remove it from the list: $k"; done
tlog=$(mktemp)
(cd "$BOT" && NO_COLOR=1 deno check "${TYPECHECK[@]}" 2>&1) > "$tlog"
tstatus=$?
types=$(awk '/^TS[0-9]+ /{code=$1} /^[[:space:]]+at file:\/\/\//{ if (code!="") { sub(/.*smooth-responder-v36\//,""); split($0,a,":"); print code" "a[1]":"a[2]; code="" } }' "$tlog" | sort)
echo "typecheck exit status: $tstatus"; echo "type errors: ${types:-<none>}"
if [ "$types" != "$TYPE_BASELINE" ]; then echo "::error::type errors differ from the baseline ($TYPE_BASELINE)"; cat "$tlog"; bad=1; fi
if [ "$tstatus" -ne 1 ]; then echo "::error::deno check exit $tstatus (baseline has one known error, so exactly 1 is expected)"; bad=1; fi
a=""; b=""
node scripts/bundle-bot.mjs "$BOT" >/dev/null 2>&1 && a=$(sha256sum "$BOT/bundle/index.js" | cut -d' ' -f1)
node scripts/bundle-bot.mjs "$BOT" >/dev/null 2>&1 && b=$(sha256sum "$BOT/bundle/index.js" | cut -d' ' -f1)
echo "bundle sha256 build 1: ${a:-none}"; echo "bundle sha256 build 2: ${b:-none}"
if [ -z "$a" ] || [ "$a" != "$b" ]; then echo "::error::bundle not reproducible"; bad=1; fi
if ! git diff --quiet -- "$BOT/bundle/index.js"; then echo "::error::committed bundle/index.js is not the build of this source"; bad=1; fi
echo "RESULT: $([ $bad = 0 ] && echo PASS || echo FAIL)"
exit $bad
