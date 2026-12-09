-- 0001_initial_schema.sql
-- Normalized relational schema for MSc IT & Data Science Academic Portal

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- ENUMS
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'faculty', 'student');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.account_status AS ENUM ('pending_approval', 'active', 'rejected', 'suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.enrollment_status AS ENUM ('pending', 'active', 'completed', 'withdrawn', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.unit_status AS ENUM ('not_started', 'in_progress', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.task_status AS ENUM ('draft', 'published', 'closed', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.submission_status AS ENUM (
    'submitted',
    'under_review',
    'revision_requested',
    'resubmitted',
    'reviewed',
    'graded',
    'late'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.announcement_scope AS ENUM ('global', 'program', 'cohort', 'offering');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- TIMESTAMP TRIGGER HELPER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- ACADEMIC STRUCTURE (referenced by identity enrollments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  description text,
  duration_semesters integer NOT NULL DEFAULT 4 CHECK (duration_semesters > 0 AND duration_semesters <= 12),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL UNIQUE,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academic_years_valid_dates CHECK (ends_on > starts_on)
);

CREATE TABLE IF NOT EXISTS public.cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  name text NOT NULL,
  admission_year integer NOT NULL CHECK (admission_year >= 2000 AND admission_year <= 2100),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (program_id, name)
);

CREATE TABLE IF NOT EXISTS public.program_semesters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  semester_number integer NOT NULL CHECK (semester_number >= 1 AND semester_number <= 12),
  title text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (program_id, semester_number)
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  credits numeric(4,1) NOT NULL DEFAULT 4.0 CHECK (credits > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (program_id, code)
);

CREATE TABLE IF NOT EXISTS public.subject_offerings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  cohort_id uuid NOT NULL REFERENCES public.cohorts(id) ON DELETE RESTRICT,
  program_semester_id uuid NOT NULL REFERENCES public.program_semesters(id) ON DELETE RESTRICT,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  section text NOT NULL DEFAULT 'A',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subject_id, cohort_id, program_semester_id, academic_year_id, section)
);

-- ============================================================================
-- IDENTITY AND ROLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  phone text,
  avatar_path text,
  account_status public.account_status NOT NULL DEFAULT 'pending_approval',
  rejection_reason text,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  suspended_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id),
  UNIQUE (user_id, role)
);

CREATE TABLE IF NOT EXISTS public.student_program_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  cohort_id uuid NOT NULL REFERENCES public.cohorts(id) ON DELETE RESTRICT,
  roll_number text,
  status public.enrollment_status NOT NULL DEFAULT 'pending',
  enrolled_at timestamptz,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, program_id, cohort_id)
);

CREATE TABLE IF NOT EXISTS public.faculty_subject_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  offering_id uuid NOT NULL REFERENCES public.subject_offerings(id) ON DELETE CASCADE,
  is_primary boolean NOT NULL DEFAULT true,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (faculty_id, offering_id)
);

CREATE TABLE IF NOT EXISTS public.student_subject_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  offering_id uuid NOT NULL REFERENCES public.subject_offerings(id) ON DELETE CASCADE,
  status public.enrollment_status NOT NULL DEFAULT 'active',
  enrolled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, offering_id)
);

-- ============================================================================
-- SYLLABUS AND LEARNING MATERIALS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.syllabus_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offering_id uuid NOT NULL REFERENCES public.subject_offerings(id) ON DELETE CASCADE,
  title text NOT NULL,
  version text NOT NULL DEFAULT '1.0',
  description text,
  storage_bucket text NOT NULL DEFAULT 'syllabus',
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0),
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  is_current boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subject_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offering_id uuid NOT NULL REFERENCES public.subject_offerings(id) ON DELETE CASCADE,
  unit_number integer NOT NULL CHECK (unit_number >= 1),
  title text NOT NULL,
  description text,
  status public.unit_status NOT NULL DEFAULT 'not_started',
  started_at timestamptz,
  completed_at timestamptz,
  completed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (offering_id, unit_number)
);

