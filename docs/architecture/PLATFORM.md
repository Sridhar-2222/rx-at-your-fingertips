# Rx Fingertip as a reusable business platform

Rx Fingertip is the **first implementation** of a small, low-cost platform: one Supabase backend (Postgres + RLS + Storage + Auth), one installable web app (TanStack Start on Cloudflare via Lovable), and thin adapters for outside services. No other industry app is being built now; this file records where the seams are, so a second business type reuses them instead of a rebuild.

## 1. Module map (what exists today)

### Reusable platform core (business-agnostic)
| Capability | Where it lives now | Notes |
|---|---|---|
| Multi-tenant businesses + staff roles | `businesses`, `business_members`, `create_my_workspace`, `add/set_role/remove_business_member`, `is_business_member/admin` | Every tenant row carries `business_id`; RLS checks membership. Generic `kind` column (chemist, distributor, hospital, clinic). |
| Suspension, departments, settings, custom domains (pending) | `businesses.status`, `business_members.status`, `departments`, `member_departments`, `business_settings`, `business_domains` | Migration `20261103100000_tenant_foundation.sql`, not live yet. Spec mapping in `MULTI-TENANT.md`. |
| Sign-in, including device-bound guest | Supabase Auth (email, anonymous) — `/auth` | Guests are real `auth.uid()` users under the same RLS. |
| Business ↔ business links | `distributor_chemist_links`, `trade_invites`, `request/respond_trade_link`, `create/accept_trade_invite` | Supplier ↔ buyer relationship works for any trade. |
| Orders, confirmation, short supply | `orders`, `order_items`, `submit_order`, `respond_order` | Idempotent (`client_request_id`): repeated taps do not duplicate. |
| Bills, payments, ledger | `bills`, `party_payments`, `record_bill(_from_order)`, `record_payment`, `party_ledger_summary` | Append-only, audited. |
| Inventory movements | `stock_movements`, `record_stock_movement` | Append-only, cannot go negative. |
| Returns with credit | `stock_returns`, `send/decide/take_back_return` | |
| Customer ↔ shop link (QR) + pre-orders | `shop_join_codes`, `patient_shop_links`, `patient_preorders` | "Patient" is the pharmacy name for a customer. |
| Documents | private buckets + short signed URLs; `src/lib/image-compress.ts` | Upload type limits per bucket. |
| Audit trail | `audit_logs` | Written by every RPC. |
| Learning videos | `edu_videos`, private `edu-videos` bucket, `/learn` player | Any business can publish training clips. |
| Notifications | WhatsApp bot (`whatsapp/smooth-responder-v5`), in-app bell | See section 3. |
| UI shell | Telugu/English text in `src/lib/*-content.ts`, role tiles `src/lib/role-home.ts`, offline/retry `src/components/net-status.tsx`, PWA `public/` | |

### Pharmacy-specific layer
| Capability | Where |
|---|---|
| Batch, expiry, MRP, bin, front/back label photos | `shop_stock_entries`, `/shop-stock` |
| Expiry buckets, weekly counts, non-moving stock | `src/lib/shop-stock.ts`, `src/lib/core2.ts` |
| Prescriptions + human-confirmed reading | `prescriptions*`, `/rx-reading`, `src/lib/rx-reading.ts` |
| Patient medicines, refill reminders, health vault, record sharing | `patient_medicines`, `patient_records`, `patient_record_shares` |
| Doctor / hospital profiles, Telangana directory, labs/emergency | `care_profiles`, `telangana_healthcare_directory`, `care_listings` |
| GST slabs on medicine bills | `set_order_item_rates` (0/5/12/18/28) |
| Drug licence / compliance | Not built yet (needs owner rules) |

**Rule for new work:** a new table or RPC goes in the core only if it never mentions medicines, patients, batches or prescriptions. Pharmacy terms stay in the pharmacy layer. A second industry later = new `kind` values, its own catalogue and wording files, the same core tables and RPCs.

