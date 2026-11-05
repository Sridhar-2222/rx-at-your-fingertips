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
