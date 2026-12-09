"use server";

import { revalidatePath } from "next/cache";
import { requireActiveRole } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/services/audit/audit.service";
import { createNotificationsForUsers } from "@/services/notifications/notifications.service";
import {
  academicYearSchema,
  announcementSchema,
  cohortSchema,
  createFacultySchema,
  programSchema,
  semesterSchema,
  subjectOfferingSchema,
  subjectSchema,
} from "@/lib/validations/schemas";

export type ActionResult<T = unknown> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string };

export async function approveStudentAction(
  studentId: string,
  rollNumber?: string,
  autoEnrollInBatch = true
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();
  const now = new Date().toISOString();

  const { error: profErr } = await admin
    .from("profiles")
    .update({
      account_status: "active",
      approved_by: ctx.userId,
      approved_at: now,
      rejection_reason: null,
    })
    .eq("id", studentId);

  if (profErr) return { ok: false, error: profErr.message };

  const { data: programEnrollment, error: enrErr } = await admin
    .from("student_program_enrollments")
    .update({
      status: "active",
      enrolled_at: now,
      reviewed_by: ctx.userId,
      reviewed_at: now,
      ...(rollNumber ? { roll_number: rollNumber.trim() } : {}),
    })
    .eq("student_id", studentId)
    .select("program_id, cohort_id")
    .maybeSingle();

  if (enrErr) return { ok: false, error: enrErr.message };

  let autoEnrolledCount = 0;
  if (autoEnrollInBatch && programEnrollment?.program_id && programEnrollment?.cohort_id) {
    const { data: batchOfferings } = await admin
      .from("subject_offerings")
      .select("id")
      .eq("program_id", programEnrollment.program_id)
      .eq("cohort_id", programEnrollment.cohort_id)
      .eq("is_active", true);

    const offeringIds = (batchOfferings ?? []).map((o) => o.id);
    if (offeringIds.length > 0) {
      const { error: subEnrErr } = await admin
        .from("student_subject_enrollments")
        .upsert(
          offeringIds.map((offeringId) => ({
            student_id: studentId,
            offering_id: offeringId,
            status: "active",
            enrolled_by: ctx.userId,
          })),
          { onConflict: "student_id,offering_id", ignoreDuplicates: true }
        );
      if (!subEnrErr) {
        autoEnrolledCount = offeringIds.length;
      }
    }
  }

  await Promise.all([
    createNotificationsForUsers([studentId], {
      title: "Registration Approved",
      message:
        autoEnrolledCount > 0
          ? `Your student registration has been approved and you are enrolled in ${autoEnrolledCount} subject(s).`
          : "Your student registration has been approved. You now have full access to your academic portal.",
      category: "account",
      linkUrl: "/student/dashboard",
    }),
    recordAuditLog({
      actorId: ctx.userId,
      action: "student.approved",
      entityType: "profiles",
      entityId: studentId,
      metadata: {
        roll_number: rollNumber ?? null,
        auto_enrolled_offerings: autoEnrolledCount,
      },
    }),
  ]);

  revalidatePath("/admin/students/approvals");
  revalidatePath("/admin/students");
  revalidatePath("/admin/student-enrollments");
  revalidatePath("/admin/dashboard");
  return {
    ok: true,
    message:
      autoEnrolledCount > 0
        ? `Student approved and enrolled in ${autoEnrolledCount} batch subject(s)`
        : "Student approved successfully",
  };
}

