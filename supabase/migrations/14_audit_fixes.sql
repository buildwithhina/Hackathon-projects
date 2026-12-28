-- ============================================================================
-- EVENTHUB: AUDIT FIXES (APPROVAL SYNC + SCOPED CHECK-IN)
-- Run once in Supabase SQL Editor on existing databases.
-- ============================================================================

-- Ensure require_approval column & pending/rejected statuses exist
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS require_approval boolean NOT NULL DEFAULT false;

DO $$
DECLARE
  v_con text;
BEGIN
  SELECT conname INTO v_con
  FROM pg_constraint
  WHERE conrelid = 'public.registrations'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%status%';

  IF v_con IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.registrations DROP CONSTRAINT %I', v_con);
  END IF;
END;
$$;

ALTER TABLE public.registrations
  ADD CONSTRAINT registrations_status_check
  CHECK (status IN ('pending', 'active', 'cancelled', 'rejected'));

DROP INDEX IF EXISTS public.registrations_active_user_event_unique;
CREATE UNIQUE INDEX registrations_active_user_event_unique
  ON public.registrations (event_id, user_id)
  WHERE status IN ('pending', 'active') AND user_id IS NOT NULL;

-- Ensure team_members supports 'pending' status (so pending registrations do not consume seats)
DO $$
DECLARE
  v_con text;
BEGIN
  SELECT conname INTO v_con
  FROM pg_constraint
  WHERE conrelid = 'public.team_members'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%status%';

  IF v_con IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.team_members DROP CONSTRAINT %I', v_con);
  END IF;
END;
$$;

ALTER TABLE public.team_members
  ADD CONSTRAINT team_members_status_check
  CHECK (status IN ('pending', 'active', 'cancelled'));

-- Clean up any existing desynced team_members for pending/rejected registrations
UPDATE public.team_members tm
SET status = CASE WHEN r.status = 'pending' THEN 'pending' ELSE 'cancelled' END
FROM public.registrations r
WHERE r.id = tm.registration_id
  AND r.status IN ('pending', 'rejected')
  AND tm.status = 'active';

-- 1. register_event: atomically set status='pending' when require_approval=true
CREATE OR REPLACE FUNCTION public.register_event(
  p_event uuid,
  p_team text,
  p_members jsonb,
  p_is_team boolean DEFAULT true,
  p_leader_phone text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_event public.events%rowtype;
  v_user uuid := auth.uid();
  v_booked integer;
  v_count integer;
  v_reg_id uuid;
  v_member jsonb;
  v_idx integer := 0;
  v_initial_status text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF p_members IS NULL OR jsonb_typeof(p_members) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_MEMBERS';
  END IF;

  v_count := jsonb_array_length(p_members);
  IF v_count < 1 OR v_count > 20 OR trim(COALESCE(p_team, '')) = '' THEN
    RAISE EXCEPTION 'INVALID_MEMBERS';
  END IF;

  SELECT * INTO v_event FROM public.events WHERE id = p_event FOR UPDATE;
  IF NOT FOUND OR NOT v_event.published OR now() > v_event.registration_deadline THEN
    RAISE EXCEPTION 'REGISTRATION_CLOSED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.event_waitlist
    WHERE event_id = p_event AND status = 'waiting'
  ) THEN
    RAISE EXCEPTION 'WAITLIST_ACTIVE';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.registrations
    WHERE event_id = p_event AND user_id = v_user AND status IN ('pending', 'active')
  ) THEN
    RAISE EXCEPTION 'ALREADY_REGISTERED';
  END IF;

  SELECT count(*)::integer INTO v_booked
  FROM public.team_members WHERE event_id = p_event AND status = 'active';

  IF v_booked + v_count > v_event.capacity THEN
    RAISE EXCEPTION 'EVENT_FULL';
  END IF;

  v_initial_status := CASE WHEN COALESCE(v_event.require_approval, false) THEN 'pending' ELSE 'active' END;

  INSERT INTO public.registrations (
    event_id, user_id, team_name, is_team,
    leader_name, leader_email, leader_phone, status
  )
  VALUES (
    p_event, v_user, trim(p_team), COALESCE(p_is_team, v_count > 1),
    trim(COALESCE(p_members -> 0 ->> 'name', '')),
    lower(trim(COALESCE(p_members -> 0 ->> 'email', ''))),
    nullif(trim(COALESCE(p_leader_phone, '')), ''),
    v_initial_status
  )
  RETURNING id INTO v_reg_id;

  FOR v_member IN SELECT value FROM jsonb_array_elements(p_members)
  LOOP
    v_idx := v_idx + 1;
    INSERT INTO public.team_members (
      event_id, registration_id, name, email, is_leader, status
    )
    VALUES (
      p_event, v_reg_id,
      trim(COALESCE(v_member ->> 'name', '')),
      lower(trim(COALESCE(v_member ->> 'email', ''))),
      v_idx = 1, v_initial_status
    );
  END LOOP;

  RETURN v_reg_id;
END;
$function$;

