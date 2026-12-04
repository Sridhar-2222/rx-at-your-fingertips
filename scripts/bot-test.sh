#!/usr/bin/env bash
# Runs a WhatsApp bot folder's Deno tests offline: copies it to /tmp and swaps jsr:@std/assert for a tiny local
# assert file (the workspace proxy cannot reach jsr.io). Use: scripts/bot-test.sh whatsapp/smooth-responder-v21
set -euo pipefail
src="$(cd "$1" && pwd)"; tmp="$(mktemp -d)"; cp -r "$src"/. "$tmp"/; rm -rf "$tmp/bundle"
cat > "$tmp/assert.ts" <<'TS'
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function assertEquals(a: unknown, b: unknown, m?: string) { if (!eq(a, b)) throw new Error((m ?? "not equal") + "\n" + JSON.stringify(a) + "\n" + JSON.stringify(b)); }
export function assert(c: unknown, m?: string): asserts c { if (!c) throw new Error(m ?? "assert failed"); }
export function assertStringIncludes(a: string, b: string) { if (!a.includes(b)) throw new Error(`"${a}" lacks "${b}"`); }
export function assertMatch(a: string, r: RegExp) { if (!r.test(a)) throw new Error(`${a} !~ ${r}`); }
export function assertNotEquals(a: unknown, b: unknown) { if (eq(a, b)) throw new Error("equal"); }
TS
sed -i 's#"jsr:@std/assert@1"#"./assert.ts"#' "$tmp"/*_test.ts
cd "$tmp" && npx -y deno@2.5.6 test --no-check -A
