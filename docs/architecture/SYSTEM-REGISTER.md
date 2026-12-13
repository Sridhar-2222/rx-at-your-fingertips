# System register — Rx Fingertip main repo (generated 13 Dec 2026 from main)

Generated from the files on main plus a read-only query of the live database. Regenerate rather than hand-edit.

Totals: 89 public route files, 118 signed-in route files, 29 server API routes, 124 component entries, 300 rule/lib modules, 6 edge functions in repo, 48 WhatsApp bot modules, 199 migrations, 97 database test files.

## Routes by area

| Area | Routes |
|---|---|
| rx-desk | /rx-desk (sign-in), /rx-desk/about (sign-in), /rx-desk/all (sign-in), /rx-desk/benefits (sign-in), /rx-desk/brief (sign-in), /rx-desk/buy-check (sign-in), /rx-desk/consult (sign-in), /rx-desk/diary (sign-in), /rx-desk/features (sign-in), /rx-desk/goal/$goal (sign-in), /rx-desk/i-want (sign-in), /rx-desk/money (sign-in), /rx-desk/now (sign-in), /rx-desk/patient-service (sign-in), /rx-desk/patients (sign-in), /rx-desk/products (sign-in), /rx-desk/q/$entry (sign-in), /rx-desk/rules (sign-in), /rx-desk/science (sign-in), /rx-desk/shop-ai (sign-in), /rx-desk/staff-list (sign-in), /rx-desk/start (sign-in), /rx-desk/tasks (sign-in), /rx-desk/tools (sign-in) |
| vault | /vault (public), /vault/claim/$code (public), /vault/join/$code (public), /vault/r/$role (public), /vault/ask (sign-in), /vault/customer (sign-in), /vault/documents (sign-in), /vault/groups (sign-in), /vault/groups/$id (sign-in), /vault/home (sign-in), /vault/link (sign-in), /vault/save (sign-in), /vault/saved (sign-in), /vault/shops (sign-in) |
| jobzone | /jobzone (public), /jobzone/attendance (public), /jobzone/earnings (public), /jobzone/employer (public), /jobzone/games (public), /jobzone/jobs (public), /jobzone/post (public), /jobzone/salary (public), /jobzone/seeker (public), /jobzone/skills (public), /jobzone/staff (public) |
| driver | /driver (public), /driver/earnings (public), /driver/family (public), /driver/games (public), /driver/help (public), /driver/location (public), /driver/trips (public) |
| temple | /temple (public), /temple/c/$word (public), /temple/consult (public), /temple/jyotisha (public), /temple/space (public), /temple/yatra (public) |
| passenger | /passenger (public), /passenger/help (public), /passenger/location (public), /passenger/places (public), /passenger/share (public) |
| biz-exec | /biz-exec (sign-in), /biz-exec/admin (sign-in), /biz-exec/train/$word (sign-in) |
| circles | /circles (sign-in), /circles/friend/$code (sign-in), /circles/join/$code (sign-in) |
| customer-app | /customer-app (sign-in), /customer-app/join/$code (sign-in), /customer-app/save (sign-in) |
| life | /life (public), /life/$hall (public), /life/stories (public) |
| stock | /stock/checklist (public), /stock (public), /stock/status (public) |
| work | /work (public), /work/hire (sign-in), /work/me (sign-in) |
| biz | /biz (sign-in), /biz/$id (sign-in) |
| caregiver | /caregiver (sign-in), /caregiver/join/$code (sign-in) |
| circle | /circle (public), /circle/games (public) |
| dashboards | /dashboards/$role (public), /dashboards (public) |
| demo | /demo/$role (public), /demo (public) |
| family | /family (public), /family/play (public) |
| owner | /owner/$section (sign-in), /owner (sign-in) |
| p | /p/$word (public), /p (public) |
| shop | /shop/$word (public), /shop (public) |
| talk | /talk/$biz (public), /talk (sign-in) |
| about | /about (public) |
| accounts | /accounts (sign-in) |
| ananda | /ananda (public) |
| announcements | /announcements (sign-in) |
| appointments | /appointments (sign-in) |
| apps | /apps (public) |
| attendance | /attendance (sign-in) |
| auth | /auth (public) |
| auto-live | /auto-live (sign-in) |
| bot-activity | /bot-activity (sign-in) |
| bulk-reminder | /bulk-reminder (sign-in) |
| business-analytics | /business-analytics (sign-in) |
| business-app | /business-app (sign-in) |
| caregivers | /caregivers (sign-in) |
| chemist | /chemist (public) |
| chemist-home | /chemist-home (public) |
| chemist-page | /chemist-page (sign-in) |
| commands | /commands (sign-in) |
| companion | /companion (sign-in) |
| contact | /contact (public) |
| daily-summary | /daily-summary (sign-in) |
| delete-account | /delete-account (public) |
| diet-plan | /diet-plan (public) |
| directory | /directory (public) |
| directory-admin | /directory-admin (sign-in) |
| distributor | /distributor (public) |
| doctor | /doctor (public) |
| doctors | /doctors (public) |
| expiry-register | /expiry-register (sign-in) |
| feature | /feature/$role/$id (sign-in) |
| feature-checks | /feature-checks (public) |
| features | /features (sign-in) |
| go | /go/$code (public) |
| gst-books | /gst-books (sign-in) |
| gst-invoice | /gst-invoice (sign-in) |
| gst-purchase | /gst-purchase (sign-in) |
| help | /help (sign-in) |
| hospital | /hospital (public) |
| hospital-desk | /hospital-desk (sign-in) |
| hospital-home | /hospital-home (public) |
| improvement-register | /improvement-register (sign-in) |
| index | / (public) |
| jobs | /jobs/$group (public) |
| join | /join/$code (public) |
| kids | /kids (public) |
| learn | /learn (public) |
| learn-teach | /learn-teach (public) |
| medicine-times | /medicine-times (sign-in) |
| my-day | /my-day (sign-in) |
| my-health | /my-health (sign-in) |
| my-info | /my-info (sign-in) |
| my-medicines | /my-medicines (sign-in) |
| my-profile | /my-profile (sign-in) |
| my-readings | /my-readings (sign-in) |
| my-records | /my-records (sign-in) |
| my-shops | /my-shops (sign-in) |
| orders | /orders (sign-in) |
| orders-transport | /orders-transport (public) |
| pages-privacy | /pages-privacy (public) |
| patient | /patient (public) |
| patient-orders | /patient-orders (sign-in) |
| patient-page | /patient-page (sign-in) |
| patient-register | /patient-register (sign-in) |
| patient-reminders | /patient-reminders (sign-in) |
| personal | /personal (public) |
| pharmacy | /pharmacy (sign-in) |
| photo-batch | /photo-batch (sign-in) |
| photo-check | /photo-check (sign-in) |
| photo-pilot | /photo-pilot (sign-in) |
| photo-review | /photo-review (sign-in) |
| privacy | /privacy (public) |
| purchase-invoice | /purchase-invoice (sign-in) |
| push-setup | /push-setup (sign-in) |
| reach | /reach/$area (sign-in) |
| reset-password | /reset-password (public) |
| resume-edit | /resume-edit (public) |
| roles | /roles/$role (public) |
| root | /__root (public) |
| route | /route (sign-in) |
| rx-reading | /rx-reading (sign-in) |
| sales-bill | /sales-bill (sign-in) |
| sanatana-drive | /sanatana-drive (sign-in) |
| screens | /screens (public) |
| set-password | /set-password (sign-in) |
| seva | /seva (public) |
| share-receive | /share-receive (sign-in) |
| shop-poster | /shop-poster (sign-in) |
| shop-stock | /shop-stock (sign-in) |
| shortages | /shortages (sign-in) |
| simple | /simple (sign-in) |
| special-drugs | /special-drugs (sign-in) |
| stock-book | /stock-book (sign-in) |
| stock-import | /stock-import (sign-in) |
| stock-moves | /stock-moves (sign-in) |
| stock-records | /stock-records (sign-in) |
| stock-report | /stock-report (sign-in) |
| stock-review | /stock-review (sign-in) |
| terms | /terms (public) |
| today | /today (sign-in) |
| transport | /transport (public) |
| welcome | /welcome (sign-in) |
| whatsapp-link | /whatsapp-link (sign-in) |

