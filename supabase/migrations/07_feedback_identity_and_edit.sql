
-- Add optional public identity fields used by the feedback UI.
ALTER TABLE public.event_feedback
ADD COLUMN IF NOT EXISTS show_name boolean NOT NULL DEFAULT false;

ALTER TABLE public.event_feedback
ADD COLUMN IF NOT EXISTS display_name text;

-- Public display names must be reasonably sized.
ALTER TABLE public.event_feedback
ADD CONSTRAINT event_feedback_display_name_length
CHECK (
  display_name IS NULL
  OR char_length(trim(display_name)) BETWEEN 1 AND 80
);

-- Keep anonymous reviews anonymous.
ALTER TABLE public.event_feedback
ADD CONSTRAINT event_feedback_anonymous_name_check
CHECK (
  (show_name = false AND display_name IS NULL)
  OR
  (show_name = true AND display_name IS NOT NULL)
);

-- Existing service-role server actions remain responsible
-- for validating ownership and updating/deleting reviews.
