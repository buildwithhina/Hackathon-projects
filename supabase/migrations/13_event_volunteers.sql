-- ============================================================================
-- EVENTHUB: PER-EVENT VOLUNTEER ASSIGNMENT
-- Allows organizers to assign specific volunteers to their own events by email.
-- Run once in Supabase SQL Editor.
-- ============================================================================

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

GRANT SELECT, INSERT, DELETE ON public.event_volunteers TO authenticated;
GRANT ALL ON public.event_volunteers TO service_role;