## Server API routes (src/routes/api)

ananda-room, claude-read, companion, consult-match, drug-science, gemma-explain, gemma-read, go, live-token, openai-read, pin, push-ack, push-biz-order, push-key, push-order-update, push-send, push-test, push-trade-order, read-bill, reader-status, rx-read, sanatani-assist, shortage-read, temple-ask, vault-ask, vault-bill-read, vision-read, vital-daily, voice-understand

## Frontend components (src/components)

ananda, app-install.tsx, appointments-panel.tsx, auto-people.tsx, back-to-whatsapp.tsx, bill-scan-panel.tsx, bill-scan.tsx, bills-export.tsx, bills-ledger.tsx, biz, biz-badge.tsx, biz-catalog.tsx, biz-exec, biz-home.tsx, biz-orders.tsx, biz-vaults.tsx, bot-only-landing.tsx, business-plans.tsx, care-listings.tsx, care-tiles.tsx, care-verify.tsx, cash-cycle-card.tsx, chemist-capture, chemist-shop-page.tsx, chemist-task-sections.tsx, circle, circles, claude-shares.tsx, document-picker.tsx, driver, expiry, finish-verify-board.tsx, games, guest-browse.tsx, handover-code.tsx, health-space.tsx, help-link.tsx, home-action.tsx, hospital, hospital-desk-button.tsx, install-bar.tsx, invoice-reader.tsx, job-tabs.tsx, jobs, khata-space.tsx, kids, learn-teach, load-error.tsx, local-video-player.tsx, match, medicine-search.tsx, medicine-today.tsx, morning-list.tsx, net-status.tsx, order-fulfilment.tsx, order-lines.tsx, order-split.tsx, owner-module-switch.tsx, owner-observations.tsx, page-audio.tsx, page-opening.tsx, page-pending.tsx, paper-viewer.tsx, password-hint.tsx, patient-audio-message.tsx, patient-communication.tsx, patient-location-share.tsx, patient-search.tsx, patient-vault.tsx, phone-papers.tsx, phone-reminders.tsx, pickup-alerts.tsx, pilot-access-request.tsx, pin-forms.tsx, pin-gate.tsx, platform-owner-only.tsx, quick-reminder.tsx, reach-grid.tsx, reading-pill.tsx, refill-reorder.tsx, returns-invites.tsx, roadmap, role, role-feature-tools.tsx, role-tasks.tsx, rx-desk, say-it.tsx, say-list.tsx, share-fingertip.tsx, shared-files-banner.tsx, shop-hours.tsx, shop-inbox.tsx, shop-vault-cards.tsx, shortage-bulk-add.tsx, shortage-photo-read.tsx, simple-bills.tsx, site-shell.tsx, social-import.tsx, special-drug-records.tsx, special-drug-reminder.tsx, speech-input.tsx, stock-status.tsx, task-nav.tsx, team-commands.tsx, temple, transport-content.tsx, transport-trips.tsx, ui, upload-choices.tsx, vault-button.tsx, vault-invoice-form.tsx, vault-saved.tsx, vault-share.tsx, vault-shop.tsx, vertical-app.tsx, video-player-box.tsx, vital-check.tsx, voice-assistant.tsx, voice-desk.tsx, wa-guard-panel.tsx, wa-linked-notice.tsx, web-search.tsx, whatsapp-import.tsx, whatsapp-share.tsx

