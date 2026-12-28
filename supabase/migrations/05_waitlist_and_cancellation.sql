-- EventHub: Waitlist, FIFO promotion and registration cancellation
-- Safe for fresh setup after the existing EventHub migrations.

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
  promoted_registration_id uuid
    REFERENCES public.registrations(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  CONSTRAINT waitlist_members_array
    CHECK (jsonb_typeof(members) = 'array')
);

CREATE INDEX IF NOT EXISTS event_waitlist_queue_idx
ON public.event_waitlist (event_id, created_at, id)
WHERE status = 'waiting';

CREATE UNIQUE INDEX IF NOT EXISTS event_waitlist_active_user_unique
ON public.event_waitlist (event_id, user_id)
WHERE status = 'waiting';

ALTER TABLE public.event_waitlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own waitlist"
ON public.event_waitlist;

CREATE POLICY "Users read own waitlist"
ON public.event_waitlist
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

REVOKE ALL PRIVILEGES
ON TABLE public.event_waitlist
FROM PUBLIC, anon, authenticated;

GRANT SELECT
ON TABLE public.event_waitlist
TO authenticated, service_role;


-- Preserve the original registration implementation.
-- The new public-facing function below adds FIFO waitlist protection.

DO $$
BEGIN
  IF to_regprocedure(
    'public.register_event_without_waitlist(uuid,text,jsonb,boolean,text)'
  ) IS NULL THEN
    ALTER FUNCTION public.register_event(uuid,text,jsonb,boolean,text)
    RENAME TO register_event_without_waitlist;
  END IF;
END;
$$;


-- Promote waiting teams in FIFO order when capacity becomes available.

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
  SELECT * INTO v_event
  FROM public.events
  WHERE id = p_event
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  IF v_event.status NOT IN ('published', 'closed') THEN
    RETURN 0;
  END IF;

  SELECT count(*)::integer INTO v_booked
  FROM public.team_members
  WHERE event_id = p_event AND status = 'active';

  FOR v_entry IN
    SELECT *
    FROM public.event_waitlist
    WHERE event_id = p_event AND status = 'waiting'
    ORDER BY created_at ASC, id ASC
    FOR UPDATE
  LOOP
    v_needed := jsonb_array_length(v_entry.members);

    -- Never partially promote a team.
    IF v_booked + v_needed > v_event.capacity THEN
      CONTINUE;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.registrations
      WHERE event_id = p_event
        AND user_id = v_entry.user_id
        AND status = 'active'
    ) THEN
      UPDATE public.event_waitlist
      SET status = 'cancelled', processed_at = now()
      WHERE id = v_entry.id;

      CONTINUE;
    END IF;

    INSERT INTO public.registrations (
      event_id, user_id, team_name, is_team,
      leader_name, leader_email, leader_phone, status
    )
    VALUES (
      p_event,
      v_entry.user_id,
      v_entry.team_name,
      v_entry.is_team,
      COALESCE(v_entry.members -> 0 ->> 'name', ''),
      lower(COALESCE(v_entry.members -> 0 ->> 'email', '')),
      v_entry.leader_phone,
      'active'
    )
    RETURNING id INTO v_reg_id;

    v_idx := 0;

    FOR v_member IN
      SELECT value
      FROM jsonb_array_elements(v_entry.members)
    LOOP
      v_idx := v_idx + 1;

      INSERT INTO public.team_members (
        event_id, registration_id, name, email,
        department, year, is_leader, status
      )
      VALUES (
        p_event,
        v_reg_id,
        trim(COALESCE(v_member ->> 'name', '')),
        lower(trim(COALESCE(v_member ->> 'email', ''))),
        trim(COALESCE(v_member ->> 'department', '')),
        trim(COALESCE(v_member ->> 'year', '')),
        v_idx = 1,
        'active'
      );
    END LOOP;

    UPDATE public.event_waitlist
    SET
      status = 'promoted',
      promoted_registration_id = v_reg_id,
      processed_at = now()
    WHERE id = v_entry.id;

    INSERT INTO public.notifications (
      user_id, title, message, type, link
    )
    VALUES (
      v_entry.user_id,
      'Waitlist registration confirmed!',
      'Seats became available for ' || v_event.title ||
      '. Your team has been registered successfully.',
      'success',
      '/my-registrations?registration=' || v_reg_id::text
    );

    INSERT INTO public.audit_logs (
      event_id, actor_id, action, target_type, target_id, details
    )
    VALUES (
      p_event,
      NULL,
      'waitlist_promoted',
      'registration',
      v_reg_id,
      jsonb_build_object(
        'team_name', v_entry.team_name,
        'attendee_count', v_needed,
        'waitlist_id', v_entry.id
      )
    );

    v_booked := v_booked + v_needed;
    v_promoted := v_promoted + 1;
  END LOOP;

  RETURN v_promoted;
END;
$function$;


