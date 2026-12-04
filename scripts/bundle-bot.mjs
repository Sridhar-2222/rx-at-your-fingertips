// Makes ONE small file for deploying the WhatsApp bot (Edge Function smooth-responder).
// Why: the 11 source files (~230 KB) are too large to send in one deploy call from a Claude session,
// and a partial deploy breaks the bot. The bundle is the same code, minified, with every invisible
// character written as a \u escape so it can be copied and byte-checked safely.
//
// Use:  node scripts/bundle-bot.mjs whatsapp/smooth-responder-v20
// Out:  whatsapp/smooth-responder-v20/bundle/index.js  (deploy this alone, entrypoint index.js, verify_jwt false)
// Lines are kept under ~400 characters (--line-limit) so the file can be read and copied whole into a deploy call.
// Needs esbuild (npx -y esbuild@0.24 is used if not installed).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) { console.error("usage: node scripts/bundle-bot.mjs <bot folder>"); process.exit(1); }
mkdirSync(join(dir, "bundle"), { recursive: true });
const out = join(dir, "bundle", "index.js");
execFileSync("npx", ["-y", "esbuild@0.24", join(dir, "index.ts"), "--bundle", "--format=esm", "--platform=neutral",
  "--external:npm:*", "--minify", "--line-limit=400", "--charset=utf8", "--legal-comments=none", `--outfile=${out}`], { stdio: "inherit" });

// Invisible / look-alike characters → \u escapes (valid inside strings, templates and regex literals; the minified
// output has no comments). Visible Telugu, emoji and symbols stay as they are.
const INVISIBLE = /[\u00A0\u00AD\u200B-\u200F\u2028\u2029\u2060\uFE00-\uFE0F\uFEFF]/g;
const src = readFileSync(out, "utf8");
const safe = src.replace(INVISIBLE, (c) => "\\u" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0"));
writeFileSync(out, `// Built by scripts/bundle-bot.mjs from ${dir} — do not edit; change the source and rebuild.\n` + safe);
console.log(out, Buffer.byteLength(readFileSync(out)), "bytes");
