// Packs a built bot bundle for the loader (handover step 4, issue #516). Usage:
//   node scripts/pack-bot.mjs whatsapp/smooth-responder-v36 v71
// Reads <folder>/bundle/index.js (from scripts/bundle-bot.mjs) and writes:
//   <folder>/bundle/<vNN>.js   the code without the build comment and without the supabase import line
//   <folder>/bundle/<vNN>.b64  gzip (level 9) + base64 of that code, the file the database fetches
// Prints CODE_SHA256 (sha-256 of the code text, which the loader pins), CLIENT_NAME (the local name of createClient)
// and the md5 of the .b64 (the database insert checks it). Check: the sha of a decoded .b64 must equal CODE_SHA256.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

const [folder, ver] = process.argv.slice(2);
if (!folder || !ver) { console.error("usage: node scripts/pack-bot.mjs <bot folder> <vNN>"); process.exit(1); }
const src = readFileSync(join(folder, "bundle", "index.js"), "utf8");
const lines = src.split("\n");
const body = lines[0].startsWith("//") ? lines.slice(1).join("\n") : src;
const imp = /^import\{createClient as ([A-Za-z_$][\w$]*)\}from"npm:@supabase\/supabase-js@2";/;
const m = imp.exec(body);
if (!m) { console.error("supabase import line not found at the start of the bundle"); process.exit(1); }
const clientName = m[1];
const rest = body.slice(m[0].length);
const sha = createHash("sha256").update(rest, "utf8").digest("hex");
const b64 = gzipSync(Buffer.from(rest, "utf8"), { level: 9 }).toString("base64");
writeFileSync(join(folder, "bundle", `${ver}.js`), rest);
writeFileSync(join(folder, "bundle", `${ver}.b64`), b64);
console.log(JSON.stringify({ ver, CODE_SHA256: sha, CLIENT_NAME: clientName, b64_chars: b64.length, b64_md5: createHash("md5").update(b64).digest("hex") }, null, 2));
