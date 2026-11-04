#!/usr/bin/env bash
# Switch back to an earlier release. Usage: rollback.sh            (previous release)
#                                           rollback.sh 20261104190000  (a named release)
set -euo pipefail
APP="${RXF_APP:-/var/www/rxfingertip}"
RESTART="${RXF_RESTART:-sudo systemctl restart rxfingertip}"
PORT="${RXF_PORT:-3000}"
CUR="$(readlink -f "$APP/current")"
if [ -n "${1:-}" ]; then TARGET="$APP/releases/$1"
else
  # The release just before the current one (release folder names are UTC timestamps, so they sort by time).
  cur_name="$(basename "$CUR")"
  prev_name="$(ls -1 "$APP/releases" | sort | awk -v c="$cur_name" '$0 < c' | tail -n1)"
  [ -n "$prev_name" ] || { echo "No release older than $cur_name" >&2; exit 1; }
  TARGET="$APP/releases/$prev_name"
fi
[ -d "$TARGET" ] && [ -f "$TARGET/.output/server/index.mjs" ] || { echo "No usable release at $TARGET" >&2; exit 1; }
ln -sfn "$TARGET" "$APP/current.tmp" && mv -Tf "$APP/current.tmp" "$APP/current"
$RESTART
want="$(cat "$TARGET/public/release.txt" 2>/dev/null || true)"
for _ in $(seq 1 20); do
  served="$(curl -fsS "http://127.0.0.1:$PORT/release.txt" 2>/dev/null || true)"
  if { [ -z "$want" ] || [ "$served" = "$want" ]; } && curl -fsS -o /dev/null "http://127.0.0.1:$PORT/"; then
    echo "Rolled back to $TARGET ($(cat "$TARGET/DEPLOYED_COMMIT" 2>/dev/null))"; exit 0
  fi
  sleep 1
done
echo "!! $TARGET did not answer on :$PORT" >&2; exit 1
