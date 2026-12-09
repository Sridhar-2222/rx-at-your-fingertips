# Sharing inventory and common design (9 Dec 2026; supervisor 7545206734; investigation/design only, no code changed)
Hardcoded number in code: only the public Bharose bot number (BOT = 917842449808, via WHATSAPP_BOT_NUMBER or, in auto-live.ts:57 and bs-shop.ts:57, as a literal). Every other wa.me/<digits> is a number entered or stored by a person at run time (shops, customers, bookings, helpers) - not printed here.
## 1 Forward/Share handlers (recipient chosen by the person: native share, else wa.me/?text= with no number) - CORRECT
shareText (share-text.ts: vault, apps, staff invites), bs-shop.ts forward() (shop and product forward on /shop/$word), whatsapp-share.ts waShareUrl, pilot-sharing, meta-ai-reading, shop-accounts:136, my-location, caregivers, companion, jobzone_.seeker, passenger_.share, ananda, and all Temple share buttons (space-ui share, temple-event/temple-share/temple-store, space-app-tools shareNow, space-groups:496, space-views:757, consult-public).
## 2 Bot entry (opens a chat with the Bharose bot - NOT a forward): botLink and similar
temple.ts:354 (Temple open/sign-in/join), circle-screen.tsx:14,147, driver-screen.tsx:157, kids-media.tsx:152, bot-only.ts:137-140, role-shell.ts:53, role-vault.ts:12, jobzone-screen.ts:4, wa-shops.ts:168, wa-link-content.ts:10, bs-shop.ts waShop (shop page "Open on WhatsApp" / "💬 WhatsApp", shop.$word.tsx:96,461), auto-live.ts BOOK_URL.
## 3 Forwarded TEXT that embeds the bot number (probable "unknown number" source)
- bs-shop.ts:134 shareText(shop) (button "📤 Forward shop", shop.$word.tsx:463) ends with "On WhatsApp send <WORD>: wa.me/<bot>?text=<WORD>": the receiver sees a link to the bot.
- temple.ts:372 inviteText (event invitation) embeds botLink("TEMPLE <code>").
- (Product forward, shop.$word.tsx:187, has only the page link: clean.)
## 4 Person-to-person numbers (by design, role-restricted): Pujari help/sponsors (space-pujari:724, space-home-box:390), consultation bookings, biz-catalog, business-app, customer-app, learn-teach:275, family-safety:38 (safe contact typed by the person), wa-shops:341.
## Most likely culprit (unconfirmed)
Forward of a SHOP (BharoSearch) or a Temple EVENT invitation: the shared text contains a wa.me link to the bot number. The native share/contact picker itself is recipient-free.
## Common sharing design (all roles, File Bank, Temple, Circles)
Outbound: one helper (shareText/forward) only; forbid a recipient number in share functions; shared text = content + page link on the app address; the bot invite becomes a separate, clearly labelled "Open on WhatsApp" button. Fallbacks: navigator.share -> wa.me/?text= (picker) -> copy. Test: scan for wa.me/<digits|const> inside any share/forward function.
Inbound: one receive screen: links (Instagram/YouTube/etc.) and files from the phone Share list -> preview (domain + title only; nothing fetched from Instagram) -> destination picker limited to places the person may use (File Bank private / Temple Circles groups they belong to / universal group) -> explicit Confirm -> existing gr_text_problem / gr_link_ok / consent checks. No auto posting, no unsolicited messages, no scraping.
## Capability matrix (code-level; Android unverified)
| Capability | Installed PWA | Browser tab | APK |
|---|---|---|---|
| Outbound native share (text/link) | Yes (navigator.share) | Yes on Chrome Android; else wa.me picker | Yes inside web view (same API) - unverified |
| Outbound file share | Possible (share files) - not built | same | unverified |
| Inbound link share | Vault app only | No | No (no SEND filter) |
| Inbound files share | Vault app and main app (images/PDF/Office/CSV) | No (file picker only) | No |
| Destination picker/preview | Not built | Not built | Not built |
## Status: WORKING (outbound pickers) / MISSING (inbound link target on main app, APK share filter, destination picker) / UNVERIFIED (everything on Android)
## Android steps
1 Open a shop page, tap "📤 Forward shop": is the shared text showing a bot link? Which app list opens? 2 Same for a Temple event. 3 Instagram -> Share: is Fingertip Vault listed? Does a link arrive? 4 Gallery -> Share photo to Vault. 5 APK: is it listed in Share? (expected no). Dependencies: coordinator for bot wording; owner decision on one share target per installed app.
