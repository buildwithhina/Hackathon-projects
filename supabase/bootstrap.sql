-- ============================================================================
-- EVENTHUB COMPLETE FRESH-DATABASE BOOTSTRAP
-- Run this once in your Supabase SQL Editor for a brand-new project.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. CORE TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.eventhub_staff (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'organizer', 'volunteer')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  venue text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  registration_deadline timestamptz NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0),
  published boolean NOT NULL DEFAULT false,
  require_approval boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'closed', 'cancelled')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  team_name text NOT NULL,
  is_team boolean NOT NULL DEFAULT false,
  leader_name text,
  leader_email text,
  leader_phone text,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('pending', 'active', 'cancelled', 'rejected')),
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS registrations_active_user_event_unique
  ON public.registrations (event_id, user_id)
  WHERE status IN ('pending', 'active') AND user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  department text DEFAULT '',
  year text DEFAULT '',
  is_leader boolean NOT NULL DEFAULT false,
  pass_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  checked_in_at timestamptz,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('pending', 'active', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.event_volunteers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  volunteer_email text NOT NULL,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_volunteers_unique UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS event_volunteers_event_idx
  ON public.event_volunteers (event_id);

CREATE INDEX IF NOT EXISTS event_volunteers_user_idx
  ON public.event_volunteers (user_id);

CREATE TABLE IF NOT EXISTS public.checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  pass_id uuid NOT NULL UNIQUE REFERENCES public.team_members(id) ON DELETE CASCADE,
  scanned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  scanned_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.event_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  team_name text NOT NULL,
  is_team boolean NOT NULL DEFAULT true,
  leader_phone text,
  members jsonb NOT NULL,
  status text NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'promoted', 'cancelled')),
  promoted_registration_id uuid REFERENCES public.registrations(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  CONSTRAINT waitlist_members_array CHECK (jsonb_typeof(members) = 'array')
);

CREATE INDEX IF NOT EXISTS event_waitlist_queue_idx
  ON public.event_waitlist (event_id, created_at, id)
  WHERE status = 'waiting';

CREATE UNIQUE INDEX IF NOT EXISTS event_waitlist_active_user_unique
  ON public.event_waitlist (event_id, user_id)
  WHERE status = 'waiting';

CREATE TABLE IF NOT EXISTS public.event_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review text NOT NULL CHECK (char_length(trim(review)) BETWEEN 10 AND 1000),
  status text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  show_name boolean NOT NULL DEFAULT false,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_feedback_one_per_registration UNIQUE (registration_id)
);

CREATE INDEX IF NOT EXISTS event_feedback_event_idx
  ON public.event_feedback (event_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS event_feedback_user_idx
  ON public.event_feedback (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  team_member_id uuid NOT NULL UNIQUE REFERENCES public.team_members(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  recipient_name text NOT NULL,
  recipient_email text NOT NULL,
  certificate_code text NOT NULL UNIQUE DEFAULT (
    'EH-' || to_char(now(), 'YYYY') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  ),
  issued_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  issued_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info'
    CHECK (type IN ('info', 'success', 'warning', 'event')),
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_idx
  ON public.notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin_or_organizer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.eventhub_staff
    WHERE user_id = (SELECT auth.uid())
      AND role IN ('admin', 'organizer')
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.eventhub_staff
    WHERE user_id = (SELECT auth.uid())
      AND role IN ('admin', 'organizer', 'volunteer')
  );
$function$;

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.eventhub_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- eventhub_staff
DROP POLICY IF EXISTS "Users read own staff role" ON public.eventhub_staff;
CREATE POLICY "Users read own staff role"
  ON public.eventhub_staff FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- events
DROP POLICY IF EXISTS "Public read published events" ON public.events;
CREATE POLICY "Public read published events"
  ON public.events FOR SELECT TO anon, authenticated
  USING (published = true);

DROP POLICY IF EXISTS admin_events_read ON public.events;
CREATE POLICY admin_events_read
  ON public.events FOR SELECT TO authenticated
  USING (public.is_admin_or_organizer());

DROP POLICY IF EXISTS admin_events_insert ON public.events;
CREATE POLICY admin_events_insert
  ON public.events FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_organizer());

DROP POLICY IF EXISTS admin_events_update ON public.events;
CREATE POLICY admin_events_update
  ON public.events FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.eventhub_staff s
      WHERE s.user_id = (SELECT auth.uid())
        AND (s.role = 'admin' OR (s.role = 'organizer' AND events.created_by = (SELECT auth.uid())))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.eventhub_staff s
      WHERE s.user_id = (SELECT auth.uid())
        AND (s.role = 'admin' OR (s.role = 'organizer' AND events.created_by = (SELECT auth.uid())))
    )
  );

