
CREATE OR REPLACE FUNCTION public.issue_event_certificates(p_event_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_role TEXT;
    v_issued INTEGER := 0;
BEGIN
    -- Identify the logged-in staff member.
    SELECT role
    INTO v_role
    FROM public.eventhub_staff
    WHERE user_id = auth.uid();

    -- Only organizers and admins can issue certificates.
    IF COALESCE(v_role, '') NOT IN ('organizer', 'admin') THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;

    -- Event must have ended.
    IF NOT EXISTS (
        SELECT 1
        FROM public.events
        WHERE id = p_event_id
          AND ends_at <= NOW()
    ) THEN
        RAISE EXCEPTION 'EVENT_NOT_COMPLETED';
    END IF;

    -- Organizers can issue certificates only for their own events.
    -- Admins can issue certificates for any event.
    IF v_role <> 'admin' AND NOT EXISTS (
        SELECT 1
        FROM public.events
        WHERE id = p_event_id
          AND created_by = auth.uid()
    ) THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;

    -- Issue certificates only to attendees who checked in.
    INSERT INTO public.certificates (
        event_id,
        registration_id,
        team_member_id,
        user_id,
        recipient_name,
        recipient_email,
        issued_by
    )
    SELECT
        tm.event_id,
        tm.registration_id,
        tm.id,
        account.id,
        tm.name,
        tm.email,
        auth.uid()
    FROM public.team_members tm
    LEFT JOIN auth.users account
        ON LOWER(account.email) = LOWER(tm.email)
    WHERE tm.event_id = p_event_id
      AND tm.checked_in_at IS NOT NULL
    ON CONFLICT (team_member_id) DO NOTHING;

    GET DIAGNOSTICS v_issued = ROW_COUNT;

    RETURN v_issued;
END;
$function$;