export async function rejectStudentAction(
  studentId: string,
  reason: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const trimmed = reason.trim();
  if (trimmed.length < 3) {
    return { ok: false, error: "Provide a brief reason for rejection" };
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();

  const { error } = await admin
    .from("profiles")
    .update({
      account_status: "rejected",
      rejection_reason: trimmed,
    })
    .eq("id", studentId);

  if (error) return { ok: false, error: error.message };

  await admin
    .from("student_program_enrollments")
    .update({
      status: "rejected",
      reviewed_by: ctx.userId,
      reviewed_at: now,
    })
    .eq("student_id", studentId);

  await recordAuditLog({
    actorId: ctx.userId,
    action: "student.rejected",
    entityType: "profiles",
    entityId: studentId,
    metadata: { reason: trimmed },
  });

  revalidatePath("/admin/students/approvals");
  revalidatePath("/admin/students");
  revalidatePath("/admin/dashboard");
  return { ok: true, message: "Student registration rejected" };
}

export async function toggleAccountStatusAction(
  targetUserId: string,
  nextStatus: "active" | "suspended",
  reason?: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  if (targetUserId === ctx.userId && nextStatus === "suspended") {
    return { ok: false, error: "You cannot suspend your own administrator account" };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({
      account_status: nextStatus,
      suspended_reason: nextStatus === "suspended" ? (reason?.trim() || "Suspended by administrator") : null,
    })
    .eq("id", targetUserId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: `account.${nextStatus}`,
    entityType: "profiles",
    entityId: targetUserId,
    metadata: { reason: reason ?? null },
  });

  revalidatePath("/admin/students");
  revalidatePath("/admin/faculty");
  revalidatePath("/admin/dashboard");
  return {
    ok: true,
    message: nextStatus === "suspended" ? "Account suspended" : "Account reactivated",
  };
}

export async function createFacultyAccountAction(input: {
  fullName: string;
  email: string;
  phone?: string;
  temporaryPassword: string;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const parsed = createFacultySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = createAdminClient();
  const email = parsed.data.email.toLowerCase();

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email,
    password: parsed.data.temporaryPassword,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
    },
    app_metadata: {
      created_by_admin: true,
    },
  });

  let userId = created.user?.id ?? "";

  if (authErr || !userId) {
    // Check if an account already exists in profiles/roles vs an orphaned auth user
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id, user_roles(role)")
      .eq("email", email)
      .maybeSingle();

    if (existingProfile) {
      const roleObj = Array.isArray(existingProfile.user_roles)
        ? existingProfile.user_roles[0]
        : existingProfile.user_roles;
      const roleLabel = roleObj?.role ?? "user";
      return {
        ok: false,
        error: `An account with ${email} already exists (${roleLabel}).`,
      };
    }

    // Check for orphaned auth.users record without profile/role and recover it
    let orphanedId: string | null = null;
    let page = 1;
    while (!orphanedId) {
      const { data: listed } = await admin.auth.admin.listUsers({
        page,
        perPage: 200,
      });
      const users = listed?.users ?? [];
      const match = users.find((u) => u.email?.toLowerCase() === email);
      if (match) {
        orphanedId = match.id;
        break;
      }
      if (users.length < 200) break;
      page += 1;
    }

    if (!orphanedId) {
      return {
        ok: false,
        error: authErr?.message ?? "Failed to create faculty auth user",
      };
    }

    const { error: updateErr } = await admin.auth.admin.updateUserById(
      orphanedId,
      {
        password: parsed.data.temporaryPassword,
        email_confirm: true,
        user_metadata: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone || null,
        },
        app_metadata: {
          created_by_admin: true,
        },
      }
    );

    if (updateErr) {
      return { ok: false, error: updateErr.message };
    }
    userId = orphanedId;
  }

  const { error: profileErr } = await admin.from("profiles").upsert({
    id: userId,
    email,
    full_name: parsed.data.fullName,
    phone: parsed.data.phone || null,
    account_status: "active",
    approved_by: ctx.userId,
    approved_at: new Date().toISOString(),
  });

  if (profileErr) {
    return { ok: false, error: profileErr.message };
  }

  const { error: roleErr } = await admin.from("user_roles").upsert(
    {
      user_id: userId,
      role: "faculty",
      assigned_by: ctx.userId,
    },
    { onConflict: "user_id" }
  );

  if (roleErr) {
    return { ok: false, error: roleErr.message };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "faculty.created",
    entityType: "profiles",
    entityId: userId,
    metadata: { email, full_name: parsed.data.fullName },
  });

  revalidatePath("/admin/faculty");
  revalidatePath("/admin/faculty-assignments");
  revalidatePath("/admin/dashboard");
  return { ok: true, message: `Faculty account created for ${email}` };
}