CREATE TABLE IF NOT EXISTS public.learning_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offering_id uuid NOT NULL REFERENCES public.subject_offerings(id) ON DELETE CASCADE,
  unit_id uuid NOT NULL REFERENCES public.subject_units(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  material_type text NOT NULL DEFAULT 'lecture_note'
    CHECK (material_type IN ('lecture_note', 'pdf', 'ppt', 'reference', 'code_sample', 'other')),
  storage_bucket text NOT NULL DEFAULT 'study-materials',
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0),
  is_published boolean NOT NULL DEFAULT true,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- TASK MANAGEMENT
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offering_id uuid NOT NULL REFERENCES public.subject_offerings(id) ON DELETE CASCADE,
  unit_id uuid NOT NULL REFERENCES public.subject_units(id) ON DELETE RESTRICT,
  title text NOT NULL,
  description text NOT NULL,
  instructions text,
  allowed_formats text[] NOT NULL DEFAULT ARRAY['pdf', 'doc', 'docx', 'zip']::text[],
  max_marks numeric(6,2) NOT NULL CHECK (max_marks > 0),
  max_attempts integer NOT NULL DEFAULT 1 CHECK (max_attempts >= 1 AND max_attempts <= 20),
  allow_late_submission boolean NOT NULL DEFAULT false,
  status public.task_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  due_at timestamptz NOT NULL,
  closed_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  storage_bucket text NOT NULL DEFAULT 'task-attachments',
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0),
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- SUBMISSION AND EVALUATION
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.task_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL CHECK (attempt_number >= 1),
  notes text,
  status public.submission_status NOT NULL DEFAULT 'submitted',
  is_late boolean NOT NULL DEFAULT false,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (task_id, student_id, attempt_number)
);

CREATE TABLE IF NOT EXISTS public.submission_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.task_submissions(id) ON DELETE CASCADE,
  storage_bucket text NOT NULL DEFAULT 'student-submissions',
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0),
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.submission_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.task_submissions(id) ON DELETE CASCADE,
  evaluator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  marks_awarded numeric(6,2) CHECK (marks_awarded IS NULL OR marks_awarded >= 0),
  feedback text NOT NULL,
  decision public.submission_status NOT NULL
    CHECK (decision IN ('under_review', 'revision_requested', 'reviewed', 'graded')),
  evaluated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- NOTIFICATIONS AND ANNOUNCEMENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  link_url text,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  scope public.announcement_scope NOT NULL DEFAULT 'global',
  is_pinned boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.announcement_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id uuid NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  program_id uuid REFERENCES public.programs(id) ON DELETE CASCADE,
  cohort_id uuid REFERENCES public.cohorts(id) ON DELETE CASCADE,
  offering_id uuid REFERENCES public.subject_offerings(id) ON DELETE CASCADE,
  CONSTRAINT announcement_targets_non_empty CHECK (
    program_id IS NOT NULL OR cohort_id IS NOT NULL OR offering_id IS NOT NULL
  )
);

-- ============================================================================
-- MONITORING
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);
CREATE INDEX IF NOT EXISTS idx_cohorts_program ON public.cohorts(program_id);
CREATE INDEX IF NOT EXISTS idx_program_semesters_program ON public.program_semesters(program_id);
CREATE INDEX IF NOT EXISTS idx_subjects_program ON public.subjects(program_id);

CREATE INDEX IF NOT EXISTS idx_offerings_subject ON public.subject_offerings(subject_id);
CREATE INDEX IF NOT EXISTS idx_offerings_cohort ON public.subject_offerings(cohort_id);
CREATE INDEX IF NOT EXISTS idx_offerings_semester ON public.subject_offerings(program_semester_id);
CREATE INDEX IF NOT EXISTS idx_offerings_year ON public.subject_offerings(academic_year_id);

