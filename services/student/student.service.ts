import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getStudentProfileAndProgram(studentId: string) {
  const supabase = await createClient();

  const { data: programEnrollment } = await supabase
    .from("student_program_enrollments")
    .select(
      `
      *,
      program:programs(id, code, name, duration_semesters),
      cohort:cohorts(id, name, admission_year)
      `
    )
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return programEnrollment;
}

export async function getStudentEnrolledOfferings(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("student_subject_enrollments")
    .select(
      `
      id, status, enrolled_at, offering_id,
      offering:subject_offerings(
        id, section, is_active,
        subject:subjects(id, code, title, description, credits),
        program:programs(id, code, name),
        cohort:cohorts(id, name),
        semester:program_semesters(id, semester_number, title),
        academic_year:academic_years(id, label),
        faculty_assignments:faculty_subject_assignments(
          is_primary,
          faculty:profiles!faculty_subject_assignments_faculty_id_fkey(id, full_name, email)
        ),
        units:subject_units(id, unit_number, title, status),
        tasks:tasks(id, title, status, due_at, max_marks)
      )
      `
    )
    .eq("student_id", studentId)
    .eq("status", "active")
    .order("enrolled_at", { ascending: false });

  return data ?? [];
}

export async function getStudentDashboardData(studentId: string) {
  const supabase = await createClient();
  const [programEnrollment, enrollments, submissionsRes, announcementsRes] = await Promise.all([
    getStudentProfileAndProgram(studentId),
    getStudentEnrolledOfferings(studentId),
    supabase
      .from("task_submissions")
      .select(
        `
        id, task_id, attempt_number, status, is_late, submitted_at,
        task:tasks(id, title, max_marks, offering:subject_offerings(subject:subjects(code, title))),
        reviews:submission_reviews(marks_awarded, decision, evaluated_at)
        `
      )
      .eq("student_id", studentId)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("announcements")
      .select("id, title, body, scope, is_pinned, published_at")
      .eq("is_published", true)
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(5),
  ]);

  const offeringIds = enrollments.map((e) => e.offering_id);
  const { data: recentMaterials } = offeringIds.length
    ? await supabase
        .from("learning_materials")
        .select(
          "id, title, material_type, file_name, created_at, offering_id, unit:subject_units(unit_number, title), offering:subject_offerings(subject:subjects(code, title))"
        )
        .in("offering_id", offeringIds)
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(6)
    : { data: [] };

  const allPublishedTasks: Array<{
    id: string;
    title: string;
    due_at: string;
    max_marks: number;
    offeringId: string;
    subjectCode: string;
    subjectTitle: string;
  }> = [];

  for (const enr of enrollments) {
    const off = Array.isArray(enr.offering) ? enr.offering[0] : enr.offering;
    if (!off) continue;
    const subj = Array.isArray(off.subject) ? off.subject[0] : off.subject;
    for (const t of off.tasks ?? []) {
      if (t.status === "published") {
        allPublishedTasks.push({
          id: t.id,
          title: t.title,
          due_at: t.due_at,
          max_marks: t.max_marks,
          offeringId: off.id,
          subjectCode: subj?.code ?? "",
          subjectTitle: subj?.title ?? "",
        });
      }
    }
  }

  const submissions = submissionsRes.data ?? [];
  const submittedTaskIds = new Set(submissions.map((s) => s.task_id));
  const gradedTaskIds = new Set(
    submissions.filter((s) => s.status === "graded").map((s) => s.task_id)
  );

  const pendingPracticalsCount = allPublishedTasks.filter(
    (t) => !submittedTaskIds.has(t.id)
  ).length;

  const upcomingDeadlines = allPublishedTasks
    .filter((t) => new Date(t.due_at).getTime() >= Date.now())
    .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
    .slice(0, 5);

  const subjectProgress = enrollments.map((enr) => {
    const off = Array.isArray(enr.offering) ? enr.offering[0] : enr.offering;
    const subj = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
    const sem = Array.isArray(off?.semester) ? off?.semester[0] : off?.semester;
    const units = off?.units ?? [];
    const completedUnits = units.filter((u: { status: string }) => u.status === "completed").length;
    const publishedTasks = (off?.tasks ?? []).filter((t: { status: string }) => t.status === "published");
    const completedTasks = publishedTasks.filter((t: { id: string }) =>
      submittedTaskIds.has(t.id)
    ).length;

    return {
      offeringId: enr.offering_id,
      subjectCode: subj?.code ?? "—",
      subjectTitle: subj?.title ?? "—",
      semesterTitle: sem?.title ?? "—",
      totalUnits: units.length,
      completedUnits,
      publishedTasks: publishedTasks.length,
      submittedTasks: completedTasks,
    };
  });

  return {
    programEnrollment,
    totalSubjects: enrollments.length,
    availablePracticals: allPublishedTasks.length,
    pendingPracticals: pendingPracticalsCount,
    submittedPracticals: submittedTaskIds.size,
    gradedPracticals: gradedTaskIds.size,
    upcomingDeadlines,
    recentMaterials: recentMaterials ?? [],
    recentAnnouncements: announcementsRes.data ?? [],
    recentSubmissions: submissions.slice(0, 6),
    subjectProgress,
  };
}

export async function getStudentOfferingDetail(offeringId: string, studentId: string) {
  const supabase = await createClient();

  const [offeringRes, syllabusRes, unitsRes, materialsRes, tasksRes, submissionsRes] =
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
          academic_year:academic_years(*),
          faculty_assignments:faculty_subject_assignments(
            is_primary,
            faculty:profiles!faculty_subject_assignments_faculty_id_fkey(id, full_name, email)
          )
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
        .eq("is_published", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("tasks")
        .select("*, unit:subject_units(id, unit_number, title, status), attachments:task_attachments(*)")
        .eq("offering_id", offeringId)
        .in("status", ["published", "closed"])
        .order("due_at", { ascending: true }),
      supabase
        .from("task_submissions")
        .select("id, task_id, attempt_number, status, is_late, submitted_at, reviews:submission_reviews(marks_awarded, decision)")
        .eq("student_id", studentId),
    ]);

  return {
    offering: offeringRes.data,
    syllabus: syllabusRes.data ?? [],
    units: unitsRes.data ?? [],
    materials: materialsRes.data ?? [],
    tasks: tasksRes.data ?? [],
    submissions: submissionsRes.data ?? [],
  };
}

export async function getStudentTaskDetail(taskId: string, studentId: string) {
  const supabase = await createClient();

  const [{ data: task }, { data: submissions }] = await Promise.all([
    supabase
      .from("tasks")
      .select(
        `
        *,
        unit:subject_units(id, unit_number, title, status),
        offering:subject_offerings(
          id, section,
          subject:subjects(id, code, title),
          program:programs(name),
          cohort:cohorts(name),
          semester:program_semesters(title)
        ),
        attachments:task_attachments(*)
        `
      )
      .eq("id", taskId)
      .in("status", ["published", "closed"])
      .maybeSingle(),
    supabase
      .from("task_submissions")
      .select(
        `
        *,
        files:submission_files(*),
        reviews:submission_reviews(
          id, marks_awarded, feedback, decision, evaluated_at,
          evaluator:profiles!submission_reviews_evaluator_id_fkey(full_name)
        )
        `
      )
      .eq("task_id", taskId)
      .eq("student_id", studentId)
      .order("attempt_number", { ascending: false }),
  ]);

  return {
    task,
    submissions: submissions ?? [],
  };
}
