import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getFacultyAssignedOfferings(facultyId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("faculty_subject_assignments")
    .select(
      `
      id, is_primary, assigned_at, offering_id,
      offering:subject_offerings(
        id, section, is_active,
        subject:subjects(id, code, title, description, credits),
        program:programs(id, code, name),
        cohort:cohorts(id, name, admission_year),
        semester:program_semesters(id, semester_number, title),
        academic_year:academic_years(id, label),
        units:subject_units(id, unit_number, title, status),
        tasks:tasks(id, status, due_at),
        student_enrollments:student_subject_enrollments(id, status)
      )
      `
    )
    .eq("faculty_id", facultyId)
    .order("assigned_at", { ascending: false });

  return data ?? [];
}

export async function getFacultyDashboardStats(facultyId: string) {
  const supabase = await createClient();
  const assignments = await getFacultyAssignedOfferings(facultyId);

  const offeringIds = assignments.map((a) => a.offering_id);
  if (offeringIds.length === 0) {
    return {
      assignedSubjectsCount: 0,
      activeStudentsCount: 0,
      completedUnitsCount: 0,
      inProgressUnitsCount: 0,
      totalUnitsCount: 0,
      publishedTasksCount: 0,
      pendingSubmissionsCount: 0,
      offerings: [],
      upcomingDeadlines: [],
      recentSubmissions: [],
    };
  }

  let totalUnits = 0;
  let completedUnits = 0;
  let inProgressUnits = 0;
  let publishedTasks = 0;
  const enrolledStudentIds = new Set<string>();
  const taskIds: string[] = [];

  for (const row of assignments) {
    const off = Array.isArray(row.offering) ? row.offering[0] : row.offering;
    if (!off) continue;

    for (const u of off.units ?? []) {
      totalUnits += 1;
      if (u.status === "completed") completedUnits += 1;
      if (u.status === "in_progress") inProgressUnits += 1;
    }

    for (const t of off.tasks ?? []) {
      taskIds.push(t.id);
      if (t.status === "published") publishedTasks += 1;
    }

    for (const e of off.student_enrollments ?? []) {
      if (e.status === "active") enrolledStudentIds.add(e.id);
    }
  }

  const [{ data: upcomingTasks }, { data: recentSubs }] = await Promise.all([
    supabase
      .from("tasks")
      .select(
        "id, title, due_at, status, offering_id, offering:subject_offerings(subject:subjects(code, title))"
      )
      .in("offering_id", offeringIds)
      .eq("status", "published")
      .gte("due_at", new Date().toISOString())
      .order("due_at", { ascending: true })
      .limit(5),
    taskIds.length > 0
      ? supabase
          .from("task_submissions")
          .select(
            `
            id, attempt_number, status, is_late, submitted_at,
            student:profiles!task_submissions_student_id_fkey(id, full_name, email),
            task:tasks(id, title, max_marks, offering:subject_offerings(subject:subjects(code, title)))
            `
          )
          .in("task_id", taskIds)
          .order("submitted_at", { ascending: false })
          .limit(8)
      : Promise.resolve({ data: [] }),
  ]);

  const pendingSubmissionsCount = (recentSubs ?? []).filter((s) =>
    ["submitted", "resubmitted", "under_review", "late"].includes(s.status)
  ).length;

  // Exact count for all pending submissions across assigned tasks
  let exactPendingCount = pendingSubmissionsCount;
  if (taskIds.length > 0) {
    const { count } = await supabase
      .from("task_submissions")
      .select("id", { count: "exact", head: true })
      .in("task_id", taskIds)
      .in("status", ["submitted", "resubmitted", "under_review", "late"]);
    exactPendingCount = count ?? 0;
  }

  return {
    assignedSubjectsCount: assignments.length,
    activeStudentsCount: enrolledStudentIds.size,
    completedUnitsCount: completedUnits,
    inProgressUnitsCount: inProgressUnits,
    totalUnitsCount: totalUnits,
    publishedTasksCount: publishedTasks,
    pendingSubmissionsCount: exactPendingCount,
    offerings: assignments,
    upcomingDeadlines: upcomingTasks ?? [],
    recentSubmissions: recentSubs ?? [],
  };
}

