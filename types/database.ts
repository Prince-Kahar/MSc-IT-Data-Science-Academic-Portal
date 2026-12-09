export type AppRole = "admin" | "faculty" | "student";

export type AccountStatus =
  | "pending_approval"
  | "active"
  | "rejected"
  | "suspended";

export type EnrollmentStatus =
  | "pending"
  | "active"
  | "completed"
  | "withdrawn"
  | "rejected";

export type UnitStatus = "not_started" | "in_progress" | "completed";

export type TaskStatus = "draft" | "published" | "closed" | "archived";

export type SubmissionStatus =
  | "submitted"
  | "under_review"
  | "revision_requested"
  | "resubmitted"
  | "reviewed"
  | "graded"
  | "late";

export type AnnouncementScope = "global" | "program" | "cohort" | "offering";

export type MaterialType =
  | "lecture_note"
  | "pdf"
  | "ppt"
  | "reference"
  | "code_sample"
  | "other";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_path: string | null;
  account_status: AccountStatus;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRow {
  id: string;
  user_id: string;
  role: AppRole;
  assigned_by: string | null;
  created_at: string;
}

export interface Program {
  id: string;
  code: string;
  name: string;
  description: string | null;
  duration_semesters: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AcademicYear {
  id: string;
  label: string;
  starts_on: string;
  ends_on: string;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

export interface Cohort {
  id: string;
  program_id: string;
  name: string;
  admission_year: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProgramSemester {
  id: string;
  program_id: string;
  semester_number: number;
  title: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  program_id: string;
  code: string;
  title: string;
  description: string | null;
  credits: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubjectOffering {
  id: string;
  subject_id: string;
  program_id: string;
  cohort_id: string;
  program_semester_id: string;
  academic_year_id: string;
  section: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentProgramEnrollment {
  id: string;
  student_id: string;
  program_id: string;
  cohort_id: string;
  roll_number: string | null;
  status: EnrollmentStatus;
  enrolled_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FacultySubjectAssignment {
  id: string;
  faculty_id: string;
  offering_id: string;
  is_primary: boolean;
  assigned_by: string | null;
  assigned_at: string;
}

export interface StudentSubjectEnrollment {
  id: string;
  student_id: string;
  offering_id: string;
  status: EnrollmentStatus;
  enrolled_by: string | null;
  enrolled_at: string;
}

export interface SyllabusDocument {
  id: string;
  offering_id: string;
  title: string;
  version: string;
  description: string | null;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_by: string;
  is_current: boolean;
  created_at: string;
}

export interface SubjectUnit {
  id: string;
  offering_id: string;
  unit_number: number;
  title: string;
  description: string | null;
  status: UnitStatus;
  started_at: string | null;
  completed_at: string | null;
  completed_by: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LearningMaterial {
  id: string;
  offering_id: string;
  unit_id: string;
  title: string;
  description: string | null;
  material_type: MaterialType;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  is_published: boolean;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export interface PracticalTask {
  id: string;
  offering_id: string;
  unit_id: string;
  title: string;
  description: string;
  instructions: string | null;
  allowed_formats: string[];
  max_marks: number;
  max_attempts: number;
  allow_late_submission: boolean;
  status: TaskStatus;
  published_at: string | null;
  due_at: string;
  closed_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TaskAttachment {
  id: string;
  task_id: string;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_by: string;
  created_at: string;
}

export interface TaskSubmission {
  id: string;
  task_id: string;
  student_id: string;
  attempt_number: number;
  notes: string | null;
  status: SubmissionStatus;
  is_late: boolean;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}

export interface SubmissionFile {
  id: string;
  submission_id: string;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_by: string;
  created_at: string;
}

export interface SubmissionReview {
  id: string;
  submission_id: string;
  evaluator_id: string;
  marks_awarded: number | null;
  feedback: string;
  decision: SubmissionStatus;
  evaluated_at: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  recipient_id: string;
  title: string;
  message: string;
  category: string;
  link_url: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  scope: AnnouncementScope;
  is_pinned: boolean;
  is_published: boolean;
  created_by: string;
  published_at: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AuthContext {
  userId: string;
  email: string;
  emailConfirmed: boolean;
  profile: Profile;
  role: AppRole;
}
