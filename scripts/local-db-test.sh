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
echo "Applied $(ls "$root"/supabase/migrations/*.sql | wc -l) migrations"
fails=0
for f in "$root"/supabase/tests/[1-9]*.sql; do
  [ -e "$f" ] || continue
  out="$(psql "$T" -qAt -v ON_ERROR_STOP=1 -f "$f" 2>&1)" || { echo "$out"; echo "ERROR in $f"; exit 1; }
  echo "$out" | grep -E "^(PASS|FAIL)" || true
  fails=$((fails + $(echo "$out" | grep -c "^FAIL" || true)))
done
[ "$fails" -eq 0 ] && echo "All SQL access tests passed" || { echo "$fails FAILED"; exit 1; }