function revalidateAllAdminAcademicPaths() {
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/programmes");
  revalidatePath("/admin/academic-years");
  revalidatePath("/admin/cohorts");
  revalidatePath("/admin/semesters");
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/subject-offerings");
  revalidatePath("/admin/faculty-assignments");
  revalidatePath("/admin/student-enrollments");
  revalidatePath("/admin/students");
  revalidatePath("/admin/reports");
}

async function deleteOfferingsCascade(
  admin: ReturnType<typeof createAdminClient>,
  offeringIds: string[]
): Promise<string | null> {
  if (offeringIds.length === 0) return null;

  // tasks.unit_id references subject_units with ON DELETE RESTRICT, so delete tasks first
  const { error: taskErr } = await admin
    .from("tasks")
    .delete()
    .in("offering_id", offeringIds);
  if (taskErr) return taskErr.message;

  const { error: offErr } = await admin
    .from("subject_offerings")
    .delete()
    .in("id", offeringIds);
  if (offErr) return offErr.message;

  return null;
}

export async function createProgramAction(input: {
  code: string;
  name: string;
  description?: string;
  durationSemesters: number;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const parsed = programSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid programme data" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("programs").insert({
    code: parsed.data.code,
    name: parsed.data.name,
    description: parsed.data.description || null,
    duration_semesters: parsed.data.durationSemesters,
  });

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: "program.created",
    entityType: "programs",
    metadata: { code: parsed.data.code, name: parsed.data.name },
  });

  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Programme created" };
}

export async function toggleProgramActiveAction(
  programId: string,
  isActive: boolean
): Promise<ActionResult> {
  await requireActiveRole(["admin"]);
  const admin = createAdminClient();
  const { error } = await admin
    .from("programs")
    .update({ is_active: isActive })
    .eq("id", programId);
  if (error) return { ok: false, error: error.message };
  revalidateAllAdminAcademicPaths();
  return { ok: true };
}

export async function createAcademicYearAction(input: {
  label: string;
  startsOn: string;
  endsOn: string;
  isCurrent: boolean;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const parsed = academicYearSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid academic year" };
  }

  const admin = createAdminClient();
  if (parsed.data.isCurrent) {
    await admin.from("academic_years").update({ is_current: false }).neq("id", "00000000-0000-0000-0000-000000000000");
  }

  const { error } = await admin.from("academic_years").insert({
    label: parsed.data.label,
    starts_on: parsed.data.startsOn,
    ends_on: parsed.data.endsOn,
    is_current: parsed.data.isCurrent,
  });

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: "academic_year.created",
    entityType: "academic_years",
    metadata: { label: parsed.data.label },
  });

  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Academic year created" };
}

export async function setCurrentAcademicYearAction(yearId: string): Promise<ActionResult> {
  await requireActiveRole(["admin"]);
  const admin = createAdminClient();
  await admin.from("academic_years").update({ is_current: false }).neq("id", yearId);
  const { error } = await admin
    .from("academic_years")
    .update({ is_current: true })
    .eq("id", yearId);
  if (error) return { ok: false, error: error.message };
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Current academic year updated" };
}

export async function createCohortAction(input: {
  programId: string;
  name: string;
  admissionYear: number;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const parsed = cohortSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid cohort data" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("cohorts").insert({
    program_id: parsed.data.programId,
    name: parsed.data.name,
    admission_year: parsed.data.admissionYear,
  });

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: "cohort.created",
    entityType: "cohorts",
    metadata: parsed.data,
  });

  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Admission batch created" };
}

