# Stock migration assessment: Shop 33 and Mega (AppSheet to Rx Fingertip)

Status: assessment only. No data has been migrated. Live Rx Fingertip inventory is unchanged.

## 1. Source inventory (ai-in-the-racks, read-only)
| Shop | Rows | Products | Batch | Expiry | MRP | Company | Review state |
|---|---|---|---|---|---|---|---|
| Shop 33 | 14 | 10 | 12 | 11 | 12 | 13 | 13 unreviewed, 1 junk suggested |
| Mega | 2 | 1 | 1 | 1 | 1 | 1 | 2 unreviewed (1 AI pending) |

- Every row has qty = 1. Treat this as a row count, not a stock quantity.
- No row has a product link (`product_id` is empty; `products` is empty).
- Photo paths point to `stock_Images/...` and are not in Supabase storage.
- The same source is also tracked in the AppSheet-era sheet "4SAI-SHOP33", which has manual review notes.

## 2. Known data problems (from the sheet's review notes)
- Two Optidew rows share one front photo (probable duplicate scan).
- Two Arvilet Letrozole rows share one photo (probable duplicate scan).
- One row (bin 12) has photos of a floor and a laptop, not medicine. Treat as invalid.
- Several dates were misread by AI and later corrected by hand (e.g. MFG/EXP swapped by years).
- Two rows have no MRP; four rows have no expiry date.

## 3. Field mapping (source to destination)
| Source (ai-in-the-racks `stock_items`) | Destination (Rx `shop_stock_entries`) | Rule |
|---|---|---|
| shop_id to shops.code | business_id | Map 33 and MEGA to the Rx business rows created in M1 |
| product_name | product_name | Trim; keep original case |
| company | note | No column yet; see decision D5 |
| pack_size | pack | Direct |
| batch_no | batch | Direct; null stays null |
| expiry_date | expiry_date | Direct; null is flagged, never filled |
| mrp | mrp | Direct; null stays null |
| qty | quantity | Do NOT copy as stock; see section 5 |
| bin_no | bin | Direct |
| front_photo / back_photo | not migrated; path kept in note | Files are in the Drive folder stock_Images (see section 6) |
| mfg_date | not migrated | No column yet; see decision D5 |
| review_status / ai_status | not migrated | Imported rows start as "needs checking" |
| id, source, ai_error, ocr_raw, review_notes | note (short reference) | Traceability only |

## 4. Duplicate prevention
- Match key: business + normalised product name + batch + expiry + bin.
- A row matching an existing Rx row is skipped and logged, never merged silently.
- Rows whose front photo hash matches another row are flagged as possible duplicates.
- Rows marked "junk suggested" or showing a non-medicine photo are excluded.
- Re-running the import must produce the same result (idempotent: keyed on the source ID stored in note).

## 5. Keeping unverified history out of balances
- Imported rows get review_status = "needs checking" and are excluded from any balance or expiry total until a person verifies them.
- Balances use only verified rows (or a new physical count), never legacy quantities.
- Fresh entries require: actual quantity, unit, batch, expiry, MRP, company and manufacturing date, plus physical verification.
- Quantity stays as entered by staff; the legacy qty = 1 is not used.

## 6. Photo recovery
- The 16 AppSheet photos appear to be in the Drive folder "stock_Images" (owner aiintheracks@gmail.com, shared with the owner).
- Confirmed present: 24e717d5 front and back photos.
- Not yet checked: the other entries. Recovery needs a copy step, which requires approval.

## 7. Rollback plan
1. Before any import, export the source tables and the Drive file list to CSV.
2. Run the import on a Supabase development branch with synthetic data only.
3. Live import only with approval. Tag every imported row with a migration batch ID.
4. Rollback = delete rows with that batch ID. The source database is never modified.

## 8. Decisions needed
- D1: Import the 16 rows as "needs checking", or re-enter them physically?
- D2: Which system is the source of truth for Shop 33 and Mega from now on?
- D3: Do qty = 1 rows mean one physical unit each, or should stock be counted again?
- D4: Approve copying the Drive photos into a folder you control?
- D5: Add columns for company, manufacturing date and source ID, or keep them in note?
- D6: Approve creating a development branch for the Rx database (the Rx project is not reachable from this session).
