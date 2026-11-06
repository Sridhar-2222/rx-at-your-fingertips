CREATE TABLE public.shop_account_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  entry_date date NOT NULL,
  column_key text NOT NULL CHECK (column_key IN ('sales','purchases','salaries','advances','fixed','maintenance','variable','misc')),
  amount numeric(12,2) NOT NULL CHECK (amount > 0 AND amount <= 100000000),
  note text CHECK (note IS NULL OR char_length(note) <= 200),
  bill_path text,
  bill_attached boolean NOT NULL DEFAULT false,
  staff_user_id uuid,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  voided_at timestamptz, voided_by uuid, void_reason text
);
CREATE INDEX ON public.shop_account_entries (business_id, entry_date);
GRANT SELECT, INSERT ON public.shop_account_entries TO authenticated;
GRANT ALL ON public.shop_account_entries TO service_role;
ALTER TABLE public.shop_account_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY acc_read ON public.shop_account_entries FOR SELECT TO authenticated
  USING (public.is_business_admin(business_id) OR (column_key = 'advances' AND staff_user_id = auth.uid() AND public.is_business_member(business_id)));
CREATE POLICY acc_insert ON public.shop_account_entries FOR INSERT TO authenticated
  WITH CHECK (public.is_business_admin(business_id) AND created_by = auth.uid() AND voided_at IS NULL);

CREATE OR REPLACE FUNCTION public.shop_account_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.column_key = 'advances' THEN
    IF NEW.staff_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM business_members m WHERE m.business_id = NEW.business_id AND m.user_id = NEW.staff_user_id) THEN
      RAISE EXCEPTION 'advance_needs_staff'; END IF;
    IF NEW.note IS NULL OR char_length(trim(NEW.note)) < 2 THEN RAISE EXCEPTION 'advance_needs_reason'; END IF;
  ELSIF NEW.staff_user_id IS NOT NULL THEN RAISE EXCEPTION 'staff_only_for_advances'; END IF;
  IF NEW.bill_path IS NOT NULL AND split_part(NEW.bill_path, '/', 1) <> NEW.business_id::text THEN RAISE EXCEPTION 'bill_path_shop'; END IF;
  IF NEW.entry_date > ((now() AT TIME ZONE 'Asia/Kolkata')::date + 1) THEN RAISE EXCEPTION 'future_date'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER shop_account_validate BEFORE INSERT ON public.shop_account_entries FOR EACH ROW EXECUTE FUNCTION public.shop_account_validate();

CREATE TABLE public.shop_advance_recoveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  staff_user_id uuid NOT NULL,
  recovered_on date NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0 AND amount <= 100000000),
  method text NOT NULL CHECK (method IN ('salary','cash')),
  note text CHECK (note IS NULL OR char_length(note) <= 200),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  voided_at timestamptz, voided_by uuid, void_reason text
);
GRANT SELECT, INSERT ON public.shop_advance_recoveries TO authenticated;
GRANT ALL ON public.shop_advance_recoveries TO service_role;
ALTER TABLE public.shop_advance_recoveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY rec_read ON public.shop_advance_recoveries FOR SELECT TO authenticated
  USING (public.is_business_admin(business_id) OR (staff_user_id = auth.uid() AND public.is_business_member(business_id)));
CREATE POLICY rec_insert ON public.shop_advance_recoveries FOR INSERT TO authenticated
  WITH CHECK (public.is_business_admin(business_id) AND created_by = auth.uid() AND voided_at IS NULL
    AND EXISTS (SELECT 1 FROM public.business_members m WHERE m.business_id = shop_advance_recoveries.business_id AND m.user_id = staff_user_id));

CREATE TABLE public.staff_attendance_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  staff_user_id uuid NOT NULL,
  day date NOT NULL,
  mark text NOT NULL CHECK (mark IN ('present','absent','leave')),
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 2 AND 200),
  marked_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.staff_attendance_marks (business_id, day);
GRANT SELECT ON public.staff_attendance_marks TO authenticated;
GRANT ALL ON public.staff_attendance_marks TO service_role;
ALTER TABLE public.staff_attendance_marks ENABLE ROW LEVEL SECURITY;
CREATE POLICY att_read ON public.staff_attendance_marks FOR SELECT TO authenticated
  USING (public.is_business_admin(business_id) OR (staff_user_id = auth.uid() AND public.is_business_member(business_id)));

CREATE TABLE public.shop_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  phone text NOT NULL CHECK (phone ~ '^91[6-9][0-9]{9}$'),
  patient_id uuid,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  voided_at timestamptz, voided_by uuid, void_reason text
);
CREATE UNIQUE INDEX shop_customers_phone ON public.shop_customers (business_id, phone) WHERE voided_at IS NULL;
GRANT SELECT, INSERT ON public.shop_customers TO authenticated;
GRANT ALL ON public.shop_customers TO service_role;
ALTER TABLE public.shop_customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY cust_read ON public.shop_customers FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY cust_insert ON public.shop_customers FOR INSERT TO authenticated
  WITH CHECK (public.is_business_member(business_id) AND created_by = auth.uid() AND voided_at IS NULL AND patient_id IS NULL);