## Rule / lib modules (src/lib, tests excluded)

ai-run-guard, ananda-room.server, ananda-room, ananda, announcements, app-pointer, appointment-say, appointments, auth-content, auth-wait, auto-live, automatic-photo-reading, benefit-navigation, bill-scan, bill-totals, bills-export, biz-app, biz-catalog, biz-home, biz-orders, biz-vault-core, biz-vault, biz, bot-activity, bot-only, bs-shop, business-analytics, business-diary, business-identity, business-plan, capture-store, care-home, care-listings, care-verify, caregivers, cash-cycle-data, cash-cycle, chemist-capture, chemist-home-sections, chemist-intelligence, chemist-page, chemist-photo-ocr, chemist-quadrants, chintana, circle-page, claude-read-core, claude-share, claude.server, cloud-read.server, companion, consultations-data, consultations, content, core2, customer-home, dashboard-content, date-report, demo-content, deva-telugu, device-display, device-ocr, diet-plan, document-upload-content, document-upload, driver-page, error-capture, error-page, family-safety, feature-checks, feature-index, features, five-apps, form-validity, freshness, fulfilment, games, gemma-content, gemma-core, gemma.server, groups, guest-browsing, handover, hj-web, home-nav, hospital-desk, hospital-reminders, image-compress, improvement-register, install-dismiss, invoice-say, iso-date, job-post, job-slices, jobzone-screen, kids-corner, kids-create, kids-sound, label-reader, label-reading, launch-flags, learn-teach, legal-content, life, live-page-help, local-video, lovable-error-reporting, low-data, mahadev, med-card, medicine-search, medicine-times, meta-ai-reading, mock-interview, modules, morning-list-data, morning-list, mx-data, mx, my-info, my-pin, my-tools-groups, native-app, native-ocr, native-speech, net-content, nitya-bhakti, ocr-fixtures, order-split, orders, other-readers-core, other-readers.server, owner-home, owner-module, owner-observations-content, owner-observations, page-audio, page-pending-content, page-pending, page-remediation, pages-legal, paginate, pani-page, passenger-screen, password-signin, patient-audio-content, patient-audio, patient-day, patient-home, patient-location-content, patient-location, patient-page, patient-profile, patient-register, patient-say, patient-shops, patient-vault-content, patient-vault-home, patient-vault, phone-books, phone-papers, photo-batch, photo-check, photo-enhance, photo-find, photo-pilot, photo-quality, photo-review, pickup-alerts, pilot-session, pilot-sharing, pin, product-drafts, pujari-circle, purchase-advisor, push-plan, push-send.server, pwa, quick-reminder, reach-access, reach-home, read-bill-core, reader-compare, readings, refill-reorder, reminder-batch, returns, roadmap, role-apps, role-home, role-shell, role-vault, rx-ai-read, rx-desk-data, rx-desk, rx-reading, rx-share, rxd-ai-data, rxd-ai, sadhana, sale-entry, sanatana-ask, sanatana-content, sanatana-drive, sanatana-kshetras, sanatana-topics, sanatana, sanatani-app, saved-accounts, say-it, screens-hub, session-check, seva-tab, seva, share-text, shared-files-content, shared-files, shelf-walk, shop-accounts-data, shop-accounts, shop-hours, shop-inbox, shop-poster, shop-stock, shortage-bulk, shortage-print, simple-bills, simple-store, simple, sky, social-import, special-drug-content, special-drug-data, special-drugs, special-from-bills, spoken-list, stock-content, stock-freshness, stock-list, stock-review, stock-say, stock-statement, stories, talk-biz, talk-desk, team-commands, temple-ask, temple-decor-page, temple-decor, temple-entry, temple-groups, temple-home, temple-kb, temple-pick, temple-pujari, temple-space, temple-updates, temple, temples-tab, trade-export-content, trade-export, transport-trips, two-tier, use-vertical, utils, vault-app, vault-hub, vault-save, vault-share, verticals, videos, vital-api, vital-check, vital-content, vital-delivery.server, vital-sleep, voice-ai, voice-answer-data, voice-answers, voice-assistant, voice-confirm, voice-journey-run, voice-journeys, voice-shortcuts, wa-autos, wa-bot, wa-go.server, wa-go, wa-guard, wa-link-content, wa-ops, wa-seva, wa-shops, web-push, web-search, whatsapp-export, whatsapp-share, work-central, work-nav, work-screens, yatra

