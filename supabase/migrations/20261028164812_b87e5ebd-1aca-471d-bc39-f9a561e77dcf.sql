CREATE TABLE public.edu_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en text NOT NULL, title_te text NOT NULL,
  desc_en text, desc_te text,
  category text NOT NULL,
  file_path text NOT NULL,
  mime_type text NOT NULL,
  published boolean NOT NULL DEFAULT false,
  uploaded_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.edu_videos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.edu_videos TO authenticated;
GRANT ALL ON public.edu_videos TO service_role;
ALTER TABLE public.edu_videos ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.can_publish_videos() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists(select 1 from public.business_members where user_id = auth.uid() and role in ('owner','admin'));
$$;
REVOKE EXECUTE ON FUNCTION public.can_publish_videos() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.can_publish_videos() TO authenticated;
CREATE POLICY edu_read_published ON public.edu_videos FOR SELECT TO anon, authenticated USING (published OR uploaded_by = auth.uid());
CREATE POLICY edu_insert ON public.edu_videos FOR INSERT TO authenticated WITH CHECK (uploaded_by = auth.uid() AND public.can_publish_videos() AND split_part(file_path,'/',1) = auth.uid()::text);
CREATE POLICY edu_update_own ON public.edu_videos FOR UPDATE TO authenticated USING (uploaded_by = auth.uid()) WITH CHECK (uploaded_by = auth.uid());
CREATE POLICY edu_delete_own ON public.edu_videos FOR DELETE TO authenticated USING (uploaded_by = auth.uid());
CREATE OR REPLACE FUNCTION public.edu_video_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.title_en := btrim(coalesce(NEW.title_en,'')); NEW.title_te := btrim(coalesce(NEW.title_te,''));
  IF NEW.title_en = '' OR NEW.title_te = '' OR length(NEW.title_en) > 120 OR length(NEW.title_te) > 160 THEN RAISE EXCEPTION 'bad_title'; END IF;
  IF length(coalesce(NEW.desc_en,'')) > 1000 OR length(coalesce(NEW.desc_te,'')) > 1500 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF NEW.category NOT IN ('chemist','distributor','doctor','patient') THEN RAISE EXCEPTION 'bad_category'; END IF;
  IF NEW.mime_type NOT IN ('video/mp4','video/webm') THEN RAISE EXCEPTION 'bad_type'; END IF;
  IF TG_OP = 'UPDATE' THEN NEW.uploaded_by := OLD.uploaded_by; NEW.file_path := OLD.file_path; NEW.created_at := OLD.created_at; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER edu_video_validate_trg BEFORE INSERT OR UPDATE ON public.edu_videos FOR EACH ROW EXECUTE FUNCTION public.edu_video_validate();

CREATE POLICY edu_vid_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'edu-videos' AND (storage.foldername(name))[1] = auth.uid()::text AND public.can_publish_videos());
CREATE POLICY edu_vid_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'edu-videos' AND (
  (storage.foldername(name))[1] = auth.uid()::text OR exists(select 1 from public.edu_videos v where v.file_path = storage.objects.name and v.published)));
CREATE POLICY edu_vid_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'edu-videos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE TABLE public.wa_contacts (
  wa_number text PRIMARY KEY,
  opted_in boolean NOT NULL DEFAULT true,
  lang text NOT NULL DEFAULT 'te',
  opted_out_at timestamptz,
  last_inbound_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.wa_events (
  id bigserial PRIMARY KEY,
  wa_message_id text NOT NULL UNIQUE,
  from_number text NOT NULL,
  kind text NOT NULL,
  intent text,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  processing_error text
);
CREATE TABLE public.wa_outbound (
  id bigserial PRIMARY KEY,
  to_number text NOT NULL,
  kind text NOT NULL,
  template_name text,
  reply_to text,
  wa_message_id text UNIQUE,
  status text NOT NULL DEFAULT 'dry_run',
  status_at timestamptz,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reply_to)
);
GRANT ALL ON public.wa_contacts, public.wa_events, public.wa_outbound TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.wa_events_id_seq, public.wa_outbound_id_seq TO service_role;
ALTER TABLE public.wa_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_outbound ENABLE ROW LEVEL SECURITY;