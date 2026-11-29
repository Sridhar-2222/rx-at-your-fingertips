#!/usr/bin/env bash
# Applies every migration to a throwaway LOCAL Postgres and runs the SQL access tests.
# Usage: PGURL=postgres://postgres@localhost:54329/postgres scripts/local-db-test.sh
# Refuses to run against anything that is not localhost / a unix socket.
set -euo pipefail
PGURL="${PGURL:?set PGURL to a local throwaway database}"
case "$PGURL" in
  *localhost*|*127.0.0.1*|*host=/*) ;;
  *) echo "Refusing: PGURL must point at a local database" >&2; exit 2 ;;
esac
DB="rxf_test_$$"
root="$(cd "$(dirname "$0")/.." && pwd)"
psql "$PGURL" -qAt -v ON_ERROR_STOP=1 -c "create database $DB"
trap 'psql "$PGURL" -qAt -c "drop database if exists $DB" >/dev/null' EXIT
T="${PGURL%/*}/$DB"
[[ "$PGURL" == *"?"* ]] && T="$(echo "$PGURL" | sed "s#/[^/?]*?#/$DB?#")"
run() { psql "$T" -qAt -v ON_ERROR_STOP=1 -f "$1" >/dev/null || { echo "FAILED applying $1" >&2; exit 1; }; }
run "$root/supabase/tests/00_local_stubs.sql"
for f in "$root"/supabase/migrations/*.sql; do run "$f"; done
if [ "${INCLUDE_PENDING:-0}" = "1" ]; then
  for f in "$root"/supabase/pending/*.sql; do [ ! -e "$f" ] || run "$f"; done
fi
echo "Applied $(ls "$root"/supabase/migrations/*.sql | wc -l) migrations"
audit="$(psql "$T" -qAt -v ON_ERROR_STOP=1 -f "$root/supabase/tests/security-audit.sql")"
[ -n "$audit" ] || { echo "FAIL metadata security audit returned no rules" >&2; exit 1; }
# KEEP_GOING=1 (used by scripts/ci-local.sh) reports every failure instead of stopping at the first one.
KEEP_GOING="${KEEP_GOING:-0}"
fails=0; errs=0
while IFS='|' read -r rule violations ok; do
  if [ "$ok" != "t" ]; then
    echo "FAIL metadata security audit: $rule — $violations"
    [ "$KEEP_GOING" = "1" ] || exit 1
    fails=$((fails + 1)); continue
  fi
  echo "PASS metadata security audit: $rule"
done <<< "$audit"
for f in "$root"/supabase/tests/[1-9]*.sql; do
  [ -e "$f" ] || continue
  if ! out="$(psql "$T" -qAt -v ON_ERROR_STOP=1 -f "$f" 2>&1)"; then
    echo "$out"; echo "ERROR in $(basename "$f")"
    [ "$KEEP_GOING" = "1" ] || exit 1
    errs=$((errs + 1)); continue
  fi
  echo "$out" | grep -E "^(PASS|FAIL)" || true
  fails=$((fails + $(echo "$out" | grep -c "^FAIL" || true)))
done
if [ "$KEEP_GOING" = "1" ]; then
  "$root/scripts/local-stock-order-concurrency.sh" "$T" || { echo "ERROR in local-stock-order-concurrency.sh"; errs=$((errs + 1)); }
  [ "$fails" -eq 0 ] && [ "$errs" -eq 0 ] || { echo "$fails FAILED, $errs test files stopped with an error"; exit 1; }
  echo "All SQL access and concurrency tests passed"; exit 0
fi
[ "$fails" -eq 0 ] || { echo "$fails FAILED"; exit 1; }
"$root/scripts/local-stock-order-concurrency.sh" "$T"
echo "All SQL access and concurrency tests passed"
