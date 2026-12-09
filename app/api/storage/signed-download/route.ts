import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertApiAuth,
  assertCanAccessOffering,
  AuthorizationError,
} from "@/lib/permissions/guards";
import { createSignedDownload } from "@/lib/storage/server";
import { createClient } from "@/lib/supabase/server";
import type { StorageBucketName } from "@/lib/storage/config";

const downloadSchema = z.object({
  bucket: z.enum([
    "syllabus",
    "study-materials",
    "task-attachments",
    "student-submissions",
    "profile-assets",
  ]),
  recordId: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
    const ctx = await assertApiAuth();
    const json = await request.json();
    const parsed = downloadSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid download request" }, { status: 400 });
    }

    const { bucket, recordId } = parsed.data;
    const supabase = await createClient();

    let storagePath = "";
    let fileName = "download";

    if (bucket === "syllabus") {
      const { data: doc } = await supabase
        .from("syllabus_documents")
        .select("id, offering_id, storage_path, file_name")
        .eq("id", recordId)
        .maybeSingle();

      if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
      await assertCanAccessOffering(doc.offering_id, ctx);
      storagePath = doc.storage_path;
      fileName = doc.file_name;
    } else if (bucket === "study-materials") {
      const { data: mat } = await supabase
        .from("learning_materials")
        .select("id, offering_id, is_published, storage_path, file_name")
        .eq("id", recordId)
        .maybeSingle();

      if (!mat) return NextResponse.json({ error: "Material not found" }, { status: 404 });
      if (ctx.role === "student" && !mat.is_published) {
        throw new AuthorizationError("Material is not published");
      }
      await assertCanAccessOffering(mat.offering_id, ctx);
      storagePath = mat.storage_path;
      fileName = mat.file_name;
    } else if (bucket === "task-attachments") {
      const { data: att } = await supabase
        .from("task_attachments")
        .select("id, storage_path, file_name, task:tasks(id, offering_id, status)")
        .eq("id", recordId)
        .maybeSingle();

      if (!att) return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
      const taskObj = Array.isArray(att.task) ? att.task[0] : att.task;
      if (!taskObj) return NextResponse.json({ error: "Parent task not found" }, { status: 404 });

      if (ctx.role === "student" && !["published", "closed"].includes(taskObj.status)) {
        throw new AuthorizationError("Task attachment is not accessible");
      }
      await assertCanAccessOffering(taskObj.offering_id, ctx);
      storagePath = att.storage_path;
      fileName = att.file_name;
    } else if (bucket === "student-submissions") {
      const { data: fileRow } = await supabase
        .from("submission_files")
        .select(
          "id, storage_path, file_name, submission:task_submissions(id, student_id, task:tasks(offering_id))"
        )
        .eq("id", recordId)
        .maybeSingle();

      if (!fileRow) return NextResponse.json({ error: "Submission file not found" }, { status: 404 });
      const subObj = Array.isArray(fileRow.submission)
        ? fileRow.submission[0]
        : fileRow.submission;
      const taskObj = Array.isArray(subObj?.task) ? subObj?.task[0] : subObj?.task;
      if (!subObj || !taskObj) {
        return NextResponse.json({ error: "Submission context missing" }, { status: 404 });
      }

      if (ctx.role === "student") {
        if (subObj.student_id !== ctx.userId) {
          throw new AuthorizationError("You cannot download another student's submission");
        }
        await assertCanAccessOffering(taskObj.offering_id, ctx);
      } else {
        await assertCanAccessOffering(taskObj.offering_id, ctx);
      }

      storagePath = fileRow.storage_path;
      fileName = fileRow.file_name;
    } else if (bucket === "profile-assets") {
      if (ctx.role !== "admin" && recordId !== ctx.userId) {
        throw new AuthorizationError("Forbidden");
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("avatar_path")
        .eq("id", recordId)
        .maybeSingle();
      if (!profile?.avatar_path) {
        return NextResponse.json({ error: "Avatar not found" }, { status: 404 });
      }
      storagePath = profile.avatar_path;
      fileName = "avatar";
    }

    const signedUrl = await createSignedDownload(
      bucket as StorageBucketName,
      storagePath,
      fileName
    );
    return NextResponse.json({ signedUrl, fileName });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Signed download error:", error);
    return NextResponse.json({ error: "Failed to generate download URL" }, { status: 500 });
  }
}