CREATE INDEX IF NOT EXISTS idx_student_prog_enrollments_student ON public.student_program_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_student_prog_enrollments_cohort ON public.student_program_enrollments(cohort_id);
CREATE INDEX IF NOT EXISTS idx_student_prog_enrollments_status ON public.student_program_enrollments(status);

CREATE INDEX IF NOT EXISTS idx_faculty_assignments_faculty ON public.faculty_subject_assignments(faculty_id);
CREATE INDEX IF NOT EXISTS idx_faculty_assignments_offering ON public.faculty_subject_assignments(offering_id);

CREATE INDEX IF NOT EXISTS idx_student_subj_enrollments_student ON public.student_subject_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_student_subj_enrollments_offering ON public.student_subject_enrollments(offering_id);
CREATE INDEX IF NOT EXISTS idx_student_subj_enrollments_status ON public.student_subject_enrollments(status);

CREATE INDEX IF NOT EXISTS idx_syllabus_offering ON public.syllabus_documents(offering_id);
CREATE INDEX IF NOT EXISTS idx_units_offering_status ON public.subject_units(offering_id, status);
CREATE INDEX IF NOT EXISTS idx_materials_unit ON public.learning_materials(unit_id);
CREATE INDEX IF NOT EXISTS idx_materials_offering ON public.learning_materials(offering_id);

CREATE INDEX IF NOT EXISTS idx_tasks_offering_status ON public.tasks(offering_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_unit_status ON public.tasks(unit_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_at ON public.tasks(due_at);
CREATE INDEX IF NOT EXISTS idx_task_attachments_task ON public.task_attachments(task_id);

CREATE INDEX IF NOT EXISTS idx_submissions_task_student ON public.task_submissions(task_id, student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON public.task_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON public.task_submissions(status);
CREATE INDEX IF NOT EXISTS idx_submission_files_submission ON public.submission_files(submission_id);
CREATE INDEX IF NOT EXISTS idx_submission_reviews_submission ON public.submission_reviews(submission_id);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread ON public.notifications(recipient_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_scope_published ON public.announcements(scope, is_published, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcement_targets_ann ON public.announcement_targets(announcement_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DROP TRIGGER IF EXISTS trg_programs_updated_at ON public.programs;
CREATE TRIGGER trg_programs_updated_at BEFORE UPDATE ON public.programs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_academic_years_updated_at ON public.academic_years;
CREATE TRIGGER trg_academic_years_updated_at BEFORE UPDATE ON public.academic_years
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_cohorts_updated_at ON public.cohorts;
CREATE TRIGGER trg_cohorts_updated_at BEFORE UPDATE ON public.cohorts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_program_semesters_updated_at ON public.program_semesters;
CREATE TRIGGER trg_program_semesters_updated_at BEFORE UPDATE ON public.program_semesters
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_subjects_updated_at ON public.subjects;
CREATE TRIGGER trg_subjects_updated_at BEFORE UPDATE ON public.subjects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_subject_offerings_updated_at ON public.subject_offerings;
CREATE TRIGGER trg_subject_offerings_updated_at BEFORE UPDATE ON public.subject_offerings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_program_enrollments_updated_at ON public.student_program_enrollments;
CREATE TRIGGER trg_student_program_enrollments_updated_at BEFORE UPDATE ON public.student_program_enrollments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_subject_units_updated_at ON public.subject_units;
CREATE TRIGGER trg_subject_units_updated_at BEFORE UPDATE ON public.subject_units
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_learning_materials_updated_at ON public.learning_materials;
CREATE TRIGGER trg_learning_materials_updated_at BEFORE UPDATE ON public.learning_materials
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tasks_updated_at ON public.tasks;
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON public.tasks
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_task_submissions_updated_at ON public.task_submissions;
CREATE TRIGGER trg_task_submissions_updated_at BEFORE UPDATE ON public.task_submissions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON public.announcements;
CREATE TRIGGER trg_announcements_updated_at BEFORE UPDATE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
