-- ============================================================================
-- EVENTHUB: REGISTRATION APPROVAL WORKFLOW
-- Adds require_approval toggle on events and allows 'pending' / 'rejected'
-- status on registrations.
-- Run once in Supabase SQL Editor.
-- ============================================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS require_approval boolean NOT NULL DEFAULT false;

-- Update registrations.status check constraint to allow 'pending' and 'rejected'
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

-- Prevent duplicate active or pending registrations by the same user for one event
DROP INDEX IF EXISTS public.registrations_active_user_event_unique;
CREATE UNIQUE INDEX registrations_active_user_event_unique
  ON public.registrations (event_id, user_id)
  WHERE status IN ('pending', 'active') AND user_id IS NOT NULL;