export async function createSemesterAction(input: {
  programId: string;
  semesterNumber: number;
  title: string;
}): Promise<ActionResult> {
  await requireActiveRole(["admin"]);
  const parsed = semesterSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid semester data" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("program_semesters").insert({
    program_id: parsed.data.programId,
    semester_number: parsed.data.semesterNumber,
    title: parsed.data.title,
  });

  if (error) return { ok: false, error: error.message };
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Semester configured" };
}

export async function createSubjectAction(input: {
  programId: string;
  code: string;
  title: string;
  description?: string;
  credits: number;
  initialOffering?: {
    cohortId: string;
    programSemesterId: string;
    academicYearId: string;
    section?: string;
  };
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const parsed = subjectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid subject data" };
  }

  const admin = createAdminClient();
  const { data: createdSubject, error } = await admin
    .from("subjects")
    .insert({
      program_id: parsed.data.programId,
      code: parsed.data.code,
      title: parsed.data.title,
      description: parsed.data.description || null,
      credits: parsed.data.credits,
    })
    .select("id")
    .single();

  if (error || !createdSubject) {
    return { ok: false, error: error?.message ?? "Failed to create subject" };
  }

  let offeringCreated = false;
  if (
    input.initialOffering?.cohortId &&
    input.initialOffering?.programSemesterId &&
    input.initialOffering?.academicYearId
  ) {
    const { error: offErr } = await admin.from("subject_offerings").insert({
      subject_id: createdSubject.id,
      program_id: parsed.data.programId,
      cohort_id: input.initialOffering.cohortId,
      program_semester_id: input.initialOffering.programSemesterId,
      academic_year_id: input.initialOffering.academicYearId,
      section: input.initialOffering.section?.trim() || "A",
    });
    if (offErr) {
      revalidateAllAdminAcademicPaths();
      return {
        ok: false,
        error: `Subject added, but offering failed: ${offErr.message}`,
      };
    }
    offeringCreated = true;
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "subject.created",
    entityType: "subjects",
    entityId: createdSubject.id,
    metadata: {
      code: parsed.data.code,
      title: parsed.data.title,
      offering_created: offeringCreated,
    },
  });

  revalidateAllAdminAcademicPaths();
  return {
    ok: true,
    message: offeringCreated
      ? "Subject and offering created — ready for faculty assignment!"
      : "Subject added to catalogue",
  };
}

export async function createSubjectOfferingAction(input: {
  subjectId: string;
  programId: string;
  cohortId: string;
  programSemesterId: string;
  academicYearId: string;
  section: string;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const parsed = subjectOfferingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid offering data" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("subject_offerings").insert({
    subject_id: parsed.data.subjectId,
    program_id: parsed.data.programId,
    cohort_id: parsed.data.cohortId,
    program_semester_id: parsed.data.programSemesterId,
    academic_year_id: parsed.data.academicYearId,
    section: parsed.data.section,
  });

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: "offering.created",
    entityType: "subject_offerings",
    metadata: parsed.data,
  });

  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Subject offering created" };
}

export async function assignFacultyToOfferingAction(
  facultyId: string,
  offeringId: string,
  isPrimary = true
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase.from("faculty_subject_assignments").insert({
    faculty_id: facultyId,
    offering_id: offeringId,
    is_primary: isPrimary,
    assigned_by: ctx.userId,
  });

  if (error) return { ok: false, error: error.message };

  await Promise.all([
    createNotificationsForUsers([facultyId], {
      title: "New Subject Assignment",
      message: "You have been assigned to a subject offering.",
      category: "assignment",
      linkUrl: `/faculty/subjects/${offeringId}`,
    }),
    recordAuditLog({
      actorId: ctx.userId,
      action: "faculty.assigned_offering",
      entityType: "faculty_subject_assignments",
      metadata: { faculty_id: facultyId, offering_id: offeringId },
    }),
  ]);

  revalidatePath("/admin/faculty-assignments");
  revalidatePath("/admin/subject-offerings");
  return { ok: true, message: "Faculty assigned to offering" };
}