DROP POLICY IF EXISTS admin_events_delete ON public.events;
CREATE POLICY admin_events_delete
  ON public.events FOR DELETE TO authenticated
  USING (
    public.is_admin_or_organizer()
    AND NOT EXISTS (
      SELECT 1 FROM public.registrations r WHERE r.event_id = events.id
    )
  );

-- registrations
DROP POLICY IF EXISTS "Users read own registrations" ON public.registrations;
CREATE POLICY "Users read own registrations"
  ON public.registrations FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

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

-- team_members
DROP POLICY IF EXISTS "Users read own team members" ON public.team_members;
CREATE POLICY "Users read own team members"
  ON public.team_members FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE r.id = team_members.registration_id
        AND r.user_id = (SELECT auth.uid())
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

-- event_waitlist
DROP POLICY IF EXISTS "Users read own waitlist" ON public.event_waitlist;
CREATE POLICY "Users read own waitlist"
  ON public.event_waitlist FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- event_feedback
DROP POLICY IF EXISTS "Public can read visible feedback" ON public.event_feedback;
CREATE POLICY "Public can read visible feedback"
  ON public.event_feedback FOR SELECT TO anon, authenticated
  USING (status = 'visible' OR user_id = (SELECT auth.uid()));

-- certificates
DROP POLICY IF EXISTS "Users read own certificates" ON public.certificates;
CREATE POLICY "Users read own certificates"
  ON public.certificates FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- notifications
DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Grants
GRANT SELECT ON public.events, public.event_feedback TO anon, authenticated;
GRANT SELECT ON public.eventhub_staff, public.registrations, public.team_members,
  public.event_waitlist, public.certificates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events, public.notifications TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.event_volunteers TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

ALTER TABLE public.event_volunteers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Volunteers read own assignments" ON public.event_volunteers;
CREATE POLICY "Volunteers read own assignments"
  ON public.event_volunteers FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Organizers manage own event volunteers" ON public.event_volunteers;
