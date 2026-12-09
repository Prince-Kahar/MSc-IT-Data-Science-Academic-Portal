-- 0003_rls_policies.sql
-- Strict PostgreSQL Row Level Security across every application table

-- Enable RLS on every public table
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_offerings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_program_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_subject_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_subject_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PROFILES & USER_ROLES
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
FOR SELECT TO authenticated
USING (
  id = auth.uid()
  OR private.is_admin()
  OR private.faculty_shares_student(id)
  OR private.student_shares_faculty(id)
);

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
FOR UPDATE TO authenticated
USING (id = auth.uid() OR private.is_admin())
WITH CHECK (id = auth.uid() OR private.is_admin());

DROP POLICY IF EXISTS "user_roles_select" ON public.user_roles;
CREATE POLICY "user_roles_select" ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR private.is_admin());

DROP POLICY IF EXISTS "user_roles_admin_manage" ON public.user_roles;
CREATE POLICY "user_roles_admin_manage" ON public.user_roles
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

-- ============================================================================
-- ACADEMIC CATALOGUE & STRUCTURE
-- ============================================================================
DROP POLICY IF EXISTS "programs_select_active_users" ON public.programs;
CREATE POLICY "programs_select_active_users" ON public.programs
FOR SELECT TO authenticated
USING (private.is_active_user());

DROP POLICY IF EXISTS "programs_admin_manage" ON public.programs;
CREATE POLICY "programs_admin_manage" ON public.programs
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "academic_years_select_active_users" ON public.academic_years;
CREATE POLICY "academic_years_select_active_users" ON public.academic_years
FOR SELECT TO authenticated
USING (private.is_active_user());

DROP POLICY IF EXISTS "academic_years_admin_manage" ON public.academic_years;
CREATE POLICY "academic_years_admin_manage" ON public.academic_years
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "cohorts_select_active_users" ON public.cohorts;
CREATE POLICY "cohorts_select_active_users" ON public.cohorts
FOR SELECT TO authenticated
USING (private.is_active_user());

DROP POLICY IF EXISTS "cohorts_admin_manage" ON public.cohorts;
CREATE POLICY "cohorts_admin_manage" ON public.cohorts
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "program_semesters_select_active_users" ON public.program_semesters;
CREATE POLICY "program_semesters_select_active_users" ON public.program_semesters
FOR SELECT TO authenticated
USING (private.is_active_user());

DROP POLICY IF EXISTS "program_semesters_admin_manage" ON public.program_semesters;
CREATE POLICY "program_semesters_admin_manage" ON public.program_semesters
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "subjects_select_active_users" ON public.subjects;
CREATE POLICY "subjects_select_active_users" ON public.subjects
FOR SELECT TO authenticated
USING (private.is_active_user());

DROP POLICY IF EXISTS "subjects_admin_manage" ON public.subjects;
CREATE POLICY "subjects_admin_manage" ON public.subjects
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "subject_offerings_select" ON public.subject_offerings;
CREATE POLICY "subject_offerings_select" ON public.subject_offerings
FOR SELECT TO authenticated
USING (private.can_access_offering(id));

DROP POLICY IF EXISTS "subject_offerings_admin_manage" ON public.subject_offerings;
CREATE POLICY "subject_offerings_admin_manage" ON public.subject_offerings
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

-- ============================================================================
-- ENROLLMENTS & ASSIGNMENTS
-- ============================================================================
DROP POLICY IF EXISTS "student_program_enrollments_select" ON public.student_program_enrollments;
CREATE POLICY "student_program_enrollments_select" ON public.student_program_enrollments
FOR SELECT TO authenticated
USING (student_id = auth.uid() OR private.is_admin());

DROP POLICY IF EXISTS "student_program_enrollments_admin_manage" ON public.student_program_enrollments;
CREATE POLICY "student_program_enrollments_admin_manage" ON public.student_program_enrollments
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "faculty_subject_assignments_select" ON public.faculty_subject_assignments;
CREATE POLICY "faculty_subject_assignments_select" ON public.faculty_subject_assignments
FOR SELECT TO authenticated
USING (
  private.is_admin()
  OR (faculty_id = auth.uid() AND private.is_faculty())
  OR private.is_student_enrolled_in_offering(offering_id)
);

