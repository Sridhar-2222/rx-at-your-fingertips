# Business document Vault — first implementation slice

This feature is separate from the patient prescription/report vault. A signed-in business user can save up to 20 photos or PDF bills in one selection, classify each as purchase, sale, bank transaction or other, add a supplier/customer/category/date/amount, and search saved records with plain-language questions.

## Storage and privacy boundary

- The original file and extracted text are stored in IndexedDB in the current browser profile, keyed by the signed-in user ID.
- Nothing is uploaded to Supabase, Lovable, WhatsApp or an AI provider. The data is not available on another device and may be lost if browser/site data is cleared. This is an initial device-local pilot, not a cloud-synced multi-device vault.
- OCR is optional and runs in the browser for image files using the project's existing Tesseract.js dependency. PDF files are saved and can be opened, but are not OCR-read in this slice. Browser OCR may download its worker and English language data from the configured public CDN the first time it runs; the bill image itself is not sent there.
- OCR text and any suggested amount are untrusted. A person must enter or confirm an amount before it contributes to a total. Unknown document dates are left blank and excluded from month-filtered answers.
- Accepted files are images or PDFs up to 20 MB each; a batch can contain at most 20 files.

## Retrieval behavior

The query helper applies deterministic filters over confirmed record type, supplier/customer, category, extracted text and explicitly entered dates. It can answer simple totals such as “total purchases from Sri Lakshmi” and list matching records such as “construction materials” or “bank transactions this month”. Each result retains a button to open the original source. It is not an LLM and does not infer undocumented amounts or dates.

## Next milestone

For use across phones or business staff, implement a private cloud store with tenant-scoped RLS and signed file access, plus migration/access tests and safe import/export. Add PDF text extraction and Telugu OCR only after selecting and evaluating an appropriate reader. A paid OCR/AI subscription is not required for this slice.