-- 2. join_event_waitlist: treat pending registrations as already registered
CREATE OR REPLACE FUNCTION public.join_event_waitlist(
  p_event uuid,
  p_team text,
  p_members jsonb,
  p_is_team boolean DEFAULT true,
  p_leader_phone text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_event public.events%rowtype;
  v_user uuid := auth.uid();
  v_booked integer;
  v_count integer;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  v_count := jsonb_array_length(p_members);
  IF v_count < 1 OR v_count > 20 OR trim(COALESCE(p_team, '')) = '' THEN
    RAISE EXCEPTION 'INVALID_MEMBERS';
  END IF;

  SELECT * INTO v_event FROM public.events WHERE id = p_event FOR UPDATE;
  IF NOT FOUND OR NOT v_event.published OR now() > v_event.registration_deadline THEN
    RAISE EXCEPTION 'REGISTRATION_CLOSED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.registrations
    WHERE event_id = p_event AND user_id = v_user AND status IN ('pending', 'active')
  ) THEN
    RAISE EXCEPTION 'ALREADY_REGISTERED';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.event_waitlist
    WHERE event_id = p_event AND user_id = v_user AND status = 'waiting'
  ) THEN
    RAISE EXCEPTION 'ALREADY_WAITLISTED';
  END IF;

  SELECT count(*)::integer INTO v_booked
  FROM public.team_members WHERE event_id = p_event AND status = 'active';

  IF v_booked + v_count <= v_event.capacity
     AND NOT EXISTS (
       SELECT 1 FROM public.event_waitlist
       WHERE event_id = p_event AND status = 'waiting'
     ) THEN
    RAISE EXCEPTION 'SEATS_AVAILABLE';
  END IF;

  INSERT INTO public.event_waitlist (
    event_id, user_id, team_name, is_team, leader_phone, members
  )
  VALUES (
    p_event, v_user, trim(p_team), COALESCE(p_is_team, true),
    nullif(trim(COALESCE(p_leader_phone, '')), ''), p_members
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;

-- 3. cancel_event_registration: allow cancelling pending or active registrations
CREATE OR REPLACE FUNCTION public.cancel_event_registration(p_registration uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_reg public.registrations%rowtype;
  v_event public.events%rowtype;
  v_was_active boolean;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;

  SELECT * INTO v_reg
  FROM public.registrations
  WHERE id = p_registration AND user_id = v_user FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'REGISTRATION_NOT_FOUND'; END IF;
  IF v_reg.status NOT IN ('active', 'pending') THEN
    RAISE EXCEPTION 'REGISTRATION_NOT_ACTIVE';
  END IF;

  v_was_active := v_reg.status = 'active';

  SELECT * INTO v_event FROM public.events WHERE id = v_reg.event_id FOR UPDATE;
  IF now() >= v_event.starts_at THEN RAISE EXCEPTION 'CANCELLATION_CLOSED'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.team_members tm
    WHERE tm.registration_id = p_registration AND tm.checked_in_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'ALREADY_CHECKED_IN';
  END IF;

  UPDATE public.registrations SET status = 'cancelled', cancelled_at = now()
  WHERE id = p_registration;

  UPDATE public.team_members SET status = 'cancelled'
  WHERE registration_id = p_registration;

  IF v_was_active THEN
    RETURN public.promote_event_waitlist(v_reg.event_id);
  END IF;

  RETURN 0;
END;
$function$;

-- 4. check_in_pass: enforce role-based event scoping inside database RPC
CREATE OR REPLACE FUNCTION public.check_in_pass(p_event uuid, p_token uuid)
RETURNS TABLE (status text, attendee text, team text, scanned_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_role text;
  v_allowed boolean := false;
  v_member record;
  v_now timestamptz := now();
BEGIN
  SELECT role INTO v_role FROM public.eventhub_staff WHERE user_id = auth.uid();

  IF v_role = 'admin' THEN
    v_allowed := true;
  ELSIF v_role = 'organizer' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.events
      WHERE id = p_event AND created_by = auth.uid()
    ) INTO v_allowed;
  ELSIF v_role = 'volunteer' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.event_volunteers
      WHERE event_id = p_event AND user_id = auth.uid()
    ) INTO v_allowed;
  END IF;

  IF NOT COALESCE(v_allowed, false) THEN
    RETURN QUERY SELECT 'invalid'::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT tm.*, r.team_name, e.ends_at
  INTO v_member
  FROM public.team_members tm
  JOIN public.registrations r ON r.id = tm.registration_id
  JOIN public.events e ON e.id = tm.event_id
  WHERE tm.pass_token = p_token AND tm.status = 'active' AND r.status = 'active';

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'invalid'::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_member.event_id <> p_event THEN
    RETURN QUERY SELECT 'wrong_event'::text, NULL::text, NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_member.checked_in_at IS NOT NULL THEN
    RETURN QUERY SELECT 'repeat'::text, v_member.name, v_member.team_name, v_member.checked_in_at;
    RETURN;
  END IF;

  UPDATE public.team_members SET checked_in_at = v_now WHERE id = v_member.id;
  INSERT INTO public.checkins (event_id, pass_id, scanned_by, scanned_at)
  VALUES (p_event, v_member.id, auth.uid(), v_now)
  ON CONFLICT (pass_id) DO NOTHING;

  RETURN QUERY SELECT
    CASE WHEN v_now > v_member.ends_at THEN 'late' ELSE 'checked_in' END::text,
    v_member.name,
    v_member.team_name,
    v_now;
END;
$function$;
