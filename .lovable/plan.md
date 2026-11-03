# Optional AI business-message drafts

Add a small Lovable AI tool that drafts a polite business message in English or Telugu—for example, asking a distributor about an order or requesting an invoice correction.

## What changes
- Add a signed-in **Draft a business message** page, reachable from the existing account/home navigation.
- Choose an order follow-up, invoice clarification, or general business inquiry, then enter only the non-sensitive facts to include.
- Show an explicit consent checkbox and workspace-credit notice before generating. No automatic reading of orders, contacts, patient files, or stock records.
- Generate an editable draft in the current language. Allow copying and patient-independent, user-confirmed native sharing; nothing sends automatically.
- Preserve entered text on errors, show clear retry and cancellation controls, and discard late results after navigation or account changes.
- Keep patient home’s two primary actions, pilot codes, shared shops, existing Gemma readers, and every current route unchanged. No migration, Edge Function, or publication.

## Safety and validation
- Limit this tool to business correspondence, not medical advice, prescriptions, or patient communications. Remind users not to enter patient details or secrets.
- Require sign-in on the server before any AI call; never use privileged database access or fetch app records for prompts.
- Test allowed message types, input limits, consent, and safe request construction. Run the library tests and use the automatic project checks.
- Check English/Telugu layouts at 360px and 390px, generation/edit/copy/cancel/error flows with synthetic inputs, and report mocked checks separately from live AI checks. External unmanaged sign-in may prevent live authenticated verification.

## Technical details
- Use the existing TanStack authentication middleware and server-function pattern with the Lovable AI Gateway SDK.
- Install and inspect the SDK, resolve workspace model availability, and generate the selected model types before inference implementation.
- Keep bilingual text and pure validation in dedicated files; put model calls only in server execution boundaries.
- Record the additive feature and remaining live-verification gaps in the handover and roadmap. Existing Google-only Gemma routes are not migrated or given a paid fallback.