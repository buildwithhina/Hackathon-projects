
-- =========================================================
-- EventHub: Security Hardening
-- Date: 2026-12-24
-- Safe migration: does not delete application data.
-- =========================================================


-- 1. QR CHECK-IN: allow staff roles only.
-- Also fixes the invalid-event response column count.

CREATE OR REPLACE FUNCTION public.check_in_pass(
  p_event uuid,
  p_token uuid,
  p_scanned_at timestamptz DEFAULT now(),
  p_source text DEFAULT 'gate',
  p_volunteer_label text DEFAULT NULL
)
RETURNS TABLE(
  status text,
  attendee text,
  team text,
  department text,
  year text,
  scanned_at timestamptz,
  pass_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_pass public.team_members%rowtype;
  v_reg public.registrations%rowtype;
  v_event public.events%rowtype;
  v_role text;
  v_target_status text;
  v_inserted public.checkins%rowtype;
  v_existing public.checkins%rowtype;
BEGIN
  -- Verify the caller is an authenticated staff member.
  SELECT role
  INTO v_role
  FROM public.eventhub_staff
  WHERE user_id = auth.uid();

  IF COALESCE(v_role, '') NOT IN ('admin', 'organizer', 'volunteer') THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED';
  END IF;

  SELECT *
  INTO v_pass
  FROM public.team_members
  WHERE team_members.pass_token = p_token;

  IF NOT FOUND OR v_pass.status <> 'active' THEN
    RETURN QUERY SELECT
      'invalid'::text, NULL::text, NULL::text,
      NULL::text, NULL::text, NULL::timestamptz, NULL::uuid;
    RETURN;
  END IF;

  IF v_pass.event_id <> p_event THEN
    RETURN QUERY SELECT
      'wrong_event'::text, v_pass.name, NULL::text,
      v_pass.department, v_pass.year, NULL::timestamptz, v_pass.id;
    RETURN;
  END IF;

  SELECT *
  INTO v_reg
  FROM public.registrations
  WHERE registrations.id = v_pass.registration_id;

  IF NOT FOUND OR v_reg.status <> 'active' THEN
    RETURN QUERY SELECT
      'invalid'::text, NULL::text, NULL::text,
      NULL::text, NULL::text, NULL::timestamptz, NULL::uuid;
    RETURN;
  END IF;

  SELECT *
  INTO v_event
  FROM public.events
  WHERE events.id = p_event;

  IF NOT FOUND THEN
    RETURN QUERY SELECT
      'invalid'::text, NULL::text, NULL::text,
      NULL::text, NULL::text, NULL::timestamptz, NULL::uuid;
    RETURN;
  END IF;

  v_target_status := CASE
    WHEN COALESCE(p_scanned_at, now()) > v_event.starts_at
      THEN 'late'
    ELSE 'present'
  END;

  INSERT INTO public.checkins (
    event_id,
    pass_id,
    status,
    checked_in_at,
    source,
    marked_by,
    volunteer_label
  )
  VALUES (
    p_event,
    v_pass.id,
    v_target_status,
    COALESCE(p_scanned_at, now()),
    p_source,
    auth.uid(),
    p_volunteer_label
  )
  ON CONFLICT ON CONSTRAINT checkins_event_pass_unique
  DO NOTHING
  RETURNING * INTO v_inserted;

  IF FOUND THEN
    UPDATE public.team_members
    SET
      checked_in_at = v_inserted.checked_in_at,
      manual_absence = false
    WHERE id = v_pass.id;

    RETURN QUERY SELECT
      CASE
        WHEN v_inserted.status = 'late'
          THEN 'late'::text
        ELSE 'checked_in'::text
      END,
      v_pass.name,
      v_reg.team_name,
      v_pass.department,
      v_pass.year,
      v_inserted.checked_in_at,
      v_pass.id;
    RETURN;
  END IF;

  SELECT *
  INTO v_existing
  FROM public.checkins AS c
  WHERE c.event_id = p_event
    AND c.pass_id = v_pass.id;

  RETURN QUERY SELECT
    'repeat'::text,
    v_pass.name,
    v_reg.team_name,
    v_pass.department,
    v_pass.year,
    v_existing.checked_in_at,
    v_pass.id;
END;
$function$;


-- 2. REGISTRATION: explicitly require authentication.
-- Existing registration flow and validations are preserved.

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
SET search_path TO 'public'
AS $function$
DECLARE
  v_event public.events%rowtype;
  v_user_id uuid := auth.uid();
  v_booked integer;
  v_member_count integer;
  v_reg_id uuid;
  v_leader jsonb;
  v_member jsonb;
  v_idx integer := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED' USING ERRCODE = 'P0001';
  END IF;

  IF p_members IS NULL OR jsonb_typeof(p_members) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_MEMBERS' USING ERRCODE = 'P0001';
  END IF;

  v_member_count := jsonb_array_length(p_members);

  IF v_member_count < 1 OR v_member_count > 20 THEN
    RAISE EXCEPTION 'INVALID_MEMBERS' USING ERRCODE = 'P0001';
  END IF;

  -- Lock event row to prevent overbooking races.
  SELECT *
  INTO v_event
  FROM public.events
  WHERE id = p_event
  FOR UPDATE;

  IF NOT FOUND
    OR v_event.published = false
    OR v_event.status <> 'published'
    OR now() > v_event.registration_deadline
  THEN
    RAISE EXCEPTION 'REGISTRATION_CLOSED' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.registrations
    WHERE event_id = p_event
      AND user_id = v_user_id
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'ALREADY_REGISTERED' USING ERRCODE = 'P0001';
  END IF;

  SELECT count(*)::integer
  INTO v_booked
  FROM public.team_members
  WHERE event_id = p_event
    AND status = 'active';

  IF v_booked + v_member_count > v_event.capacity THEN
    RAISE EXCEPTION 'EVENT_FULL' USING ERRCODE = 'P0001';
  END IF;

  v_leader := p_members -> 0;

  INSERT INTO public.registrations (
    event_id,
    user_id,
    team_name,
    is_team,
    leader_name,
    leader_email,
    leader_phone,
    status
  )
  VALUES (
    p_event,
    v_user_id,
    trim(p_team),
    coalesce(p_is_team, true),
    trim(coalesce(v_leader ->> 'name', '')),
    lower(trim(coalesce(v_leader ->> 'email', ''))),
    nullif(trim(coalesce(p_leader_phone, '')), ''),
    'active'
  )
  RETURNING id INTO v_reg_id;

  FOR v_member IN
    SELECT * FROM jsonb_array_elements(p_members)
  LOOP
    v_idx := v_idx + 1;

    INSERT INTO public.team_members (
      event_id,
      registration_id,
      name,
      email,
      department,
      year,
      is_leader,
      status
    )
    VALUES (
      p_event,
      v_reg_id,
      trim(coalesce(v_member ->> 'name', '')),
      lower(trim(coalesce(v_member ->> 'email', ''))),
      trim(coalesce(v_member ->> 'department', '')),
      trim(coalesce(v_member ->> 'year', '')),
      v_idx = 1,
      'active'
    );
  END LOOP;

  RETURN v_reg_id;

EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'DUPLICATE_MEMBER' USING ERRCODE = 'P0001';
END;
$function$;


-- 3. ORGANIZER READ ACCESS
-- Admin already has separate read policies.
-- Volunteers do not receive participant-list access.

DROP POLICY IF EXISTS organizer_registrations_read
ON public.registrations;

CREATE POLICY organizer_registrations_read
ON public.registrations
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.eventhub_staff
    WHERE user_id = (SELECT auth.uid())
      AND role = 'organizer'
  )
);


DROP POLICY IF EXISTS organizer_members_read
ON public.team_members;

CREATE POLICY organizer_members_read
ON public.team_members
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.eventhub_staff
    WHERE user_id = (SELECT auth.uid())
      AND role = 'organizer'
  )
);


-- End of EventHub security hardening migration.
