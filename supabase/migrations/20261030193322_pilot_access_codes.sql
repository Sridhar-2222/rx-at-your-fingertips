-- Pilot entry by short code (owner request, 30 Oct 2026): each code belongs to one pilot account.
-- Only the pilot-access Edge Function (service role) reads or writes these tables; API clients get nothing.
-- Applied to the live project as ledger version 20261030193322.
CREATE TABLE public.pilot_access_codes (
  code text PRIMARY KEY CHECK (code ~ '^[0-9]{3,8}$'),
  label text NOT NULL CHECK (length(btrim(label)) BETWEEN 2 AND 80),
  account_type text NOT NULL CHECK (account_type IN ('chemist','distributor','patient','hospital','doctor')),
  workspace_kind text CHECK (workspace_kind IN ('chemist','distributor','hospital','clinic')),
  workspace_name text CHECK (workspace_name IS NULL OR length(btrim(workspace_name)) BETWEEN 2 AND 120),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
ALTER TABLE public.pilot_access_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pilot_access_codes FROM PUBLIC, anon, authenticated;

-- Wrong-code attempts, to slow down guessing (checked per IP by the function).
CREATE TABLE public.pilot_code_attempts (
  id bigserial PRIMARY KEY,
  ip text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pilot_code_attempts_ip_at_idx ON public.pilot_code_attempts (ip, at DESC);
ALTER TABLE public.pilot_code_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pilot_code_attempts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.pilot_code_attempts_id_seq FROM PUBLIC, anon, authenticated;

-- Pilot codes. Every workspace is clearly marked TEST; no real patient data should be entered with these.
INSERT INTO public.pilot_access_codes (code, label, account_type, workspace_kind, workspace_name) VALUES
  ('101', 'Pilot Chemist 101', 'chemist', 'chemist', 'Pilot Chemist 101 (TEST)'),
  ('102', 'Pilot Chemist 102', 'chemist', 'chemist', 'Pilot Chemist 102 (TEST)'),
  ('103', 'Pilot Distributor 103', 'distributor', 'distributor', 'Pilot Distributor 103 (TEST)'),
  ('104', 'Pilot Patient 104', 'patient', NULL, NULL),
  ('105', 'Pilot Hospital 105', 'hospital', 'hospital', 'Pilot Hospital 105 (TEST)'),
  ('106', 'Pilot Doctor 106', 'doctor', 'clinic', 'Pilot Clinic 106 (TEST)');
