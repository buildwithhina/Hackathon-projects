-- ============================================================================
-- EVENTHUB: RICH EVENT CREATION FIELDS & BANNER STORAGE
-- Run once in Supabase SQL Editor to enable custom banners, team sizes,
-- event mode (online/offline/hybrid), prizes, eligibility, rules & contact.
-- ============================================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS banner_url text,
  ADD COLUMN IF NOT EXISTS organizer_name text,
  ADD COLUMN IF NOT EXISTS participation_type text NOT NULL DEFAULT 'both'
    CHECK (participation_type IN ('solo', 'team', 'both')),
  ADD COLUMN IF NOT EXISTS min_team_size integer NOT NULL DEFAULT 1
    CHECK (min_team_size >= 1 AND min_team_size <= 20),
  ADD COLUMN IF NOT EXISTS max_team_size integer NOT NULL DEFAULT 4
    CHECK (max_team_size >= 1 AND max_team_size <= 20),
  ADD COLUMN IF NOT EXISTS event_mode text NOT NULL DEFAULT 'offline'
    CHECK (event_mode IN ('offline', 'online', 'hybrid')),
  ADD COLUMN IF NOT EXISTS meeting_url text,
  ADD COLUMN IF NOT EXISTS eligibility text,
  ADD COLUMN IF NOT EXISTS registration_fee numeric(10, 2) NOT NULL DEFAULT 0
    CHECK (registration_fee >= 0),
  ADD COLUMN IF NOT EXISTS prize_pool text,
  ADD COLUMN IF NOT EXISTS rules text,
  ADD COLUMN IF NOT EXISTS contact_info text;

-- Ensure min_team_size <= max_team_size
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'events_team_size_range'
  ) THEN
    ALTER TABLE public.events
      ADD CONSTRAINT events_team_size_range
      CHECK (min_team_size <= max_team_size);
  END IF;
END;
$$;

-- Create public Storage bucket for uploaded event banners (optional)
INSERT INTO storage.buckets (id, name, public)
VALUES ('event_banners', 'event_banners', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read event banners" ON storage.objects;
CREATE POLICY "Public read event banners"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'event_banners');

DROP POLICY IF EXISTS "Staff upload event banners" ON storage.objects;
CREATE POLICY "Staff upload event banners"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'event_banners'
    AND public.is_admin_or_organizer()
  );

DROP POLICY IF EXISTS "Staff update own event banners" ON storage.objects;
CREATE POLICY "Staff update own event banners"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'event_banners'
    AND public.is_admin_or_organizer()
  );

DROP POLICY IF EXISTS "Staff delete own event banners" ON storage.objects;
CREATE POLICY "Staff delete own event banners"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'event_banners'
    AND public.is_admin_or_organizer()
  );