-- Join the waitlist.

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
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF p_members IS NULL OR jsonb_typeof(p_members) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_MEMBERS';
  END IF;

  v_count := jsonb_array_length(p_members);

  IF v_count < 1 OR v_count > 20
     OR trim(COALESCE(p_team, '')) = '' THEN
    RAISE EXCEPTION 'INVALID_MEMBERS';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_members) m
    WHERE trim(COALESCE(m ->> 'name', '')) = ''
       OR trim(COALESCE(m ->> 'email', '')) = ''
  ) THEN
    RAISE EXCEPTION 'INVALID_MEMBERS';
  END IF;

  IF (
    SELECT count(DISTINCT lower(trim(m ->> 'email')))
    FROM jsonb_array_elements(p_members) m
  ) <> v_count THEN
    RAISE EXCEPTION 'DUPLICATE_MEMBER';
  END IF;

  SELECT * INTO v_event
  FROM public.events
  WHERE id = p_event
  FOR UPDATE;

  IF NOT FOUND
     OR NOT v_event.published
     OR v_event.status <> 'published'
     OR now() > v_event.registration_deadline THEN
    RAISE EXCEPTION 'REGISTRATION_CLOSED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.registrations
    WHERE event_id = p_event
      AND user_id = v_user
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'ALREADY_REGISTERED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.event_waitlist
    WHERE event_id = p_event
      AND user_id = v_user
      AND status = 'waiting'
  ) THEN
    RAISE EXCEPTION 'ALREADY_WAITLISTED';
  END IF;

  SELECT count(*)::integer INTO v_booked
  FROM public.team_members
  WHERE event_id = p_event AND status = 'active';

  IF v_booked + v_count <= v_event.capacity
     AND NOT EXISTS (
       SELECT 1
       FROM public.event_waitlist
       WHERE event_id = p_event AND status = 'waiting'
     ) THEN
    RAISE EXCEPTION 'SEATS_AVAILABLE';
  END IF;

  INSERT INTO public.event_waitlist (
    event_id, user_id, team_name, is_team,
    leader_phone, members
  )
  VALUES (
    p_event, v_user, trim(p_team),
    COALESCE(p_is_team, true),
    nullif(trim(COALESCE(p_leader_phone, '')), ''),
    p_members
  )
  RETURNING id INTO v_id;

  RETURN v_id;

EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'ALREADY_WAITLISTED';
END;
$function$;


-- Cancel an active registration and promote waiting teams.

CREATE OR REPLACE FUNCTION public.cancel_event_registration(
  p_registration uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_reg public.registrations%rowtype;
  v_event public.events%rowtype;
  v_promoted integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT * INTO v_reg
  FROM public.registrations
  WHERE id = p_registration AND user_id = v_user;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REGISTRATION_NOT_FOUND';
  END IF;

  SELECT * INTO v_event
  FROM public.events
  WHERE id = v_reg.event_id
  FOR UPDATE;

  SELECT * INTO v_reg
  FROM public.registrations
  WHERE id = p_registration AND user_id = v_user
  FOR UPDATE;

  IF v_reg.status <> 'active' THEN
    RAISE EXCEPTION 'REGISTRATION_NOT_ACTIVE';
  END IF;

  IF now() >= v_event.starts_at THEN
    RAISE EXCEPTION 'CANCELLATION_CLOSED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.team_members tm
    JOIN public.checkins c ON c.pass_id = tm.id
    WHERE tm.registration_id = p_registration
  ) THEN
    RAISE EXCEPTION 'ALREADY_CHECKED_IN';
  END IF;

  UPDATE public.registrations
  SET status = 'cancelled', cancelled_at = now()
  WHERE id = p_registration;

  UPDATE public.team_members
  SET status = 'cancelled'
  WHERE registration_id = p_registration;

  INSERT INTO public.audit_logs (
    event_id, actor_id, action, target_type, target_id, details
  )
  VALUES (
    v_reg.event_id, v_user, 'registration_cancelled',
    'registration', p_registration,
    jsonb_build_object('team_name', v_reg.team_name)
  );

  v_promoted := public.promote_event_waitlist(v_reg.event_id);

  RETURN v_promoted;
END;
$function$;


-- Protect FIFO order: new registrations cannot bypass an existing queue.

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
  v_registration uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  PERFORM 1
  FROM public.events
  WHERE id = p_event
  FOR UPDATE;

  IF FOUND THEN
    PERFORM public.promote_event_waitlist(p_event);

    IF EXISTS (
      SELECT 1
      FROM public.event_waitlist
      WHERE event_id = p_event
        AND status = 'waiting'
    ) THEN
      RAISE EXCEPTION 'WAITLIST_ACTIVE';
    END IF;
  END IF;

  v_registration := public.register_event_without_waitlist(
    p_event,
    p_team,
    p_members,
    p_is_team,
    p_leader_phone
  );

  RETURN v_registration;
END;
$function$;


-- Function execution permissions.

REVOKE ALL ON FUNCTION
  public.promote_event_waitlist(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
  public.register_event_without_waitlist(uuid,text,jsonb,boolean,text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.register_event_without_waitlist(uuid,text,jsonb,boolean,text)
TO service_role;

REVOKE ALL ON FUNCTION
  public.join_event_waitlist(uuid,text,jsonb,boolean,text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.join_event_waitlist(uuid,text,jsonb,boolean,text)
TO authenticated;

REVOKE ALL ON FUNCTION
  public.cancel_event_registration(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.cancel_event_registration(uuid)
TO authenticated;

REVOKE ALL ON FUNCTION
  public.register_event(uuid,text,jsonb,boolean,text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.register_event(uuid,text,jsonb,boolean,text)
TO authenticated;