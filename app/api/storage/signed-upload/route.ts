import { NextResponse } from "next/server";
import { z } from "zod";
import { assertApiAuth, assertCanManageOffering, AuthorizationError } from "@/lib/permissions/guards";
import { buildStoragePath, validateFileMetadata, type StorageBucketName } from "@/lib/storage/config";
import { createSignedUpload } from "@/lib/storage/server";
import { createClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  bucket: z.enum([
    "syllabus",
    "study-materials",
    "task-attachments",
    "student-submissions",
    "profile-assets",
  ]),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().max(150).default(""),
  fileSizeBytes: z.number().int().positive(),
  offeringId: z.string().uuid().optional(),
  unitId: z.string().uuid().optional(),
  taskId: z.string().uuid().optional(),
  attemptNumber: z.number().int().min(1).max(20).optional(),
});

export async function POST(request: Request) {
  try {
    const ctx = await assertApiAuth();
    const json = await request.json();
    const parsed = requestSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid upload request" },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const supabase = await createClient();
    let requiredFormats: string[] | undefined;

    if (body.bucket === "profile-assets") {
      // User can upload only to their own profile-assets path
    } else if (body.bucket === "student-submissions") {
      if (ctx.role !== "student") {
        throw new AuthorizationError("Only enrolled students can upload practical submissions");
      }
      if (!body.taskId || !body.attemptNumber) {
        return NextResponse.json(
          { error: "taskId and attemptNumber are required" },
          { status: 400 }
        );
      }

      const { data: task } = await supabase
        .from("tasks")
        .select("id, offering_id, status, due_at, allow_late_submission, max_attempts, allowed_formats")
        .eq("id", body.taskId)
        .maybeSingle();

      if (!task || task.status !== "published") {
        throw new AuthorizationError("This practical is not currently open for submissions");
      }

      const { data: enrollment } = await supabase
        .from("student_subject_enrollments")
        .select("id")
        .eq("offering_id", task.offering_id)
        .eq("student_id", ctx.userId)
        .eq("status", "active")
        .maybeSingle();

      if (!enrollment) {
        throw new AuthorizationError("You are not enrolled in this subject offering");
      }

      if (body.attemptNumber > task.max_attempts) {
        return NextResponse.json(
          { error: `Maximum attempts (${task.max_attempts}) reached` },
          { status: 400 }
        );
      }

      if (Date.now() > new Date(task.due_at).getTime() && !task.allow_late_submission) {
        return NextResponse.json(
          { error: "Submission deadline has passed and late submissions are not permitted" },
          { status: 400 }
        );
      }

      body.offeringId = task.offering_id;
      requiredFormats = task.allowed_formats ?? undefined;
    } else {
      // syllabus, study-materials, task-attachments
      if (!body.offeringId) {
        return NextResponse.json({ error: "offeringId is required" }, { status: 400 });
      }
      await assertCanManageOffering(body.offeringId, ctx);

      if (body.bucket === "study-materials" && body.unitId) {
        const { data: unit } = await supabase
          .from("subject_units")
          .select("id, offering_id")
          .eq("id", body.unitId)
          .eq("offering_id", body.offeringId)
          .maybeSingle();
        if (!unit) {
          return NextResponse.json({ error: "Unit not found in offering" }, { status: 404 });
        }
      }

      if (body.bucket === "task-attachments" && body.taskId) {
        const { data: task } = await supabase
          .from("tasks")
          .select("id, offering_id")
          .eq("id", body.taskId)
          .eq("offering_id", body.offeringId)
          .maybeSingle();
        if (!task) {
          return NextResponse.json({ error: "Task not found in offering" }, { status: 404 });
        }
      }
    }

    const validation = validateFileMetadata({
      bucket: body.bucket as StorageBucketName,
      fileName: body.fileName,
      mimeType: body.mimeType,
      fileSizeBytes: body.fileSizeBytes,
      requiredFormats,
    });

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const path = buildStoragePath({
      bucket: body.bucket as StorageBucketName,
      offeringId: body.offeringId,
      unitId: body.unitId,
      taskId: body.taskId,
      studentId: ctx.userId,
      attemptNumber: body.attemptNumber,
      userId: ctx.userId,
      fileName: validation.safeName,
    });

    const signed = await createSignedUpload(body.bucket as StorageBucketName, path);
    return NextResponse.json({
      bucket: body.bucket,
      path: signed.path,
      token: signed.token,
      signedUrl: signed.signedUrl,
      safeName: validation.safeName,
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Signed upload error:", error);
    return NextResponse.json({ error: "Failed to prepare file upload" }, { status: 500 });
  }
}
