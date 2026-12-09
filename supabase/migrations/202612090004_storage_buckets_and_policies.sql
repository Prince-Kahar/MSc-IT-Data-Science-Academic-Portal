-- 0004_storage_buckets_and_policies.sql
-- Private Supabase Storage buckets and strict path-based RLS policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'syllabus',
    'syllabus',
    false,
    26214400, -- 25 MB
    ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  ),
  (
    'study-materials',
    'study-materials',
    false,
    52428800, -- 50 MB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/zip',
      'application/x-zip-compressed',
      'text/plain',
      'text/csv',
      'text/markdown',
      'application/json'
    ]
  ),
  (
    'task-attachments',
    'task-attachments',
    false,
    26214400, -- 25 MB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/zip',
      'application/x-zip-compressed',
      'text/plain',
      'text/csv'
    ]
  ),
  (
    'student-submissions',
    'student-submissions',
    false,
    52428800, -- 50 MB
    NULL -- Validated via extension/MIME allowlists in app + signed upload authorization
  ),
  (
    'profile-assets',
    'profile-assets',
    false,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Helper: safely parse first path segment as UUID without throwing on malformed paths
CREATE OR REPLACE FUNCTION private.try_parse_uuid(val text)
RETURNS uuid
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
BEGIN
  RETURN val::uuid;
EXCEPTION WHEN others THEN
  RETURN NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION private.try_parse_uuid(text) TO authenticated, service_role;

-- ============================================================================
-- STORAGE OBJECT POLICIES
-- Path conventions:
--   syllabus/{offering_id}/{file}
--   study-materials/{offering_id}/{unit_id}/{file}
--   task-attachments/{offering_id}/{task_id}/{file}
--   student-submissions/{offering_id}/{task_id}/{student_id}/attempt-{n}/{file}
--   profile-assets/{user_id}/{file}
-- ============================================================================

-- 1. syllabus
DROP POLICY IF EXISTS "syllabus_objects_select" ON storage.objects;
CREATE POLICY "syllabus_objects_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'syllabus'
  AND private.can_access_offering(private.try_parse_uuid((storage.foldername(name))[1]))
);

DROP POLICY IF EXISTS "syllabus_objects_write" ON storage.objects;
CREATE POLICY "syllabus_objects_write" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'syllabus'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
  )
)
WITH CHECK (
  bucket_id = 'syllabus'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
  )
);

-- 2. study-materials
DROP POLICY IF EXISTS "study_materials_objects_select" ON storage.objects;
CREATE POLICY "study_materials_objects_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'study-materials'
  AND private.can_access_offering(private.try_parse_uuid((storage.foldername(name))[1]))
);

DROP POLICY IF EXISTS "study_materials_objects_write" ON storage.objects;
CREATE POLICY "study_materials_objects_write" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'study-materials'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
  )
)
WITH CHECK (
  bucket_id = 'study-materials'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
  )
);

-- 3. task-attachments
DROP POLICY IF EXISTS "task_attachments_objects_select" ON storage.objects;
CREATE POLICY "task_attachments_objects_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'task-attachments'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
    OR EXISTS (
      SELECT 1
      FROM public.task_attachments ta
      JOIN public.tasks t ON t.id = ta.task_id
      WHERE ta.storage_path = name
        AND t.status IN ('published', 'closed')
        AND private.is_student_enrolled_in_offering(t.offering_id)
    )
  )
);

DROP POLICY IF EXISTS "task_attachments_objects_write" ON storage.objects;
CREATE POLICY "task_attachments_objects_write" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'task-attachments'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
  )
)
WITH CHECK (
  bucket_id = 'task-attachments'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
  )
);

-- 4. student-submissions
DROP POLICY IF EXISTS "student_submissions_objects_select" ON storage.objects;
CREATE POLICY "student_submissions_objects_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'student-submissions'
  AND (
    private.is_admin()
    OR private.is_faculty_assigned_to_offering(private.try_parse_uuid((storage.foldername(name))[1]))
    OR (
      private.try_parse_uuid((storage.foldername(name))[3]) = auth.uid()
      AND private.is_student_enrolled_in_offering(private.try_parse_uuid((storage.foldername(name))[1]))
    )
  )
);

DROP POLICY IF EXISTS "student_submissions_objects_insert" ON storage.objects;
CREATE POLICY "student_submissions_objects_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'student-submissions'
  AND private.try_parse_uuid((storage.foldername(name))[3]) = auth.uid()
  AND private.is_student_enrolled_in_offering(private.try_parse_uuid((storage.foldername(name))[1]))
);

-- 5. profile-assets
DROP POLICY IF EXISTS "profile_assets_objects_select" ON storage.objects;
CREATE POLICY "profile_assets_objects_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'profile-assets'
  AND (
    private.is_admin()
    OR (private.try_parse_uuid((storage.foldername(name))[1]) = auth.uid() AND private.is_active_user())
  )
);

DROP POLICY IF EXISTS "profile_assets_objects_write" ON storage.objects;
CREATE POLICY "profile_assets_objects_write" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'profile-assets'
  AND (
    private.is_admin()
    OR (private.try_parse_uuid((storage.foldername(name))[1]) = auth.uid() AND private.is_active_user())
  )
)
WITH CHECK (
  bucket_id = 'profile-assets'
  AND (
    private.is_admin()
    OR (private.try_parse_uuid((storage.foldername(name))[1]) = auth.uid() AND private.is_active_user())
  )
);
