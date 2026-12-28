
-- EventHub: Admin Event Management
-- Track the user who created each event.

ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS created_by UUID
REFERENCES auth.users(id)
ON DELETE SET NULL;

-- Faster organizer/creator lookups.
CREATE INDEX IF NOT EXISTS events_created_by_idx
ON public.events(created_by);

-- Faster recent activity queries.
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx
ON public.audit_logs(created_at DESC);
