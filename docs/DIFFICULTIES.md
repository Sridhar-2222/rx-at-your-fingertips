# Rx Fingertip — difficulties and open risks (kept by Claude, started 12 Nov 2026)

Plain list of what blocked or slowed the work and what is still unproven. Update when an item is solved.

## Blocked / needs the owner
| # | Item | Why it matters | What unblocks it |
|---|---|---|---|
| 1 | Lovable credits ran out (12 Nov) | Lovable's AI chat cannot be used; one Lovable build ("unclear writing" wording) was cut off mid-way. | Not needed any more: code changes go straight to GitHub. Check nothing half-done from that build shows on screens. |
| 2 | Android signing key (`android.keystore`) unknown | Play Store accepts an update to `com.rxfingertip.app` only with the same upload key. | Owner finds the key used for the Bubblewrap build, or asks Google Play to reset the upload key (Play Console → App integrity). |
| 3 | No real-phone testing by Claude | Camera, ML Kit, slow internet, low memory phones cannot be tried from the cloud workspace. | Owner / Manus test on 1–2 Android phones and send screenshots. |
| 4 | Gemini key presence unconfirmed | Shortage reading needs `GEMINI_API_KEY` (or `GEMMA_API_KEY`) in the server's secrets; Lovable secrets are write-only and invisible to Claude. | One shortage photo test: "Reading is not set up yet" = key missing. |
| 5 | Lovable "1 critical security issue" | Not visible to Claude. Supabase's own security report (checked 12 Nov) shows no critical/error items. | Owner screenshots the Lovable finding. |
| 6 | Hostinger VPS (KVM 1) renews 15 Nov | Not used by the app (deploys never succeeded). Contents unknown. | Manus inventory; then turn off auto-renewal. |
| 7 | Cloudflare hosting not live | Prepared and dry-run tested only. | Owner adds Cloudflare token + account id secrets; see docs/hosting/CLOUDFLARE.md. |

## Technical risks (unproven until a phone test)
| # | Risk | Fallback already in place |
|---|---|---|
| A | Gemini model choice: Google's list (22 Oct 2026) recommends `gemini-3.8-flash`; `gemini-2.5-flash` is limited to keys that used it before. Thinking setting for 3.x assumed `thinkingLevel: minimal`. | Reader tries 3.8 Flash → 3.5 Flash-Lite → 2.5 Flash on provider errors. Override with secret `SHORTAGE_READ_MODEL`. |
| B | ML Kit plugin inside the Android app: native class `CapacitorPluginMlKitTextRecognition`; web code finds it by name. Not yet seen running. | If not found, the old phone reader (Tesseract) is used — nothing breaks. |
| C | Handwriting accuracy on real shortage books (Telugu/English, abbreviations) is unmeasured. | Unclear lines are never sent; they are listed as "Not uploaded"; distributor sees the original photo. |
| D | Shortage photo upload to the order (order-files bucket) not yet seen live. | Failure never blocks the order. |
| E | Cloudflare free plan CPU limit for photo reading not measured. | Paid Workers plan if needed. Bundle is 1.37 MB gzipped (free limit 3 MB). |
| F | Android test app loads rx-fingertip.lovable.app; changing host later signs users out. | Move to own domain (rxfinger.com) first, then switch host behind it. |
| G | Background re-upload when the app is closed is not built. | Failed photo stays on the phone; red reminder + "Send again" on next open. |

## Not done yet (planned)
- Remove instruction text from pages under "More" (owner rule: buttons only, flash messages).
- Order-confirmed notification to the chemist.
- Play Store release build (needs item 2).
- Own domain for the app.