CREATE POLICY "Organizers manage own event volunteers"
  ON public.event_volunteers FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.eventhub_staff s
      WHERE s.user_id = (SELECT auth.uid()) AND s.role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_volunteers.event_id
        AND e.created_by = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.eventhub_staff s
      WHERE s.user_id = (SELECT auth.uid()) AND s.role = 'admin'
    )
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_volunteers.event_id
        AND e.created_by = (SELECT auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 4. RPC FUNCTIONS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.event_seats(p_event uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT GREATEST(
    0,
    COALESCE((SELECT capacity FROM public.events WHERE id = p_event), 0)
    - COALESCE((
        SELECT count(*)::integer
        FROM public.team_members
        WHERE event_id = p_event AND status = 'active'
      ), 0)
  );
$function$;

CREATE OR REPLACE FUNCTION public.promote_event_waitlist(p_event uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_event public.events%rowtype;
  v_entry public.event_waitlist%rowtype;
  v_booked integer;
  v_needed integer;
  v_reg_id uuid;
  v_member jsonb;
  v_idx integer;
  v_promoted integer := 0;
BEGIN
  SELECT * INTO v_event FROM public.events WHERE id = p_event FOR UPDATE;
  IF NOT FOUND OR v_event.status NOT IN ('published', 'closed') THEN
    RETURN 0;
  END IF;

  SELECT count(*)::integer INTO v_booked
  FROM public.team_members WHERE event_id = p_event AND status = 'active';

  FOR v_entry IN
    SELECT * FROM public.event_waitlist
    WHERE event_id = p_event AND status = 'waiting'
    ORDER BY created_at ASC, id ASC
    FOR UPDATE
  LOOP
    v_needed := jsonb_array_length(v_entry.members);
    IF v_booked + v_needed > v_event.capacity THEN
      CONTINUE;
    END IF;

    INSERT INTO public.registrations (
      event_id, user_id, team_name, is_team,
      leader_name, leader_email, leader_phone, status
    )
    VALUES (
      p_event, v_entry.user_id, v_entry.team_name, v_entry.is_team,
      COALESCE(v_entry.members -> 0 ->> 'name', ''),
      lower(COALESCE(v_entry.members -> 0 ->> 'email', '')),
      v_entry.leader_phone, 'active'
    )
    RETURNING id INTO v_reg_id;

    v_idx := 0;
    FOR v_member IN SELECT value FROM jsonb_array_elements(v_entry.members)
    LOOP
      v_idx := v_idx + 1;
      INSERT INTO public.team_members (
        event_id, registration_id, name, email, department, year, is_leader, status
      )
      VALUES (
        p_event, v_reg_id,
        trim(COALESCE(v_member ->> 'name', '')),
        lower(trim(COALESCE(v_member ->> 'email', ''))),
        trim(COALESCE(v_member ->> 'department', '')),
        trim(COALESCE(v_member ->> 'year', '')),
        v_idx = 1, 'active'
      );
    END LOOP;

    UPDATE public.event_waitlist
    SET status = 'promoted', promoted_registration_id = v_reg_id, processed_at = now()
    WHERE id = v_entry.id;

    INSERT INTO public.notifications (user_id, title, message, type, link)
    VALUES (
      v_entry.user_id,
      'Waitlist registration confirmed!',
      'Seats became available for ' || v_event.title || '. Your team has been registered.',
      'success',
      '/my-registrations?registration=' || v_reg_id::text
    );

    v_booked := v_booked + v_needed;
    v_promoted := v_promoted + 1;
  END LOOP;

  RETURN v_promoted;
END;
$function$;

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

  PERFORM public.promote_event_waitlist(p_event);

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

  INSERT INTO public.registrations (
    event_id, user_id, team_name, is_team,
    leader_name, leader_email, leader_phone, status
  )
  VALUES (
    p_event, v_user, trim(p_team), COALESCE(p_is_team, v_count > 1),
    trim(COALESCE(p_members -> 0 ->> 'name', '')),
    lower(trim(COALESCE(p_members -> 0 ->> 'email', ''))),
    nullif(trim(COALESCE(p_leader_phone, '')), ''),
    CASE WHEN COALESCE(v_event.require_approval, false) THEN 'pending' ELSE 'active' END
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
      v_idx = 1,
      CASE WHEN COALESCE(v_event.require_approval, false) THEN 'pending' ELSE 'active' END
    );
  END LOOP;

  RETURN v_reg_id;
END;
$function$;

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

CREATE OR REPLACE FUNCTION public.issue_event_certificates(p_event_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_role text;
  v_issued integer := 0;
BEGIN
  SELECT role INTO v_role FROM public.eventhub_staff WHERE user_id = auth.uid();
  IF COALESCE(v_role, '') NOT IN ('organizer', 'admin') THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.events WHERE id = p_event_id AND ends_at <= now()
  ) THEN
    RAISE EXCEPTION 'EVENT_NOT_COMPLETED';
  END IF;

  IF v_role <> 'admin' AND NOT EXISTS (
    SELECT 1 FROM public.events WHERE id = p_event_id AND created_by = auth.uid()
  ) THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED';
  END IF;

  INSERT INTO public.certificates (
    event_id, registration_id, team_member_id, user_id,
    recipient_name, recipient_email, issued_by
  )
  SELECT
    tm.event_id, tm.registration_id, tm.id, account.id,
    tm.name, tm.email, auth.uid()
  FROM public.team_members tm
  LEFT JOIN auth.users account ON lower(account.email) = lower(tm.email)
  WHERE tm.event_id = p_event_id AND tm.checked_in_at IS NOT NULL
  ON CONFLICT (team_member_id) DO NOTHING;

  GET DIAGNOSTICS v_issued = ROW_COUNT;
  RETURN v_issued;
END;
$function$;

CREATE OR REPLACE FUNCTION public.verify_eventhub_certificate(p_code text)
RETURNS TABLE (
  certificate_code text,
  recipient_name text,
  event_title text,
  issued_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT c.certificate_code, c.recipient_name, e.title, c.issued_at
  FROM public.certificates c
  JOIN public.events e ON e.id = c.event_id
  WHERE c.certificate_code = p_code;
$function$;

GRANT EXECUTE ON FUNCTION public.event_seats(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_eventhub_certificate(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_event(uuid, text, jsonb, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_event_waitlist(uuid, text, jsonb, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_event_registration(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_in_pass(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.issue_event_certificates(uuid) TO authenticated;

-- Seed data moved to supabase/seed.sql (optional for local testing).
