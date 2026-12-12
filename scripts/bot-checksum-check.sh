#!/usr/bin/env bash
# Bot release checksums (supervisor 7615459032): for each listed version, the stored .b64 decodes to the .js whose
# SHA-256 equals the pin; the live (main) loader pin matches the newest one; and v113 rebuilds byte-for-byte from its
# source (v112 commit d57ab47b + PR #773 handler patch). Read-only: builds in a throwaway worktree.
set -euo pipefail
D=whatsapp/smooth-responder-v36
declare -A PIN=([v111]=70b435c55b60b527fb0d9bbaecf5c42c54665372dd4d8f1a28e9e7179bd46b53 [v112]=c67a8a24915000758eab94b4be7f28a019f3e20f2593c0cb00c842b68fc882ad [v113]=225976a272fe90749634ed93613ef5d8c8f59a400cd5a03dafb93b7f2ccbf9fc)
for v in v112 v113; do
  g=$(base64 -d $D/bundle/$v.b64 | gunzip | sha256sum | cut -c1-64)
  [ "$g" = "${PIN[$v]}" ] || { echo "FAIL $v: b64 decodes to $g"; exit 1; }
  echo "ok $v: .b64 decodes to pinned code ${PIN[$v]:0:12}"
done
grep -q "CODE_SHA256 = \"${PIN[v113]}\"" $D/loader/index.js && grep -q 'CODE_ID = "v113_b64"' $D/loader/index.js && echo "ok loader pins v113"
grep -q "${PIN[v112]}" $D/loader/index.js && echo "ok loader names v112 as rollback"
W=$(mktemp -d); git worktree add -q --detach "$W" d57ab47b
trap 'git worktree remove --force "$W"' EXIT
git diff 023dc9bb^1 023dc9bb -- $D/handler.ts | (cd "$W" && git apply)
ln -s "$PWD/node_modules" "$W/node_modules"
(cd "$W" && node scripts/bundle-bot.mjs $D >/dev/null && node scripts/pack-bot.mjs $D vcheck >/dev/null)
r=$(sha256sum "$W/$D/bundle/vcheck.js" | cut -c1-64)
[ "$r" = "${PIN[v113]}" ] && echo "ok v113 rebuilds byte-for-byte from source ($r)" || { echo "FAIL rebuild $r"; exit 1; }