export async function removeFacultyAssignmentAction(assignmentId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const supabase = await createClient();
  const { error } = await supabase
    .from("faculty_subject_assignments")
    .delete()
    .eq("id", assignmentId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: "faculty.unassigned_offering",
    entityType: "faculty_subject_assignments",
    entityId: assignmentId,
  });

  revalidatePath("/admin/faculty-assignments");
  return { ok: true, message: "Assignment removed" };
}

export async function enrollStudentInOfferingAction(
  studentId: string,
  offeringId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const supabase = await createClient();

  const { error } = await supabase.from("student_subject_enrollments").insert({
    student_id: studentId,
    offering_id: offeringId,
    status: "active",
    enrolled_by: ctx.userId,
  });

  if (error) return { ok: false, error: error.message };

  await Promise.all([
    createNotificationsForUsers([studentId], {
      title: "Subject Enrollment Added",
      message: "You have been enrolled in a new subject offering.",
      category: "enrollment",
      linkUrl: `/student/subjects/${offeringId}`,
    }),
    recordAuditLog({
      actorId: ctx.userId,
      action: "student.enrolled_offering",
      entityType: "student_subject_enrollments",
      metadata: { student_id: studentId, offering_id: offeringId },
    }),
  ]);

  revalidatePath("/admin/student-enrollments");
  return { ok: true, message: "Student enrolled in offering" };
}

export async function bulkEnrollCohortInOfferingAction(
  cohortId: string,
  offeringId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();

  const { data: activeStudents } = await admin
    .from("student_program_enrollments")
    .select("student_id")
    .eq("cohort_id", cohortId)
    .eq("status", "active");

  const ids = (activeStudents ?? []).map((s) => s.student_id);
  if (ids.length === 0) {
    return { ok: false, error: "No active students found in this admission batch" };
  }

  const { error } = await admin.from("student_subject_enrollments").upsert(
    ids.map((studentId) => ({
      student_id: studentId,
      offering_id: offeringId,
      status: "active",
      enrolled_by: ctx.userId,
    })),
    { onConflict: "student_id,offering_id", ignoreDuplicates: true }
  );

  if (error) return { ok: false, error: error.message };

  await createNotificationsForUsers(ids, {
    title: "New Subject Enrolled",
    message: "You have been enrolled in a new semester subject offering.",
    category: "enrollment",
    linkUrl: `/student/subjects/${offeringId}`,
  });

  revalidatePath("/admin/student-enrollments");
  return { ok: true, message: `Enrolled ${ids.length} active batch student(s)` };
}