## 2. Integration seams (swap a provider without a rebuild)
| Service | Seam | Today |
|---|---|---|
| WhatsApp | `whatsapp/smooth-responder-v5/handler.ts` takes a `Deps` object (send, store, log); provider details stay in env vars (`WHATSAPP_*`, `WA_*`) | Meta Cloud API test number; live send only with `WA_LIVE_SEND=true` + allow-list |
| OCR / AI | `OcrAdapter` + `getOcrAdapter()` in `src/lib/rx-reading.ts` | Disabled adapter: typed or pasted text only, no paid AI |
| Video | `edu-videos` bucket + native HTML5 `<video>` | No streaming service |
| Hosting | Lovable → Cloudflare Workers; plain Vite/TanStack build | Can also be built and deployed anywhere Node runs |
| Database / Auth / Storage | Supabase project `fsftbvchnifshndssowe` | Free/standard plan |

## 3. WhatsApp: onboarding and messages
**Done**
- **Free share-link onboarding** (`src/lib/whatsapp-share.ts`, `src/components/whatsapp-share.tsx`):
  - shops share their patient join link from the QR card;
  - distributors share each unused invite code;
  - Telugu first, links and codes only, no health or price data;
  - no API cost and no Meta verification needed.
- **Bot v5:**
  - checks Meta's signature and refuses to work without the secret key;
  - ignores duplicate deliveries of the same message, and queues and retries replies;
  - Telugu/English "hi" menu (1–5) linking to the app's public pages;
  - STOP/START opt-out, with phone numbers masked in logs;
  - delivery status updates archived in `whatsapp_status`;
  - live sending off by default.

**Next, after the pilot runs (no new subscriptions)**
1. Utility notifications (order confirmed, short supply, bill ready, refill due) as **approved Meta utility templates**. Each message is short text plus a link into the app. Prescriptions, medicine lists and prices stay in the app.
2. Store opt-in at join time (the QR join already records consent), honour STOP, and log the delivery status per message.
3. Cost control: send utility messages only when the person has opted in and the event matters (an order or bill state change, a reminder that is due). Within an open 24-hour chat window, use free-form replies instead of paid templates. Batch reminders once a day.

**What costs money:** WhatsApp charges per *template* conversation that the business starts (Meta's India utility rates). Replies inside a 24-hour window the user opened are free, and share links (`wa.me`) are always free. In-app bell notifications cost nothing.

## 4. Cost review: what keeps bills low
| Area | Done now | Next (when usage justifies) |
|---|---|---|
| Image storage and data use | Photos shrunk before upload: stock 1600 px, documents 2200 px (keeps text readable for a pharmacist or a future reader). A worst-case 11.4 MB photo becomes 0.82 MB. | Thumbnails for lists; delete orphaned files |
| Duplicate uploads | Prescription images hashed before upload; stock files deduplicated by SHA | Same hash check for vault files |
| Video bandwidth | **Save-mobile-data on by default**: nothing (not even the link) loads until the user taps play; no autoplay; mute | Small poster images; a second, lower-quality file per clip; HLS only if views grow |
| OCR / AI | Off (typed/pasted text only); a person confirms every line | Turn on only per document and on request, never automatically; cache results by file hash |
| Database | Indexed tenant keys, RLS, list limits (`limit(…)`) | Paging on long lists; read the `get_advisors` performance report monthly |
| Auth / OTP | Email and anonymous sign-in (free) | Phone OTP costs per SMS; add only if pilots need it |
| Hosting | Cloudflare edge via Lovable; service worker caches built files | — |
| Repeated taps | Orders idempotent; buttons disable while saving | — |

**Never traded for cost:** reading accuracy (images kept at reading resolution), patient privacy (data stays in the app, RLS), data integrity (append-only ledgers, audit logs).

## 5. Mobile experience (affordable Android, weak networks)
**Done:**
- installable web app with an offline page;
- offline bar, slow-network note and Try again on every list;
- big tiles and buttons (44–64 px);
- Telugu-first text, including browser form messages;
- no repeated orders from double taps;
- smaller uploads, low-data video.

**Next:**
- keep unsent form drafts on the phone;
- retry and resume for failed uploads, with a visible "waiting to upload" state;
- shorter forms where a choice list can replace typing.
