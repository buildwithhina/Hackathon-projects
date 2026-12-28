-- ============================================================================
-- EVENTHUB HACKATHON ENGINE, JUDGING, ROUNDS & TEAM FINDER
-- Run once in Supabase SQL Editor when enabling these features.
-- ============================================================================

-- Optional custom banner column on events
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS banner_url text;

-- 1. Project Submissions Portal
CREATE TABLE IF NOT EXISTS public.project_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  registration_id uuid REFERENCES public.registrations(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  team_name text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  repo_url text,
  demo_url text,
  deck_url text,
  screenshots jsonb NOT NULL DEFAULT '[]'::jsonb,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS project_submissions_event_idx
  ON public.project_submissions (event_id, submitted_at DESC);

-- 2. Judging & Scoring Dashboard
CREATE TABLE IF NOT EXISTS public.submission_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.project_submissions(id) ON DELETE CASCADE,
  judge_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  innovation integer NOT NULL CHECK (innovation BETWEEN 1 AND 10),
  design integer NOT NULL CHECK (design BETWEEN 1 AND 10),
  tech integer NOT NULL CHECK (tech BETWEEN 1 AND 10),
  impact integer NOT NULL CHECK (impact BETWEEN 1 AND 10),
  feedback text DEFAULT '',
  total_score integer GENERATED ALWAYS AS (innovation + design + tech + impact) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_judge_submission UNIQUE (submission_id, judge_id)
);

-- 3. Multi-Round Timelines
CREATE TABLE IF NOT EXISTS public.event_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  round_number integer NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  deadline timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming', 'live', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Team Finder Board
CREATE TABLE IF NOT EXISTS public.team_finder_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  role_needed text NOT NULL,
  skills text DEFAULT '',
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS team_finder_event_idx
  ON public.team_finder_posts (event_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_finder_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read submissions" ON public.project_submissions;
CREATE POLICY "Public read submissions"
  ON public.project_submissions FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Users manage own submissions" ON public.project_submissions;
CREATE POLICY "Users manage own submissions"
  ON public.project_submissions FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Staff manage scores" ON public.submission_scores;
CREATE POLICY "Staff manage scores"
  ON public.submission_scores FOR ALL TO authenticated
  USING (public.is_admin_or_organizer())
  WITH CHECK (public.is_admin_or_organizer());

DROP POLICY IF EXISTS "Public read rounds" ON public.event_rounds;
CREATE POLICY "Public read rounds"
  ON public.event_rounds FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Staff manage rounds" ON public.event_rounds;
CREATE POLICY "Staff manage rounds"
  ON public.event_rounds FOR ALL TO authenticated
  USING (public.is_admin_or_organizer())
  WITH CHECK (public.is_admin_or_organizer());

DROP POLICY IF EXISTS "Public read team finder" ON public.team_finder_posts;
CREATE POLICY "Public read team finder"
  ON public.team_finder_posts FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Users manage own team posts" ON public.team_finder_posts;
CREATE POLICY "Users manage own team posts"
  ON public.team_finder_posts FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

GRANT SELECT ON public.project_submissions, public.event_rounds, public.team_finder_posts TO anon, authenticated;
GRANT ALL ON public.project_submissions, public.submission_scores, public.event_rounds, public.team_finder_posts TO authenticated, service_role;
