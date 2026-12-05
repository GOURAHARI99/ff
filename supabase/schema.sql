-- ============================================================================
-- WIPEOUT SEASON 2 — FREE FIRE TOURNAMENT SUPABASE SCHEMA
-- Run this ENTIRE script in Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TOURNAMENT SETTINGS & CMS CONFIGURATION
CREATE TABLE IF NOT EXISTS public.wipeout_settings (
  id TEXT PRIMARY KEY DEFAULT 'season-2',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. SQUAD REGISTRATIONS & LIVE POINTS TABLE
CREATE TABLE IF NOT EXISTS public.wipeout_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_name TEXT NOT NULL,
  igl_name TEXT DEFAULT '',
  igl_uid TEXT DEFAULT '',
  igl_ign TEXT DEFAULT '',
  contact TEXT DEFAULT '',
  players JSONB NOT NULL DEFAULT '[]'::jsonb,
  extras JSONB NOT NULL DEFAULT '{}'::jsonb,
  payment_screenshot_name TEXT DEFAULT '',
  payment_screenshot_url TEXT DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verified', 'rejected')),
  slot_label TEXT DEFAULT '',
  kills INTEGER NOT NULL DEFAULT 0,
  booyahs INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.wipeout_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wipeout_registrations ENABLE ROW LEVEL SECURITY;

-- Table-level privileges required by PostgREST before RLS policies are evaluated
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.wipeout_settings TO anon;
GRANT ALL ON TABLE public.wipeout_settings TO authenticated, service_role;
GRANT SELECT, INSERT ON TABLE public.wipeout_registrations TO anon;
GRANT ALL ON TABLE public.wipeout_registrations TO authenticated, service_role;

-- Policies for wipeout_settings
DROP POLICY IF EXISTS "Public can read tournament settings" ON public.wipeout_settings;
CREATE POLICY "Public can read tournament settings"
  ON public.wipeout_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated admins can manage settings" ON public.wipeout_settings;
CREATE POLICY "Authenticated admins can manage settings"
  ON public.wipeout_settings
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies for wipeout_registrations
DROP POLICY IF EXISTS "Public can read standings and squads" ON public.wipeout_registrations;
CREATE POLICY "Public can read standings and squads"
  ON public.wipeout_registrations
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can submit squad registration" ON public.wipeout_registrations;
CREATE POLICY "Public can submit squad registration"
  ON public.wipeout_registrations
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated admins can update registrations" ON public.wipeout_registrations;
CREATE POLICY "Authenticated admins can update registrations"
  ON public.wipeout_registrations
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated admins can delete registrations" ON public.wipeout_registrations;
CREATE POLICY "Authenticated admins can delete registrations"
  ON public.wipeout_registrations
  FOR DELETE
  TO authenticated
  USING (true);

-- 3. STORAGE BUCKET FOR RULEBOOK PDF, PAYMENT QR, POSTER & SCREENSHOTS
INSERT INTO storage.buckets (id, name, public)
VALUES ('wipeout-assets', 'wipeout-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read wipeout assets" ON storage.objects;
CREATE POLICY "Public read wipeout assets"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'wipeout-assets');

DROP POLICY IF EXISTS "Public upload payment screenshots" ON storage.objects;
CREATE POLICY "Public upload payment screenshots"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'wipeout-assets' AND (storage.foldername(name))[1] = 'payments');

DROP POLICY IF EXISTS "Authenticated admins manage all wipeout assets" ON storage.objects;
CREATE POLICY "Authenticated admins manage all wipeout assets"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'wipeout-assets')
  WITH CHECK (bucket_id = 'wipeout-assets');

-- 4. ENABLE REALTIME UPDATES FOR LIVE SYNC BETWEEN ADMIN & PUBLIC UI
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.wipeout_settings;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.wipeout_registrations;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
