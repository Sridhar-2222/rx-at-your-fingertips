# CLAUDE X — jobs list (10 Dec 2026) · ఈ సెషన్ పనులు

Purpose: one clear list of every job this session took, what is DONE, what is NOT, who/what blocks it, so the owner can merge it with other sessions' lists and hand out work.
Rules for all rows: nothing merged, deployed, published, applied to live DB, no secrets, no spend. "Tested" = my own run of tests on fixtures; **no real-device or live verification exists for any row.**

Status words: DONE (built + tested on fixtures) · PARTIAL · NOT STARTED · BLOCKED · DESIGN ONLY (no code).

## A. Bot speed (branch `claude/bot-speed-audit`, last commit 134235cf)
| # | Job | Status | Evidence | Next / owner |
|---|---|---|---|---|
| A1 | Fewer round trips before reply (contact read parallel with claim; archive ∥ held-check) | DONE (synthetic) | bench_test.ts, 437 tests pass | Live figures need v107 source — Z |
| A2 | First-contact consent create-only; STOP written before confirmation | DONE | speed_semantics_test.ts | — |
| A3 | Late contact-write failure never re-sends; `+contact_write_failed` label | DONE (fixture store) | tests | Check label persists in LIVE store — Z |
| A4 | Race / held-check-failure / crash-after-acceptance tests | DONE | 6 tests | — |
| A5 | Durable send ledger (quarantine ambiguous sends) | PARTIAL: code + 4 tests, INERT (no table) | bot.ts `store.outbound` | Table + reconciliation = owner decision; supervisor says no DB schema this gate |
| A6 | Pre-dispatch consent re-check, per-contact ordering | DESIGN ONLY | docs/bot-speed-notes.md | Supervisor review |
| A7 | Per-path same-workload p50/p95 harness + exact command | NOT STARTED | — | Me |
| A8 | Duration-only instrumentation, rollback note | DESIGN ONLY | notes doc | Needs live access — Z |
| A9 | Port to live v107 | BLOCKED | — | Z: v167 bundle, v107 checksum, v106 mapping |
| A10 | Ask Meta about latency/throughput | OWNER ACTION | question list given in chat | Owner opens Meta support ticket |

## B. Entrance (branch `claude/temple-entry-r1`, v108 changes)
| B1 | Hi → one "Open Bharose AI" button to /screens; Temple row interceptor | DONE (source) | entry tests | Deploy only after v107 reconciliation — Z + owner OK |

## C. Temple / Jeevanam content (branch `claude/temple-content-b1`, draft PR #748)
| C1 | Staged records (313 + 45 places + festivals/philosophy 26 + Puri) all hidden/unverified | DONE | docs/sanatana/staged/ | Reviewer + licence gate OPEN |
| C2 | 42 tag merges applied; 3 identity conflicts kept separate | DONE | tag-merges-report.json | Canonical evidence for the 3 |
| C3 | Divya Desam 45 missing, circuits (Rama, Krishna, Kumbh, Murugan, Paadal Petra) | BLOCKED | SOURCE-GAPS.json | Z/owner: source lists (sites unreachable from sandbox; Wikipedia access refused) |
| C4 | Telugu spelling review | OWNER ACTION | — | Owner |

## D. Dashboards (branch `claude/dashboard-screens`)
| D1 | 36-screen inventory + manifest | DONE (inventory only) | docs/dashboards/ | 0 screens verified |
| D2 | Temple/universal entry fixture walkthrough with screenshots, auth/back/home results | NOT STARTED | — | Me (next) |

## E. Upload / share repair (branch `claude/universal-upload`, commit 98b04c4b) — owner priority
| E1 | Static audit of ~20 raw upload inputs vs shared picker | DONE | docs/uploads/AUDIT-1.md | — |
| E2 | Shared rules: type/size/empty, bilingual refusal, transient-only retry, cancel | DONE (fixtures) | upload-rules.ts, 11 tests | — |
| E3 | Purchase-bill picker moved to shared UploadChoices | DONE | — | — |
| E4 | Move remaining ~19 surfaces, per department | NOT STARTED | list in AUDIT-1 | Me, one department at a time |
| E5 | Progress / preview UI | NOT STARTED | — | Me |
| E6 | Server-side signature/type/size, RLS, private storage, safe names, no logs | NOT STARTED | — | Me (review) |
| E7 | HEIC/PDF vs real OCR reader compatibility | NOT STARTED | — | Me |
| E8 | Resume: print / Word-compatible / share helpers | PARTIAL: helpers only, not on a screen, NOT real DOCX/PDF | resume-export.ts | Wire to Employment card; real DOCX/PDF generator decision |
| E9 | Inbound Android sharing (installed page) | EXISTS for File Bank only; untested | vault share_target | Device test |
| E10 | Android + WhatsApp in-app browser test with synthetic files | BLOCKED | — | Owner/Z with a phone |

## F. Architecture re-evaluation (branch `claude/architecture-audit`, commit ba8faf61)
| F1 | Source-only assessment + Telugu complete report | DONE | docs/architecture/*.md | Supervisor accepted as preliminary |
| F2 | Block 1: characterization tests (no behaviour change) | DONE | entry-characterization.test.ts, 9 tests | — |
| F3 | 236-route appendix (auth, bot-only, GO_PATHS, callers, proposed decision) | PARTIAL | ROUTE-APPENDIX.md | Per-row role checks, prompt/handler dependencies NOT yet listed |
| F4 | Link-behaviour tests (preview GET, replay, session loss, Back/Home, cross-role) | NOT STARTED | needs browser harness | Me |
| F5 | /go fallback → own department (defect pinned in a test) | NOT APPROVED | — | Supervisor + owner decision |
| F6 | /enter resolver, one allowlist source, PIN-first | NOT APPROVED | — | Owner decision (keep Temple device key, no forced PIN) |
| F7 | 14 GO_PATHS destinations hidden in bot-only (loop path) — is live bot minting them? | UNPROVEN | snapshot test | Z: v107 decode |
| F8 | Retire / archive / delete anything | NOT ALLOWED until review | — | Owner |
| F9 | Phone files, Google Drive docs, claude.ai prototypes audit | NOT DONE | — | Owner names folders |

## G. Other lines this session carried
| G1 | Rx Desk AI migration dry run | BLOCKED: needs disposable local DB (none here); no live SQL | — | Someone with a local Postgres, or owner decision |
| G2 | Gemini photo-reader synthetic test | OWNER ACTION (signed-in, synthetic photo, no keys shown) | — | Owner |
| G3 | Gate 1 evidence from Z (v167/v107, Cloudflare logs, Android evidence) | WAITING | — | Z |
| G4 | Hourly PR #743 check (trigger) | RUNNING | — | — |

## Decisions the owner must make (single list)
1. /enter resolver + /go fallback to own department (F5/F6). 2. Which of the 60+ hidden routes may leave navigation (F3). 3. Durable send ledger table (A5). 4. Archive old bot version folders v5–v35. 5. Real DOCX/PDF for resumes (E8). 6. Which Google Drive folders may be read (F9). 7. Meta display-name submission and Flows publishing. 8. Temple device key vs normal login.

## Suggested split for other helpers (small, independent)
- Phone tester: E10 + F-acceptance walks (needs Android + WhatsApp).
- Z/coordinator: A9, G3, F7.
- Any code helper: E4 (one department each: Chemist, Distributor, Patient, Employment, Temple, Business), F4.
- Owner: items in the decisions list, A10, C4, G2.
