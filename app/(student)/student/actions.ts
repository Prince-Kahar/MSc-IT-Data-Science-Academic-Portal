"use server";

import { revalidatePath } from "next/cache";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/app/(admin)/admin/actions";

export async function submitPracticalAttemptAction(input: {
  taskId: string;
  attemptNumber: number;
  notes?: string;
  files: Array<{
    storagePath: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
  }>;
}): Promise<ActionResult<{ submissionId: string }>> {
  const ctx = await requireActiveRole(["student"]);

  if (!input.files || input.files.length === 0) {
    return {
      ok: false,
      error: "Upload at least one solution file before submitting",
    };
  }

  const supabase = await createClient();
  const submissionId = crypto.randomUUID();

  const { error: subErr } = await supabase.from("task_submissions").insert({
    id: submissionId,
    task_id: input.taskId,
    student_id: ctx.userId,
    attempt_number: input.attemptNumber,
    notes: input.notes?.trim() || null,
  });

  if (subErr) {
    return {
      ok: false,
      error: subErr.message ?? "Failed to submit practical",
    };
  }

  const { error: filesErr } = await supabase.from("submission_files").insert(
    input.files.map((file) => ({
      submission_id: submissionId,
      storage_bucket: "student-submissions",
      storage_path: file.storagePath,
      file_name: file.fileName,
      mime_type: file.mimeType,
      file_size_bytes: file.fileSizeBytes,
      uploaded_by: ctx.userId,
    }))
  );

  if (filesErr) {
    return {
      ok: false,
      error: `Submission created, but failed to attach files: ${filesErr.message}`,
    };
  }

  revalidatePath(`/student/practicals/${input.taskId}`);
  revalidatePath("/student/practicals");
  revalidatePath("/student/submissions");
  revalidatePath("/student/dashboard");
  return {
    ok: true,
    message: `Attempt #${input.attemptNumber} submitted successfully`,
    data: { submissionId },
  };
}
