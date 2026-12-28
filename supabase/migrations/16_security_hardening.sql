-- ============================================================================
-- EVENTHUB: SECURITY HARDENING MIGRATION (16)
-- Tightens cross-tenant RLS, banner storage MIME/owner checks, verified-email
-- team invite joins, and adds safe public winners RPC.
-- Run once in Supabase SQL Editor.
-- ============================================================================

-- 1. Tighten registrations & team_members RLS so organizers ONLY read own events
DROP POLICY IF EXISTS admin_registrations_read ON public.registrations;
CREATE POLICY admin_registrations_read
  ON public.registrations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.eventhub_staff s
      WHERE s.user_id = (SELECT auth.uid()) AND s.role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = registrations.event_id
        AND e.created_by = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS admin_members_read ON public.team_members;
CREATE POLICY admin_members_read
  ON public.team_members FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.eventhub_staff s
      WHERE s.user_id = (SELECT auth.uid()) AND s.role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = team_members.event_id
        AND e.created_by = (SELECT auth.uid())
    )
  );

-- 2. Lock down event_banners bucket (5 MB, NO SVG/HTML) + owner-scoped updates/deletes
UPDATE storage.buckets
SET
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp']
WHERE id = 'event_banners';

DROP POLICY IF EXISTS "Staff update own event banners" ON storage.objects;
CREATE POLICY "Staff update own event banners"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'event_banners'
    AND (
      owner = (SELECT auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.eventhub_staff s
        WHERE s.user_id = (SELECT auth.uid()) AND s.role = 'admin'
      )
    )
  );

DROP POLICY IF EXISTS "Staff delete own event banners" ON storage.objects;
CREATE POLICY "Staff delete own event banners"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'event_banners'
    AND (
      owner = (SELECT auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.eventhub_staff s
        WHERE s.user_id = (SELECT auth.uid()) AND s.role = 'admin'
      )
    )
  );

-- 3. Harden join_team_by_invite: ALWAYS derive email from auth.users (ignore caller p_email)
CREATE OR REPLACE FUNCTION public.join_team_by_invite(
  p_code text,
  p_name text,
  p_email text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_verified_email text;
  v_reg public.registrations%rowtype;
  v_event public.events%rowtype;
  v_count integer;
  v_booked integer;
  v_clean_code text := upper(trim(COALESCE(p_code, '')));
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF v_clean_code = '' THEN RAISE EXCEPTION 'INVALID_CODE'; END IF;

  SELECT lower(trim(email)) INTO v_verified_email
  FROM auth.users WHERE id = v_user;

  IF v_verified_email IS NULL OR v_verified_email = '' THEN
    RAISE EXCEPTION 'INVALID_MEMBER';
  END IF;

  IF trim(COALESCE(p_name, '')) = '' OR char_length(trim(p_name)) > 100 THEN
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
      AND lower(email) = v_verified_email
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
    v_reg.event_id, v_reg.id, trim(p_name), v_verified_email, false, v_reg.status
  );

  UPDATE public.registrations SET is_team = true WHERE id = v_reg.id;

  RETURN v_reg.id;
END;
$function$;

-- 4. Public safe Winners Podium RPC (returns Top 3 ONLY when winners_published=true)
CREATE OR REPLACE FUNCTION public.get_event_winners(p_event uuid)
RETURNS TABLE (
  id uuid,
  title text,
  team_name text,
  avg_score numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT
    ps.id,
    ps.title,
    ps.team_name,
    COALESCE(ROUND(AVG(ss.total_score)::numeric, 1), 0) AS avg_score
  FROM public.project_submissions ps
  JOIN public.events e ON e.id = ps.event_id
  LEFT JOIN public.submission_scores ss ON ss.submission_id = ps.id
  WHERE ps.event_id = p_event
    AND e.published = true
    AND COALESCE(e.winners_published, false) = true
  GROUP BY ps.id, ps.title, ps.team_name
  ORDER BY avg_score DESC, ps.submitted_at ASC
  LIMIT 3;
$function$;

GRANT EXECUTE ON FUNCTION public.get_event_winners(uuid) TO anon, authenticated;
