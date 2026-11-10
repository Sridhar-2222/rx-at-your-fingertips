# Voice navigation correction — 10 November 2026

Reported: a voice message takes the app page to Google.

Cause: SayIt.run scheduled window.location.assign for an unmatched spoken request. Typed requests used window.open. This was the older master-search behavior and conflicts with the current in-app task flow.

Correction:
- Neither speech nor typed Go automatically launches an external search.
- An unmatched request stays in the app, shows the transcript and asks the person to use a task button name.
- Search links remain under a closed, explicitly labelled optional external-search fold. Only tapping a link opens a search.
- Visible task slice names (including hospital details and department tabs) share the same destination/search intent as their buttons. Polite navigation prefixes are accepted.
- Exact task navigation precedes medicine-order parsing, so "Order my medicines" opens the patient's order page rather than drafting that phrase as an item.
- Existing PageAudio remains page-local; data-changing actions still require their existing confirmation tap.

Validation: regression tests cover English/Telugu hospital details, department tab, dues intent and patient order navigation. Run full CI and verify public behavior after deployment. Physical-phone microphone recognition still requires phone acceptance.