export async function createAdminAnnouncementAction(input: {
  title: string;
  body: string;
  scope: "global" | "program" | "cohort" | "offering";
  targetId?: string;
  isPinned: boolean;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid announcement" };
  }

  const admin = createAdminClient();
  const { data: ann, error } = await admin
    .from("announcements")
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      scope: parsed.data.scope,
      is_pinned: parsed.data.isPinned,
      is_published: true,
      created_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error || !ann) return { ok: false, error: error?.message ?? "Failed to create announcement" };

  if (parsed.data.scope !== "global" && parsed.data.targetId) {
    const targetPayload: Record<string, string> = { announcement_id: ann.id };
    if (parsed.data.scope === "program") targetPayload.program_id = parsed.data.targetId;
    if (parsed.data.scope === "cohort") targetPayload.cohort_id = parsed.data.targetId;
    if (parsed.data.scope === "offering") targetPayload.offering_id = parsed.data.targetId;

    await admin.from("announcement_targets").insert(targetPayload);
  }

  // Notify targeted active users
  let recipientIds: string[] = [];
  if (parsed.data.scope === "global") {
    const { data: users } = await admin
      .from("profiles")
      .select("id")
      .eq("account_status", "active");
    recipientIds = (users ?? []).map((u) => u.id);
  } else if (parsed.data.scope === "program" && parsed.data.targetId) {
    const { data: enrs } = await admin
      .from("student_program_enrollments")
      .select("student_id")
      .eq("program_id", parsed.data.targetId)
      .eq("status", "active");
    recipientIds = (enrs ?? []).map((e) => e.student_id);
  } else if (parsed.data.scope === "cohort" && parsed.data.targetId) {
    const { data: enrs } = await admin
      .from("student_program_enrollments")
      .select("student_id")
      .eq("cohort_id", parsed.data.targetId)
      .eq("status", "active");
    recipientIds = (enrs ?? []).map((e) => e.student_id);
  } else if (parsed.data.scope === "offering" && parsed.data.targetId) {
    const { data: enrs } = await admin
      .from("student_subject_enrollments")
      .select("student_id")
      .eq("offering_id", parsed.data.targetId)
      .eq("status", "active");
    recipientIds = (enrs ?? []).map((e) => e.student_id);
  }

  await createNotificationsForUsers(recipientIds, {
    title: `Announcement: ${parsed.data.title}`,
    message: parsed.data.body.slice(0, 140),
    category: "announcement",
    linkUrl: "/student/announcements",
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/student/announcements");
  return { ok: true, message: "Announcement published" };
}

export async function quickSetupDepartmentAction(): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();

  // 1. Ensure MSc IT and MSc Data Science programmes exist
  const { data: programs, error: progErr } = await admin
    .from("programs")
    .upsert(
      [
        {
          code: "MSC_IT",
          name: "MSc IT",
          description:
            "Master of Science in Information Technology — postgraduate programme covering enterprise systems, cloud computing, cybersecurity, and software engineering.",
          duration_semesters: 4,
          is_active: true,
        },
        {
          code: "MSC_DS",
          name: "MSc Data Science",
          description:
            "Master of Science in Data Science — postgraduate programme covering statistical modeling, machine learning, big data engineering, and applied AI.",
          duration_semesters: 4,
          is_active: true,
        },
      ],
      { onConflict: "code" }
    )
    .select("id, code, name");

  if (progErr || !programs) {
    return { ok: false, error: progErr?.message ?? "Failed to initialize programmes" };
  }

  const mscIt = programs.find((p) => p.code === "MSC_IT");
  const mscDs = programs.find((p) => p.code === "MSC_DS");
  if (!mscIt || !mscDs) {
    return { ok: false, error: "Could not locate MSc IT or MSc Data Science programme" };
  }

  // 2. Ensure a current Academic Year exists
  const { data: existingYears } = await admin
    .from("academic_years")
    .select("id, is_current")
    .order("starts_on", { ascending: false });

  let currentYearId = existingYears?.find((y) => y.is_current)?.id ?? existingYears?.[0]?.id;
  if (!currentYearId) {
    const { data: createdYear, error: yearErr } = await admin
      .from("academic_years")
      .insert({
        label: "2026-2027",
        starts_on: "2026-06-01",
        ends_on: "2027-05-31",
        is_current: true,
      })
      .select("id")
      .single();
    if (yearErr || !createdYear) {
      return { ok: false, error: yearErr?.message ?? "Failed to create academic year" };
    }
    currentYearId = createdYear.id;
  }

  // 3. Ensure active Admission Batches exist for both programmes
  const { data: existingCohorts } = await admin
    .from("cohorts")
    .select("id, program_id")
    .eq("is_active", true);

  const hasItCohort = existingCohorts?.some((c) => c.program_id === mscIt.id);
  const hasDsCohort = existingCohorts?.some((c) => c.program_id === mscDs.id);

  const cohortsToInsert: Array<{
    program_id: string;
    name: string;
    admission_year: number;
    is_active: boolean;
  }> = [];

  if (!hasItCohort) {
    cohortsToInsert.push({
      program_id: mscIt.id,
      name: "2026-2028 Batch",
      admission_year: 2026,
      is_active: true,
    });
  }
  if (!hasDsCohort) {
    cohortsToInsert.push({
      program_id: mscDs.id,
      name: "2026-2028 Batch",
      admission_year: 2026,
      is_active: true,
    });
  }

  if (cohortsToInsert.length > 0) {
    const { error: cohErr } = await admin
      .from("cohorts")
      .insert(cohortsToInsert);
    if (cohErr) {
      return { ok: false, error: cohErr.message };
    }
  }

  // 4. Ensure Semesters 1..4 exist for both programmes
  const semesterRows = [mscIt.id, mscDs.id].flatMap((programId) =>
    [1, 2, 3, 4].map((num) => ({
      program_id: programId,
      semester_number: num,
      title: `Semester ${num}`,
    }))
  );

  const { error: semErr } = await admin
    .from("program_semesters")
    .upsert(semesterRows, {
      onConflict: "program_id,semester_number",
      ignoreDuplicates: true,
    });

  if (semErr) {
    return { ok: false, error: semErr.message };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "department.quick_setup",
    entityType: "programs",
    metadata: { academic_year_id: currentYearId },
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/programmes");
  revalidatePath("/admin/academic-years");
  revalidatePath("/admin/cohorts");
  revalidatePath("/admin/semesters");

  return {
    ok: true,
    message:
      "Structure setup complete: Programmes, Academic Year, Batches, and Semesters are ready. Add your Subjects next!",
  };
}

function formatDeleteError(
  error: { code?: string; message: string },
  dependencyMessage: string
): string {
  if (error.code === "23503") {
    return dependencyMessage;
  }
  return error.message;
}

export async function deleteUserAccountAction(
  targetUserId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  if (targetUserId === ctx.userId) {
    return { ok: false, error: "You cannot delete your own administrator account" };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(targetUserId);
  if (error) {
    return {
      ok: false,
      error:
        error.message.includes("Database error") || error.message.includes("violates")
          ? "Cannot delete this user while they have created tasks, materials, reviews, or announcements. Suspend the account instead."
          : error.message,
    };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "user.deleted",
    entityType: "profiles",
    entityId: targetUserId,
  });

  revalidatePath("/admin/faculty");
  revalidatePath("/admin/faculty-assignments");
  revalidatePath("/admin/students");
  revalidatePath("/admin/students/approvals");
  revalidatePath("/admin/student-enrollments");
  revalidatePath("/admin/dashboard");
  return { ok: true, message: "Account deleted successfully" };
}

export async function deleteProgramAction(programId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();

  const { data: offerings } = await admin
    .from("subject_offerings")
    .select("id")
    .eq("program_id", programId);
  const cascadeErr = await deleteOfferingsCascade(
    admin,
    (offerings ?? []).map((o) => o.id)
  );
  if (cascadeErr) return { ok: false, error: cascadeErr };

  await admin
    .from("student_program_enrollments")
    .delete()
    .eq("program_id", programId);
  await admin.from("subjects").delete().eq("program_id", programId);
  await admin.from("cohorts").delete().eq("program_id", programId);
  await admin.from("program_semesters").delete().eq("program_id", programId);

  const { error } = await admin.from("programs").delete().eq("id", programId);
  if (error) {
    return {
      ok: false,
      error: formatDeleteError(
        error,
        "Cannot delete this programme because dependent records still reference it."
      ),
    };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "program.deleted",
    entityType: "programs",
    entityId: programId,
  });
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Programme deleted" };
}

