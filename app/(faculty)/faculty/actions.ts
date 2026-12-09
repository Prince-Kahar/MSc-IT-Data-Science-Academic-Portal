"use server";

import { revalidatePath } from "next/cache";
import { requireActiveRole } from "@/lib/auth/session";
import { assertCanManageOffering } from "@/lib/permissions/guards";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createNotificationsForUsers } from "@/services/notifications/notifications.service";
import { recordAuditLog } from "@/services/audit/audit.service";
import { parseISTLocalToUTCISO } from "@/lib/utils";
import {
  createTaskSchema,
  createUnitSchema,
  profileUpdateSchema,
  reviewSubmissionSchema,
} from "@/lib/validations/schemas";
import type { ActionResult } from "@/app/(admin)/admin/actions";
import type { MaterialType, TaskStatus, UnitStatus } from "@/types/database";

export async function createUnitAction(input: {
  offeringId: string;
  unitNumber: number;
  title: string;
  description?: string;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const parsed = createUnitSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid unit data" };
  }

  await assertCanManageOffering(parsed.data.offeringId, ctx);
  const supabase = await createClient();

  const { error } = await supabase.from("subject_units").insert({
    offering_id: parsed.data.offeringId,
    unit_number: parsed.data.unitNumber,
    title: parsed.data.title,
    description: parsed.data.description || null,
    status: "not_started",
    created_by: ctx.userId,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/faculty/subjects/${parsed.data.offeringId}`);
  return { ok: true, message: `Unit ${parsed.data.unitNumber} created` };
}

export async function updateUnitStatusAction(
  unitId: string,
  nextStatus: UnitStatus
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const supabase = await createClient();

  const { data: unit } = await supabase
    .from("subject_units")
    .select("id, offering_id, status, unit_number")
    .eq("id", unitId)
    .maybeSingle();

  if (!unit) return { ok: false, error: "Unit not found" };
  await assertCanManageOffering(unit.offering_id, ctx);

  const { error } = await supabase
    .from("subject_units")
    .update({ status: nextStatus })
    .eq("id", unitId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: `unit.status_${nextStatus}`,
    entityType: "subject_units",
    entityId: unitId,
    metadata: { offering_id: unit.offering_id, unit_number: unit.unit_number },
  });

  revalidatePath(`/faculty/subjects/${unit.offering_id}`);
  revalidatePath(`/faculty/units/${unitId}`);
  revalidatePath("/faculty/practicals/create");
  return {
    ok: true,
    message:
      nextStatus === "completed"
        ? "Unit marked as Completed — Practical creation is now unlocked!"
        : `Unit status updated to ${nextStatus.replace("_", " ")}`,
  };
}

export async function saveSyllabusMetadataAction(input: {
  offeringId: string;
  title: string;
  version: string;
  description?: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  await assertCanManageOffering(input.offeringId, ctx);

  const supabase = await createClient();
  const { error } = await supabase.from("syllabus_documents").insert({
    offering_id: input.offeringId,
    title: input.title.trim(),
    version: input.version.trim() || "1.0",
    description: input.description?.trim() || null,
    storage_bucket: "syllabus",
    storage_path: input.storagePath,
    file_name: input.fileName,
    mime_type: input.mimeType,
    file_size_bytes: input.fileSizeBytes,
    uploaded_by: ctx.userId,
    is_current: true,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/faculty/subjects/${input.offeringId}`);
  return { ok: true, message: "Syllabus document saved" };
}

export async function saveLearningMaterialAction(input: {
  offeringId: string;
  unitId: string;
  title: string;
  description?: string;
  materialType: MaterialType;
  storagePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  await assertCanManageOffering(input.offeringId, ctx);

  const supabase = await createClient();
  const { error } = await supabase.from("learning_materials").insert({
    offering_id: input.offeringId,
    unit_id: input.unitId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    material_type: input.materialType,
    storage_bucket: "study-materials",
    storage_path: input.storagePath,
    file_name: input.fileName,
    mime_type: input.mimeType,
    file_size_bytes: input.fileSizeBytes,
    is_published: true,
    uploaded_by: ctx.userId,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/faculty/subjects/${input.offeringId}`);
  revalidatePath(`/faculty/units/${input.unitId}`);
  revalidatePath("/faculty/materials");
  return { ok: true, message: "Study material uploaded and students notified" };
}

export async function saveCommonLearningMaterialsAction(input: {
  targets: Array<{ offeringId: string; unitId?: string }>;
  autoCreateUnitIfMissing: boolean;
  title: string;
  description?: string;
  materialType: MaterialType;
  storagePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);

  if (!input.targets || input.targets.length === 0) {
    return { ok: false, error: "Select at least one subject offering" };
  }

  const cleanTitle = input.title.trim() || input.fileName.replace(/\.[^.]+$/, "");
  if (cleanTitle.length < 2) {
    return { ok: false, error: "Provide a valid material title" };
  }

  for (const target of input.targets) {
    await assertCanManageOffering(target.offeringId, ctx);
  }

  const supabase = await createClient();
  const rowsToInsert: Array<{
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
  }> = [];

  for (const target of input.targets) {
    let resolvedUnitId = target.unitId;

    if (resolvedUnitId) {
      const { data: unitCheck } = await supabase
        .from("subject_units")
        .select("id")
        .eq("id", resolvedUnitId)
        .eq("offering_id", target.offeringId)
        .maybeSingle();
      if (!unitCheck) resolvedUnitId = undefined;
    }

    if (!resolvedUnitId) {
      const { data: firstUnit } = await supabase
        .from("subject_units")
        .select("id")
        .eq("offering_id", target.offeringId)
        .order("unit_number", { ascending: true })
        .limit(1)
        .maybeSingle();
      resolvedUnitId = firstUnit?.id;
    }

    if (!resolvedUnitId && input.autoCreateUnitIfMissing) {
      const { data: createdUnit, error: unitErr } = await supabase
        .from("subject_units")
        .insert({
          offering_id: target.offeringId,
          unit_number: 1,
          title: "General & Common Notes",
          description: "Auto-created unit for shared study materials.",
          status: "in_progress",
          created_by: ctx.userId,
        })
        .select("id")
        .single();
      if (unitErr || !createdUnit) {
        return {
          ok: false,
          error: unitErr?.message ?? "Failed to auto-create Unit 1 for a selected subject",
        };
      }
      resolvedUnitId = createdUnit.id;
    }

    if (!resolvedUnitId) {
      return {
        ok: false,
        error:
          "One of the selected subjects has no units yet. Enable auto-create Unit 1 or create a unit first.",
      };
    }

    rowsToInsert.push({
      offering_id: target.offeringId,
      unit_id: resolvedUnitId,
      title: cleanTitle,
      description: input.description?.trim() || null,
      material_type: input.materialType,
      storage_bucket: "study-materials",
      storage_path: input.storagePath,
      file_name: input.fileName,
      mime_type: input.mimeType,
      file_size_bytes: input.fileSizeBytes,
      is_published: true,
      uploaded_by: ctx.userId,
    });
  }

  const { error } = await supabase.from("learning_materials").insert(rowsToInsert);
  if (error) return { ok: false, error: error.message };

  for (const row of rowsToInsert) {
    revalidatePath(`/faculty/subjects/${row.offering_id}`);
    revalidatePath(`/faculty/units/${row.unit_id}`);
  }
  revalidatePath("/faculty/materials");
  revalidatePath("/student/materials");
  revalidatePath("/student/dashboard");

  return {
    ok: true,
    message: `Common study material published to ${rowsToInsert.length} subject(s)`,
  };
}

export async function createTaskAction(input: {
  offeringId: string;
  unitId: string;
  title: string;
  description: string;
  instructions?: string;
  allowedFormats: string[];
  maxMarks: number;
  maxAttempts: number;
  allowLateSubmission: boolean;
  dueAtLocal: string;
  publishImmediately?: boolean;
  attachments?: Array<{
    storagePath: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
  }>;
}): Promise<ActionResult<{ taskId: string }>> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid practical data" };
  }

  await assertCanManageOffering(parsed.data.offeringId, ctx);
  const supabase = await createClient();

  // Server-side verification of unit completion
  const { data: unit } = await supabase
    .from("subject_units")
    .select("id, offering_id, status")
    .eq("id", parsed.data.unitId)
    .maybeSingle();

  if (!unit || unit.offering_id !== parsed.data.offeringId) {
    return { ok: false, error: "Selected unit does not belong to this subject offering" };
  }

  if (unit.status !== "completed") {
    return {
      ok: false,
      error:
        "Unit must be marked as Completed before creating or publishing a practical assignment.",
    };
  }

  let dueAtUtc: string;
  try {
    dueAtUtc = parseISTLocalToUTCISO(parsed.data.dueAtLocal);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid deadline date/time",
    };
  }

  // Step 9: Save task as draft first
  const { data: createdTask, error: insertErr } = await supabase
    .from("tasks")
    .insert({
      offering_id: parsed.data.offeringId,
      unit_id: parsed.data.unitId,
      title: parsed.data.title,
      description: parsed.data.description,
      instructions: parsed.data.instructions || null,
      allowed_formats: parsed.data.allowedFormats,
      max_marks: parsed.data.maxMarks,
      max_attempts: parsed.data.maxAttempts,
      allow_late_submission: parsed.data.allowLateSubmission,
      status: "draft",
      due_at: dueAtUtc,
      created_by: ctx.userId,
    })
    .select("*")
    .single();

  if (insertErr || !createdTask) {
    return { ok: false, error: insertErr?.message ?? "Failed to save practical draft" };
  }

  if (input.attachments && input.attachments.length > 0) {
    const { error: attErr } = await supabase.from("task_attachments").insert(
      input.attachments.map((att) => ({
        task_id: createdTask.id,
        storage_bucket: "task-attachments",
        storage_path: att.storagePath,
        file_name: att.fileName,
        mime_type: att.mimeType,
        file_size_bytes: att.fileSizeBytes,
        uploaded_by: ctx.userId,
      }))
    );
    if (attErr) {
      return { ok: false, error: `Draft saved, but attachment failed: ${attErr.message}` };
    }
  }

  // Step 10: If requested, publish transactionally via DB RPC
  if (parsed.data.publishImmediately) {
    const { error: pubErr } = await supabase.rpc("publish_unit_task", {
      p_task_id: createdTask.id,
    });
    if (pubErr) {
      return { ok: false, error: pubErr.message };
    }
  }

  revalidatePath(`/faculty/subjects/${parsed.data.offeringId}`);
  revalidatePath(`/faculty/units/${parsed.data.unitId}`);
  revalidatePath("/faculty/practicals");
  return {
    ok: true,
    message: parsed.data.publishImmediately
      ? "Practical published and enrolled students notified"
      : "Practical saved as draft",
    data: { taskId: createdTask.id },
  };
}

export async function publishTaskAction(taskId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const supabase = await createClient();

  const { data: task } = await supabase
    .from("tasks")
    .select("id, offering_id, unit_id")
    .eq("id", taskId)
    .maybeSingle();

  if (!task) return { ok: false, error: "Practical task not found" };
  await assertCanManageOffering(task.offering_id, ctx);

  const { error } = await supabase.rpc("publish_unit_task", { p_task_id: taskId });
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/faculty/subjects/${task.offering_id}`);
  revalidatePath(`/faculty/units/${task.unit_id}`);
  revalidatePath("/faculty/practicals");
  return { ok: true, message: "Practical published to enrolled students" };
}

export async function updateTaskStatusAction(
  taskId: string,
  nextStatus: Extract<TaskStatus, "closed" | "archived">
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const supabase = await createClient();

  const { data: task } = await supabase
    .from("tasks")
    .select("id, offering_id, unit_id")
    .eq("id", taskId)
    .maybeSingle();

  if (!task) return { ok: false, error: "Task not found" };
  await assertCanManageOffering(task.offering_id, ctx);

  const { error } = await supabase
    .from("tasks")
    .update({ status: nextStatus })
    .eq("id", taskId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/faculty/subjects/${task.offering_id}`);
  revalidatePath(`/faculty/units/${task.unit_id}`);
  revalidatePath("/faculty/practicals");
  return { ok: true, message: `Practical marked as ${nextStatus}` };
}

export async function reviewSubmissionAction(input: {
  submissionId: string;
  decision: "under_review" | "revision_requested" | "reviewed" | "graded";
  marksAwarded: number | null;
  feedback: string;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const parsed = reviewSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review input" };
  }

  const supabase = await createClient();
  const { data: sub } = await supabase
    .from("task_submissions")
    .select("id, task:tasks(id, offering_id, max_marks)")
    .eq("id", parsed.data.submissionId)
    .maybeSingle();

  if (!sub) return { ok: false, error: "Submission not found" };
  const taskObj = Array.isArray(sub.task) ? sub.task[0] : sub.task;
  if (!taskObj) return { ok: false, error: "Parent task not found" };

  await assertCanManageOffering(taskObj.offering_id, ctx);

  if (
    parsed.data.marksAwarded !== null &&
    parsed.data.marksAwarded > Number(taskObj.max_marks)
  ) {
    return {
      ok: false,
      error: `Marks cannot exceed maximum task marks (${taskObj.max_marks})`,
    };
  }

  const { error } = await supabase.from("submission_reviews").insert({
    submission_id: parsed.data.submissionId,
    evaluator_id: ctx.userId,
    marks_awarded: parsed.data.marksAwarded,
    feedback: parsed.data.feedback,
    decision: parsed.data.decision,
  });

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorId: ctx.userId,
    action: "submission.evaluated",
    entityType: "task_submissions",
    entityId: parsed.data.submissionId,
    metadata: {
      decision: parsed.data.decision,
      marks_awarded: parsed.data.marksAwarded,
    },
  });

  revalidatePath("/faculty/submissions");
  revalidatePath(`/faculty/submissions/${parsed.data.submissionId}`);
  revalidatePath("/faculty/dashboard");
  return { ok: true, message: "Evaluation saved and student notified" };
}

export async function createFacultyAnnouncementAction(input: {
  offeringId: string;
  title: string;
  body: string;
  isPinned: boolean;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty"]);
  await assertCanManageOffering(input.offeringId, ctx);

  if (input.title.trim().length < 3 || input.body.trim().length < 5) {
    return { ok: false, error: "Provide a valid announcement title and message" };
  }

  const supabase = await createClient();
  const announcementId = crypto.randomUUID();
  const trimmedTitle = input.title.trim();
  const trimmedBody = input.body.trim();

  const { error } = await supabase.from("announcements").insert({
    id: announcementId,
    title: trimmedTitle,
    body: trimmedBody,
    scope: "offering",
    is_pinned: input.isPinned,
    is_published: true,
    created_by: ctx.userId,
  });

  if (error) return { ok: false, error: error.message ?? "Failed to publish" };

  await supabase.from("announcement_targets").insert({
    announcement_id: announcementId,
    offering_id: input.offeringId,
  });

  const admin = createAdminClient();
  const { data: enrollments } = await admin
    .from("student_subject_enrollments")
    .select("student_id")
    .eq("offering_id", input.offeringId)
    .eq("status", "active");

  await createNotificationsForUsers(
    (enrollments ?? []).map((e) => e.student_id),
    {
      title: `Subject Announcement: ${trimmedTitle}`,
      message: trimmedBody.slice(0, 140),
      category: "announcement",
      linkUrl: "/student/announcements",
    }
  );

  revalidatePath("/faculty/announcements");
  revalidatePath("/student/announcements");
  return { ok: true, message: "Announcement sent to enrolled students" };
}

export async function updateOwnProfileAction(input: {
  fullName: string;
  phone?: string;
}): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "student", "admin"]);
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid profile data" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
    })
    .eq("id", ctx.userId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/${ctx.role}/profile`);
  return { ok: true, message: "Profile updated" };
}

export async function deleteUnitAction(unitId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const supabase = await createClient();

  const { data: unit } = await supabase
    .from("subject_units")
    .select("id, offering_id")
    .eq("id", unitId)
    .maybeSingle();

  if (!unit) return { ok: false, error: "Unit not found" };
  await assertCanManageOffering(unit.offering_id, ctx);

  const { error } = await supabase.from("subject_units").delete().eq("id", unitId);
  if (error) {
    if (error.code === "23503") {
      return {
        ok: false,
        error: "Cannot delete this unit while practical tasks are linked to it. Delete those tasks first.",
      };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath(`/faculty/subjects/${unit.offering_id}`);
  revalidatePath("/faculty/practicals/create");
  return { ok: true, message: "Unit deleted" };
}

export async function deleteLearningMaterialAction(
  materialId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const supabase = await createClient();

  const { data: mat } = await supabase
    .from("learning_materials")
    .select("id, offering_id, unit_id, storage_path")
    .eq("id", materialId)
    .maybeSingle();

  if (!mat) return { ok: false, error: "Material not found" };
  await assertCanManageOffering(mat.offering_id, ctx);

  const { error } = await supabase
    .from("learning_materials")
    .delete()
    .eq("id", materialId);

  if (error) return { ok: false, error: error.message };

  const admin = createAdminClient();
  const { count: remainingRefs } = await admin
    .from("learning_materials")
    .select("id", { count: "exact", head: true })
    .eq("storage_path", mat.storage_path);

  if ((remainingRefs ?? 0) === 0) {
    await admin.storage.from("study-materials").remove([mat.storage_path]);
  }

  revalidatePath(`/faculty/subjects/${mat.offering_id}`);
  revalidatePath(`/faculty/units/${mat.unit_id}`);
  revalidatePath("/faculty/materials");
  return { ok: true, message: "Study material deleted" };
}

export async function deleteSyllabusAction(
  syllabusId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("syllabus_documents")
    .select("id, offering_id, storage_path")
    .eq("id", syllabusId)
    .maybeSingle();

  if (!doc) return { ok: false, error: "Syllabus document not found" };
  await assertCanManageOffering(doc.offering_id, ctx);

  const { error } = await supabase
    .from("syllabus_documents")
    .delete()
    .eq("id", syllabusId);

  if (error) return { ok: false, error: error.message };

  const admin = createAdminClient();
  await admin.storage.from("syllabus").remove([doc.storage_path]);

  revalidatePath(`/faculty/subjects/${doc.offering_id}`);
  return { ok: true, message: "Syllabus deleted" };
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty", "admin"]);
  const supabase = await createClient();

  const { data: task } = await supabase
    .from("tasks")
    .select("id, offering_id, unit_id, attachments:task_attachments(storage_path)")
    .eq("id", taskId)
    .maybeSingle();

  if (!task) return { ok: false, error: "Practical task not found" };
  await assertCanManageOffering(task.offering_id, ctx);

  const admin = createAdminClient();
  const { count: submissionCount } = await admin
    .from("task_submissions")
    .select("id", { count: "exact", head: true })
    .eq("task_id", taskId);

  if ((submissionCount ?? 0) > 0) {
    return {
      ok: false,
      error: "Cannot delete a practical that already has student submissions. Close or archive it instead.",
    };
  }

  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  if (error) return { ok: false, error: error.message };

  const paths = (task.attachments ?? []).map(
    (a: { storage_path: string }) => a.storage_path
  );
  if (paths.length > 0) {
    await admin.storage.from("task-attachments").remove(paths);
  }

  revalidatePath(`/faculty/subjects/${task.offering_id}`);
  revalidatePath(`/faculty/units/${task.unit_id}`);
  revalidatePath("/faculty/practicals");
  return { ok: true, message: "Practical deleted" };
}

export async function deleteFacultyAnnouncementAction(
  announcementId: string
): Promise<ActionResult> {
  const ctx = await requireActiveRole(["faculty"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("announcements")
    .delete()
    .eq("id", announcementId)
    .eq("created_by", ctx.userId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/faculty/announcements");
  revalidatePath("/student/announcements");
  return { ok: true, message: "Announcement deleted" };
}
