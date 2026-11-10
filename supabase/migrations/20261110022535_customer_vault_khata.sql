-- 10 Nov 2026. Khata accounting. LIVE 10 Nov 2026 as 20261110022535_customer_vault_khata (applied on the owner's
-- instruction; every function body, table column, index, policy and grant fingerprint-checked against this file).
-- Rollback: supabase/backups/20261110-khata-rollback.sql.
-- Reuses the existing journal, invoice, party and account engine. No public/storage changes.
BEGIN;
ALTER TABLE customer_vault.invoices ADD COLUMN bill_discount_paise bigint NOT NULL DEFAULT 0 CHECK(bill_discount_paise>=0);
-- The existing number rules stay as they are: a posted SALE number is unique in the whole book (GST serial numbers),
-- a posted PURCHASE number is unique per supplier (indexes invoices_sale_number / invoices_purchase_number).
CREATE TABLE customer_vault.khata_events (
 id uuid PRIMARY KEY, business_id uuid NOT NULL REFERENCES customer_vault.businesses(id),
 book_id uuid NOT NULL REFERENCES customer_vault.books(id), kind text NOT NULL,
 payload jsonb NOT NULL, invoice_id uuid REFERENCES customer_vault.invoices(id),
 party_id uuid REFERENCES customer_vault.parties(id), account_id uuid REFERENCES customer_vault.ledger_accounts(id),
 entry_id uuid REFERENCES customer_vault.journal_entries(id), amount_paise bigint NOT NULL DEFAULT 0,
 entry_date date NOT NULL, status text NOT NULL DEFAULT 'draft', created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), posted_by uuid, posted_at timestamptz,
 UNIQUE(id,business_id)
);
GRANT SELECT ON customer_vault.khata_events TO authenticated;
GRANT ALL ON customer_vault.khata_events TO service_role;
ALTER TABLE customer_vault.khata_events ENABLE ROW LEVEL SECURITY;
CREATE TABLE customer_vault.khata_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES customer_vault.businesses(id),
 event_id uuid NOT NULL REFERENCES customer_vault.khata_events(id), action text NOT NULL, actor_id uuid NOT NULL,
 reason text, replacement_id uuid REFERENCES customer_vault.khata_events(id), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON customer_vault.khata_history TO authenticated;
