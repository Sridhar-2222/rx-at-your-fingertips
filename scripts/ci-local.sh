#!/usr/bin/env bash
# Free stand-in for the GitHub "Checks" workflow (.github/workflows/ci.yml) while GitHub Actions is unpaid.
# Runs the same jobs on this machine: library tests, production build, type check, and the SQL access tests
# on a THROWAWAY local Postgres (never the real project).
#
# Usage:  bash scripts/ci-local.sh            (all checks)
#         bash scripts/ci-local.sh app        (app checks only)
#         bash scripts/ci-local.sh db         (database checks only)
#         CI_LOG_DIR=/some/folder bash scripts/ci-local.sh db   (also keep the full database logs there)
# Needs: bun; for the database part either PGURL=postgres://postgres@localhost:<port>/postgres pointing at a local
# throwaway server, or the Postgres server programs installed (Debian/Ubuntu: apt-get install -y postgresql).
# Writes nothing into the repo: generated files are restored and the database runs on a temporary copy.
# Exit 0 = everything passed, or only the KNOWN failures below failed. Paste the summary into docs/HANDOVER.md.
set -uo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
what="${1:-all}"
declare -a summary=()
bad=0
note() { summary+=("$1"); }

# Failures already written up in docs/DIFFICULTIES.md ("SQL tests need Supabase extensions"). Remove a line once fixed.
KNOWN=(
  "FAIL every bucket is private and limits file types"   # public bs-photos bucket (BharoSearch shop photos)
  "ERROR in 99b_photo_desk_review.sql"                   # stops at verify_needs_owner (20261125095054)
  "ERROR in 99zd_security_followup.sql"                  # same
)

app_checks() {
  cd "$root" || exit 1
  echo "== Install"; bun install --frozen-lockfile || { note "install            FAIL"; bad=1; return; }
  echo "== Library tests"
  if bun run test; then note "library tests      PASS"; else note "library tests      FAIL"; bad=1; fi
  echo "== Production build"
  if bun run build >/tmp/rxf-ci-build.log 2>&1; then note "production build   PASS"; else tail -30 /tmp/rxf-ci-build.log; note "production build   FAIL"; bad=1; fi
  echo "== Type check (after the build, which regenerates src/routeTree.gen.ts)"
  if bun run typecheck; then note "type check         PASS"; else note "type check         FAIL"; bad=1; fi
  if ! git diff --quiet -- src/routeTree.gen.ts; then
    note "route list         STALE in git (Lovable rebuilds it; GitHub's type check would fail) - restored"
    git checkout -- src/routeTree.gen.ts
  fi
}

pg_started=""; pg_dir=""
start_pg() {
  if [ -n "${PGURL:-}" ]; then return 0; fi
  local bin; bin="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
  [ -n "$bin" ] && [ -x "$bin/initdb" ] || { echo "No PGURL and no Postgres server found. Install it (apt-get install -y postgresql) or set PGURL."; return 1; }
  local port="${PGPORT:-54329}" dir; dir="$(mktemp -d /tmp/rxf-ci-pg.XXXXXX)"; pg_dir="$dir"
  local as=(); if [ "$(id -u)" = "0" ]; then chown postgres "$dir"; as=(su postgres -c); fi
  local init="$bin/initdb -D $dir/data -A trust -U postgres >/dev/null"
  local start="$bin/pg_ctl -D $dir/data -o '-p $port -k /tmp' -l $dir/log -w start >/dev/null"
  if [ ${#as[@]} -gt 0 ]; then "${as[@]}" "$init" && "${as[@]}" "$start"; else bash -c "$init" && bash -c "$start"; fi || { echo "Could not start Postgres"; return 1; }
  pg_started="$bin/pg_ctl -D $dir/data stop -m fast"; [ ${#as[@]} -gt 0 ] && pg_started="su postgres -c \"$pg_started\""
  export PGURL="postgres://postgres@localhost:$port/postgres"
}
stop_pg() { [ -z "$pg_started" ] || bash -c "$pg_started" >/dev/null 2>&1 || true; [ -z "$pg_dir" ] || rm -rf "$pg_dir"; }
trap stop_pg EXIT

db_checks() {
  command -v psql >/dev/null || { note "database tests     SKIPPED (psql missing)"; bad=1; return; }
  start_pg || { note "database tests     SKIPPED (no local Postgres)"; bad=1; return; }
  local copy; copy="$(mktemp -d /tmp/rxf-ci-copy.XXXXXX)"
  cp -r "$root/supabase" "$root/scripts" "$copy/"
  cat "$root/scripts/ci-local-stubs.sql" >> "$copy/supabase/tests/00_local_stubs.sql"
  # The stubs stand in for these extensions; plain Postgres cannot create them.
  sed -i -E '/^[[:space:]]*create extension if not exists (pg_cron|pg_net)/Id' "$copy"/supabase/migrations/*.sql
  local p label log
  for p in 0 1; do
    label="database tests"; [ "$p" = "1" ] && label="db + staged SQL"
    log="$copy/db$p.log"
    echo "== $label"
    KEEP_GOING=1 INCLUDE_PENDING=$p bash "$copy/scripts/local-db-test.sh" >"$log" 2>&1
    local passes problems new=()
    passes=$(grep -c '^PASS' "$log" || true)
    problems="$(grep -E '^(FAIL|ERROR in|FAILED applying)' "$log" || true)"
    while IFS= read -r line; do
      [ -n "$line" ] || continue
      local known=0 k; for k in "${KNOWN[@]}"; do [[ "$line" == "$k"* ]] && known=1; done
      [ "$known" = "1" ] || new+=("$line")
    done <<< "$problems"
    grep -E '^(FAIL|ERROR in|FAILED applying|Applied)' "$log" || true
    [ -z "${CI_LOG_DIR:-}" ] || cp "$log" "$CI_LOG_DIR/"   # CI_LOG_DIR=<folder> keeps the full logs (error details)
    if grep -q '^FAILED applying' "$log"; then note "$(printf '%-18s' "$label") FAIL (a migration did not apply; see above)"; bad=1
    elif [ ${#new[@]} -gt 0 ]; then note "$(printf '%-18s' "$label") FAIL: $passes passed; NEW: ${new[*]}"; bad=1
    elif [ -n "$problems" ]; then note "$(printf '%-18s' "$label") PASS apart from known failures ($passes passed)"
    else note "$(printf '%-18s' "$label") PASS ($passes passed)"; fi
  done
  rm -rf "$copy"
}

case "$what" in
  app) app_checks ;;
  db) db_checks ;;
  *) app_checks; db_checks ;;
esac

echo; echo "===== Local checks on $(git -C "$root" rev-parse --short HEAD) ($(date -u +%Y-%m-%dT%H:%MZ)) ====="
printf '%s\n' "${summary[@]}"
exit $bad
