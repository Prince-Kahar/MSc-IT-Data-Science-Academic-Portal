-- Initial Academic Programmes Seed
-- Seeds ONLY the two postgraduate programmes; admin configures cohorts, semesters, subjects, and offerings.

INSERT INTO public.programs (code, name, description, duration_semesters, is_active)
VALUES
  (
    'MSC_IT',
    'MSc IT',
    'Master of Science in Information Technology — postgraduate programme covering enterprise systems, cloud computing, cybersecurity, and software engineering.',
    4,
    true
  ),
  (
    'MSC_DS',
    'MSc Data Science',
    'Master of Science in Data Science — postgraduate programme covering statistical modeling, machine learning, big data engineering, and applied AI.',
    4,
    true
  )
ON CONFLICT (code) DO NOTHING;