DROP POLICY IF EXISTS "faculty_subject_assignments_admin_manage" ON public.faculty_subject_assignments;
CREATE POLICY "faculty_subject_assignments_admin_manage" ON public.faculty_subject_assignments
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "student_subject_enrollments_select" ON public.student_subject_enrollments;
CREATE POLICY "student_subject_enrollments_select" ON public.student_subject_enrollments
FOR SELECT TO authenticated
USING (
  private.is_admin()
  OR (student_id = auth.uid() AND private.is_active_user())
  OR private.is_faculty_assigned_to_offering(offering_id)
);

DROP POLICY IF EXISTS "student_subject_enrollments_admin_manage" ON public.student_subject_enrollments;
CREATE POLICY "student_subject_enrollments_admin_manage" ON public.student_subject_enrollments
FOR ALL TO authenticated
USING (private.is_admin())
WITH CHECK (private.is_admin());

-- ============================================================================
-- SYLLABUS, UNITS, AND LEARNING MATERIALS
-- ============================================================================
DROP POLICY IF EXISTS "syllabus_documents_select" ON public.syllabus_documents;
CREATE POLICY "syllabus_documents_select" ON public.syllabus_documents
FOR SELECT TO authenticated
USING (private.can_access_offering(offering_id));

DROP POLICY IF EXISTS "syllabus_documents_write" ON public.syllabus_documents;
CREATE POLICY "syllabus_documents_write" ON public.syllabus_documents
FOR ALL TO authenticated
USING (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id))
WITH CHECK (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id));

DROP POLICY IF EXISTS "subject_units_select" ON public.subject_units;
CREATE POLICY "subject_units_select" ON public.subject_units
FOR SELECT TO authenticated
USING (private.can_access_offering(offering_id));

DROP POLICY IF EXISTS "subject_units_write" ON public.subject_units;
CREATE POLICY "subject_units_write" ON public.subject_units
FOR ALL TO authenticated
USING (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id))
WITH CHECK (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id));

DROP POLICY IF EXISTS "learning_materials_select" ON public.learning_materials;
CREATE POLICY "learning_materials_select" ON public.learning_materials
FOR SELECT TO authenticated
USING (
  private.is_admin()
  OR private.is_faculty_assigned_to_offering(offering_id)
  OR (is_published = true AND private.is_student_enrolled_in_offering(offering_id))
);

DROP POLICY IF EXISTS "learning_materials_write" ON public.learning_materials;
CREATE POLICY "learning_materials_write" ON public.learning_materials
FOR ALL TO authenticated
USING (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id))
WITH CHECK (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id));

-- ============================================================================
-- TASKS AND ATTACHMENTS
-- ============================================================================
DROP POLICY IF EXISTS "tasks_select" ON public.tasks;
CREATE POLICY "tasks_select" ON public.tasks
FOR SELECT TO authenticated
USING (
  private.is_admin()
  OR private.is_faculty_assigned_to_offering(offering_id)
  OR (status IN ('published', 'closed') AND private.is_student_enrolled_in_offering(offering_id))
);

DROP POLICY IF EXISTS "tasks_write" ON public.tasks;
CREATE POLICY "tasks_write" ON public.tasks
FOR ALL TO authenticated
USING (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id))
WITH CHECK (private.is_admin() OR private.is_faculty_assigned_to_offering(offering_id));

DROP POLICY IF EXISTS "task_attachments_select" ON public.task_attachments;
CREATE POLICY "task_attachments_select" ON public.task_attachments
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = task_id
      AND (
        private.is_admin()
        OR private.is_faculty_assigned_to_offering(t.offering_id)
        OR (t.status IN ('published', 'closed') AND private.is_student_enrolled_in_offering(t.offering_id))
      )
  )
);

DROP POLICY IF EXISTS "task_attachments_write" ON public.task_attachments;
CREATE POLICY "task_attachments_write" ON public.task_attachments
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = task_id
      AND (private.is_admin() OR private.is_faculty_assigned_to_offering(t.offering_id))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = task_id
      AND (private.is_admin() OR private.is_faculty_assigned_to_offering(t.offering_id))
  )
);

-- ============================================================================
-- SUBMISSIONS, FILES, AND REVIEWS
-- ============================================================================
DROP POLICY IF EXISTS "task_submissions_select" ON public.task_submissions;
CREATE POLICY "task_submissions_select" ON public.task_submissions
FOR SELECT TO authenticated
USING (
  private.is_admin()
  OR (
    student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id
        AND private.is_student_enrolled_in_offering(t.offering_id)
    )
  )
  OR EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = task_id
      AND private.is_faculty_assigned_to_offering(t.offering_id)
  )
);

