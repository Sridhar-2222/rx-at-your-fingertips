# Vital Check native integration

The current Fingertip release is a web/PWA app. Browsers and a TWA alone cannot access Health Connect or HealthKit. These read-only adapters are source for a future native host, **not a compiled or device-tested native release**. No native permission prompt or import is advertised as working in the web app.

The host must expose `window.FingertipHealth` matching `HealthBridge` in `src/lib/vital-check.ts` only to the trusted Fingertip app origin/main frame. Do not expose it to external sites, navigation, child frames or arbitrary deep links. A Capacitor wrapper or equivalent message bridge must implement these four async operations:

- `available`: query SDK availability and return `{available, platform}`.
- `requestSteps`: Android host launches `PermissionController.createRequestPermissionResultContract()` for **READ_STEPS only**, waits for the result, and checks granted permissions. iOS calls `VitalSteps.requestSteps()`; completion does not prove read authorization.
- `todaySteps`: invoke the adapter, reject missing/denied/revoked data, return `{value, observedAt: current ISO instant, source: 'health_connect'|'healthkit'}`. A value of zero must be returned only when device records actually establish zero. Never return fixtures. The adapters exclude manual steps; Android refuses unknown recording provenance. Both use Asia/Kolkata daily boundaries. iOS uses the largest single device-source daily total to avoid adding overlapping phone/watch counts; the result may undercount mixed-device activity. Explain this in the native host's permission screen.
- `disconnect`: stop all native reading, invalidate pending calls, clear any bridge buffers. Android adapter revokes granted permissions. iOS opens instructions for Settings → Privacy & Security → Health → Fingertip; HealthKit cannot revoke read access programmatically. The web consent withdrawal also prevents backend writes and deliveries independently of system permissions.

Android host requirements: Kotlin coroutines, current stable `androidx.health.connect:connect-client`, manifest `android.permission.health.READ_STEPS`, Health Connect rationale/privacy activity and permission-usage intent alias, availability/install/update flow and Play Health declaration. Do not ask for background or history permissions. Wire the Activity Result permission launcher in the host (not in this host-neutral adapter).

iOS host requirements: HealthKit capability/entitlement, `NSHealthShareUsageDescription` explaining read-only daily step import, supported signing/provisioning and an iPhone target. Do not request write permissions, clinical records, location or background delivery. The host must provide a disconnect flow directing people to system settings.

Release checks on real Android/iPhone: absent SDK, permission denial, partial/empty data, revoked permission, account change while permission is pending, manual steps, overlapping phone/watch data, midnight IST, repeated import, disconnect, offline save/retry. Native signing, store declarations, host integration and these tests are still required.

Official references:
- https://developer.android.com/health-and-fitness/health-connect/get-started
- https://developer.android.com/health-and-fitness/health-connect/aggregate-data
- https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data
- https://developer.apple.com/documentation/healthkit/hkstatisticsquery