GRANT ALL ON customer_vault.khata_history TO service_role;
ALTER TABLE customer_vault.khata_history ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX khata_one_void ON customer_vault.khata_history(event_id) WHERE action='void';
CREATE UNIQUE INDEX khata_one_replacement ON customer_vault.khata_history(replacement_id) WHERE replacement_id IS NOT NULL;
CREATE TABLE customer_vault.khata_allocations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES customer_vault.businesses(id),
 payment_id uuid NOT NULL REFERENCES customer_vault.khata_events(id), invoice_id uuid NOT NULL REFERENCES customer_vault.invoices(id),
 amount_paise bigint NOT NULL CHECK(amount_paise>0), created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 released_by uuid REFERENCES customer_vault.khata_events(id)
);
GRANT SELECT ON customer_vault.khata_allocations TO authenticated;
GRANT ALL ON customer_vault.khata_allocations TO service_role;
ALTER TABLE customer_vault.khata_allocations ENABLE ROW LEVEL SECURITY;
CREATE TABLE customer_vault.khata_customer_accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES customer_vault.businesses(id),
 party_id uuid NOT NULL REFERENCES customer_vault.parties(id), customer_id uuid NOT NULL,
 created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(business_id,party_id), UNIQUE(business_id,customer_id)
);
GRANT SELECT ON customer_vault.khata_customer_accounts TO authenticated;
GRANT ALL ON customer_vault.khata_customer_accounts TO service_role;
ALTER TABLE customer_vault.khata_customer_accounts ENABLE ROW LEVEL SECURITY;
CREATE TABLE customer_vault.khata_reminders (
 id uuid PRIMARY KEY, business_id uuid NOT NULL REFERENCES customer_vault.businesses(id), invoice_id uuid NOT NULL REFERENCES customer_vault.invoices(id),
 outstanding_paise bigint NOT NULL, sent_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON customer_vault.khata_reminders TO authenticated;
GRANT ALL ON customer_vault.khata_reminders TO service_role;
ALTER TABLE customer_vault.khata_reminders ENABLE ROW LEVEL SECURITY;
CREATE INDEX khata_events_business ON customer_vault.khata_events(business_id,entry_date,id);
CREATE INDEX khata_alloc_invoice ON customer_vault.khata_allocations(invoice_id);
CREATE INDEX khata_alloc_payment ON customer_vault.khata_allocations(payment_id);

-- Immutable financial events after posting. Voids and replacement links live in append-only history.
CREATE FUNCTION customer_vault.khata_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=customer_vault AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'append_only'; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.status<>'draft' THEN RAISE EXCEPTION 'insert_as_draft'; END IF;
 ELSE
  IF OLD.status<>'draft' OR NEW.id<>OLD.id OR NEW.business_id<>OLD.business_id OR NEW.payload<>OLD.payload THEN RAISE EXCEPTION 'append_only'; END IF;
 END IF;
 IF NEW.status NOT IN ('draft','posted') OR NEW.kind NOT IN ('bill','receipt','payment','return','opening_customer','opening_supplier','opening_account','transfer','income','expense','allocate','promise') THEN RAISE EXCEPTION 'bad_kind'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER khata_guard BEFORE INSERT OR UPDATE OR DELETE ON customer_vault.khata_events FOR EACH ROW EXECUTE FUNCTION customer_vault.khata_guard();
CREATE FUNCTION customer_vault.khata_live(p_event uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
 SELECT EXISTS(SELECT 1 FROM customer_vault.khata_events e WHERE e.id=p_event AND e.status='posted'
 AND NOT EXISTS(SELECT 1 FROM customer_vault.khata_history h WHERE h.event_id=e.id AND h.action='void'));
$$;
CREATE FUNCTION customer_vault.khata_can_read_party(p_business uuid,p_party uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
 SELECT auth.uid() IS NOT NULL AND (customer_vault.is_member(p_business) OR EXISTS(
 SELECT 1 FROM customer_vault.khata_customer_accounts c JOIN customer_vault.parties p ON p.id=c.party_id
 WHERE c.business_id=p_business AND c.party_id=p_party AND p.kind='customer' AND c.customer_id=auth.uid()
 AND customer_vault.is_linked_customer(p_business,auth.uid())));
$$;
CREATE POLICY khata_events_read ON customer_vault.khata_events FOR SELECT TO authenticated USING (
 customer_vault.is_member(business_id) OR (party_id IS NOT NULL AND kind NOT IN ('opening_supplier','payment') AND status='posted' AND customer_vault.khata_can_read_party(business_id,party_id)));
CREATE POLICY khata_history_read ON customer_vault.khata_history FOR SELECT TO authenticated USING (
 customer_vault.is_member(business_id) OR EXISTS(SELECT 1 FROM customer_vault.khata_events e WHERE e.id=event_id AND e.status='posted' AND e.party_id IS NOT NULL AND customer_vault.khata_can_read_party(business_id,e.party_id)));
CREATE POLICY khata_alloc_read ON customer_vault.khata_allocations FOR SELECT TO authenticated USING (
 customer_vault.is_member(business_id) OR EXISTS(SELECT 1 FROM customer_vault.invoices i WHERE i.id=invoice_id AND i.kind='sale' AND customer_vault.khata_can_read_party(business_id,i.party_id)));
CREATE POLICY khata_customer_read ON customer_vault.khata_customer_accounts FOR SELECT TO authenticated USING (
 customer_vault.is_member(business_id) OR (customer_id=auth.uid() AND customer_vault.is_linked_customer(business_id,auth.uid())));
CREATE POLICY khata_reminders_read ON customer_vault.khata_reminders FOR SELECT TO authenticated USING(customer_vault.is_member(business_id));

CREATE OR REPLACE FUNCTION customer_vault.invoice_issues(p_invoice uuid) RETURNS text[]
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE i customer_vault.invoices; p customer_vault.parties; out text[] := '{}'; n int; items bigint; expected bigint; all_rated boolean; my_state text;
BEGIN
  SELECT * INTO i FROM customer_vault.invoices WHERE id = p_invoice;
  SELECT * INTO p FROM customer_vault.parties WHERE id = i.party_id;
  SELECT count(*), coalesce(sum(taxable_paise), 0), bool_and(gst_rate IS NOT NULL),
         coalesce(sum(round(taxable_paise * coalesce(gst_rate, 0) / 100)), 0)::bigint
    INTO n, items, all_rated, expected FROM customer_vault.invoice_items WHERE invoice_id = p_invoice;
  IF n = 0 THEN out := array_append(out, 'no_items'); END IF;
  IF n > 0 AND items <> i.taxable_paise THEN out := array_append(out, 'items_total_mismatch'); END IF;
  IF abs(i.round_off_paise + i.bill_discount_paise) > 100 THEN out := array_append(out, 'items_total_mismatch'); END IF;
  IF i.cgst_paise <> i.sgst_paise THEN out := array_append(out, 'cgst_sgst_differ'); END IF;
  IF i.igst_paise > 0 AND (i.cgst_paise > 0 OR i.sgst_paise > 0) THEN out := array_append(out, 'igst_with_cgst'); END IF;
  IF n > 0 AND all_rated AND abs(expected - (i.cgst_paise + i.sgst_paise + i.igst_paise)) > 100 THEN out := array_append(out, 'tax_rate_mismatch'); END IF;
  SELECT left(b.gstin, 2) INTO my_state FROM customer_vault.books k JOIN customer_vault.businesses b ON b.id = k.business_id WHERE k.id = i.book_id;
  IF my_state IS NOT NULL AND p.state_code IS NOT NULL THEN
    IF my_state = p.state_code AND i.igst_paise > 0 THEN out := array_append(out, 'wrong_tax_type'); END IF;
    IF my_state <> p.state_code AND (i.cgst_paise > 0 OR i.sgst_paise > 0) THEN out := array_append(out, 'wrong_tax_type'); END IF;
  END IF;
  IF p.gstin IS NOT NULL AND NOT customer_vault.gstin_valid(p.gstin) THEN out := array_append(out, 'bad_gstin'); END IF;
  IF EXISTS (SELECT 1 FROM customer_vault.invoices x WHERE x.book_id = i.book_id AND x.kind = i.kind AND x.status = 'posted' AND x.id <> i.id
             AND upper(x.number) = upper(i.number) AND (i.kind = 'sale' OR x.party_id = i.party_id)) THEN
    out := array_append(out, 'duplicate_number');
  END IF;
  RETURN (SELECT coalesce(array_agg(DISTINCT u ORDER BY u), '{}') FROM unnest(out) u);
END $$;

-- Exact line calculations; invoice storage and posting still use the existing engine.
CREATE FUNCTION customer_vault.khata_calculate(p_items jsonb,p_bill_discount bigint DEFAULT 0,p_round bigint DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE SET search_path=customer_vault AS $$
DECLARE l jsonb; items jsonb:='[]'; gross bigint; discount bigint; taxable bigint; tax bigint; total bigint:=0; taxes bigint:=0; base bigint:=0; q numeric; r bigint; pct numeric;
BEGIN
 IF jsonb_typeof(p_items)<>'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 40 OR p_bill_discount<0 OR abs(p_round)>100 THEN RAISE EXCEPTION 'bad_items'; END IF;
 FOR l IN SELECT * FROM jsonb_array_elements(p_items) LOOP
 q:=(l->>'qty')::numeric; r:=(l->>'rate')::bigint; pct:=coalesce((l->>'tax')::numeric,0);
 IF q IS NULL OR q<=0 OR q<>round(q,3) OR r IS NULL OR r<0 OR length(btrim(coalesce(l->>'description',''))) NOT BETWEEN 1 AND 200 OR pct NOT IN (0,0.1,0.25,1.5,3,5,6,12,18,28,40) THEN RAISE EXCEPTION 'bad_items'; END IF;
 gross:=round(q*r); discount:=coalesce((l->>'discount_paise')::bigint,0);
 IF l->>'discount_percent' IS NOT NULL THEN
 IF discount<>0 OR (l->>'discount_percent')::numeric NOT BETWEEN 0 AND 100 THEN RAISE EXCEPTION 'bad_discount'; END IF;
 discount:=round(gross*(l->>'discount_percent')::numeric/100);
 END IF;
 IF discount<0 OR discount>gross THEN RAISE EXCEPTION 'bad_discount'; END IF;
 taxable:=gross-discount; tax:=round(taxable*pct/100); total:=total+taxable+tax; taxes:=taxes+tax; base:=base+taxable;
 items:=items||jsonb_build_array(l||jsonb_build_object('gross',gross,'discount',discount,'taxable',taxable,'tax_paise',tax,'total',taxable+tax));
 END LOOP;
 IF p_bill_discount>total OR total-p_bill_discount+p_round<=0 THEN RAISE EXCEPTION 'bad_discount'; END IF;
 RETURN jsonb_build_object('items',items,'taxable',base,'tax',taxes,'subtotal',total,'bill_discount',p_bill_discount,'round_off',p_round,'final',total-p_bill_discount+p_round);
END $$;
CREATE FUNCTION customer_vault.khata_outstanding(p_invoice uuid) RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
 SELECT CASE WHEN i.status<>'posted' OR EXISTS(SELECT 1 FROM customer_vault.khata_events e JOIN customer_vault.khata_history h ON h.event_id=e.id AND h.action='void' WHERE e.invoice_id=i.id AND e.kind='bill') THEN 0 ELSE greatest(0,i.total_paise
 -customer_vault.invoice_paid(i.id)
 -coalesce((SELECT sum(a.amount_paise) FROM customer_vault.khata_allocations a WHERE a.invoice_id=i.id AND a.released_by IS NULL AND customer_vault.khata_live(a.payment_id)),0)
 -coalesce((SELECT sum(e.amount_paise) FROM customer_vault.khata_events e WHERE e.invoice_id=i.id AND e.kind='return' AND customer_vault.khata_live(e.id)),0)) END
 FROM customer_vault.invoices i WHERE i.id=p_invoice;
$$;
CREATE FUNCTION customer_vault.khata_log(p_business uuid,p_event uuid,p_action text,p_reason text DEFAULT NULL,p_replacement uuid DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
BEGIN
 INSERT INTO customer_vault.khata_history(business_id,event_id,action,actor_id,reason,replacement_id) VALUES(p_business,p_event,p_action,auth.uid(),p_reason,p_replacement);
 PERFORM customer_vault.log_activity(auth.uid(),'khata:'||p_action||':'||p_event::text,NULL,p_business);
END $$;
CREATE FUNCTION customer_vault.khata_setup(p_business uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
BEGIN IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF; RETURN true; END $$;
CREATE FUNCTION customer_vault.khata_link_customer(p_business uuid,p_party uuid,p_customer uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
BEGIN
 IF auth.uid() IS NULL OR coalesce(customer_vault.member_role(p_business),'') NOT IN ('owner','admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
 IF NOT customer_vault.is_linked_customer(p_business,p_customer) OR NOT EXISTS(SELECT 1 FROM customer_vault.parties p JOIN customer_vault.books b ON b.id=p.book_id WHERE p.id=p_party AND p.kind='customer' AND b.business_id=p_business) THEN RAISE EXCEPTION 'not_joined'; END IF;
 INSERT INTO customer_vault.khata_customer_accounts(business_id,party_id,customer_id,created_by) VALUES(p_business,p_party,p_customer,auth.uid());
 PERFORM customer_vault.log_activity(auth.uid(),'khata:link:'||p_party::text,NULL,p_business);
END $$;
CREATE FUNCTION customer_vault.khata_add_account(p_business uuid,p_id uuid,p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE b uuid; a uuid; code text:='B_'||upper(substr(replace(p_id::text,'-',''),1,26));
BEGIN
 IF auth.uid() IS NULL OR coalesce(customer_vault.member_role(p_business),'') NOT IN ('owner','admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
 IF length(btrim(coalesce(p_name,''))) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'bad_name'; END IF;
 b:=customer_vault.business_book(p_business);
 INSERT INTO customer_vault.ledger_accounts(book_id,code,name,type) VALUES(b,code,btrim(p_name),'asset') ON CONFLICT(book_id,code) DO NOTHING;
 SELECT id INTO a FROM customer_vault.ledger_accounts WHERE book_id=b AND ledger_accounts.code=code;
 PERFORM customer_vault.log_activity(auth.uid(),'khata:account:'||a::text,NULL,p_business); RETURN a;
END $$;
-- A journal writer reuses the existing trigger + approver posting; accounts/party always in the same book.
CREATE FUNCTION customer_vault.khata_journal(p_book uuid,p_date date,p_lines jsonb,p_party uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE e uuid;
BEGIN
 e:=customer_vault.create_draft_entry(p_book,p_date,NULL,NULL,p_lines);
 IF p_party IS NOT NULL THEN
 UPDATE customer_vault.journal_lines SET party_id=p_party WHERE entry_id=e AND account_id IN (SELECT id FROM customer_vault.ledger_accounts WHERE book_id=p_book AND code IN ('RECEIVABLES','PAYABLES'));
 END IF;
 PERFORM customer_vault.post_entry(e); RETURN e;
END $$;

CREATE FUNCTION customer_vault.khata_save(p_business uuid,p_id uuid,p_kind text,p_date date,p_payload jsonb,p_anyway boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE b uuid; old customer_vault.khata_events; party uuid; account uuid; amount bigint; same uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
 IF p_id IS NULL OR p_date IS NULL OR jsonb_typeof(p_payload)<>'object' OR octet_length(p_payload::text)>30000 THEN RAISE EXCEPTION 'bad_input'; END IF;
 -- Serializes all same-business saves/post/allocations, including simultaneous double taps.
 PERFORM 1 FROM customer_vault.businesses WHERE id=p_business FOR UPDATE;
 SELECT * INTO old FROM customer_vault.khata_events WHERE id=p_id;
 IF old.id IS NOT NULL THEN
 IF old.business_id<>p_business OR old.kind<>p_kind OR old.entry_date<>p_date OR old.payload<>p_payload THEN RAISE EXCEPTION 'idempotency_conflict'; END IF; RETURN old.id;
 END IF;
 b:=customer_vault.business_book(p_business); party:=nullif(p_payload->>'party','')::uuid; account:=nullif(p_payload->>'account','')::uuid; amount:=coalesce((p_payload->>'amount')::bigint,0);
 IF party IS NOT NULL AND NOT EXISTS(SELECT 1 FROM customer_vault.parties WHERE id=party AND book_id=b) THEN RAISE EXCEPTION 'wrong_party'; END IF;
 IF account IS NOT NULL AND NOT EXISTS(SELECT 1 FROM customer_vault.ledger_accounts WHERE id=account AND book_id=b AND (code IN ('CASH','BANK') OR code LIKE 'B\_%' ESCAPE '\')) THEN RAISE EXCEPTION 'wrong_account'; END IF;
 IF p_kind IN ('receipt','payment','income','expense') THEN
 SELECT id INTO same FROM customer_vault.khata_events WHERE business_id=p_business AND kind=p_kind AND party_id IS NOT DISTINCT FROM party AND account_id IS NOT DISTINCT FROM account AND entry_date=p_date AND amount_paise=amount AND NOT EXISTS(SELECT 1 FROM customer_vault.khata_history h WHERE h.event_id=khata_events.id AND h.action='void') LIMIT 1;
 IF same IS NOT NULL AND NOT p_anyway THEN RAISE EXCEPTION 'duplicate_entry:%',same; END IF;
 END IF;
 IF p_payload->>'file_hash' IS NOT NULL THEN
 IF p_payload->>'file_hash' !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'bad_hash'; END IF;
 SELECT id INTO same FROM customer_vault.khata_events WHERE business_id=p_business AND payload->>'file_hash'=p_payload->>'file_hash' AND NOT EXISTS(SELECT 1 FROM customer_vault.khata_history h WHERE h.event_id=khata_events.id AND h.action='void') LIMIT 1;
 IF same IS NOT NULL AND NOT p_anyway THEN RAISE EXCEPTION 'duplicate_photo:%',same; END IF;
 END IF;
 INSERT INTO customer_vault.khata_events(id,business_id,book_id,kind,payload,party_id,account_id,amount_paise,entry_date,created_by) VALUES(p_id,p_business,b,p_kind,p_payload,party,account,amount,p_date,auth.uid());
 PERFORM customer_vault.khata_log(p_business,p_id,'created'); RETURN p_id;
END $$;

CREATE FUNCTION customer_vault.khata_post(p_event uuid,p_confirm boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE v customer_vault.khata_events; b uuid; i uuid; j uuid; a jsonb; calc jsonb; payload jsonb; lines jsonb; c bigint; s bigint; ig bigint; disc bigint; amount bigint; inv customer_vault.invoices; party_kind text; code text; other text; target uuid; cashpay uuid; returned numeric; return_base bigint:=0; return_tax bigint:=0; part_base bigint; part_tax bigint; item jsonb; qty numeric; credit bigint:=0; gross bigint; isgst boolean;
BEGIN
 SELECT * INTO v FROM customer_vault.khata_events WHERE id=p_event;
 IF v.id IS NULL OR auth.uid() IS NULL OR coalesce(customer_vault.member_role(v.business_id),'') NOT IN ('owner','admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
 PERFORM 1 FROM customer_vault.businesses WHERE id=v.business_id FOR UPDATE;
 SELECT * INTO v FROM customer_vault.khata_events WHERE id=p_event FOR UPDATE;
 IF v.status='posted' THEN RETURN v.id; END IF;
 IF EXISTS(SELECT 1 FROM customer_vault.khata_history WHERE event_id=v.id AND action='void') THEN RAISE EXCEPTION 'voided'; END IF;
 IF NOT p_confirm THEN RAISE EXCEPTION 'confirm_required'; END IF;
 b:=v.book_id; payload:=v.payload; amount:=v.amount_paise;
 IF v.party_id IS NOT NULL THEN SELECT kind INTO party_kind FROM customer_vault.parties WHERE id=v.party_id AND book_id=b; END IF;
 IF v.account_id IS NOT NULL THEN SELECT ledger_accounts.code INTO code FROM customer_vault.ledger_accounts WHERE id=v.account_id AND book_id=b; END IF;
 IF v.kind='bill' THEN
 IF party_kind IS NULL OR payload->>'kind' NOT IN ('sale','purchase') OR (payload->>'kind'='sale' AND party_kind<>'customer') OR (payload->>'kind'='purchase' AND party_kind<>'supplier') OR payload->>'terms' NOT IN ('cash','credit') THEN RAISE EXCEPTION 'wrong_party'; END IF;
 IF EXISTS(SELECT 1 FROM customer_vault.invoices x WHERE x.book_id=b AND (payload->>'kind'='sale' OR x.party_id=v.party_id) AND x.kind=payload->>'kind' AND upper(x.number)=upper(btrim(payload->>'number')) AND x.status<>'cancelled') THEN RAISE EXCEPTION 'duplicate_number'; END IF;
 calc:=customer_vault.khata_calculate(payload->'items',coalesce((payload->>'bill_discount')::bigint,0),coalesce((payload->>'round_off')::bigint,0));
 SELECT gstin IS NOT NULL INTO isgst FROM customer_vault.businesses WHERE id=v.business_id;
 IF NOT isgst AND (calc->>'tax')::bigint<>0 THEN RAISE EXCEPTION 'no_gstin'; END IF;
 -- Tax amounts are the per-line-rounded total; odd paisa remains exact via IGST when required.
 IF payload->>'tax_type'='igst' THEN c:=0;s:=0;ig:=(calc->>'tax')::bigint;
 ELSE c:=(calc->>'tax')::bigint/2;s:=c;ig:=0; END IF;
 SELECT jsonb_agg(jsonb_build_object('description',x->>'description','qty',x->'qty','rate',x->'rate','discount',x->'discount','gst_rate',x->'tax','unit',x->'unit')) INTO lines FROM jsonb_array_elements(calc->'items') x;
 i:=customer_vault.save_invoice(b,jsonb_build_object('kind',payload->>'kind','number',payload->>'number','date',v.entry_date,'due_date',payload->>'due_date','party',(SELECT jsonb_build_object('name',name,'gstin',gstin,'phone',phone) FROM customer_vault.parties WHERE id=v.party_id),'items',lines,'cgst',c,'sgst',s,'igst',ig,'total',(calc->>'final')::bigint,'ocr',coalesce(payload->'ocr','{}'::jsonb)),CASE WHEN payload ? 'ocr' THEN 'ocr' ELSE 'manual' END);
 IF (SELECT party_id FROM customer_vault.invoices WHERE id=i)<>v.party_id THEN RAISE EXCEPTION 'ambiguous_party'; END IF;
 IF payload->>'file' IS NOT NULL THEN PERFORM customer_vault.attach_invoice_file(i,(payload->>'file')::uuid); END IF;
 UPDATE customer_vault.invoices SET bill_discount_paise=coalesce((payload->>'bill_discount')::bigint,0) WHERE id=i;
 j:=customer_vault.post_invoice(i,true); amount:=(calc->>'final')::bigint;
 ELSIF v.kind IN ('receipt','payment','income','expense','opening_customer','opening_supplier','opening_account','transfer') THEN
 IF amount<=0 THEN RAISE EXCEPTION 'bad_amount'; END IF;
 IF v.kind IN ('receipt','payment') THEN
 IF code IS NULL OR (v.kind='receipt' AND party_kind<>'customer') OR (v.kind='payment' AND party_kind<>'supplier') OR party_kind IS NULL THEN RAISE EXCEPTION 'wrong_party'; END IF;
 other:=CASE WHEN v.kind='receipt' THEN 'RECEIVABLES' ELSE 'PAYABLES' END;
 lines:=CASE WHEN v.kind='receipt' THEN jsonb_build_array(jsonb_build_object('account',code,'debit',amount,'credit',0),jsonb_build_object('account',other,'debit',0,'credit',amount)) ELSE jsonb_build_array(jsonb_build_object('account',other,'debit',amount,'credit',0),jsonb_build_object('account',code,'debit',0,'credit',amount)) END;
 ELSIF v.kind IN ('opening_customer','opening_supplier','opening_account') THEN
 IF EXISTS(SELECT 1 FROM customer_vault.khata_events e WHERE e.business_id=v.business_id AND e.kind=v.kind AND e.id<>v.id AND e.party_id IS NOT DISTINCT FROM v.party_id AND e.account_id IS NOT DISTINCT FROM v.account_id AND customer_vault.khata_live(e.id)) THEN RAISE EXCEPTION 'opening_set'; END IF;
 IF v.kind='opening_customer' AND party_kind IS DISTINCT FROM 'customer' OR v.kind='opening_supplier' AND party_kind IS DISTINCT FROM 'supplier' OR v.kind='opening_account' AND code IS NULL THEN RAISE EXCEPTION 'wrong_party'; END IF;
 other:=CASE v.kind WHEN 'opening_customer' THEN 'RECEIVABLES' WHEN 'opening_supplier' THEN 'PAYABLES' ELSE code END;
 lines:=CASE WHEN v.kind='opening_supplier' THEN jsonb_build_array(jsonb_build_object('account','CAPITAL','debit',amount,'credit',0),jsonb_build_object('account',other,'debit',0,'credit',amount)) ELSE jsonb_build_array(jsonb_build_object('account',other,'debit',amount,'credit',0),jsonb_build_object('account','CAPITAL','debit',0,'credit',amount)) END;
 ELSIF v.kind='transfer' THEN
 SELECT ledger_accounts.code INTO other FROM customer_vault.ledger_accounts WHERE id=(payload->>'to_account')::uuid AND book_id=b AND (ledger_accounts.code IN ('CASH','BANK') OR ledger_accounts.code LIKE 'B\_%' ESCAPE '\');
 IF code IS NULL OR other IS NULL OR other=code THEN RAISE EXCEPTION 'wrong_account'; END IF;
 lines:=jsonb_build_array(jsonb_build_object('account',other,'debit',amount,'credit',0),jsonb_build_object('account',code,'debit',0,'credit',amount));
 ELSE
 IF code IS NULL OR length(btrim(coalesce(payload->>'category',''))) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'category_required'; END IF;
 other:=CASE v.kind WHEN 'income' THEN 'OTHER_INCOME' ELSE 'EXPENSES' END;
 lines:=CASE v.kind WHEN 'income' THEN jsonb_build_array(jsonb_build_object('account',code,'debit',amount,'credit',0),jsonb_build_object('account',other,'debit',0,'credit',amount)) ELSE jsonb_build_array(jsonb_build_object('account',other,'debit',amount,'credit',0),jsonb_build_object('account',code,'debit',0,'credit',amount)) END;
 END IF;
 j:=customer_vault.khata_journal(b,v.entry_date,lines,v.party_id);
 ELSIF v.kind='return' THEN
 SELECT * INTO inv FROM customer_vault.invoices WHERE id=(payload->>'invoice')::uuid AND book_id=b FOR UPDATE;
 IF inv.id IS NULL OR inv.status<>'posted' OR inv.party_id IS DISTINCT FROM v.party_id THEN RAISE EXCEPTION 'bad_invoice'; END IF;
 IF jsonb_typeof(payload->'items')<>'array' OR jsonb_array_length(payload->'items') NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'bad_items'; END IF;
 FOR a IN SELECT * FROM jsonb_array_elements(payload->'items') LOOP
 SELECT to_jsonb(it) INTO item FROM customer_vault.invoice_items it WHERE it.invoice_id=inv.id AND it.line_no=(a->>'line')::int;
 qty:=(a->>'qty')::numeric;
 SELECT coalesce(sum((r->>'qty')::numeric),0) INTO returned FROM customer_vault.khata_events e CROSS JOIN LATERAL jsonb_array_elements(e.payload->'items') r WHERE e.invoice_id=inv.id AND e.kind='return' AND customer_vault.khata_live(e.id) AND (r->>'line')::int=(a->>'line')::int;
 IF item IS NULL OR qty IS NULL OR qty<=0 OR qty+returned>(item->>'qty')::numeric OR (SELECT count(*) FROM jsonb_array_elements(payload->'items') z WHERE z->>'line'=a->>'line')<>1 THEN RAISE EXCEPTION 'over_return'; END IF;
 -- Cumulative rounding prevents multiple partial returns creating extra paise.
 gross:=(item->>'taxable_paise')::bigint+round((item->>'taxable_paise')::numeric*coalesce((item->>'gst_rate')::numeric,0)/100);
 part_base:=round((item->>'taxable_paise')::numeric*(qty+returned)/(item->>'qty')::numeric)-round((item->>'taxable_paise')::numeric*returned/(item->>'qty')::numeric);
 part_tax:=round(gross*(qty+returned)/(item->>'qty')::numeric)-round(gross*returned/(item->>'qty')::numeric)-part_base;
 return_base:=return_base+part_base; return_tax:=return_tax+part_tax; credit:=credit+part_base+part_tax;
 END LOOP;

 IF credit>customer_vault.khata_outstanding(inv.id) THEN RAISE EXCEPTION 'return_refund_required'; END IF;
 amount:=credit;i:=inv.id;
 other:=CASE inv.kind WHEN 'sale' THEN 'RECEIVABLES' ELSE 'PAYABLES' END;
 -- Reverse tax and taxable in proportion to returned quantities, then balance rounding.
 c:=CASE WHEN inv.igst_paise>0 THEN 0 ELSE return_tax/2 END; s:=CASE WHEN inv.igst_paise>0 THEN 0 ELSE return_tax-c END; ig:=CASE WHEN inv.igst_paise>0 THEN return_tax ELSE 0 END;
 lines:=jsonb_build_array(jsonb_build_object('account',other,'debit',CASE inv.kind WHEN 'purchase' THEN credit ELSE 0 END,'credit',CASE inv.kind WHEN 'sale' THEN credit ELSE 0 END));
 FOR a IN SELECT * FROM jsonb_array_elements(jsonb_build_array(jsonb_build_object('account',CASE inv.kind WHEN 'sale' THEN 'SALES' ELSE 'PURCHASES' END,'value',return_base),jsonb_build_object('account',CASE inv.kind WHEN 'sale' THEN 'OUTPUT_CGST' ELSE 'INPUT_CGST' END,'value',c),jsonb_build_object('account',CASE inv.kind WHEN 'sale' THEN 'OUTPUT_SGST' ELSE 'INPUT_SGST' END,'value',s),jsonb_build_object('account',CASE inv.kind WHEN 'sale' THEN 'OUTPUT_IGST' ELSE 'INPUT_IGST' END,'value',ig))) LOOP
 IF (a->>'value')::bigint>0 THEN lines:=lines||jsonb_build_array(jsonb_build_object('account',a->>'account','debit',CASE inv.kind WHEN 'sale' THEN (a->>'value')::bigint ELSE 0 END,'credit',CASE inv.kind WHEN 'purchase' THEN (a->>'value')::bigint ELSE 0 END)); END IF;
 END LOOP;
 j:=customer_vault.khata_journal(b,v.entry_date,lines,v.party_id);
 ELSIF v.kind='allocate' THEN
 target:=(payload->>'payment')::uuid;
 IF NOT EXISTS(SELECT 1 FROM customer_vault.khata_events e WHERE e.id=target AND e.business_id=v.business_id AND e.party_id=v.party_id AND e.kind IN ('receipt','payment') AND customer_vault.khata_live(e.id)) THEN RAISE EXCEPTION 'bad_payment'; END IF;
 ELSIF v.kind='promise' THEN
 SELECT * INTO inv FROM customer_vault.invoices WHERE id=(payload->>'invoice')::uuid AND book_id=b;
 IF inv.id IS NULL OR inv.party_id IS DISTINCT FROM v.party_id OR inv.status<>'posted' OR nullif(payload->>'due_date','')::date IS NULL THEN RAISE EXCEPTION 'bad_invoice'; END IF; i:=inv.id;
 END IF;
 UPDATE customer_vault.khata_events SET status='posted',invoice_id=i,entry_id=j,amount_paise=amount,posted_by=auth.uid(),posted_at=now() WHERE id=v.id;
 PERFORM customer_vault.khata_log(v.business_id,v.id,'posted');
 -- Allocation never changes the journal: the full receipt/payment already changed the party balance once.
 IF v.kind IN ('receipt','payment','allocate') THEN
 target:=CASE WHEN v.kind='allocate' THEN (payload->>'payment')::uuid ELSE v.id END;
 FOR a IN SELECT * FROM jsonb_array_elements(coalesce(payload->'allocations','[]')) LOOP
 SELECT * INTO inv FROM customer_vault.invoices WHERE id=(a->>'invoice')::uuid AND book_id=b FOR UPDATE;
 IF inv.id IS NULL OR inv.party_id IS DISTINCT FROM v.party_id OR inv.status<>'posted' OR (inv.kind='sale' AND party_kind<>'customer') OR (inv.kind='purchase' AND party_kind<>'supplier') OR v.entry_date<inv.invoice_date THEN RAISE EXCEPTION 'wrong_invoice'; END IF;
 gross:=(a->>'amount')::bigint;
 SELECT e.amount_paise-coalesce((SELECT sum(x.amount_paise) FROM customer_vault.khata_allocations x WHERE x.payment_id=target AND x.released_by IS NULL),0) INTO credit FROM customer_vault.khata_events e WHERE e.id=target;
 IF gross IS NULL OR gross<=0 OR gross>credit OR gross>customer_vault.khata_outstanding(inv.id) THEN RAISE EXCEPTION 'more_than_due'; END IF;
 INSERT INTO customer_vault.khata_allocations(business_id,payment_id,invoice_id,amount_paise,created_by) VALUES(v.business_id,target,inv.id,gross,auth.uid());
 END LOOP;
 END IF;
 IF v.kind='bill' AND payload->>'terms'='cash' THEN
 IF code IS NULL THEN RAISE EXCEPTION 'wrong_account'; END IF;
 cashpay:=gen_random_uuid();
 PERFORM customer_vault.khata_save(v.business_id,cashpay,CASE payload->>'kind' WHEN 'sale' THEN 'receipt' ELSE 'payment' END,v.entry_date,jsonb_build_object('party',v.party_id,'account',v.account_id,'amount',amount,'allocations',jsonb_build_array(jsonb_build_object('invoice',i,'amount',amount))),true);
 PERFORM customer_vault.khata_post(cashpay,true);
 END IF;
 RETURN v.id;
END $$;

-- Exact statement rows from the one journal, including old invoices/payments. Signed sums reconcile.
CREATE FUNCTION customer_vault.khata_statement(p_business uuid,p_party uuid,p_side text,p_from date,p_to date) RETURNS TABLE(id uuid,entry_date date,kind text,amount_paise bigint,event_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE b uuid; acc uuid; opening bigint;
BEGIN
 IF auth.uid() IS NULL OR NOT customer_vault.khata_can_read_party(p_business,p_party) OR p_side NOT IN ('customer','supplier') THEN RAISE EXCEPTION 'not_allowed'; END IF;
 IF NOT customer_vault.is_member(p_business) AND p_side<>'customer' THEN RAISE EXCEPTION 'not_allowed'; END IF;
 SELECT k.id INTO b FROM customer_vault.books k JOIN customer_vault.parties p ON p.book_id=k.id WHERE k.business_id=p_business AND p.id=p_party AND p.kind=p_side;
 IF b IS NULL THEN RAISE EXCEPTION 'wrong_party'; END IF;
 SELECT ledger_accounts.id INTO acc FROM customer_vault.ledger_accounts WHERE book_id=b AND code=CASE p_side WHEN 'customer' THEN 'RECEIVABLES' ELSE 'PAYABLES' END;
 SELECT coalesce(sum(CASE p_side WHEN 'customer' THEN l.debit_paise-l.credit_paise ELSE l.credit_paise-l.debit_paise END),0) INTO opening FROM customer_vault.journal_lines l JOIN customer_vault.journal_entries e ON e.id=l.entry_id WHERE l.account_id=acc AND l.party_id=p_party AND e.status='posted' AND e.entry_date<p_from;
 RETURN QUERY SELECT p_party,p_from,'opening'::text,opening,NULL::uuid;
 RETURN QUERY SELECT l.id,e.entry_date,coalesce(v.kind,'journal'),CASE p_side WHEN 'customer' THEN l.debit_paise-l.credit_paise ELSE l.credit_paise-l.debit_paise END,v.id
 FROM customer_vault.journal_lines l JOIN customer_vault.journal_entries e ON e.id=l.entry_id LEFT JOIN customer_vault.khata_events v ON v.entry_id=e.id
 WHERE l.account_id=acc AND l.party_id=p_party AND e.status='posted' AND e.entry_date BETWEEN p_from AND p_to ORDER BY e.entry_date,l.id;
END $$;
CREATE FUNCTION customer_vault.khata_bill_rows(p_business uuid,p_invoice uuid) RETURNS TABLE(id uuid,kind text,amount_paise bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE i customer_vault.invoices; b uuid;
BEGIN
 SELECT * INTO i FROM customer_vault.invoices WHERE invoices.id=p_invoice;
 SELECT business_id INTO b FROM customer_vault.books WHERE books.id=i.book_id;
 IF b IS DISTINCT FROM p_business OR NOT customer_vault.khata_can_read_party(b,i.party_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
 RETURN QUERY SELECT i.id,'bill'::text,CASE WHEN i.status='posted' THEN i.total_paise ELSE 0 END;
 RETURN QUERY SELECT p.id,'payment'::text,-p.amount_paise FROM customer_vault.payments p WHERE p.invoice_id=i.id;
 RETURN QUERY SELECT a.id,'allocation'::text,-a.amount_paise FROM customer_vault.khata_allocations a WHERE a.invoice_id=i.id AND a.released_by IS NULL AND customer_vault.khata_live(a.payment_id);
 RETURN QUERY SELECT e.id,'return'::text,-e.amount_paise FROM customer_vault.khata_events e WHERE e.invoice_id=i.id AND e.kind='return' AND customer_vault.khata_live(e.id);
END $$;
CREATE FUNCTION customer_vault.khata_due(p_business uuid,p_today date) RETURNS TABLE(id uuid,party_id uuid,due_date date,outstanding_paise bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
 RETURN QUERY SELECT i.id,i.party_id,coalesce((SELECT (e.payload->>'due_date')::date FROM customer_vault.khata_events e WHERE e.invoice_id=i.id AND e.kind='promise' AND customer_vault.khata_live(e.id) ORDER BY e.posted_at DESC,e.id DESC LIMIT 1),i.due_date),customer_vault.khata_outstanding(i.id)
 FROM customer_vault.invoices i JOIN customer_vault.books b ON b.id=i.book_id WHERE b.business_id=p_business AND i.status='posted' AND customer_vault.khata_outstanding(i.id)>0 AND (i.due_date IS NOT NULL OR EXISTS(SELECT 1 FROM customer_vault.khata_events e WHERE e.invoice_id=i.id AND e.kind='promise' AND customer_vault.khata_live(e.id)));
END $$;
CREATE FUNCTION customer_vault.khata_remind(p_business uuid,p_id uuid,p_invoice uuid,p_amount bigint) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
 PERFORM 1 FROM customer_vault.businesses WHERE businesses.id=p_business FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM customer_vault.khata_due(p_business,(now() AT TIME ZONE 'Asia/Kolkata')::date) d WHERE d.id=p_invoice AND d.outstanding_paise=p_amount) THEN RAISE EXCEPTION 'stale_amount'; END IF;
 INSERT INTO customer_vault.khata_reminders(id,business_id,invoice_id,outstanding_paise,sent_by) VALUES(p_id,p_business,p_invoice,p_amount,auth.uid()) ON CONFLICT(id) DO NOTHING;
 PERFORM customer_vault.log_activity(auth.uid(),'khata:reminder:'||p_invoice::text,NULL,p_business);
END $$;
CREATE FUNCTION customer_vault.khata_void(p_event uuid,p_reason text,p_replacement uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE v customer_vault.khata_events; d bigint; j uuid; x record;
BEGIN
 SELECT * INTO v FROM customer_vault.khata_events WHERE id=p_event;
 IF v.id IS NULL OR auth.uid() IS NULL OR coalesce(customer_vault.member_role(v.business_id),'') NOT IN ('owner','admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
 PERFORM 1 FROM customer_vault.businesses WHERE id=v.business_id FOR UPDATE;
 IF length(btrim(coalesce(p_reason,''))) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'reason_required'; END IF;
 IF EXISTS(SELECT 1 FROM customer_vault.khata_history WHERE event_id=v.id AND action='void') THEN RETURN; END IF;
 IF p_replacement IS NOT NULL AND NOT EXISTS(SELECT 1 FROM customer_vault.khata_events e WHERE e.id=p_replacement AND e.business_id=v.business_id AND e.kind=v.kind AND e.party_id IS NOT DISTINCT FROM v.party_id AND e.status='draft') THEN RAISE EXCEPTION 'bad_replacement'; END IF;
 IF v.entry_id IS NOT NULL THEN j:=customer_vault.reverse_entry(v.entry_id,v.entry_date); END IF;
 IF v.kind='bill' THEN
 IF EXISTS(SELECT 1 FROM customer_vault.khata_events e WHERE e.invoice_id=v.invoice_id AND e.kind='return' AND customer_vault.khata_live(e.id)) THEN RAISE EXCEPTION 'void_returns_first'; END IF;
 -- release allocations: receipts remain party advances, never lost or posted twice.
 UPDATE customer_vault.khata_allocations SET released_by=v.id WHERE invoice_id=v.invoice_id AND released_by IS NULL;
 UPDATE customer_vault.invoices SET status='cancelled' WHERE id=v.invoice_id AND status='posted';
 END IF;
 IF v.kind IN ('receipt','payment') THEN UPDATE customer_vault.khata_allocations SET released_by=v.id WHERE payment_id=v.id AND released_by IS NULL; END IF;
 IF v.kind='allocate' THEN RAISE EXCEPTION 'void_payment_instead'; END IF;
 PERFORM customer_vault.khata_log(v.business_id,v.id,'void',btrim(p_reason),p_replacement);
 IF p_replacement IS NOT NULL THEN PERFORM customer_vault.khata_post(p_replacement,true); END IF;
END $$;

-- Customer-safe JSON view: does NOT expose bank/accounts, suppliers, unrelated parties or customer identity.
CREATE FUNCTION customer_vault.khata_customer_view(p_business uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=customer_vault AS $$
DECLARE party uuid; rows jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT customer_vault.is_linked_customer(p_business,auth.uid()) THEN RAISE EXCEPTION 'not_joined'; END IF;
 SELECT party_id INTO party FROM customer_vault.khata_customer_accounts WHERE business_id=p_business AND customer_id=auth.uid();
 IF party IS NULL THEN RETURN jsonb_build_object('party',NULL,'bills','[]'::jsonb,'statement','[]'::jsonb); END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',i.id,'number',i.number,'date',i.invoice_date,'due_date',i.due_date,'outstanding',customer_vault.khata_outstanding(i.id),'total',i.total_paise)),'[]') INTO rows FROM customer_vault.invoices i JOIN customer_vault.books b ON b.id=i.book_id WHERE b.business_id=p_business AND i.party_id=party AND i.kind='sale' AND i.status='posted';
 RETURN jsonb_build_object('party',party,'bills',rows,'statement',(SELECT coalesce(jsonb_agg(to_jsonb(s)),'[]') FROM customer_vault.khata_statement(p_business,party,'customer','0001-01-01','9999-12-31') s));
END $$;
-- Explicit function privileges, including internal helpers inaccessible directly to clients.
DO $$ DECLARE f record; BEGIN
 FOR f IN SELECT p.oid::regprocedure sig,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='customer_vault' AND p.proname LIKE 'khata_%' LOOP
 EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated',f.sig);
 IF f.proname IN ('khata_setup','khata_save','khata_post','khata_link_customer','khata_add_account','khata_statement','khata_bill_rows','khata_due','khata_remind','khata_void','khata_customer_view','khata_can_read_party') THEN EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated',f.sig); END IF;
 END LOOP;
END $$;
-- Policies invoke khata_live only internally via SECURITY DEFINER helpers, not direct client calls.
COMMIT;
