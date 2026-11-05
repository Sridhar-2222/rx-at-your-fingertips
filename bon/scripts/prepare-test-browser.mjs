// Optional fallback when the standard Playwright browser CDN is unavailable.
// Uses the pinned npm package; extracts without changing archive ownership.
import { createReadStream, createWriteStream, mkdirSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { createBrotliDecompress } from "node:zlib";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
const target = join(tmpdir(), "bon-browser");
mkdirSync(target, { recursive: true });
for (const name of ["chromium", "fonts.tar", "swiftshader.tar"])
  await pipeline(
    createReadStream(`node_modules/@sparticuz/chromium/bin/${name}.br`),
    createBrotliDecompress(),
    createWriteStream(join(target, name), { mode: 0o700 }),
  );
for (const name of ["fonts.tar", "swiftshader.tar"])
  execFileSync("tar", [
    "--no-same-owner",
    "-xf",
    join(target, name),
    "-C",
    target,
  ]);
console.log(
  `BON_TEST_CHROMIUM=${join(target, "chromium")} FONTCONFIG_PATH=/etc/fonts npm run test:e2e`,
);
