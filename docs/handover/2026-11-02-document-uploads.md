# Document selection and attachment support — 2 November 2026

Owner reports that documents cannot be selected/uploaded. Previous picker-only changes removed media hints but app validators and private Storage buckets still accepted only photos/PDF. Word and Excel support was genuinely missing; Android providers can also return a blank or generic MIME type for an otherwise supported saved file.

Changes:
- Visible bilingual Upload document control with explicit PDF, DOC, DOCX, XLS, XLSX and CSV extensions/MIME hints, separate from the existing camera/photo controls.
- Applied to patient vault, prescription documents, purchase/sales capture and distributor invoice attachments. Physical product-label capture remains photo-only.
- Consistent validators, content types and filename extensions throughout these flows. Known extensions repair missing/generic Android MIME labels; file bytes, original name and last-modified time stay intact. Unsupported executable/HTML uploads remain rejected.
- Office attachments display as documents, not broken images. Word/Excel/CSV capture attachments are not sent to the photo reader or treated as extracted medicine lines. They need manual details/verification.
- Private Storage buckets support these explicit MIME types. Existing file sizes remain: 10 MB vault/prescription/invoice attachments; 20 MB purchase/sales capture documents. No bucket became public; RLS, grants and ownership rules were not changed.

Live migration: 20261102044652_allow_office_document_uploads. The file was created with Supabase CLI migration new, then renamed to the timestamp recorded by the live ledger. It extends four existing private bucket allowlists and the prescription-page MIME check. Post-apply queries confirm all requested document types allowed, privacy/file limits unchanged. Security-advisor categories were unchanged from the pre-apply baseline.

Validation: 330 library tests pass, including each document type through vault/bill/prescription validators and paths, Android generic MIME with exact byte preservation, and mocked private vault upload persistence for every document type. TypeScript and production build pass. Live Storage configuration was verified; actual phone chooser/provider selection and real authenticated file upload/reopen remain to be tested. This change does not implement original-file chemist-to-distributor order exchange or Office-content extraction.
