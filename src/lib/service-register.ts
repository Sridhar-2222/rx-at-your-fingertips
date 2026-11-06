/** Reviewed pilot inventory. A route or passing unit test is not live workflow evidence. */
export const SERVICE_STATUSES = ["Verified working", "Partially working", "Pending implementation", "External integration required", "Blocked", "Not currently possible with available tools"] as const;
export type ServiceStatus = typeof SERVICE_STATUSES[number];
export const productPhotoService = {
  route: "/shop-stock",
  department: { en: "Chemist", te: "కెమిస్ట్" },
  name: { en: "Product photos", te: "ఉత్పత్తి ఫోటోలు" },
  purpose: { en: "Shop staff photograph both sides of a medicine pack, review suggested details and confirm a stock entry.", te: "షాప్ సిబ్బంది మందుల ప్యాక్ రెండు వైపులా ఫోటోలు తీసి, సూచించిన వివరాలు పరిశీలించి స్టాక్ నమోదు నిర్ధారిస్తారు." },
  status: "Partially working" as ServiceStatus,
  evidence: { en: "Source inspected at 130c4d77 on 6 November 2026. Authenticated upload, reopen and isolation tests are still required. No production acceptance is claimed.", te: "6 నవంబర్ 2026న 130c4d77 సోర్స్ పరిశీలించబడింది. సైన్ ఇన్ చేసి అప్‌లోడ్, మళ్లీ తెరవడం, ఖాతాల గోప్యత పరీక్షలు ఇంకా అవసరం. లైవ్ పరీక్ష పూర్తయిందని చెప్పడం లేదు." },
  functions: [
    ["Front/back camera and gallery", "Select separate front/back files; replace or remove each before recording."],
    ["Review and Next", "Review previews and continue to details; unsaved photos remain explicitly pending."],
    ["Upload consent and Continue", "Upload to private chemist-captures storage and save the draft through save_chemist_capture."],
    ["Local reading, retry and stop", "Read printed label suggestions on the device. Staff can stop, retry or type corrections."],
    ["Optional cloud reading", "An explicit opt-in starts the configured server reader for eligible photos; provider setup is required."],
    ["Meta AI handoff", "Share selected photos at the user's direction, then paste and review a reply; no automatic AI delivery."],
    ["Details and Save details", "Edit product, pack, batch, expiry, MRP and quantity; save a draft without claiming recorded stock."],
    ["Confirm and record", "Validate required fields and human confirmation, then call confirm_chemist_capture."],
    ["History and Open", "Read the latest 100 drafts for this user, shop and operation; reopen a selected draft."],
    ["Next product and Back", "Start another product after recording or return to the photo review."],
  ],
  dependencies: ["Supabase Auth and existing chemist membership", "chemist_capture_drafts and shop_stock_entries", "save_chemist_capture and confirm_chemist_capture RPCs", "Private chemist-captures bucket, storage policies and signed URLs", "Browser camera/gallery and Tesseract assets", "Optional server-side Google AI key and explicit photo consent"],
  pending: [
    { task: "Upload front/back photos, confirm, refresh and reopen the same stock record; verify another account cannot read it.", reason: "No authorised representative chemist session is available in the test browser.", category: "Account permission / testing", ai: "Run the browser and database checks and repair demonstrated failures.", owner: "Provide an authorised test chemist session and acceptance packs.", external: "Supabase must accept the session and enforce deployed storage/RLS rules.", limitation: "Code inspection alone cannot certify live saving or account isolation." },
    { task: "Measure reading quality using real glare, blur and multilingual labels.", reason: "Synthetic tests do not establish accuracy on staff phones.", category: "Hardware / testing", ai: "Compare suggestions with verified labels and tune parsing.", owner: "Supply representative pack photos and confirm correct values.", external: "Camera, browser and local reader resources must be available.", limitation: "An ordinary photograph cannot guarantee every label field is correct." },
    { task: "Verify optional cloud reading only if it is enabled for the pilot.", reason: "Provider credentials and live provider response are not verified by this audit.", category: "External integration", ai: "Test configured server requests, errors and consent handling.", owner: "Choose whether to use it and supply any required account setup securely.", external: "Google must provide an authorised API and available quota.", limitation: "No API access or successful reading is implied by the consent control." },
  ],
} as const;
