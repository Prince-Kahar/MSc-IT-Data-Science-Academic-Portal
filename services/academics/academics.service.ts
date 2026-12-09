import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AcademicYear,
  AccountStatus,
  Cohort,
  Program,
  ProgramSemester,
  Subject,
} from "@/types/database";

export async function getAdminDashboardStats() {
  const admin = createAdminClient();

  const [
    studentRolesRes,
    facultyRolesRes,
    pendingProfilesRes,
    programsRes,
    academicYearsRes,
    semestersRes,
    cohortsRes,
    subjectsRes,
    offeringsRes,
    facultyAssignmentsRes,
    tasksRes,
    submissionsRes,
    reviewsRes,
    recentRegsRes,
    recentAuditRes,
    programEnrollmentsRes,
  ] = await Promise.all([
    admin.from("user_roles").select("user_id").eq("role", "student"),
    admin.from("user_roles").select("user_id").eq("role", "faculty"),
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("account_status", "pending_approval"),
    admin.from("programs").select("id, code, name").eq("is_active", true),
    admin.from("academic_years").select("id", { count: "exact", head: true }),
    admin.from("program_semesters").select("id", { count: "exact", head: true }),
    admin
      .from("cohorts")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    admin.from("subjects").select("id", { count: "exact", head: true }),
    admin.from("subject_offerings").select("id", { count: "exact", head: true }),
    admin
      .from("faculty_subject_assignments")
      .select("id", { count: "exact", head: true }),
    admin.from("tasks").select("id", { count: "exact", head: true }),
    admin
      .from("task_submissions")
      .select("id, status", { count: "exact" })
      .in("status", ["submitted", "resubmitted", "under_review", "late"]),
    admin.from("submission_reviews").select("id", { count: "exact", head: true }),
    admin
      .from("profiles")
      .select(
        "id, full_name, email, account_status, created_at, student_program_enrollments!student_program_enrollments_student_id_fkey(program_id, cohort_id, programs(name, code), cohorts(name))"
      )
      .order("created_at", { ascending: false })
      .limit(6),
    admin
      .from("audit_logs")
      .select("id, action, entity_type, entity_id, metadata, created_at, actor:profiles(full_name, email)")
      .order("created_at", { ascending: false })
      .limit(8),
    admin
      .from("student_program_enrollments")
      .select("program_id, status")
      .eq("status", "active"),
  ]);

  const programs = (programsRes.data ?? []) as Array<{ id: string; code: string; name: string }>;
  const mscItProgram = programs.find((p) => p.code === "MSC_IT");
  const mscDsProgram = programs.find((p) => p.code === "MSC_DS");

  const activeEnrollments = programEnrollmentsRes.data ?? [];
  const mscItCount = mscItProgram
    ? activeEnrollments.filter((e) => e.program_id === mscItProgram.id).length
    : 0;
  const mscDsCount = mscDsProgram
    ? activeEnrollments.filter((e) => e.program_id === mscDsProgram.id).length
    : 0;

  return {
    totalStudents: studentRolesRes.data?.length ?? 0,
    totalFaculty: facultyRolesRes.data?.length ?? 0,
    mscItStudents: mscItCount,
    mscDsStudents: mscDsCount,
    pendingRegistrations: pendingProfilesRes.count ?? 0,
    programsCount: programs.length,
    academicYearsCount: academicYearsRes.count ?? 0,
    semestersCount: semestersRes.count ?? 0,
    activeCohorts: cohortsRes.count ?? 0,
    totalSubjects: subjectsRes.count ?? 0,
    offeringsCount: offeringsRes.count ?? 0,
    facultyAssignmentsCount: facultyAssignmentsRes.count ?? 0,
    totalPracticals: tasksRes.count ?? 0,
    pendingEvaluations: submissionsRes.count ?? 0,
    totalReviews: reviewsRes.count ?? 0,
    recentRegistrations: recentRegsRes.data ?? [],
    recentActivity: recentAuditRes.data ?? [],
  };
}

export async function getAllPrograms(): Promise<Program[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("programs")
    .select("*")
    .order("name", { ascending: true });
  return (data ?? []) as Program[];
}

export async function getAllAcademicYears(): Promise<AcademicYear[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("academic_years")
    .select("*")
    .order("starts_on", { ascending: false });
  return (data ?? []) as AcademicYear[];
}

export async function getAllCohorts(): Promise<
  Array<Cohort & { program: { id: string; name: string; code: string } | null }>
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("cohorts")
    .select("*, program:programs(id, name, code)")
    .order("admission_year", { ascending: false });
  return (data ?? []) as Array<
    Cohort & { program: { id: string; name: string; code: string } | null }
  >;
}

export async function getAllSemesters(): Promise<
  Array<ProgramSemester & { program: { id: string; name: string; code: string } | null }>
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("program_semesters")
    .select("*, program:programs(id, name, code)")
    .order("semester_number", { ascending: true });
  return (data ?? []) as Array<
    ProgramSemester & { program: { id: string; name: string; code: string } | null }
  >;
}

export async function getAllSubjects(): Promise<
  Array<
    Subject & {
      program: { id: string; name: string; code: string } | null;
      offerings?: Array<{ id: string }>;
    }
  >
> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("subjects")
    .select("*, program:programs(id, name, code), offerings:subject_offerings(id)")
    .order("code", { ascending: true });
  return (data ?? []) as Array<
    Subject & {
      program: { id: string; name: string; code: string } | null;
      offerings?: Array<{ id: string }>;
    }
  >;
}

