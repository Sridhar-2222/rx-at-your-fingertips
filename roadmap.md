# RxFingertip roadmap

- [x] Connect existing Supabase project (ref fsftbvchnifshndssowe) — done
- [x] Read-only inspection of existing tables, policies, buckets, functions, migrations
- [x] Landing page, role pages, Pharmacy Stock info pages, six dashboard previews
- [ ] Milestone 1: Telugu-first sign-in, profiles, Mega Pharmacy set-up, staff page, access tests — in progress
- [x] Milestone 1 owner: fingertrip2027@gmail.com is Mega's owner (signed-in owner check still to be done by the owner in the preview)
- [x] Self-service sign-up with account type and own workspace (chemist, distributor, hospital, doctor, patient)
- [ ] M2 shop stock entry with photos (no AI) — needs approval
- [ ] M3 photo reading with human verification — needs AI approval
- [ ] M4 weekly checks, M5 shortage ordering, M6 bills/returns/ledger, M7 pilot cut-over
- [ ] Medicine search (pg_trgm + search_products) — needs product catalogue file
- [ ] Phone OTP sign-in — needs SMS provider
- [x] Login-free entry: public home/roles/info open without sign-in; sign-in asked only on private pages (tested 28 Oct)
- [ ] Full build (owner-authorised 28 Oct): 1 chemist photos, checking status, expiry list, weekly counts DONE; label reading waits on AI cost approval. 2 chemist→distributor linking + orders + confirm/short supply DONE (tested). Bill file upload + party ledger with payments DONE (tested). Next: distributor Excel import (needs sample file), GST bill generation (needs GST rules); 3 patient QR/search/refill/vault; 4 hospital directory; 5 doctor profile/education
