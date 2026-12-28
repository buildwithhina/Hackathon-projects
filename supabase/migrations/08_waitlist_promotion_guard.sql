CREATE OR REPLACE FUNCTION public.promote_event_waitlist(p_event uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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
  SELECT *
  INTO v_event
  FROM public.events
  WHERE id = p_event
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  -- Preserve existing event status rules.
  IF v_event.status NOT IN ('published', 'closed') THEN
    RETURN 0;
  END IF;

  -- Do not promote after registration deadline or event start.
  IF NOT COALESCE(v_event.published, false)
     OR v_event.registration_deadline IS NULL
     OR now() > v_event.registration_deadline
     OR now() >= v_event.starts_at
  THEN
    RETURN 0;
  END IF;

  SELECT count(*)::integer
  INTO v_booked
  FROM public.team_members
  WHERE event_id = p_event
    AND status = 'active';

  FOR v_entry IN
    SELECT *
    FROM public.event_waitlist
    WHERE event_id = p_event
      AND status = 'waiting'
    ORDER BY created_at ASC, id ASC
    FOR UPDATE
  LOOP
    v_needed := jsonb_array_length(v_entry.members);

    -- Never partially promote a team.
    IF v_booked + v_needed > v_event.capacity THEN
      CONTINUE;
    END IF;

    -- Cancel stale waitlist entries if user already registered.
    IF EXISTS (
      SELECT 1
      FROM public.registrations
      WHERE event_id = p_event
        AND user_id = v_entry.user_id
        AND status = 'active'
    ) THEN
      UPDATE public.event_waitlist
      SET
        status = 'cancelled',
        processed_at = now()
      WHERE id = v_entry.id;

      CONTINUE;
    END IF;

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
      user_id,
      title,
      message,
      type,
      link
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
      event_id,
      actor_id,
      action,
      target_type,
      target_id,
      details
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