# Inbound Instagram / media sharing into Bharose (investigation only, 9 Dec 2026; supervisor addendum 7545127369; no code changed)
## What exists in code
- Vault manifest (public/apps/vault.webmanifest): share_target POST /vault-save with title, text, url and files */* (200 MB x 1000 / 1 GB; sw.js). Links and text go to customer_vault.saved_items (Instagram recognised by siteName in vault-save.ts); files stay on the phone shelf. Pasting a link on /vault/saved also works. Instagram DYI zip import exists (social-import.ts).
- Main manifest (public/manifest.webmanifest): share_target /share-target takes FILES only (images, PDF, Office, CSV; 20 MB x 100); no title/text/url, so a shared Instagram LINK to the main app is not received.
- Groups (gr_*) accept an Instagram/YouTube/Facebook/ShareChat/Moj link in a post (gr_link_ok); Temple Circles groups are names-only text, no link-share target. No Instagram link or share exists in Temple screens.
- Android APK shell (android-shell, Capacitor): intent filter only for opening our links; NO ACTION_SEND filter, so APK is not in the phone Share list.
## Support matrix
| Case | Installed PWA (Vault, Chrome WebAPK) | Browser tab | Android APK |
|---|---|---|---|
| Instagram post/reel LINK shared from Instagram | Supported by code to the Vault only (saved link); not verified on a phone; Temple/circle posting NOT supported | Not possible (no share sheet entry) | Not supported (no SEND filter) |
| Pasted Instagram link | Works in Vault saved links and in group posts (link-only) | same | same |
| Gallery/Downloads/WhatsApp-download photo or video | Supported via Vault share target and Upload buttons (UploadChoices) | Upload buttons work (file picker) | Upload buttons work inside the web view; not via Share |
| Instagram media file itself | Instagram shares only a link for other people's posts; no file. Own posts must be saved to the gallery by the owner, then uploaded | same | same |
| Destination picker (temple / circle / universal space), preview, confirm | NOT BUILT: today the Vault saves privately with a category; Temple has no inbound share receiver | n/a | n/a |
| Scraping / bypassing private content | Not done and will not be done (no Instagram API access; embed/preview only for public links) | | |
## Minimal plan (held until gate accepted)
1. Add title/text/url to the main manifest share_target or route link shares to /vault-save (decision: one share target per installed app). 2. A destination step after receiving a link/file: choose Vault (private) / a Temple Circles group the person belongs to / universal group, show preview (domain + title only; no fetching Instagram), explicit Confirm; posting reuses gr_text_problem and gr_link_ok. 3. Instagram profile link: needs the owner's URL. 4. Phone test list: Instagram -> Share -> app listed? link arrives? gallery photo/video arrives (size, 3GP/MP4)?
