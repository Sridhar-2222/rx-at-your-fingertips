# Handover to Manus: product photos not reaching chemist stock

Date: 31 Oct 2026. App: https://rx-fingertip.lovable.app (Lovable project "Rx Fingertip", GitHub `Sridhar-2222/rx-at-your-fingertips`, Supabase project `fsftbvchnifshndssowe`).

## The problem (what the owner sees)
Staff photograph a medicine (front/back) under **Chemist → Shop 33 or Mega → Product photos**, but the product does not appear in the shop's stock.

## What the live database shows (checked 31 Oct, ~18:15 UTC)
| Item | Count |
|---|---|
| Photos uploaded (`chemist-captures` bucket) | 12 |
| Product drafts (`chemist_capture_drafts`) | 8 (6 Mega Pharmacy, 2 Shop 33) |
| Drafts saved to stock | **1** ("SENOSAN toothpaste", Mega; name typed by hand) |
| Drafts with an empty product name | **7** |

So uploads work. Every draft that failed has **no product name**, and a product cannot be saved to stock without a name (and quantity), by design.

## Why the name is empty
1. **Online reader not connected.** The Edge Function `ocr-read` (vision AI) returned **503 `not_configured`** on every call (5 calls, 12:01–14:08 UTC): no AI key secret exists in Supabase.
2. **On-phone reader too weak.** The app then used on-phone OCR (Tesseract, English only, added in commit `8664538`). On these medicine packs it returned no usable name.

## What is already fixed (merged to `main`, PR #58)
- The details page now calls the online reader (`ocr-read`) **first** and falls back to on-phone reading only if that fails.
- Tested with a stubbed reader: two 12 MP photos → name, batch, expiry and MRP filled in on the details page.
- Values are suggestions only: staff check them, tick "I verified every detail", then **Save to stock** (records once, audited).

## What still has to be done
1. **Add the AI key (owner or Manus with the owner's account)**
   - Create a free key at https://aistudio.google.com/apikey (Google account).
   - Supabase dashboard → project `fsftbvchnifshndssowe` → **Edge Functions → Secrets** → add `GEMINI_API_KEY` = the key. Never paste it into chat or code.
   - `ocr-read` also accepts `LOVABLE_API_KEY` or `OPENAI_API_KEY` instead (first one found is used).
2. **Publish the latest code**: Lovable editor → **Publish → Update**. (Automatic publishes from the API did not take effect earlier on 31 Oct; the live site kept an old build until a manual publish.)
3. **Test on a real Android phone, in Chrome (not an in-app browser)**
   - Start → Chemist → Shop 33 → Product photos → front + back photo → tick → Save photos & continue.
   - Details page should fill name/batch/expiry/MRP within a few seconds. Correct if needed, enter quantity, tick, **Save to stock**.
   - Check **Stock records & expiry** shows the product.
   - Confirm in Supabase: `select status, details->>'product_name' from chemist_capture_drafts order by created_at desc limit 5;` → newest row `recorded`.
4. **Finish the 7 old drafts**: open each from **Saved drafts**, type the name and quantity (or tap "Read photos again" once the key is set), tick, Save to stock.

## Things to know
- If `ocr-read` logs show **429/402**, the free tier limit was hit: wait or switch to a paid key.
- Free Gemini tier may let Google use the photos to improve its service. Fine for medicine labels; **do not** use it for patient prescriptions (prescription reading is deliberately off).
- Android may close Chrome while the camera is open ("Unable to complete previous operation due to low memory"). The app keeps typed details and earlier photos and restores them; or take the photo with the camera app first and choose it via **Gallery / files**.
- Pilot shops: every phone that picks Shop 33 (or Mega) shares that shop's one pilot account and stock. Anyone with the link can pick either shop: test data only, replace with per-staff sign-in before a real launch.

## Where the code is
- Photo pages: `src/components/chemist-capture/workspace.tsx`, `src/lib/chemist-capture.ts`
- Online reader: `supabase/functions/ocr-read/index.ts` (deployed; JWT required)
- On-phone reader: `src/lib/chemist-photo-ocr.ts`
- Decisions log: `docs/handover/decisions.md`
