#!/usr/bin/env bash
# Proves supabase/tests/live-dry-run.sql is atomic on a STAGING copy of the live schema:
#   staging = auth/storage stubs + exact live baseline (00_local_stubs.sql) + the migrations already live.
# For each run mode (psql -f autocommit, psql -c one batch, psql -1 -f one transaction) and for a copy with an
# error injected halfway, it checks the dry run reports its result and that the schema fingerprint and row
# counts are IDENTICAL before and after. Also prints the staging fingerprint to compare with the live one.
# Usage: PGURL=postgres://postgres@localhost:54317/postgres scripts/check-dry-run-atomic.sh   (local only)
set -euo pipefail
PGURL="${PGURL:?set PGURL to a local throwaway server}"
case "$PGURL" in *localhost*|*127.0.0.1*|*host=/*) ;; *) echo "Refusing: PGURL must be local" >&2; exit 2;; esac
root="$(cd "$(dirname "$0")/.." && pwd)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
db="rxf_stage_$$"; base="${PGURL%/*}"; q="${PGURL#*\?}"; [ "$q" = "$PGURL" ] && q="" || q="?$q"; T="$base/$db$q"
sed '/^-- Test helpers/,$d' "$root/supabase/tests/00_local_stubs.sql" > "$tmp/baseline.sql"
state() { psql "$T" -qAt -F '|' -f "$root/supabase/tests/fingerprint.sql"
  psql "$T" -qAt -c "select 'rows|'||(select count(*) from auth.users)||','||(select count(*) from public.businesses)||','||(select count(*) from public.audit_logs)||','||(select count(*) from storage.objects)||','||(select count(*) from pg_namespace where nspname='t')"; }
fresh() { psql "$PGURL" -qAt -c "drop database if exists $db" -c "create database $db" >/dev/null 2>&1
  psql "$T" -qAt -v ON_ERROR_STOP=1 -f "$tmp/baseline.sql" >/dev/null
  for f in "$root"/supabase/migrations/*.sql; do
    grep -qxF "$(basename "$f")" "$root/supabase/tests/pending-migrations.txt" && continue   # only migrations already live
    PGOPTIONS='-c client_min_messages=warning' psql "$T" -qAt -v ON_ERROR_STOP=1 -f "$f" >/dev/null
  done
  psql "$T" -qAt -c "insert into storage.buckets(id,name) values ('patient-vault','patient-vault') on conflict do nothing" >/dev/null; }
python3 - "$root/supabase/tests/live-dry-run.sql" "$tmp/broken.sql" <<'PY'
import sys; s=open(sys.argv[1]).read(); i=s.index('-- ===== tests 20_')
open(sys.argv[2],'w').write(s[:i]+'  EXECUTE $boom$ select 1/0 $boom$;\n'+s[i:])
PY
fails=0
run() { # mode label, expected error text
  fresh; before="$(state)"
  case "$1" in
    f)  out=$(PGOPTIONS='-c client_min_messages=warning' psql "$T" -qAt -f "$root/supabase/tests/live-dry-run.sql" 2>&1 || true);;
    # one simple-query batch like psql -c, but through stdin (\gexec) because the file exceeds the 128 KB argv limit
    c)  out=$( { echo 'select $rxf_batch$'; cat "$root/supabase/tests/live-dry-run.sql"; echo '$rxf_batch$ \gexec'; } |
          PGOPTIONS='-c client_min_messages=warning' psql "$T" -qAt 2>&1 || true);;
    1f) out=$(PGOPTIONS='-c client_min_messages=warning' psql "$T" -qAt -1 -f "$root/supabase/tests/live-dry-run.sql" 2>&1 || true);;
    boom) out=$(PGOPTIONS='-c client_min_messages=warning' psql "$T" -qAt -f "$tmp/broken.sql" 2>&1 || true);;
  esac
  after="$(state)"; msg="$(echo "$out" | grep -o 'ERROR:.*' | head -1)"
  if [ "$before" = "$after" ] && echo "$msg" | grep -q "$2"; then echo "PASS [$1] $msg | unchanged"; else echo "FAIL [$1] $msg"; diff <(echo "$before") <(echo "$after") || true; fails=$((fails+1)); fi
}
run f " passed, 0 failed"
run c " passed, 0 failed"
run 1f " passed, 0 failed"
run boom "division by zero"
fresh; echo "== staging fingerprint (compare with live):"; psql "$T" -qAt -F ' | ' -f "$root/supabase/tests/fingerprint.sql"
psql "$PGURL" -qAt -c "drop database if exists $db" >/dev/null
[ "$fails" -eq 0 ] && echo "Dry run is atomic in every mode" || { echo "$fails FAILED"; exit 1; }
