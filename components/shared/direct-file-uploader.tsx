"use client";

import { useState } from "react";
import { Upload, CheckCircle2, FileText, X, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { formatFileSize } from "@/lib/utils";
import type { StorageBucketName } from "@/lib/storage/config";

const EXTENSION_MIME_FALLBACK: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
  txt: "text/plain",
  csv: "text/csv",
  md: "text/markdown",
  json: "application/json",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function resolveMimeType(file: File): string {
  if (file.type && file.type.trim().length > 0) {
    return file.type;
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_MIME_FALLBACK[ext] ?? "application/octet-stream";
}

export interface UploadedFileMetadata {
  storagePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}

export function DirectFileUploader({
  bucket,
  offeringId,
  unitId,
  taskId,
  attemptNumber,
  accept,
  multiple = false,
  label = "Select file to upload",
  helperText,
  onUploaded,
}: {
  bucket: StorageBucketName;
  offeringId?: string;
  unitId?: string;
  taskId?: string;
  attemptNumber?: number;
  accept?: string;
  multiple?: boolean;
  label?: string;
  helperText?: string;
  onUploaded: (files: UploadedFileMetadata[]) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileMetadata[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    setUploadError(null);
    setUploading(true);
    const supabase = createClient();
    const completed: UploadedFileMetadata[] = multiple ? [...uploadedFiles] : [];

    try {
      for (const file of selected) {
        const mimeType = resolveMimeType(file);
        const res = await fetch("/api/storage/signed-upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bucket,
            fileName: file.name,
            mimeType,
            fileSizeBytes: file.size,
            offeringId,
            unitId,
            taskId,
            attemptNumber,
          }),
        });

        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload.error ?? `Failed to authorize upload for ${file.name}`);
        }

        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .uploadToSignedUrl(payload.path, payload.token, file, {
            contentType: mimeType,
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        completed.push({
          storagePath: payload.path,
          fileName: payload.safeName ?? file.name,
          mimeType,
          fileSizeBytes: file.size,
        });
      }

      setUploadedFiles(completed);
      onUploaded(completed);
      toast.success(
        selected.length === 1
          ? `Uploaded ${selected[0].name}`
          : `Uploaded ${selected.length} files`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function removeFile(storagePath: string) {
    const next = uploadedFiles.filter((f) => f.storagePath !== storagePath);
    setUploadedFiles(next);
    onUploaded(next);
  }

  return (
    <div className="space-y-3">
      <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-colors cursor-pointer">
        {uploading ? (
          <Loader2 className="h-6 w-6 text-blue-600 animate-spin mb-2" />
        ) : (
          <Upload className="h-6 w-6 text-slate-500 mb-2" />
        )}
        <span className="text-sm font-medium text-slate-700">
          {uploading ? "Uploading directly to secure storage..." : label}
        </span>
        {helperText && (
          <span className="mt-1 text-xs text-slate-500">{helperText}</span>
        )}
        <input
          type="file"
          className="hidden"
          accept={accept}
          multiple={multiple}
          disabled={uploading}
          onChange={handleFileChange}
        />
      </label>

      {uploadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <ul className="space-y-2">
          {uploadedFiles.map((file) => (
            <li
              key={file.storagePath}
              className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm"
            >
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                <span className="truncate font-medium text-slate-800">
                  {file.fileName}
                </span>
                <span className="text-xs text-slate-500 shrink-0">
                  ({formatFileSize(file.fileSizeBytes)})
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeFile(file.storagePath)}
                className="text-slate-400 hover:text-slate-700 p-1"
                aria-label={`Remove ${file.fileName}`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