## Edge functions

In repo: ocr-read, pilot-access, read-bill, sanatana-drive, sanatana-library, temple-whatsapp-router.

Live (Supabase, 13 Dec): smooth-responder v191 (loader → bot_code_store `v129_b64`), temple-whatsapp-router v10, ride-whatsapp v22, temple-card v6, sanatana-ask v9, sanatana-library v5, sanatana-drive v7, read-bill v7, ocr-read v42, google-places-search v39, voice-check-tmp v13 (temporary), pilot-access v45 (retired, returns 410). Source of the bot is in whatsapp/smooth-responder-v36 (not supabase/functions). **Live functions with no source in this repo:** ride-whatsapp, temple-card (only its fonts in assets/temple-card), sanatana-ask, google-places-search (only a backup in supabase/backups), voice-check-tmp. Recover their live source into git before any change (deploy gate 1).

## WhatsApp bot modules (whatsapp/smooth-responder-v36, main)

autos, bizbot, bizmenu, bizvoice, bot, care, chatflow, chatflow_store, chatonly, chemai, chemist, circle, circles, classes, decor, drivers, entry, guard, handler, hjres, homemenu, index, jobcats, jobs, jobzone, kajoin, kids, later, mock, morning, ops, pani, pujari, real, rolemenu, sample, screens, seva, shophours, shophoursbot, shops, special, temple, tgroups, tts, vault, voicetest, wajobs

## Database (Supabase fsftbvchnifshndssowe, public schema, by table prefix)

253 tables, all in ONE schema (public) of ONE database, shared by every product today.

