-- ============================================================================
-- OPTIONAL DEMO SEED DATA FOR EVENTHUB
-- Run this ONLY if you want sample events for local testing.
-- ============================================================================

INSERT INTO public.events (
  title, category, description, venue, starts_at, ends_at, registration_deadline, capacity, published, status
)
SELECT * FROM (VALUES
  (
    'Campus AI Hackathon 2027',
    'Hackathon',
    'Build, pitch, and ship practical AI applications in 24 hours with mentors, workshops, and exciting prizes.',
    'Innovation Lab & Main Auditorium',
    now() + interval '10 days',
    now() + interval '11 days',
    now() + interval '9 days',
    120,
    true,
    'published'
  ),
  (
    'Full-Stack Next.js Workshop',
    'Workshop',
    'Hands-on session covering App Router, Tailwind CSS v4, authentication, and deploying production web apps.',
    'Seminar Hall B',
    now() + interval '5 days',
    now() + interval '5 days 3 hours',
    now() + interval '4 days',
    80,
    true,
    'published'
  ),
  (
    'Design & Pitch Competition',
    'Competition',
    'Form a squad of up to 4 students, solve a real campus challenge, and pitch your prototype to industry judges.',
    'Central Atrium',
    now() + interval '16 days',
    now() + interval '16 days 5 hours',
    now() + interval '14 days',
    100,
    true,
    'published'
  ),
  (
    'Campus Builders Meetup',
    'Tech',
    'Connect with student developers, designers, and founders over lightning talks, live demos, and snacks.',
    'Student Activity Center',
    now() + interval '21 days',
    now() + interval '21 days 2 hours',
    now() + interval '20 days',
    150,
    true,
    'published'
  )
) AS seed(title, category, description, venue, starts_at, ends_at, registration_deadline, capacity, published, status)
WHERE NOT EXISTS (SELECT 1 FROM public.events);
