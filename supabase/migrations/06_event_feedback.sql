
CREATE TABLE IF NOT EXISTS public.event_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  event_id uuid NOT NULL
    REFERENCES public.events(id) ON DELETE CASCADE,

  registration_id uuid NOT NULL
    REFERENCES public.registrations(id) ON DELETE CASCADE,

  user_id uuid NOT NULL
    REFERENCES auth.users(id) ON DELETE CASCADE,

  rating integer NOT NULL
    CHECK (rating BETWEEN 1 AND 5),

  review text NOT NULL
    CHECK (
      char_length(trim(review)) BETWEEN 10 AND 1000
    ),

  status text NOT NULL DEFAULT 'visible'
    CHECK (status IN ('visible', 'hidden')),

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT event_feedback_one_per_registration
    UNIQUE (registration_id)
);

CREATE INDEX IF NOT EXISTS event_feedback_event_idx
ON public.event_feedback (event_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS event_feedback_user_idx
ON public.event_feedback (user_id, created_at DESC);

ALTER TABLE public.event_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read visible feedback"
ON public.event_feedback;

CREATE POLICY "Public can read visible feedback"
ON public.event_feedback
FOR SELECT
TO anon, authenticated
USING (
  status = 'visible'
  OR user_id = (SELECT auth.uid())
);

REVOKE ALL PRIVILEGES
ON TABLE public.event_feedback
FROM PUBLIC, anon, authenticated;

GRANT SELECT
ON TABLE public.event_feedback
TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.event_feedback
TO service_role;

COMMENT ON TABLE public.event_feedback IS
'Student event feedback with one review per registration.';
