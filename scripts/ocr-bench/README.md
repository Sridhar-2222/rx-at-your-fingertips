# On-device label reading benchmark (chemist product photos)

Measures the phone-side reader (Tesseract in the browser) on synthetic strip/carton labels with known answers:
clean, silver foil with glare, white-on-dark, tilted + blurred, small photo, faint (embossed-style) foil.
6 products × 6 conditions × front/back = 72 photos, 180 fields (name, batch, expiry, MRP, pack). No real data.

Result 5 Nov 2026 (`src/lib/photo-enhance.ts` + `readProductPhotosLocally`): **180/180 correct, 0 wrong**
vs the previous single raw read **149/180, 1 wrong** (foil 27→30, faint foil 2→30). The original-photo fallback
was not needed for any product. Synthetic photos only — confirm on real strips before claiming field accuracy.

## Run (Chromium + Bun; nothing leaves the machine)
```sh
D=/tmp/ocrbench/www; mkdir -p $D/core $D/lang
cp node_modules/tesseract.js/dist/{tesseract.min.js,worker.min.js} $D/
cp node_modules/tesseract.js-core/tesseract-core*.{js,wasm} $D/core/
curl -L -o $D/lang/eng.traineddata.gz https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz
bun build src/lib/photo-enhance.ts --outfile $D/enhance.js --format esm
cp scripts/ocr-bench/{bench.html,truth.json} $D/ && cp scripts/ocr-bench/{run.cjs,score.ts} /tmp/ocrbench/
(cd $D && python3 -m http.server 8765 --bind 127.0.0.1 &) ; node /tmp/ocrbench/run.cjs   # writes reads.json
bun run /tmp/ocrbench/score.ts
```
To test real photos: add them with their correct values to `truth.json` and load them instead of `draw()`.

## Real shop photos, 11 Nov 2026 (20 photos of 18 packs, 94 fields; photos not in the repo)
| Reader | Correct | Left empty | Wrong |
| --- | --- | --- | --- |
| Before (single upright read) | 7 | 53 | 34 |
| After: name only from a confident page, pack/expiry/MRP rules, other rotations when unclear | 18 | 75 | 1 |
| After, when the pack is already in the shop's stock list | +8 names, all correct | | |

The synthetic set above does not represent real foil strips (sideways text, embossed foil, faint dot-matrix stamps,
rubber bands, two packs in one frame). The one remaining wrong value is a pack count misread as "40 TABS" for 10.
Names are the weak point of on-phone reading: they are suggested only above `MIN_NAME_CONFIDENCE` or when the text
matches a product the shop already stocks (`nameFromKnownProducts`).
