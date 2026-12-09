# T5 Pujari controls — pass 2 (read-only, 9 Dec 2026; implementation hold in force)
Source: migrations 20261201121000_temple_pujari.sql, 20261202170000_temple_space.sql, 20261207160000_temple_home_sponsors.sql; supabase/tests list. Nothing run; no database queried.
## 1. Who may do what (database)
- temple_space_admin(phone, temple): the person who added the temple (`added_by`) or an approved Pujari of that temple (20261202170000 ~line 67). Most Pujari actions raise not_pujari / not_admin when false.
- Delegates: temple_space_can(phone, temple, activity) = admin OR a delegate row with that activity ('decorate' or 'sponsors' only), temple not hidden, and `until_on >= India date` (20261207160000:79-85). Expiry IS enforced in SQL by date (not by time of day). Delegation cannot reach other activities.
## 2. Approval and revoke (T5.11)
- Becoming Pujari: any linked WhatsApp user can ask; status 'pending'; the temple's owner (the person who added it) is notified and approves or declines with one tap in WhatsApp (temple_pujari migration lines 74-93); declined or removed = status 'removed'. Revoke of an approved Pujari = the same decision with ok=false (status → removed).
- First approval is owner-pending: whoever first added the temple becomes its owner with no verification of identity or connection to the temple (baseline T5.11). Ownership transfer: NOT FOUND (no transfer or reassign function in migrations; grep). If the adder is a wrong person, only platform/central editors could intervene (UNKNOWN procedure).
## 3. Duplicate-temple handling (T5.12 / T4.1.6)
No duplicate check found in these migrations (no unique rule on name/town in what I read; not exhaustive). Unverified; blocker described in the baseline remains unexamined at table level.
## 4. SQL test coverage
Temple tests present: 99zv_temple_screen, 99zw_temple_decor, 99zx_temple_pujari, 99zy_temple_space_stories_rights, 99zz_temple_space_kshetra, 99zze_temple_central_help, 99zzj_temple_pujari_circle, 99zzk_temple_groups. not_pujari/not_admin appear in 99zx, 99zy, 99zzj, 99zzk. NO test references temple_space_can or until_on → delegate expiry and the decorate/sponsors scope are UNTESTED in SQL (gap). Whether the tests pass: not run here.
## 5. UI confirms (from pass 1)
Five delete buttons without confirmation; owner decision after the hold.
## Findings / decisions
F1 untested delegate expiry/scope (add tests after the hold). F2 no ownership transfer/verification path (owner policy: who may be first owner; how a wrong owner is corrected). F3 duplicate-temple blocker not found. F4 delete confirms. F5 sign-out leaves device key valid 90 days (O18). Owner items added: O20.
## Conclusions
1 EXISTS: admin/delegate checks with date expiry, approval by owner, revoke by decline. 2 MISSING: ownership transfer, verification of first owner, duplicate blocker (not found), event lifecycle. 3 DEFECTS: delegate tests missing; delete without confirm; key not revoked at sign-out. 4 LIVE: not verified. 5 OWNER: O18, O20. 6 TESTS: listed above. 7 FINAL: PARTIAL; no code changed.

## Reviewer additions (comment on 4ca17dc7, 9 Dec 2026) and my check
Confirmed: no test for temple_space_can/until_on; no ownership transfer (added_by is set only at insert, 20261130141821:305); no duplicate check (only a cap of 5 temples per adder); delegate expiry itself is correct in SQL (until_on >= India date), only the test is missing.
New finding (reviewer): `temple_web_save_temple` updates `where id = p_id and added_by = v` (20261130141821:309), so only the original adder can edit a temple through that function.
My refinement after reading the Pujari path: an approved Pujari CAN correct deity, about, timings and festivals through the Pujari tool "గుడి వివరాలు" (`temple_web_pj_do` op `info`, 20261201121000:~124-129; the guard is owner OR approved Pujari). What an approved Pujari CANNOT change is the temple's name, town and map location (lat/lng): those are editable only by the original adder through save_temple, and nothing transfers that right. So the gap is narrower than "cannot correct their own temple" but real: a wrong name/town/pin, or an adder who has left, cannot be fixed by the Pujari; combined with no transfer and no duplicate check (and unverified first owner) this is the most serious Pujari governance gap. Owner item O21 (decide who may edit name/town/location and how ownership moves). No change under the hold.
