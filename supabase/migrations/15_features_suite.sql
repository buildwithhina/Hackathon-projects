-- ============================================================================
-- EVENTHUB: FULL FEATURE SUITE MIGRATION
-- Run once in Supabase SQL Editor to activate all new features.
-- (All app code degrades gracefully if any column/table is missing.)
-- ============================================================================

-- 1. Events: winners podium toggle + custom registration questions
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS winners_published boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS custom_questions jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 2. Registrations: team invite codes, custom answers, shortlist progression
ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS invite_code text,
  ADD COLUMN IF NOT EXISTS custom_answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS shortlist_status text NOT NULL DEFAULT 'registered';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'registrations_shortlist_status_check'
  ) THEN
    ALTER TABLE public.registrations
      ADD CONSTRAINT registrations_shortlist_status_check
      CHECK (shortlist_status IN ('registered', 'shortlisted', 'finalist', 'eliminated'));
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS registrations_invite_code_unique
  ON public.registrations (upper(invite_code))
  WHERE invite_code IS NOT NULL;

-- 3. Cross-device saved events (bookmarks synced to Supabase)
CREATE TABLE IF NOT EXISTS public.saved_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT saved_events_unique UNIQUE (user_id, event_id)
);

CREATE INDEX IF NOT EXISTS saved_events_user_idx
  ON public.saved_events (user_id, created_at DESC);

ALTER TABLE public.saved_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own saved events" ON public.saved_events;
CREATE POLICY "Users manage own saved events"
  ON public.saved_events FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

GRANT SELECT, INSERT, DELETE ON public.saved_events TO authenticated;
GRANT ALL ON public.saved_events TO service_role;

-- 4. Storage bucket for hackathon submission screenshots (5 MB image limit)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'submission_screenshots',
  'submission_screenshots',
  true,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read submission screenshots" ON storage.objects;
CREATE POLICY "Public read submission screenshots"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'submission_screenshots');

DROP POLICY IF EXISTS "Authenticated upload submission screenshots" ON storage.objects;
CREATE POLICY "Authenticated upload submission screenshots"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'submission_screenshots');

DROP POLICY IF EXISTS "Users delete own submission screenshots" ON storage.objects;
CREATE POLICY "Users delete own submission screenshots"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'submission_screenshots' AND owner = (SELECT auth.uid()));

-- 5. RPC: Self-serve join an existing team via invite code
CREATE OR REPLACE FUNCTION public.join_team_by_invite(
  p_code text,
  p_name text,
  p_email text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_reg public.registrations%rowtype;
  v_event public.events%rowtype;
  v_count integer;
  v_booked integer;
  v_clean_code text := upper(trim(COALESCE(p_code, '')));
  v_clean_email text := lower(trim(COALESCE(p_email, '')));
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF v_clean_code = '' THEN RAISE EXCEPTION 'INVALID_CODE'; END IF;
  IF trim(COALESCE(p_name, '')) = '' OR v_clean_email = '' THEN
    RAISE EXCEPTION 'INVALID_MEMBER';
  END IF;

  SELECT * INTO v_reg
  FROM public.registrations
  WHERE upper(invite_code) = v_clean_code
    AND status IN ('active', 'pending')
  FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'CODE_NOT_FOUND'; END IF;

  SELECT * INTO v_event FROM public.events WHERE id = v_reg.event_id FOR UPDATE;
  IF NOT FOUND OR NOT v_event.published OR now() > v_event.registration_deadline THEN
    RAISE EXCEPTION 'REGISTRATION_CLOSED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.team_members
    WHERE event_id = v_reg.event_id
      AND lower(email) = v_clean_email
      AND status IN ('active', 'pending')
  ) THEN
    RAISE EXCEPTION 'ALREADY_MEMBER';
  END IF;

  SELECT count(*)::integer INTO v_count
  FROM public.team_members
  WHERE registration_id = v_reg.id AND status IN ('active', 'pending');

  IF v_count >= LEAST(20, GREATEST(1, COALESCE(v_event.max_team_size, 4))) THEN
    RAISE EXCEPTION 'TEAM_FULL';
  END IF;

  SELECT count(*)::integer INTO v_booked
  FROM public.team_members
  WHERE event_id = v_reg.event_id AND status = 'active';

  IF v_reg.status = 'active' AND v_booked + 1 > v_event.capacity THEN
    RAISE EXCEPTION 'EVENT_FULL';
  END IF;

  INSERT INTO public.team_members (
    event_id, registration_id, name, email, is_leader, status
  )
  VALUES (
    v_reg.event_id, v_reg.id, trim(p_name), v_clean_email, false, v_reg.status
  );

  UPDATE public.registrations SET is_team = true WHERE id = v_reg.id;

  RETURN v_reg.id;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.join_team_by_invite(text, text, text) TO authenticated;