CREATE TABLE public.customer_reminder_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  customer_id uuid NOT NULL REFERENCES public.shop_customers(id),
  kind text NOT NULL CHECK (kind IN ('discount','video')),
  message text NOT NULL CHECK (char_length(message) <= 1000),
  sent_by uuid NOT NULL DEFAULT auth.uid(),
  sent_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.customer_reminder_sends TO authenticated;
GRANT ALL ON public.customer_reminder_sends TO service_role;
ALTER TABLE public.customer_reminder_sends ENABLE ROW LEVEL SECURITY;
CREATE POLICY send_read ON public.customer_reminder_sends FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY send_insert ON public.customer_reminder_sends FOR INSERT TO authenticated
  WITH CHECK (public.is_business_member(business_id) AND sent_by = auth.uid()
    AND EXISTS (SELECT 1 FROM public.shop_customers c WHERE c.id = customer_id AND c.business_id = customer_reminder_sends.business_id));

-- Void (never delete), audited.
CREATE OR REPLACE FUNCTION public.void_shop_record(p_table text, p_id uuid, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_biz uuid;
BEGIN
  IF p_reason IS NULL OR char_length(trim(p_reason)) < 2 OR char_length(p_reason) > 200 THEN RAISE EXCEPTION 'reason_required'; END IF;
  IF p_table = 'entry' THEN SELECT business_id INTO v_biz FROM shop_account_entries WHERE id = p_id AND voided_at IS NULL;
  ELSIF p_table = 'recovery' THEN SELECT business_id INTO v_biz FROM shop_advance_recoveries WHERE id = p_id AND voided_at IS NULL;
  ELSIF p_table = 'customer' THEN SELECT business_id INTO v_biz FROM shop_customers WHERE id = p_id AND voided_at IS NULL;
  ELSE RAISE EXCEPTION 'bad_table'; END IF;
  IF v_biz IS NULL OR NOT is_business_admin(v_biz) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_table = 'entry' THEN UPDATE shop_account_entries SET voided_at = now(), voided_by = auth.uid(), void_reason = trim(p_reason) WHERE id = p_id;
  ELSIF p_table = 'recovery' THEN UPDATE shop_advance_recoveries SET voided_at = now(), voided_by = auth.uid(), void_reason = trim(p_reason) WHERE id = p_id;
  ELSE UPDATE shop_customers SET voided_at = now(), voided_by = auth.uid(), void_reason = trim(p_reason) WHERE id = p_id; END IF;
  INSERT INTO audit_logs (actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), v_biz, 'shop_' || p_table, p_id, 'void', jsonb_build_object('reason', trim(p_reason)));
END $$;

CREATE OR REPLACE FUNCTION public.mark_staff_attendance(p_business uuid, p_staff uuid, p_day date, p_mark text, p_reason text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT is_business_admin(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM business_members WHERE business_id = p_business AND user_id = p_staff) THEN RAISE EXCEPTION 'not_staff'; END IF;
  IF p_day > (now() AT TIME ZONE 'Asia/Kolkata')::date THEN RAISE EXCEPTION 'future_date'; END IF;
  INSERT INTO staff_attendance_marks (business_id, staff_user_id, day, mark, reason, marked_by)
  VALUES (p_business, p_staff, p_day, p_mark, trim(p_reason), auth.uid()) RETURNING id INTO v_id;
  INSERT INTO audit_logs (actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'staff_attendance', v_id, 'mark', jsonb_build_object('staff', p_staff, 'day', p_day, 'mark', p_mark, 'reason', trim(p_reason)));
  RETURN v_id;
END $$;

-- Bills entered per person per IST day (sales slips + purchase invoices). Admin: everyone; staff: only self.
CREATE OR REPLACE FUNCTION public.staff_billing_activity(p_business uuid, p_from date, p_to date)
RETURNS TABLE (user_id uuid, day date, bills integer, first_at timestamptz, last_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT d.created_by, (d.created_at AT TIME ZONE 'Asia/Kolkata')::date, count(*)::int, min(d.created_at), max(d.created_at)
  FROM chemist_capture_drafts d
  WHERE d.business_id = p_business AND d.operation IN ('sale','purchase')
    AND is_business_member(p_business)
    AND (is_business_admin(p_business) OR d.created_by = auth.uid())
    AND p_to >= p_from AND p_to - p_from <= 62
    AND (d.created_at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN p_from AND p_to
  GROUP BY 1, 2 ORDER BY 2, 1;
$$;

REVOKE ALL ON FUNCTION public.void_shop_record(text, uuid, text), public.mark_staff_attendance(uuid, uuid, date, text, text), public.staff_billing_activity(uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.void_shop_record(text, uuid, text), public.mark_staff_attendance(uuid, uuid, date, text, text), public.staff_billing_activity(uuid, date, date) TO authenticated;

-- Private bill files at <business_id>/<file>, owner/admin only.
CREATE POLICY account_bills_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'account-bills' AND public.is_business_admin(((storage.foldername(name))[1])::uuid));
CREATE POLICY account_bills_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'account-bills' AND public.is_business_admin(((storage.foldername(name))[1])::uuid));