| Prefix | Product | Tables |
|---|---|---|
| temple | Temple Circles | temple_announcements temple_bot_users temple_decor temple_decor_photos temple_events temple_experience_reports temple_experiences temple_flows temple_group_members temple_group_posts temple_group_reports temple_groups temple_invites temple_kb_groups temple_kb_members temple_kb_place_topics temple_kb_places temple_kb_topics temple_member_roles temple_outbox temple_owner_verified temple_participation temple_pujaris temple_sevas temple_space_circle temple_space_delegates temple_space_editors temple_space_help temple_space_home temple_space_kshetra temple_space_media temple_space_posts temple_space_programmes temple_space_repeats temple_space_reports temple_space_rsvp temple_space_sponsors temple_space_story temple_temples temple_web_codes temple_web_devices |
| sanatana | Temple Circles (library/AI) | sanatana_ai_calls sanatana_drive_account sanatana_lib_categories sanatana_lib_jobs sanatana_lib_links sanatana_lib_passages sanatana_lib_sources sanatana_lib_works |
| wa / whatsapp / processed / bot | WhatsApp gateway (shared) | wa_biz_sessions wa_business_login_fails wa_business_logins wa_contacts wa_entry_prefs wa_events wa_go_links wa_guard wa_link_attempts wa_link_codes wa_links wa_outbound wa_pending wa_pins wa_reply_allow wa_reply_settings wa_roles whatsapp_inbox whatsapp_status whatsapp_webhook_queue processed_messages bot_assets bot_code_store |
| identity / platform | Shared identity & access | profiles user_pins handover_codes platform_owners app_testers audit_logs pilot_access_codes pilot_access_requests pilot_code_attempts push_dose_sent push_sent push_subscriptions claude_read_limits claude_read_usage |
| chemist / pharmacy | Chemist (Rx Desk) | businesses business_members business_plans chemist_capture_drafts chemist_page rxd_benefits rxd_staff rxd_tasks shop_account_entries shop_advance_recoveries shop_customers shop_hours shop_join_codes shop_stock_entries stock_checks stock_movements stock_returns stock_uploads shortage_items special_wa_told special_watch_items special_watch_purchases master_products prescriptions prescription_lines prescription_pages bills party_payments customer_reminder_sends team_commands staff_attendance_marks owner_observations trade_invites |
| distributor / orders | Distributor & orders | distributor_chemist_links distributor_inventory distributor_stock distributor_stock_reservations distributor_stock_sharing orders order_attachments order_items order_receipt_lines order_receipts dispatch_settings |
| patient / care | Patient & care | patient_appointments patient_caregivers patient_dose_log patient_medicines patient_preorder_items patient_preorders patient_profile patient_record_share_opens patient_record_shares patient_records patient_register patient_shop_links care_announcements care_inquiries care_listings care_profile_verifications care_profiles vital_deliveries vital_preferences vital_readings |
| hospital | Hospital | hospital_departments hospital_orders hospital_patient_page hospital_reminders hospital_visits department_staff telangana_healthcare_directory directory_editors |
| work / jobs | Fingertip Work & jobs | hj_edit_links hj_used_codes hj_wa_applications hj_wa_jobs hj_wa_profiles jz_intros jz_people mx_applications mx_members mx_pages mx_posts mx_staff pn_offers pn_requests pn_workers bo_interests bo_posts |
| business | Bharose business / vault | bz_app_owners bz_businesses bz_kb bz_leads bz_live_usage bz_private bz_reports bz_staff bz_state bz_tts_usage bs_customers bs_products bs_requests bs_shops |
| transport / auto | Auto & transport (Karimnagar Auto shares these) | auto_devices auto_passengers auto_places auto_test_phones drivers driver_pings drv_home_seen drv_web_codes drv_web_devices ride_messages ride_requests ride_schedules transport_driver_announcements transport_members transport_seat_requests transport_trip_requests stand_circles stand_intros stand_members stand_notes |
| circles / social | Circles, kids, learning | ic_circles ic_intros ic_invites ic_jobs_told ic_members ic_notified ic_optout ic_people ic_posts ic_reactions ic_reports ic_web_codes ic_web_devices gr_blocks gr_friend_links gr_groups gr_members gr_posts gr_reactions gr_reports kids_clips kids_hosts kids_players lt_posts lt_reports lt_requests lt_teachers lt_wa_state lt_wants edu_videos ananda_room ananda_room_member ananda_room_move |
| seva / consult | Seva & consultants | seva_items seva_kinds seva_listings seva_members sc_ai_log sc_bookings sc_consultants sc_follows sc_posts sc_reports sc_services |

Not yet created (code exists on a branch): `biz_opportunities` (bot v127–v129 business opportunities board; migration 20261212220000 on branch claude/bot-live-source, not applied).