DROP POLICY IF EXISTS "task_submissions_insert_student" ON public.task_submissions;
CREATE POLICY "task_submissions_insert_student" ON public.task_submissions
FOR INSERT TO authenticated
WITH CHECK (
  student_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = task_id
      AND t.status = 'published'
      AND private.is_student_enrolled_in_offering(t.offering_id)
  )
);

DROP POLICY IF EXISTS "task_submissions_faculty_admin_update" ON public.task_submissions;
CREATE POLICY "task_submissions_faculty_admin_update" ON public.task_submissions
FOR UPDATE TO authenticated
USING (
  private.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = task_id AND private.is_faculty_assigned_to_offering(t.offering_id)
  )
)
WITH CHECK (
  private.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = task_id AND private.is_faculty_assigned_to_offering(t.offering_id)
  )
);

DROP POLICY IF EXISTS "submission_files_select" ON public.submission_files;
CREATE POLICY "submission_files_select" ON public.submission_files
FOR SELECT TO authenticated
USING (private.can_access_submission(submission_id));

DROP POLICY IF EXISTS "submission_files_insert_student" ON public.submission_files;
CREATE POLICY "submission_files_insert_student" ON public.submission_files
FOR INSERT TO authenticated
WITH CHECK (
  uploaded_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.task_submissions ts
    JOIN public.tasks t ON t.id = ts.task_id
    WHERE ts.id = submission_id
      AND ts.student_id = auth.uid()
      AND private.is_student_enrolled_in_offering(t.offering_id)
  )
);

DROP POLICY IF EXISTS "submission_reviews_select" ON public.submission_reviews;
CREATE POLICY "submission_reviews_select" ON public.submission_reviews
FOR SELECT TO authenticated
USING (private.can_access_submission(submission_id));

DROP POLICY IF EXISTS "submission_reviews_faculty_admin_write" ON public.submission_reviews;
CREATE POLICY "submission_reviews_faculty_admin_write" ON public.submission_reviews
FOR ALL TO authenticated
USING (
  private.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.task_submissions ts
    JOIN public.tasks t ON t.id = ts.task_id
    WHERE ts.id = submission_id AND private.is_faculty_assigned_to_offering(t.offering_id)
  )
)
WITH CHECK (
  evaluator_id = auth.uid()
  AND (
    private.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.task_submissions ts
      JOIN public.tasks t ON t.id = ts.task_id
      WHERE ts.id = submission_id AND private.is_faculty_assigned_to_offering(t.offering_id)
    )
  )
);

-- ============================================================================
-- NOTIFICATIONS, ANNOUNCEMENTS, AND AUDIT LOGS
-- ============================================================================
DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications
FOR SELECT TO authenticated
USING ((recipient_id = auth.uid() AND private.is_active_user()) OR private.is_admin());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
FOR UPDATE TO authenticated
USING (recipient_id = auth.uid() AND private.is_active_user())
WITH CHECK (recipient_id = auth.uid() AND private.is_active_user());

DROP POLICY IF EXISTS "announcements_select" ON public.announcements;
CREATE POLICY "announcements_select" ON public.announcements
FOR SELECT TO authenticated
USING (
  private.is_admin()
  OR (created_by = auth.uid() AND private.is_active_user())
  OR private.can_access_announcement(id)
);

DROP POLICY IF EXISTS "announcements_write" ON public.announcements;
CREATE POLICY "announcements_write" ON public.announcements
FOR ALL TO authenticated
USING (
  private.is_admin()
  OR (private.is_faculty() AND created_by = auth.uid() AND scope = 'offering')
)
WITH CHECK (
  private.is_admin()
  OR (private.is_faculty() AND created_by = auth.uid() AND scope = 'offering')
);

DROP POLICY IF EXISTS "announcement_targets_select" ON public.announcement_targets;
CREATE POLICY "announcement_targets_select" ON public.announcement_targets
FOR SELECT TO authenticated
USING (private.can_access_announcement(announcement_id));

DROP POLICY IF EXISTS "announcement_targets_write" ON public.announcement_targets;
CREATE POLICY "announcement_targets_write" ON public.announcement_targets
FOR ALL TO authenticated
USING (
  private.is_admin()
  OR (offering_id IS NOT NULL AND private.is_faculty_assigned_to_offering(offering_id))
)
WITH CHECK (
  private.is_admin()
  OR (offering_id IS NOT NULL AND private.is_faculty_assigned_to_offering(offering_id))
);

DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
FOR SELECT TO authenticated
USING (private.is_admin());
