#!/usr/bin/env bash
# Bot release checksums (supervisor 7615459032 / 7642975295). Every check fails the script explicitly.
#   bash scripts/bot-checksum-check.sh             real checks (v112-v114 pins, loader pins, v113 + v114 rebuilds, candidate)
#   bash scripts/bot-checksum-check.sh --self-test proves each check fails on tampered input (negative tests)
# Read-only: rebuilds happen in a throwaway git worktree.
set -euo pipefail
D=whatsapp/smooth-responder-v36
fail() { echo "FAIL: $*"; exit 1; }
declare -A PIN=([v112]=c67a8a24915000758eab94b4be7f28a019f3e20f2593c0cb00c842b68fc882ad [v113]=225976a272fe90749634ed93613ef5d8c8f59a400cd5a03dafb93b7f2ccbf9fc [v114]=b823ce234c3353b10566a09ec36317f88236f00b44d59ebae4c95718d88acc42)

# b64 file -> sha256 of the gunzipped code (what the loader checks)
code_sha() { base64 -d "$1" | gunzip | sha256sum | cut -c1-64; }
check_pin() { local f=$1 want=$2 got; got=$(code_sha "$f") || fail "$f does not decode"; [ "$got" = "$want" ] || fail "$f decodes to $got, pinned $want"; }
check_loader() { # loader file, expected CODE_ID, expected sha, rollback sha
  grep -qx "const CODE_ID = \"$2\";" "$1" || fail "loader CODE_ID is not $2"
  grep -qx "const CODE_SHA256 = \"$3\";" "$1" || fail "loader CODE_SHA256 is not $3"
  grep -qF "$4" "$1" || fail "loader does not name rollback $4"
}

if [ "${1:-}" = "--self-test" ]; then
  P115=$(sed -n 's/^v115 CODE_SHA256 \([0-9a-f]\{64\}\)$/\1/p' $D/bundle/CANDIDATE.txt); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
  base64 -d $D/bundle/v113.b64 | gunzip | sed '1s/^/;/' | gzip -9 | base64 -w0 > "$T/bad.b64"
  ( check_pin "$T/bad.b64" "${PIN[v113]}" ) >/dev/null && fail "self-test: tampered bundle passed"
  sed 's/CODE_ID = "v115_b64"/CODE_ID = "v999_b64"/' $D/loader/index.js > "$T/l1.js"
  ( check_loader "$T/l1.js" v115_b64 "$P115" "${PIN[v114]}" ) >/dev/null && fail "self-test: wrong CODE_ID passed"
  sed "s/$P115/${PIN[v114]}/" $D/loader/index.js > "$T/l2.js"
  ( check_loader "$T/l2.js" v115_b64 "$P115" "${PIN[v114]}" ) >/dev/null && fail "self-test: wrong CODE_SHA256 passed"
  grep -vF "${PIN[v114]}" $D/loader/index.js > "$T/l3.js"
  ( check_loader "$T/l3.js" v115_b64 "$P115" "${PIN[v114]}" ) >/dev/null && fail "self-test: missing rollback passed"
  echo "ok self-test: tampered bundle, wrong CODE_ID, wrong pin and missing rollback all fail"; exit 0
fi

for v in v112 v113 v114; do check_pin $D/bundle/$v.b64 "${PIN[$v]}"; echo "ok $v: .b64 decodes to pinned code ${PIN[$v]:0:12}"; done
want115=$(sed -n 's/^v115 CODE_SHA256 \([0-9a-f]\{64\}\)$/\1/p' $D/bundle/CANDIDATE.txt)
check_loader $D/loader/index.js v115_b64 "$want115" "${PIN[v114]}"; echo "ok loader pins v115 (live), names v114 as rollback"

W=$(mktemp -d); git worktree add -q --detach "$W" d57ab47b
trap 'git worktree remove --force "$W"' EXIT
git diff 023dc9bb^1 023dc9bb -- $D/handler.ts | (cd "$W" && git apply) || fail "PR #773 patch does not apply"
ln -s "$PWD/node_modules" "$W/node_modules"
(cd "$W" && node scripts/bundle-bot.mjs $D >/dev/null && node scripts/pack-bot.mjs $D vcheck >/dev/null) || fail "rebuild failed"
r=$(sha256sum "$W/$D/bundle/vcheck.js" | cut -c1-64)
[ "$r" = "${PIN[v113]}" ] || fail "v113 rebuild gives $r"
echo "ok v113 rebuilds byte-for-byte from source ($r)"

# v114 (live): v113 source + the PR #783 bot diff (squash commit b557bcac on main)
v114src() {
  git -C "$W" checkout -q -- . && git -C "$W" clean -qfd $D
  git diff 023dc9bb^1 023dc9bb -- $D/handler.ts | (cd "$W" && git apply) || fail "PR #773 patch does not apply"
  git diff b557bcac^ b557bcac -- $D | (cd "$W" && git apply --exclude='*/bundle/*') || fail "PR #783 bot diff does not apply"
}
v114src
(cd "$W" && node scripts/bundle-bot.mjs $D >/dev/null && node scripts/pack-bot.mjs $D vcheck >/dev/null) || fail "v114 rebuild failed"
r=$(sha256sum "$W/$D/bundle/vcheck.js" | cut -c1-64)
[ "$r" = "${PIN[v114]}" ] || fail "v114 rebuild gives $r"
echo "ok v114 rebuilds byte-for-byte from source ($r)"

# v115 (live since 12 Dec 2026, version 177): its stored .b64/.js must agree with each other and with the recorded pin.
if [ -f $D/bundle/v115.b64 ]; then
  want=$(sed -n 's/^v115 CODE_SHA256 \([0-9a-f]\{64\}\)$/\1/p' $D/bundle/CANDIDATE.txt)
  [ -n "$want" ] || fail "CANDIDATE.txt has no v115 pin"
  check_pin $D/bundle/v115.b64 "$want"
  [ "$(sha256sum $D/bundle/v115.js | cut -c1-64)" = "$want" ] || fail "v115.js does not match its pin"
  echo "ok v115 (live): .b64 and .js match pin ${want:0:12}"
  # rebuild the candidate: v114 source + this branch's bot diff (against its merge base with main)
  base=$(git merge-base HEAD origin/main)
  v114src
  git diff "$base" HEAD -- $D/handler.ts $D/bot.ts $D/autos.ts | (cd "$W" && git apply) || fail "candidate bot diff does not apply to v114 source"
  (cd "$W" && node scripts/bundle-bot.mjs $D >/dev/null && node scripts/pack-bot.mjs $D vcand >/dev/null) || fail "candidate rebuild failed"
  r=$(sha256sum "$W/$D/bundle/vcand.js" | cut -c1-64)
  [ "$r" = "$want" ] || fail "candidate v115 rebuild gives $r, pinned $want"
  echo "ok candidate v115 rebuilds byte-for-byte from v114 source + bot diff"
fi
