# Putting bill photo reading (OCR) online (8 Nov 2026)

The reading service is ready in `Sridhar-2222/universal-customer-vault`, folder `ocr-service/` (PaddleOCR models first, Tesseract backup). It needs a free host. Hugging Face Spaces runs it free on a CPU.

1. Go to **huggingface.co** → Sign up (free).
2. Click your picture → **New Space** → name `fingertip-ocr` → SDK **Docker** → Hardware **CPU basic (free)** → **Private** → Create.
3. In the Space → **Files** → **Add file** → **Upload files**: upload `Dockerfile`, `requirements.txt`, `app.py`, `ocr_pipeline.py` from the `ocr-service` folder (GitHub → the repository → ocr-service → each file → Download raw file).
4. In the Space → **Settings** → **Variables and secrets** → add:
   - `SUPABASE_URL` = `https://fsftbvchnifshndssowe.supabase.co`
   - `SUPABASE_ANON_KEY` = the public (anon / publishable) key from Supabase → Project Settings → API
   - `ALLOWED_ORIGINS` = `https://rx-fingertip.lovable.app`
5. Wait for "Running" (first build takes about 10 minutes). Open `https://<your-name>-fingertip-ocr.hf.space/health`; it should show `{"ok":true}`.
6. Tell Claude the Space address. Claude then adds the "Bill photo" button under Buy, tested on a copy before publishing.

Privacy: the service checks the person's sign-in before reading, keeps nothing, and logs no images. Only purchase bills are read; prescriptions are never sent.
