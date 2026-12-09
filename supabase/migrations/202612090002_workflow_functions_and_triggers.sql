-- 0002_workflow_functions_and_triggers.sql
-- Non-exposed private schema for SECURITY DEFINER helpers, business rule triggers, and transactional RPCs

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- ============================================================================
-- AUTHORIZATION HELPER FUNCTIONS (private schema, fixed search_path)
-- ============================================================================
CREATE OR REPLACE FUNCTION private.is_active_user(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = uid
      AND p.account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION private.has_role(target_role public.app_role, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.id
    WHERE p.id = uid
      AND p.account_status = 'active'
      AND ur.role = target_role
  );
$$;

CREATE OR REPLACE FUNCTION private.is_admin(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.has_role('admin'::public.app_role, uid);
$$;

CREATE OR REPLACE FUNCTION private.is_faculty(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.has_role('faculty'::public.app_role, uid);
$$;

CREATE OR REPLACE FUNCTION private.is_student(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.has_role('student'::public.app_role, uid);
$$;

CREATE OR REPLACE FUNCTION private.is_faculty_assigned_to_offering(p_offering_id uuid, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.is_faculty(uid) AND EXISTS (
    SELECT 1
    FROM public.faculty_subject_assignments fsa
    WHERE fsa.offering_id = p_offering_id
      AND fsa.faculty_id = uid
  );
$$;

CREATE OR REPLACE FUNCTION private.is_student_enrolled_in_offering(p_offering_id uuid, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.is_student(uid) AND EXISTS (
    SELECT 1
    FROM public.student_subject_enrollments sse
    WHERE sse.offering_id = p_offering_id
      AND sse.student_id = uid
      AND sse.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION private.can_access_offering(p_offering_id uuid, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    private.is_admin(uid)
    OR private.is_faculty_assigned_to_offering(p_offering_id, uid)
    OR private.is_student_enrolled_in_offering(p_offering_id, uid);
$$;

CREATE OR REPLACE FUNCTION private.can_access_submission(p_submission_id uuid, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.task_submissions ts
    JOIN public.tasks t ON t.id = ts.task_id
    WHERE ts.id = p_submission_id
      AND (
        private.is_admin(uid)
        OR (ts.student_id = uid AND private.is_student_enrolled_in_offering(t.offering_id, uid))
        OR private.is_faculty_assigned_to_offering(t.offering_id, uid)
      )
  );
$$;

CREATE OR REPLACE FUNCTION private.can_access_announcement(p_announcement_id uuid, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.announcements a
    WHERE a.id = p_announcement_id
      AND (
        private.is_admin(uid)
        OR (a.created_by = uid AND private.is_active_user(uid))
        OR (
          a.is_published = true
          AND private.is_active_user(uid)
          AND (
            a.scope = 'global'
            OR EXISTS (
              SELECT 1
              FROM public.announcement_targets at
              WHERE at.announcement_id = a.id
                AND (
                  (at.offering_id IS NOT NULL AND private.can_access_offering(at.offering_id, uid))
                  OR (
                    at.program_id IS NOT NULL AND EXISTS (
                      SELECT 1 FROM public.student_program_enrollments spe
                      WHERE spe.student_id = uid AND spe.program_id = at.program_id AND spe.status = 'active'
                    )
                  )
                  OR (
                    at.cohort_id IS NOT NULL AND EXISTS (
                      SELECT 1 FROM public.student_program_enrollments spe
                      WHERE spe.student_id = uid AND spe.cohort_id = at.cohort_id AND spe.status = 'active'
                    )
                  )
                )
            )
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION private.faculty_shares_student(p_student_id uuid, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.is_faculty(uid) AND EXISTS (
    SELECT 1
    FROM public.faculty_subject_assignments fsa
    JOIN public.student_subject_enrollments sse ON sse.offering_id = fsa.offering_id
    WHERE fsa.faculty_id = uid
      AND sse.student_id = p_student_id
  );
$$;

CREATE OR REPLACE FUNCTION private.student_shares_faculty(p_faculty_id uuid, uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.is_student(uid) AND EXISTS (
    SELECT 1
    FROM public.student_subject_enrollments sse
    JOIN public.faculty_subject_assignments fsa ON fsa.offering_id = sse.offering_id
    WHERE sse.student_id = uid
      AND sse.status = 'active'
      AND fsa.faculty_id = p_faculty_id
  );
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA private TO authenticated, service_role;

-- ============================================================================
-- AUTH SIGNUP PROVISIONING TRIGGER (PUBLIC REGISTRATION = STUDENT ONLY)
-- ============================================================================
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_admin_created boolean;
  v_full_name text;
  v_phone text;
  v_program_id uuid;
  v_cohort_id uuid;
BEGIN
  v_is_admin_created := COALESCE((NEW.raw_app_meta_data ->> 'created_by_admin')::boolean, false);
  v_full_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(COALESCE(NEW.email, 'User'), '@', 1));
  v_phone := NULLIF(trim(NEW.raw_user_meta_data ->> 'phone'), '');

  INSERT INTO public.profiles (id, email, full_name, phone, account_status)
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    v_full_name,
    v_phone,
    CASE WHEN v_is_admin_created THEN 'active'::public.account_status ELSE 'pending_approval'::public.account_status END
  )
  ON CONFLICT (id) DO NOTHING;

  IF NOT v_is_admin_created THEN
    -- Security invariant: public signups can ONLY ever receive the 'student' role.
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'student'::public.app_role)
    ON CONFLICT (user_id) DO NOTHING;

    BEGIN
      v_program_id := NULLIF(NEW.raw_user_meta_data ->> 'program_id', '')::uuid;
      v_cohort_id := NULLIF(NEW.raw_user_meta_data ->> 'cohort_id', '')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      v_program_id := NULL;
      v_cohort_id := NULL;
    END;

    IF v_program_id IS NOT NULL AND v_cohort_id IS NOT NULL THEN
      IF EXISTS (
        SELECT 1 FROM public.cohorts c
        JOIN public.programs pr ON pr.id = c.program_id
        WHERE c.id = v_cohort_id AND c.program_id = v_program_id AND c.is_active = true AND pr.is_active = true
      ) THEN
        INSERT INTO public.student_program_enrollments (student_id, program_id, cohort_id, status)
        VALUES (NEW.id, v_program_id, v_cohort_id, 'pending'::public.enrollment_status)
        ON CONFLICT (student_id, program_id, cohort_id) DO NOTHING;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION private.handle_new_auth_user();

-- ============================================================================
-- PROFILE SELF-MODIFICATION GUARD
-- ============================================================================
CREATE OR REPLACE FUNCTION private.guard_profile_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Allow service_role (auth.uid() IS NULL) and active admins
  IF auth.uid() IS NOT NULL AND NOT private.is_admin(auth.uid()) THEN
    IF NEW.account_status IS DISTINCT FROM OLD.account_status
       OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
       OR NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason
       OR NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Unauthorized profile field modification';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_updates ON public.profiles;
CREATE TRIGGER trg_guard_profile_updates
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION private.guard_profile_updates();

-- ============================================================================
-- UNIT COMPLETION & TASK PUBLISHING BUSINESS RULES (DB-LEVEL ENFORCEMENT)
-- ============================================================================
CREATE OR REPLACE FUNCTION private.enforce_unit_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_published_count integer;
BEGIN
  IF NEW.status = 'in_progress' AND OLD.status = 'not_started' THEN
    NEW.started_at := COALESCE(NEW.started_at, now());
  END IF;

  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    NEW.started_at := COALESCE(NEW.started_at, now());
    NEW.completed_at := now();
    NEW.completed_by := COALESCE(auth.uid(), NEW.completed_by);
  END IF;

  -- Prevent reverting a completed unit while published tasks exist for it
  IF OLD.status = 'completed' AND NEW.status IN ('not_started', 'in_progress') THEN
    SELECT COUNT(*) INTO v_published_count
    FROM public.tasks t
    WHERE t.unit_id = OLD.id
      AND t.status = 'published';

    IF v_published_count > 0 THEN
      RAISE EXCEPTION 'Cannot revert unit to incomplete while % published task(s) exist. Close or archive published tasks first.', v_published_count;
    END IF;

    NEW.completed_at := NULL;
    NEW.completed_by := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_unit_status_transition ON public.subject_units;
CREATE TRIGGER trg_enforce_unit_status_transition
BEFORE UPDATE ON public.subject_units
FOR EACH ROW EXECUTE FUNCTION private.enforce_unit_status_transition();

CREATE OR REPLACE FUNCTION private.enforce_task_unit_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_unit_offering_id uuid;
  v_unit_status public.unit_status;
BEGIN
  SELECT su.offering_id, su.status
  INTO v_unit_offering_id, v_unit_status
  FROM public.subject_units su
  WHERE su.id = NEW.unit_id;

  IF v_unit_offering_id IS NULL THEN
    RAISE EXCEPTION 'Referenced academic unit does not exist';
  END IF;

  IF v_unit_offering_id IS DISTINCT FROM NEW.offering_id THEN
    RAISE EXCEPTION 'Task unit must belong to the selected subject offering';
  END IF;

  IF NEW.status = 'published' THEN
    IF v_unit_status IS DISTINCT FROM 'completed' THEN
      RAISE EXCEPTION 'Tasks cannot be published until the corresponding academic unit is marked as completed';
    END IF;
    NEW.published_at := COALESCE(NEW.published_at, now());
  END IF;

  IF NEW.status = 'closed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'closed') THEN
    NEW.closed_at := COALESCE(NEW.closed_at, now());
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_task_unit_completion ON public.tasks;
CREATE TRIGGER trg_enforce_task_unit_completion
BEFORE INSERT OR UPDATE ON public.tasks
FOR EACH ROW EXECUTE FUNCTION private.enforce_task_unit_completion();

-- ============================================================================
-- SUBMISSION & EVALUATION INTEGRITY TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION private.enforce_submission_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_task record;
  v_max_attempt integer;
BEGIN
  SELECT t.id, t.offering_id, t.status, t.due_at, t.allow_late_submission, t.max_attempts
  INTO v_task
  FROM public.tasks t
  WHERE t.id = NEW.task_id;

  IF v_task.id IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF v_task.status IS DISTINCT FROM 'published' THEN
    RAISE EXCEPTION 'Submissions are only accepted for published tasks';
  END IF;

  IF NOT private.is_student_enrolled_in_offering(v_task.offering_id, NEW.student_id) THEN
    RAISE EXCEPTION 'Student is not actively enrolled in this subject offering';
  END IF;

  SELECT COALESCE(MAX(ts.attempt_number), 0)
  INTO v_max_attempt
  FROM public.task_submissions ts
  WHERE ts.task_id = NEW.task_id
    AND ts.student_id = NEW.student_id;

  IF NEW.attempt_number IS DISTINCT FROM (v_max_attempt + 1) THEN
    RAISE EXCEPTION 'Invalid submission attempt number. Expected attempt %', (v_max_attempt + 1);
  END IF;

  IF NEW.attempt_number > v_task.max_attempts THEN
    RAISE EXCEPTION 'Maximum submission attempts (%) reached for this task', v_task.max_attempts;
  END IF;

  IF now() > v_task.due_at THEN
    IF NOT v_task.allow_late_submission THEN
      RAISE EXCEPTION 'Submission deadline has passed and late submissions are disabled';
    END IF;
    NEW.is_late := true;
    NEW.status := 'late'::public.submission_status;
  ELSE
    NEW.is_late := false;
    NEW.status := CASE
      WHEN NEW.attempt_number > 1 THEN 'resubmitted'::public.submission_status
      ELSE 'submitted'::public.submission_status
    END;
  END IF;

  NEW.submitted_at := COALESCE(NEW.submitted_at, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_submission_rules ON public.task_submissions;
CREATE TRIGGER trg_enforce_submission_rules
BEFORE INSERT ON public.task_submissions
FOR EACH ROW EXECUTE FUNCTION private.enforce_submission_rules();

CREATE OR REPLACE FUNCTION private.notify_faculty_on_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_task_title text;
  v_offering_id uuid;
  v_student_name text;
BEGIN
  SELECT t.title, t.offering_id INTO v_task_title, v_offering_id
  FROM public.tasks t WHERE t.id = NEW.task_id;

  SELECT p.full_name INTO v_student_name
  FROM public.profiles p WHERE p.id = NEW.student_id;

  INSERT INTO public.notifications (recipient_id, title, message, category, link_url)
  SELECT
    fsa.faculty_id,
    CASE WHEN NEW.attempt_number > 1 THEN 'Practical Resubmitted' ELSE 'New Practical Submission' END,
    format('%s submitted attempt #%s for "%s".', COALESCE(v_student_name, 'A student'), NEW.attempt_number, v_task_title),
    'submission',
    format('/faculty/submissions/%s', NEW.id)
  FROM public.faculty_subject_assignments fsa
  WHERE fsa.offering_id = v_offering_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_faculty_on_submission ON public.task_submissions;
CREATE TRIGGER trg_notify_faculty_on_submission
AFTER INSERT ON public.task_submissions
FOR EACH ROW EXECUTE FUNCTION private.notify_faculty_on_submission();

CREATE OR REPLACE FUNCTION private.enforce_review_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_max_marks numeric(6,2);
BEGIN
  SELECT t.max_marks INTO v_max_marks
  FROM public.task_submissions ts
  JOIN public.tasks t ON t.id = ts.task_id
  WHERE ts.id = NEW.submission_id;

  IF v_max_marks IS NULL THEN
    RAISE EXCEPTION 'Submission or parent task not found';
  END IF;

  IF NEW.marks_awarded IS NOT NULL AND NEW.marks_awarded > v_max_marks THEN
    RAISE EXCEPTION 'Awarded marks (%) cannot exceed maximum task marks (%)', NEW.marks_awarded, v_max_marks;
  END IF;

  NEW.evaluated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_review_rules ON public.submission_reviews;
CREATE TRIGGER trg_enforce_review_rules
BEFORE INSERT OR UPDATE ON public.submission_reviews
FOR EACH ROW EXECUTE FUNCTION private.enforce_review_rules();

CREATE OR REPLACE FUNCTION private.sync_submission_after_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_student_id uuid;
  v_task_id uuid;
  v_task_title text;
BEGIN
  UPDATE public.task_submissions
  SET status = NEW.decision,
      updated_at = now()
  WHERE id = NEW.submission_id
  RETURNING student_id, task_id INTO v_student_id, v_task_id;

  SELECT t.title INTO v_task_title FROM public.tasks t WHERE t.id = v_task_id;

  INSERT INTO public.notifications (recipient_id, title, message, category, link_url)
  VALUES (
    v_student_id,
    CASE
      WHEN NEW.decision = 'revision_requested' THEN 'Revision Requested'
      WHEN NEW.decision = 'graded' THEN 'Practical Graded'
      ELSE 'Submission Reviewed'
    END,
    format('Your submission for "%s" has been updated (%s).', COALESCE(v_task_title, 'Practical'), replace(NEW.decision::text, '_', ' ')),
    'evaluation',
    format('/student/practicals/%s', v_task_id)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_submission_after_review ON public.submission_reviews;
CREATE TRIGGER trg_sync_submission_after_review
AFTER INSERT ON public.submission_reviews
FOR EACH ROW EXECUTE FUNCTION private.sync_submission_after_review();

CREATE OR REPLACE FUNCTION private.notify_students_on_material()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_subject_title text;
BEGIN
  IF NEW.is_published THEN
    SELECT s.title INTO v_subject_title
    FROM public.subject_offerings so
    JOIN public.subjects s ON s.id = so.subject_id
    WHERE so.id = NEW.offering_id;

    INSERT INTO public.notifications (recipient_id, title, message, category, link_url)
    SELECT
      sse.student_id,
      'New Study Material Uploaded',
      format('"%s" was added to %s.', NEW.title, COALESCE(v_subject_title, 'your subject')),
      'material',
      format('/student/subjects/%s', NEW.offering_id)
    FROM public.student_subject_enrollments sse
    WHERE sse.offering_id = NEW.offering_id
      AND sse.status = 'active';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_students_on_material ON public.learning_materials;
CREATE TRIGGER trg_notify_students_on_material
AFTER INSERT ON public.learning_materials
FOR EACH ROW EXECUTE FUNCTION private.notify_students_on_material();

-- ============================================================================
-- TRANSACTIONAL RPCs
-- ============================================================================

-- Public helper for /register page (returns ONLY active programmes & cohorts)
CREATE OR REPLACE FUNCTION public.get_registration_options()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'programs', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', p.id, 'code', p.code, 'name', p.name, 'duration_semesters', p.duration_semesters) ORDER BY p.name)
      FROM public.programs p
      WHERE p.is_active = true
    ), '[]'::jsonb),
    'cohorts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', c.id, 'program_id', c.program_id, 'name', c.name, 'admission_year', c.admission_year) ORDER BY c.admission_year DESC, c.name)
      FROM public.cohorts c
      JOIN public.programs p ON p.id = c.program_id
      WHERE c.is_active = true AND p.is_active = true
    ), '[]'::jsonb)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_registration_options() TO anon, authenticated;

-- Transactional task publishing RPC
CREATE OR REPLACE FUNCTION public.publish_unit_task(p_task_id uuid)
RETURNS public.tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_task public.tasks;
  v_unit_status public.unit_status;
  v_subject_title text;
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT private.is_active_user(v_uid) THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_task
  FROM public.tasks
  WHERE id = p_task_id
  FOR UPDATE;

  IF v_task.id IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF NOT (private.is_admin(v_uid) OR private.is_faculty_assigned_to_offering(v_task.offering_id, v_uid)) THEN
    RAISE EXCEPTION 'Not authorized to publish tasks for this subject offering';
  END IF;

  IF v_task.status = 'published' THEN
    RETURN v_task;
  END IF;

  IF v_task.status IS DISTINCT FROM 'draft' THEN
    RAISE EXCEPTION 'Only draft tasks can be published';
  END IF;

  SELECT su.status INTO v_unit_status
  FROM public.subject_units su
  WHERE su.id = v_task.unit_id
  FOR UPDATE;

  IF v_unit_status IS DISTINCT FROM 'completed' THEN
    RAISE EXCEPTION 'Unit must be marked as completed before publishing a practical assignment';
  END IF;

  UPDATE public.tasks
  SET status = 'published'::public.task_status,
      published_at = COALESCE(published_at, now()),
      updated_at = now()
  WHERE id = p_task_id
  RETURNING * INTO v_task;

  SELECT s.title INTO v_subject_title
  FROM public.subject_offerings so
  JOIN public.subjects s ON s.id = so.subject_id
  WHERE so.id = v_task.offering_id;

  INSERT INTO public.notifications (recipient_id, title, message, category, link_url)
  SELECT
    sse.student_id,
    'New Practical Published',
    format('"%s" in %s is now open for submission.', v_task.title, COALESCE(v_subject_title, 'your subject')),
    'task',
    format('/student/practicals/%s', v_task.id)
  FROM public.student_subject_enrollments sse
  WHERE sse.offering_id = v_task.offering_id
    AND sse.status = 'active';

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_uid,
    'task.published',
    'tasks',
    v_task.id::text,
    jsonb_build_object('offering_id', v_task.offering_id, 'unit_id', v_task.unit_id, 'title', v_task.title)
  );

  RETURN v_task;
END;
$$;

GRANT EXECUTE ON FUNCTION public.publish_unit_task(uuid) TO authenticated;