export async function deleteAcademicYearAction(yearId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();

  const { data: offerings } = await admin
    .from("subject_offerings")
    .select("id")
    .eq("academic_year_id", yearId);
  const cascadeErr = await deleteOfferingsCascade(
    admin,
    (offerings ?? []).map((o) => o.id)
  );
  if (cascadeErr) return { ok: false, error: cascadeErr };

  const { error } = await admin.from("academic_years").delete().eq("id", yearId);
  if (error) {
    return {
      ok: false,
      error: formatDeleteError(
        error,
        "Cannot delete this academic year while subject offerings reference it."
      ),
    };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "academic_year.deleted",
    entityType: "academic_years",
    entityId: yearId,
  });
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Academic year deleted" };
}

export async function deleteCohortAction(cohortId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();

  const { data: offerings } = await admin
    .from("subject_offerings")
    .select("id")
    .eq("cohort_id", cohortId);
  const cascadeErr = await deleteOfferingsCascade(
    admin,
    (offerings ?? []).map((o) => o.id)
  );
  if (cascadeErr) return { ok: false, error: cascadeErr };

  await admin
    .from("student_program_enrollments")
    .delete()
    .eq("cohort_id", cohortId);

  const { error } = await admin.from("cohorts").delete().eq("id", cohortId);
  if (error) {
    return {
      ok: false,
      error: formatDeleteError(
        error,
        "Cannot delete this batch while students or subject offerings are linked to it."
      ),
    };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "cohort.deleted",
    entityType: "cohorts",
    entityId: cohortId,
  });
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Admission batch deleted" };
}