export async function getAllOfferings() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("subject_offerings")
    .select(
      `
      *,
      subject:subjects(id, code, title, credits),
      program:programs(id, code, name),
      cohort:cohorts(id, name, admission_year),
      semester:program_semesters(id, semester_number, title),
      academic_year:academic_years(id, label, is_current),
      faculty_assignments:faculty_subject_assignments(id, is_primary, faculty:profiles!faculty_subject_assignments_faculty_id_fkey(id, full_name, email)),
      student_enrollments:student_subject_enrollments(id, status, student:profiles!student_subject_enrollments_student_id_fkey(id, full_name, email))
      `
    )
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getStudentsWithDetails(filters?: {
  status?: AccountStatus | "all";
  programId?: string;
  cohortId?: string;
  search?: string;
}) {
  const admin = createAdminClient();
  const { data: roleRows } = await admin
    .from("user_roles")
    .select("user_id")
    .eq("role", "student");

  const studentIds = (roleRows ?? []).map((r) => r.user_id);
  if (studentIds.length === 0) return [];

  let query = admin
    .from("profiles")
    .select(
      `
      *,
      program_enrollments:student_program_enrollments!student_program_enrollments_student_id_fkey(
        id, status, roll_number, program_id, cohort_id,
        program:programs(id, code, name),
        cohort:cohorts(id, name, admission_year)
      ),
      subject_enrollments:student_subject_enrollments!student_subject_enrollments_student_id_fkey(id, status, offering_id)
      `
    )
    .in("id", studentIds)
    .order("created_at", { ascending: false });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("account_status", filters.status);
  }

  const { data } = await query;
  let rows = data ?? [];

  if (filters?.programId) {
    rows = rows.filter((row) =>
      (row.program_enrollments ?? []).some(
        (e: { program_id: string }) => e.program_id === filters.programId
      )
    );
  }

  if (filters?.cohortId) {
    rows = rows.filter((row) =>
      (row.program_enrollments ?? []).some(
        (e: { cohort_id: string }) => e.cohort_id === filters.cohortId
      )
    );
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.phone ?? "").toLowerCase().includes(q)
    );
  }

  return rows;
}

export async function getFacultyMembers(search?: string) {
  const admin = createAdminClient();
  const { data: roleRows } = await admin
    .from("user_roles")
    .select("user_id")
    .eq("role", "faculty");

  const facultyIds = (roleRows ?? []).map((r) => r.user_id);
  if (facultyIds.length === 0) return [];

  const { data } = await admin
    .from("profiles")
    .select(
      `
      *,
      assignments:faculty_subject_assignments!faculty_subject_assignments_faculty_id_fkey(
        id, is_primary, offering_id,
        offering:subject_offerings(
          id, section,
          subject:subjects(code, title),
          cohort:cohorts(name),
          semester:program_semesters(title)
        )
      )
      `
    )
    .in("id", facultyIds)
    .order("created_at", { ascending: false });

  let rows = data ?? [];
  if (search) {
    const q = search.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q)
    );
  }
  return rows;
}

export async function getAdminReportsData() {
  const admin = createAdminClient();
  const [offeringsRes, unitsRes, tasksRes, submissionsRes] = await Promise.all([
    admin
      .from("subject_offerings")
      .select(
        `
        id, section,
        subject:subjects(code, title),
        program:programs(code, name),
        cohort:cohorts(name),
        semester:program_semesters(title),
        academic_year:academic_years(label),
        student_enrollments:student_subject_enrollments(id, status)
        `
      ),
    admin.from("subject_units").select("id, offering_id, status"),
    admin.from("tasks").select("id, offering_id, status"),
    admin
      .from("task_submissions")
      .select("id, task_id, status, is_late, task:tasks(offering_id), reviews:submission_reviews(marks_awarded, decision)"),
  ]);

  const offerings = offeringsRes.data ?? [];
  const units = unitsRes.data ?? [];
  const tasks = tasksRes.data ?? [];
  const submissions = submissionsRes.data ?? [];

  return offerings.map((off) => {
    const offUnits = units.filter((u) => u.offering_id === off.id);
    const completedUnits = offUnits.filter((u) => u.status === "completed").length;
    const offTasks = tasks.filter((t) => t.offering_id === off.id);
    const publishedTasks = offTasks.filter((t) => t.status === "published").length;
    const offSubs = submissions.filter((s) => {
      const taskObj = Array.isArray(s.task) ? s.task[0] : s.task;
      return taskObj?.offering_id === off.id;
    });
    const gradedSubs = offSubs.filter((s) => s.status === "graded").length;
    const pendingSubs = offSubs.filter((s) =>
      ["submitted", "resubmitted", "under_review", "late"].includes(s.status)
    ).length;

    const subject = Array.isArray(off.subject) ? off.subject[0] : off.subject;
    const program = Array.isArray(off.program) ? off.program[0] : off.program;
    const cohort = Array.isArray(off.cohort) ? off.cohort[0] : off.cohort;
    const semester = Array.isArray(off.semester) ? off.semester[0] : off.semester;
    const academicYear = Array.isArray(off.academic_year) ? off.academic_year[0] : off.academic_year;
    const activeStudents = (off.student_enrollments ?? []).filter(
      (e: { status: string }) => e.status === "active"
    ).length;

    return {
      offeringId: off.id,
      subjectCode: subject?.code ?? "—",
      subjectTitle: subject?.title ?? "—",
      programName: program?.name ?? "—",
      cohortName: cohort?.name ?? "—",
      semesterTitle: semester?.title ?? "—",
      academicYear: academicYear?.label ?? "—",
      activeStudents,
      totalUnits: offUnits.length,
      completedUnits,
      publishedTasks,
      totalSubmissions: offSubs.length,
      gradedSubmissions: gradedSubs,
      pendingEvaluations: pendingSubs,
    };
  });
}
