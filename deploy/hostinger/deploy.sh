#!/usr/bin/env bash
# Runs ON the Hostinger VPS as the rxf user (or via .github/workflows/deploy-hostinger.yml).
# Builds a new release next to the old ones, switches the `current` link only after every check
# passes, and switches back automatically if the new server does not answer.
# Usage: deploy.sh [branch]   (default: main)
set -euo pipefail
BRANCH="${1:-main}"
APP="${RXF_APP:-/var/www/rxfingertip}"
RESTART="${RXF_RESTART:-sudo systemctl restart rxfingertip}"
PORT="${RXF_PORT:-3000}"
REPO="${RXF_REPO:-git@github.com:Sridhar-2222/rx-at-your-fingertips.git}"
STAMP="$(date -u +%Y%m%d%H%M%S)"
NEW="$APP/releases/$STAMP"
export PATH="$HOME/.bun/bin:$PATH"

mkdir -p "$APP/releases"
PREV="$(readlink -f "$APP/current" 2>/dev/null || true)"

echo "==> Fetching $BRANCH into $NEW"
git clone --depth 1 --branch "$BRANCH" "$REPO" "$NEW"
cd "$NEW"
git rev-parse HEAD > DEPLOYED_COMMIT

echo "==> Install, test, type check, build (Node server)"
bun install --frozen-lockfile
bun run test
bun run typecheck
printf '%s' "$STAMP" > public/release.txt   # built in, served at /release.txt: identifies this release
NITRO_PRESET=node-server bun run build
test -f .output/server/index.mjs

echo "==> Switching current -> $NEW"
ln -sfn "$NEW" "$APP/current.tmp" && mv -Tf "$APP/current.tmp" "$APP/current"
$RESTART

ok=""
for _ in $(seq 1 20); do
  # The answer must come from the NEW release (an old process can still be up for a moment after restart).
  served="$(curl -fsS "http://127.0.0.1:$PORT/release.txt" 2>/dev/null || true)"
  if [ "$served" = "$STAMP" ] && curl -fsS -o /dev/null "http://127.0.0.1:$PORT/"; then ok=1; break; fi
  sleep 1
done
if [ -z "$ok" ]; then
  echo "!! New release did not answer on :$PORT — rolling back" >&2
  if [ -n "$PREV" ]; then
    ln -sfn "$PREV" "$APP/current.tmp" && mv -Tf "$APP/current.tmp" "$APP/current"
    $RESTART
  fi
  exit 1
fi

echo "==> Live: $(cat DEPLOYED_COMMIT)"
# Keep the five newest releases for rollback.
ls -1dt "$APP"/releases/*/ | tail -n +6 | xargs -r rm -rf