export async function deleteSemesterAction(semesterId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();

  const { data: offerings } = await admin
    .from("subject_offerings")
    .select("id")
    .eq("program_semester_id", semesterId);
  const cascadeErr = await deleteOfferingsCascade(
    admin,
    (offerings ?? []).map((o) => o.id)
  );
  if (cascadeErr) return { ok: false, error: cascadeErr };

  const { error } = await admin.from("program_semesters").delete().eq("id", semesterId);
  if (error) {
    return {
      ok: false,
      error: formatDeleteError(
        error,
        "Cannot delete this semester while subject offerings are linked to it."
      ),
    };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "semester.deleted",
    entityType: "program_semesters",
    entityId: semesterId,
  });
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Semester deleted" };
}

export async function deleteSubjectAction(subjectId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();

  const { data: offerings } = await admin
    .from("subject_offerings")
    .select("id")
    .eq("subject_id", subjectId);
  const cascadeErr = await deleteOfferingsCascade(
    admin,
    (offerings ?? []).map((o) => o.id)
  );
  if (cascadeErr) return { ok: false, error: cascadeErr };

  const { error } = await admin.from("subjects").delete().eq("id", subjectId);
  if (error) {
    return {
      ok: false,
      error: formatDeleteError(
        error,
        "Cannot delete this subject while subject offerings use it."
      ),
    };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "subject.deleted",
    entityType: "subjects",
    entityId: subjectId,
  });
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Subject deleted" };
}

export async function deleteSubjectOfferingAction(
  offeringId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();
  const cascadeErr = await deleteOfferingsCascade(admin, [offeringId]);
  if (cascadeErr) {
    return { ok: false, error: cascadeErr };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "offering.deleted",
    entityType: "subject_offerings",
    entityId: offeringId,
  });
  revalidateAllAdminAcademicPaths();
  return { ok: true, message: "Subject offering deleted" };
}

export async function removeStudentEnrollmentAction(
  enrollmentId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();
  const { error } = await admin
    .from("student_subject_enrollments")
    .delete()
    .eq("id", enrollmentId);
  if (error) {
    return { ok: false, error: error.message };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "student.unenrolled_offering",
    entityType: "student_subject_enrollments",
    entityId: enrollmentId,
  });
  revalidatePath("/admin/student-enrollments");
  revalidatePath("/admin/students");
  return { ok: true, message: "Student enrollment removed" };
}

export async function deleteAnnouncementAction(
  announcementId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["admin"]);
  const admin = createAdminClient();
  const { error } = await admin
    .from("announcements")
    .delete()
    .eq("id", announcementId);
  if (error) {
    return { ok: false, error: error.message };
  }

  await recordAuditLog({
    actorId: ctx.userId,
    action: "announcement.deleted",
    entityType: "announcements",
    entityId: announcementId,
  });
  revalidatePath("/admin/announcements");
  revalidatePath("/student/announcements");
  return { ok: true, message: "Announcement deleted" };
}