export async function getFacultyOfferingDetail(offeringId: string) {
  const supabase = await createClient();

  const [offeringRes, syllabusRes, unitsRes, materialsRes, tasksRes, enrollmentsRes] =
    await Promise.all([
      supabase
        .from("subject_offerings")
        .select(
          `
          *,
          subject:subjects(*),
          program:programs(*),
          cohort:cohorts(*),
          semester:program_semesters(*),
          academic_year:academic_years(*)
          `
        )
        .eq("id", offeringId)
        .maybeSingle(),
      supabase
        .from("syllabus_documents")
        .select("*")
        .eq("offering_id", offeringId)
        .order("created_at", { ascending: false }),
      supabase
        .from("subject_units")
        .select("*")
        .eq("offering_id", offeringId)
        .order("unit_number", { ascending: true }),
      supabase
        .from("learning_materials")
        .select("*")
        .eq("offering_id", offeringId)
        .order("created_at", { ascending: false }),
      supabase
        .from("tasks")
        .select("*, unit:subject_units(id, unit_number, title, status), attachments:task_attachments(*)")
        .eq("offering_id", offeringId)
        .order("created_at", { ascending: false }),
      supabase
        .from("student_subject_enrollments")
        .select(
          "id, status, enrolled_at, student:profiles!student_subject_enrollments_student_id_fkey(id, full_name, email, phone, account_status)"
        )
        .eq("offering_id", offeringId)
        .order("enrolled_at", { ascending: false }),
    ]);

  return {
    offering: offeringRes.data,
    syllabus: syllabusRes.data ?? [],
    units: unitsRes.data ?? [],
    materials: materialsRes.data ?? [],
    tasks: tasksRes.data ?? [],
    enrollments: enrollmentsRes.data ?? [],
  };
}

export async function getFacultyUnitDetail(unitId: string) {
  const supabase = await createClient();

  const { data: unit } = await supabase
    .from("subject_units")
    .select(
      `
      *,
      offering:subject_offerings(
        id, section,
        subject:subjects(code, title),
        program:programs(name),
        cohort:cohorts(name),
        semester:program_semesters(title)
      )
      `
    )
    .eq("id", unitId)
    .maybeSingle();

  if (!unit) return null;

  const [{ data: materials }, { data: tasks }] = await Promise.all([
    supabase
      .from("learning_materials")
      .select("*")
      .eq("unit_id", unitId)
      .order("created_at", { ascending: false }),
    supabase
      .from("tasks")
      .select("*, attachments:task_attachments(*)")
      .eq("unit_id", unitId)
      .order("created_at", { ascending: false }),
  ]);

  return {
    unit,
    materials: materials ?? [],
    tasks: tasks ?? [],
  };
}

export async function getFacultySubmissions(
  facultyId: string,
  filters?: { status?: string; taskId?: string }
) {
  const supabase = await createClient();
  const assignments = await getFacultyAssignedOfferings(facultyId);
  const offeringIds = assignments.map((a) => a.offering_id);
  if (offeringIds.length === 0) return [];

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id")
    .in("offering_id", offeringIds);

  const taskIds = (tasks ?? []).map((t) => t.id);
  if (taskIds.length === 0) return [];

  let query = supabase
    .from("task_submissions")
    .select(
      `
      *,
      student:profiles!task_submissions_student_id_fkey(id, full_name, email),
      task:tasks(
        id, title, max_marks, due_at, offering_id,
        unit:subject_units(unit_number, title),
        offering:subject_offerings(subject:subjects(code, title), cohort:cohorts(name))
      ),
      files:submission_files(*),
      reviews:submission_reviews(id, marks_awarded, feedback, decision, evaluated_at, evaluator:profiles!submission_reviews_evaluator_id_fkey(full_name))
      `
    )
    .in("task_id", taskIds)
    .order("submitted_at", { ascending: false });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters?.taskId && filters.taskId !== "all") {
    query = query.eq("task_id", filters.taskId);
  }

  const { data } = await query;
  return data ?? [];
}

export async function getFacultySubmissionDetail(submissionId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("task_submissions")
    .select(
      `
      *,
      student:profiles!task_submissions_student_id_fkey(id, full_name, email, phone),
      task:tasks(
        id, title, description, instructions, max_marks, max_attempts, due_at, offering_id,
        unit:subject_units(id, unit_number, title),
        offering:subject_offerings(
          id,
          subject:subjects(code, title),
          program:programs(name),
          cohort:cohorts(name),
          semester:program_semesters(title)
        )
      ),
      files:submission_files(*),
      reviews:submission_reviews(
        id, marks_awarded, feedback, decision, evaluated_at,
        evaluator:profiles!submission_reviews_evaluator_id_fkey(id, full_name, email)
      )
      `
    )
    .eq("id", submissionId)
    .maybeSingle();

  return data;
}
