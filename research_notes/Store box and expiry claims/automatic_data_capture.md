# Automatic capture of a small chemist's purchase, batch/expiry and credit-note data (India, as of Dec 2026)

Research date: 8 Dec 2026. Method: web search only. Many primary pages (docs.cleartax.in, cleartax.in, mahagst.gov.in, arxiv.org, care.margcompusoft.com, invoicedataextraction.com) could not be fetched from this session (network allowlist), so several findings rely on search-engine summaries of those pages, not full reads. Those are marked "(snippet)". Verify them before relying on them.

## 1. GST e-invoicing: threshold, 30-day rule, batch/expiry fields, buyer access, QR content

### Takeaway
E-invoicing (IRN) is compulsory for B2B invoices **and credit/debit notes** from suppliers with aggregate turnover above ₹5 crore (since 1 Aug 2023). The e-invoice JSON schema *can* carry batch number and expiry (`BchDtls`), but these fields are optional. A recipient can download the full e-invoice JSON from the e-invoice portal for 6 months. GSTR-2B and the signed QR code carry only invoice-level summaries: no batch, expiry or line items. E-invoices are a partial route. They cover only larger distributors, and batch/expiry are present only if the distributor's software fills the optional fields.

### Cited Findings
- **Threshold:** e-invoicing applies to taxpayers whose aggregate annual turnover in any financial year from 2017-18 onward exceeded ₹5 crore, effective 1 Aug 2023 (secondary sources: Tally, Vyapar, IndiaFilings; summarised 2026) — [Tally: e-invoicing limit](https://tallysolutions.com/gst/e-invoicing-limit-india/); [IndiaFilings](https://www.indiafilings.com/learn/gst-einvoice-30-day-rule-10crore-turnover/)
- **Proposed cut to ₹2 crore:** one secondary source mentions it as proposed, not notified. I found no official notification (unverified as of Dec 2026) — [Tally: e-invoicing rules 2026](https://tallysolutions.com/business-guides/e-invoicing-compliance-rules-in-2026/)
- **30-day reporting rule:** from 1 Apr 2025, taxpayers with AATO ≥ ₹10 crore cannot report invoices, **credit notes or debit notes** to the IRP more than 30 days after the document date. A GSTN advisory dated 5 Nov 2024 lowered this threshold from ₹100 crore. Suppliers with AATO between ₹5 crore and ₹10 crore must e-invoice but are not under the 30-day hard stop (snippet) — [GSTN advisory hosted by MahaGST](https://www.mahagst.gov.in/public/uploads/gstnadvisory/1760531580_293%20Advisory%20Time%20Limit%20for%20Reporting%20e%20Invoice%20on%20the%20IRP%20Portal%20%20Lowering%20of%20Threshold%20to%20AATO%2010%20Crores%20and%20Above.pdf); [Taxscan](https://www.taxscan.in/new-30-day-e-invoice-rule-from-april-1-2025-what-businesses-need-to-know/502806); [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/stricter-gst-e-invoicing-rules-businesses-beyond-inr-10/489361)
- **Schema legal basis:** the e-invoice schema (FORM GST INV-01) was substituted by Notification 60/2020-Central Tax — [GST Council: notification 60/2020](https://www.gstcouncil.gov.in/sites/default/files/2024-05/notfctn-60-central-tax-hindi-2020.pdf); [ICAI branch copy of schema v1.1](https://vasai.icai.org/detail/38865.aspx)
- **Batch/expiry in the JSON:** each `ItemList` entry can contain `BchDtls` with `Nm` (batch name/number, 3–20 characters), `ExpDt` (expiry date) and `WrDt` (warranty date). Dates are DD/MM/YYYY strings in ClearTax's sample payload (snippet) — [ClearTax e-invoice object](https://docs.cleartax.in/cleartax-docs/e-invoicing-api/e-invoicing-api-reference/resources-and-master/e-invoice-object); [SleekBill JSON format PDF](https://sleekbill.in/images/articles/Json-format-e-invoice.pdf); [Vertex: India IRP lot identification](https://developer.vertexinc.com/einvoicing/docs/india-irp-lot-identification)
- **Optional fields:** `BchDtls` is an optional block. I could not open the official schema rows to confirm cardinality, so "optional" rests on secondary schema summaries and on the fact that only GSTINs, document details, values, HSN and similar fields are mandatory (snippet). **MRP is not a standard field.** I found no source showing an MRP field in the e-invoice item schema. Distributors sometimes put it in free-text or "other details", which cannot be relied on (inference; see Gaps).
- **Credit notes are e-invoiced:** document types include invoice, credit note and debit note. Once the IRP issues an IRN for a credit note, the note auto-populates the supplier's GSTR-1 and flows to the recipient's GSTR-2B — [ICMAI: auto-population advisory](https://icmai.in/upload/Taxation/Advisory_0303_22.pdf); [Taxguru](https://taxguru.in/?p=808047); [Taxmann](https://taxmann.com/post/blog/gst-e-invoicing-concept-process-and-guidance)
- **Buyer download of the full e-invoice:** registered suppliers **and recipients** with an active GSTIN can log in to the e-invoice portal and download e-invoice JSON by IRN, by period (financial year + month, bulk) or from a list of IRNs. Recipients can filter by supplier GSTIN. JSON is available for **6 months from IRN generation**. Bulk requests stay in download history for only 2 days. Cancelled IRNs can be viewed, but not downloaded as PDF — [WB Commercial Taxes: FAQs & manual on e-invoice JSON download](https://comtax.wb.gov.in/GST/e-invoicing/FAQs%20&%20Manual%20for%20e-Invoice%20JSON%20download%20functionality.pdf); [IndiaFilings: how to download e-invoice](https://www.indiafilings.com/learn/how-to-download-e-invoice-from-gst-portal); [Eztax news, 4 Oct 2023](https://eztax.in/news/2023-10-04-new-e-invoices-json-export-on-gst-portal)
- **QR code content:** the B2B signed QR code is a JWT signed by the IRP. It carries supplier GSTIN, recipient GSTIN, invoice number, document type, date, invoice value, **number of line items**, **HSN of the main item only** (highest taxable value), IRN and IRN date. It has **no line items, batch or expiry** — [ClearTax: QR code generation](https://cleartax.in/s/gst-e-invoice-qr-code-generation); [Masters India: signed QR code](https://www.mastersindia.co/blog/signed-qr-code-e-invoicing-system/); [Taxguru](https://taxguru.in/goods-and-service-tax/e-invoice-system-gst.html)
- **GSTR-2B content:** GSTR-2B gives supplier-wise and document-wise (invoice/credit note) ITC details. Secondary sources describe it at document level. None of the sources I found showed item, HSN or batch rows in GSTR-2B — [GST portal: GSTR-2B manual](https://tutorial.gst.gov.in/userguide/returns/Manual_gstr2b.htm); [Zoho: GSTR-2B overview](https://zoho.com/in/books/gst/how-to-file-gstr-2b.html)
- **GSTR-2B timing / IMS:** GSTR-2B is generated automatically on the 14th of each month. Under the Invoice Management System (IMS), for credit notes from Oct 2025 onward the recipient can keep a credit note "pending" for a set period. On acceptance, ITC is reduced (GSTN IMS advisory, ~Jan 2026) (snippet) — [GSTN IMS advisory hosted by MahaGST](https://www.mahagst.gov.in/public/uploads/gstnadvisory/1768890416_375%20Attention%20%20Important%20Advisory%20on%20IMS.pdf)
- **Adoption (old figures only):** in Oct 2020, ~27,400 taxpayers generated 4.95 crore IRNs. After three months, >37,000 taxpayers had generated 16.80 crore IRNs (PIB/MeitY, 2020–21). I found no current (2025–26) count — [Taxscan](https://www.taxscan.in/more-than-495-lakh-e-invoices-generated-on-nic-portal-by-27400-taxpayers-within-the-first-month-of-introduction-says-govt/81860); [Taxguru: 3-month journey](https://taxguru.in/goods-and-service-tax/gst-e-invoice-system-completed-journey-3-months.html)

### Inferences
- A tier-2/3 Telangana chemist buys mostly from local stockists and sub-stockists. Some will be above ₹5 crore turnover (and so e-invoice), and some will be below it (and so issue no IRN). Coverage per chemist therefore depends on their supplier mix and will rarely be 100%. This is an estimate; no data was found.
- Even where an IRN exists, batch/expiry reaches the buyer only if the distributor's billing software fills `BchDtls`. The QR code cannot supply this, so "scan the QR code" captures only the invoice header (GSTIN, number, date, value, line count). That header is still useful as a completeness check: "this bill should have N lines".
- The portal download is a manual, logged-in action by the chemist (or their accountant). It is not a third-party API on the chemist's behalf without credentials/consent. The 6-month window means it must be pulled at least monthly.
- GSTR-2B is the best **completeness ledger**: every e-invoiced or GSTR-1-reported purchase and credit note per supplier, with number, date and value. It can flag bills or credit notes missing from the app, but it cannot supply batch/expiry/MRP.

### Gaps
- Official cardinality of `BchDtls`/`ExpDt` (the official schema PDF could not be fetched). It is very likely optional, but this should be confirmed from einvoice1.gst.gov.in schema documents.
- Whether any API (GSP or IRP) lets a **recipient** fetch full e-invoice JSON programmatically, and at what cost. GSP recipient-side APIs were not found in search. ClearTax, IRIS and Masters India docs were unreachable.
- What share of pharma distributors/stockists populate `BchDtls`. No data was found.
- The current number of e-invoicing taxpayers, and the number in pharma wholesale. No 2025–26 figure was found.
- Whether a ₹2 crore threshold has been notified. No official notification was found.

## 2. Distributor software exports (Marg ERP, Retailio, Pharmarack etc.)

### Takeaway
The most realistic "zero-typing" route with full batch/expiry/MRP is a direct electronic bill from the distributor's ERP. Marg ERP (dominant in pharma distribution) supports importing purchase bills from several sources. These are Marg-to-Marg transfer, a "GST Standard format", Marg CSV, Excel/CSV/PDF, email, and a Retailio integration that auto-uploads distributor invoices into the retailer's purchase bill. These routes are tied to the chemist also running Marg (or a compatible ERP). No open national format with good adoption was documented.

### Cited Findings
- Marg ERP purchase-bill import methods: Excel/CSV, PDF, Marg-to-Marg transfer, "GST Standard format", Marg CSV, and import from email (Marg support/marketing; vendor claim) — [Marg retail software](https://margcompusoft.com/retail/retail_software.html); [Marg Care: transaction import](https://care.margcompusoft.com/margerp/transaction-import/177849/1/How-to-Download-Bills-through)
- Marg–Retailio integration: "invoices generated by any ERP software will get auto uploaded in the Marg Software" into Purchase Bill via a Retailio ID (Control Room → Digital Purchase → Generate Bill) (snippet; vendor) — [Marg Care: download bills through Retailio](https://care.margcompusoft.com/margerp/transaction-import/177849/1/How-to-Download-Bills-through)
- Marg "ERP-to-ERP" ordering links a chemist's Marg ERP to the distributor's. Item codes, GST rates and HSN sync (vendor marketing) — [Marg: ERP-to-ERP order](https://margcompusoft.com/erp-to-erp-order-distributor.html); [Marg blog](https://margcompusoft.com/m/?p=48407)
- Marg pharma retail lists batch-wise stock, expiry alerts and e-invoice generation (vendor) — [Marg: drug inventory](https://margcompusoft.com/retail/drug-inventory-management-software.html); [Marg chemist invoicing](https://margcompusoft.com/chemist-store-invoicing-software.html)
- GoFrugal (another pharmacy POS) requires item, quantity, batch number and expiry at purchase entry — [GoFrugal: batch and expiry](https://community.gofrugal.com/portal/en/kb/articles/batch-and-expiry)
- No search result documented Pharmarack's purchase-import feature or format.

### Inferences
- Where a distributor runs Marg and the chemist uses Marg or Retailio, purchase bills with batch/expiry/MRP arrive electronically today. A new product would have to either integrate with these channels (Retailio/Marg partnership, or parsing the export files) or ask distributors to send the CSV/PDF. Small handwritten-bill chemists (a target group in this repo) are unlikely to be on Marg retail.
- The distributor's PDF invoice (often WhatsApped) is machine-generated text. Parsing a PDF's text layer is far more reliable than a phone photo, so a "forward the PDF" route is worth testing (inference).

### Gaps
- Adoption figures: share of Telangana distributors on Marg, and how many chemists use Retailio/Pharmarack. Not found.
- Field specification of Marg's "GST Standard format" and Retailio's bill payload (whether batch/expiry/MRP are included). The Marg Care pages were unreachable.
- Pharmarack's import capability.

## 3. OCR accuracy and cost for printed pharma purchase bills (phone photos)

### Takeaway
LLM-vision readers (Gemini 2.5 family etc.) are reported at roughly 90–98% field-level accuracy on general invoice datasets. No published benchmark was found for Indian pharma bills or for the line-level batch/expiry/MRP fields that matter here. The cost per page is small (Google Document AI invoice parser: $0.10 per document of up to 10 pages; Gemini Flash: ~258 tokens per image tile at roughly $0.375–0.75 per million input tokens in Dec 2026 list prices). The real constraint is per-line error, not cost: a chemist must check the result.

### Cited Findings
- An arXiv paper (2509.04469, Sep 2025) benchmarks eight multimodal LLMs (GPT-5; Gemini 2.5 Pro/Flash/Flash-lite; Gemma 3) on three public invoice datasets, zero-shot, image versus text parsing. Its results tables could not be retrieved — [arXiv 2509.04469](https://arxiv.org/html/2509.04469v1)
- Blog/vendor figures for Gemini 2.5 Flash conflict: 95.2% on 93 EU invoices (LinkedIn post) and "97.8% field accuracy" (unspecified dataset). These are self-reported and not line-item specific — [LinkedIn post](https://cy.linkedin.com/in/christoph-schillmeier); [AIMultiple invoice OCR](https://aimultiple.com/invoice-ocr)
- A 2024 HackerNoon benchmark gave Gemini 1.5 Pro 90.0% accuracy without line items and 90.2% with them — [HackerNoon](https://hackernoon.com/the-best-ai-models-for-invoice-processing-benchmark-comparisons)
- Google Document AI invoice parser: $0.10 per document of 1–10 pages, with committed-use tiers at $0.09/$0.08. A forum user saw ~$0.01/page in the calculator, which is unresolved — [Google Document AI pricing](https://cloud.google.com/document-ai/pricing); [Google forum thread](https://discuss.google.dev/t/document-ai-pricing-for-invoices/147740)
- Gemini image input: 258 tokens per image (tile). Snippets show Flash input prices of $0.375–$0.75 per 1M tokens (Gemini 3.x Flash, introductory pricing through 31 Dec 2026), which conflict. Verify on the pricing page — [Vertex AI pricing](https://cloud.google.com/vertex-ai/generative-ai/pricing); [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing)
- Internal context (this repository, not external evidence): the app already reads purchase-bill photos with free Gemini/Gemma (`/api/vault-bill-read`, `callBestFree`) and the phone's Tesseract. Unclear fields are left empty and flagged, and a person must confirm before posting. The synthetic on-phone label benchmark is 180/180 after glare correction (scripts/ocr-bench; synthetic, not real bills) — see /home/user/rx-at-your-fingertips/AGENTS.md

### Inferences
- Typical failure modes on Indian pharma bills are known from practice rather than from a published study (unverified): dense small-font tables with 15–40 lines; batch codes with look-alike characters (0/O, 1/I, 5/S, 8/B); expiry written as MM/YY versus MMYY; MRP versus PTR versus rate columns swapped; free-goods/scheme columns; folded or curled thermal paper; multi-page bills. Any of these makes a single wrong batch/expiry likely per bill even at 98% field accuracy. With 20 lines × 3 critical fields = 60 fields, 98% accuracy implies ~1 error per bill (arithmetic estimate).
- Cost estimate (arithmetic, Dec 2026 list prices): a high-resolution bill photo tiled into ~4–6 tiles ≈ 1,000–1,500 input tokens plus ~1,500 output tokens comes to well under ₹1 per bill on Gemini Flash. Document AI costs ~₹8–9 per bill (about $0.10). Free-tier Gemini/Gemma keeps the cost at zero within quota limits.
- Cross-checking OCR output against GSTR-2B/e-invoice (invoice number, date, total, line count from the QR) can catch missed bills and some line errors. It cannot verify batch/expiry.

### Gaps
- No public benchmark on Indian pharma purchase bills or on batch/expiry/MRP fields specifically.
- Line-item accuracy from arXiv 2509.04469 (paper not retrievable here).
- Indian commercial invoice-OCR API prices (e.g., Nanonets, Docsumo, Indian GSPs) were not found.

## 4. Credit notes: e-invoiced? fetchable? how claims are tracked today

### Takeaway
GST credit notes from e-invoicing suppliers get an IRN and appear in the buyer's GSTR-2B (and IMS). But pharma expiry (LBE) settlements are often not issued as GST credit notes at all. Trade guidance has said "no LBE credit notes to be uploaded on GST portal", and expiry goods often move on a challan. GST data will therefore miss many expiry credits. Chemists' bodies still report delays and disputes over LBE settlement (AIOCD circular, Dec 2025).

### Cited Findings
- Credit notes from e-invoicing suppliers get IRNs, flow into GSTR-1 and then the recipient's GSTR-2B. The recipient can keep them pending or accept them in IMS (credit notes from Oct 2025) — [ICMAI advisory](https://icmai.in/upload/Taxation/Advisory_0303_22.pdf); [GSTN IMS advisory](https://www.mahagst.gov.in/public/uploads/gstnadvisory/1768890416_375%20Attention%20%20Important%20Advisory%20on%20IMS.pdf)
- A trade-body list of demands (undated PDF on Medical Dialogues) asks that LBE credit notes be settled within 60 days of receipt of L/B/E goods, with no zero-value credit notes. It also says "No LBE credit notes to be uploaded on GST Portal", and notes expiry returns are often sent on challan — [Medical Dialogues PDF: issues causing concerns to trade members](https://medicaldialogues.in/pdf_upload/issues-causing-concerns-to-trade-members-146429.pdf)
- AIOCD issued an internal mandatory circular demanding strict compliance by stockists and companies on settling LBE claims. Chronicle Pharmabiz reported it on 11 Dec 2025 under the headline "AIOCD enforces mandatory MRP minus 25% rule for LBE claims". The full terms were not retrieved — [Pharmabiz via Magzter](https://www.magzter.com/ar/stories/health/Chronicle-Pharmabiz/AIOCD-ENFORCES-MANDATORY-MRP-MINUS-25-RULE-FOR-LBE-CLAIMS)
- Karnataka chemists' body KPRDO asked the state FDA to make manufacturers, CFAs and wholesalers accept loose expiry cut strips and issue credit notes, and called the issue unresolved — [Chemxpert](https://chemxpert.com/all-news/kprdo-urges-karnataka-fda-to-resolve-dual-issues-of-credit)
- Earlier disputes: chemists clashed with Abbott over expired drugs (Business Standard, Apr 2017) — [Business Standard](https://www.business-standard.com/article/companies/chemists-lock-horns-with-abbott-over-expired-drugs-117041201403_1.html)
- Pharmacy software already offers an "expiry return" screen grouped by distributor (GoFrugal; return at MRP, purchase rate or landing cost). A vendor blog says distributors usually accept near-expiry returns for batches with 30–90 days left, and the hard part is knowing which batches qualify in time (vendor claim) — [GoFrugal: pharmacy expiry management](https://cdn.gofrugal.com/blog/pharmacy-expiry-management/); [Goclixy blog](https://saas.goclixy.com/blog/eliminate-drug-expiry-losses-pharmacy-india)

### Inferences
- An expiry-claims product cannot rely on GSTR-2B to detect settlement of expiry claims. Some credits come as GST credit notes (visible in 2B with number/date/value but no batch). Others come as non-GST "financial" credit notes, rate adjustments on the next bill, or challans (invisible). Capturing the paper or PDF credit note (photo/forward) plus the chemist's "claim sent" record remains necessary.
- The practical claim record is chemist-generated: list of batches returned, the date sent and the challan number. The product can create this from its own stock/expiry data at the moment of return, which avoids the data-capture problem for the claim side.

### Gaps
- Exact AIOCD Dec 2025 circular terms (MRP − 25% basis, timelines).
- Share of LBE credits issued as GST credit notes versus non-GST adjustments. No data was found.
- How Telangana chemists track pending claims today (registers, distributor statements). No survey was found.

## 5. Existing Indian services reconciling expiry claims / credit notes with GST data

### Takeaway
GST reconciliation tools (ClearTax, Tally, Zoho, ICAI templates) match purchase registers, credit notes and debit notes against GSTR-2B/IMS at document level. None was found that reconciles **pharma expiry claims** (batch-level returns versus credit notes received). Pharmacy POS tools handle expiry returns but do not reconcile settlement against GST data.

### Cited Findings
- ClearTax's GSTR-2B versus purchase-register tool labels documents Matched / Mismatched / Partially matched / Missing in PR. It accepts invoice, credit note or debit note document types. It claims a three-way match with IMS since Oct 2024 (vendor) — [ClearTax: 2B vs PR guide](https://docs.cleartax.in/product-help-and-support/for-small-businesses/gst-compliance/gstr-3b/gstr-2b-vs-purchase-register-reconciliation-a-step-by-step-guide); [ClearTax: AI ITC matching](https://cleartax.in/s/ai-itc-matching)
- Tally matches supplier credit notes by reason, number and date in the voucher, after which they move to "Reconciled" — [Tally: GSTR-2B reconciliation](https://tallysolutions.com/gst/gstr-2b-reconciliation-mismatches-how-to-fix/)
- An ICAI AI use-case tool matches purchase register, debit note and credit note entries against GSTR-2B B2B and CDNR sheets, from exact to fuzzy matching — [ICAI AI use case](https://ai.icai.org/usecases_details.php?id=209)
- Pharmacy software with expiry/return features: GoFrugal, Vyapar, Marg, Medbikri, Pharma Phantom (vendor pages). None claims claim-settlement reconciliation with GST — [Vyapar pharmacy](https://vyaparapp.in/free/inventory-management-software/pharmacy); [Medbikri on SourceForge](https://sourceforge.net/software/product/Medbikri); [G2: Pharma Phantom](https://www.g2.com/products/pharma-phantom/discuss)
- Suvit: no relevant result was found.

### Inferences
- A clear gap exists: batch-level "returned → claim sent → credit received (GST CRN in 2B, or non-GST)" tracking for small chemists. The GST side can be done with off-the-shelf 2B downloads (Excel/JSON from the GST portal), using CDNR rows for credit notes.

### Gaps
- Suvit, Vyapar and Tally specifics on pharma credit notes were not retrieved. No evidence was found of any startup focused on chemist expiry-claim reconciliation (absence of evidence, not proof).

## Summary of routes (synthesis of the above; coverage figures are estimates, not data)
| Route | Batch/expiry/MRP? | Coverage | Typing | Cost | Notes |
|---|---|---|---|---|---|
| e-invoice JSON download (portal, chemist login) | Batch+expiry only if `BchDtls` filled; MRP not a schema field | Suppliers > ₹5 cr turnover only | None (monthly download) | Free | 6-month window; manual login |
| Scan e-invoice QR | No (header + line count + main HSN) | Same as above | None | Free | Good completeness check |
| GSTR-2B / IMS (Excel/JSON) | No | All GSTR-1-reporting suppliers, incl. GST credit notes | None | Free | Document-level ledger to catch missing bills/CNs |
| Distributor ERP export (Marg/Retailio CSV, PDF) | Yes, usually | Distributors on Marg etc.; chemist must use a compatible import | None | Integration effort | No open standard found |
| PDF bill (text layer) parse | Yes | Distributors who send PDFs (e.g., on WhatsApp) | Check only | Low | Untested here |
| Phone-photo OCR/LLM | Yes, with errors (~1 error/bill estimated) | All paper bills | Check every line | <₹1/bill (Gemini Flash) to ~₹8/bill (Document AI) | Already in app (free Gemini/Gemma + confirm) |
| Paper credit note photo / claim record in app | Batch from the app's own return list | All | Minimal | Low | Needed because LBE credits often bypass GST |
