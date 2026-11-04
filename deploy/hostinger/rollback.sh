#!/usr/bin/env bash
# Switch back to an earlier release. Usage: rollback.sh            (previous release)
#                                           rollback.sh 20261104190000  (a named release)
set -euo pipefail
APP="${RXF_APP:-/var/www/rxfingertip}"
RESTART="${RXF_RESTART:-sudo systemctl restart rxfingertip}"
PORT="${RXF_PORT:-3000}"
CUR="$(readlink -f "$APP/current")"
if [ -n "${1:-}" ]; then TARGET="$APP/releases/$1"
else TARGET="$(ls -1dt "$APP"/releases/*/ | sed 's:/$::' | grep -vx "$CUR" | head -n1)"; fi
[ -d "$TARGET" ] && [ -f "$TARGET/.output/server/index.mjs" ] || { echo "No usable release at $TARGET" >&2; exit 1; }
ln -sfn "$TARGET" "$APP/current.tmp" && mv -Tf "$APP/current.tmp" "$APP/current"
$RESTART
sleep 2 && curl -fsS -o /dev/null http://127.0.0.1:$PORT/ && echo "Rolled back to $TARGET ($(cat "$TARGET/DEPLOYED_COMMIT" 2>/dev/null))"
