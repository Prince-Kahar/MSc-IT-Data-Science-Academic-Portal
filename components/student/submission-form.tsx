"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { submitPracticalAttemptAction } from "@/app/(student)/student/actions";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DirectFileUploader,
  type UploadedFileMetadata,
} from "@/components/shared/direct-file-uploader";

export function SubmissionForm({
  taskId,
  offeringId,
  nextAttemptNumber,
  maxAttempts,
  allowedFormats,
  canSubmit,
  blockedReason,
}: {
  taskId: string;
  offeringId: string;
  nextAttemptNumber: number;
  maxAttempts: number;
  allowedFormats: string[];
  canSubmit: boolean;
  blockedReason?: string;
}) {
  const router = useRouter();
  const [files, setFiles] = useState<UploadedFileMetadata[]>([]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const acceptStr = allowedFormats.map((f) => `.${f}`).join(",");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) {
      toast.error("Please upload at least one solution file first");
      return;
    }

    setBusy(true);
    const res = await submitPracticalAttemptAction({
      taskId,
      attemptNumber: nextAttemptNumber,
      notes,
      files,
    });
    setBusy(false);

    if (res.ok) {
      toast.success(res.message);
      setFiles([]);
      setNotes("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Submit Practical Solution (Attempt #{nextAttemptNumber} of {maxAttempts})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!canSubmit ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 flex items-center gap-2.5">
            <Lock className="h-4 w-4 shrink-0 text-slate-500" />
            <span>{blockedReason ?? "Submissions are currently closed for this practical."}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Upload Solution Files</Label>
              <DirectFileUploader
                bucket="student-submissions"
                offeringId={offeringId}
                taskId={taskId}
                attemptNumber={nextAttemptNumber}
                multiple
                accept={acceptStr}
                label="Upload your practical files"
                helperText={`Permitted formats: ${allowedFormats.map((f) => `.${f}`).join(", ")} · Max 50 MB per file`}
                onUploaded={setFiles}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-notes">Submission Notes (Optional)</Label>
              <Textarea
                id="sub-notes"
                placeholder="Include execution notes, environment details, or remarks for faculty..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={busy || files.length === 0}>
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Submit Attempt #{nextAttemptNumber}</span>
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
