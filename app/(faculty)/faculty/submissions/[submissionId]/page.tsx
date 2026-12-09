import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { assertCanManageOffering } from "@/lib/permissions/guards";
import { getFacultySubmissionDetail } from "@/services/faculty/faculty.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { SubmissionReviewForm } from "@/components/faculty/submission-review-form";
import { formatFileSize, formatIST } from "@/lib/utils";

export const metadata = {
  title: "Evaluate Submission",
};

export default async function FacultySubmissionDetailPage({
  params,
}: {
  params: Promise<{ submissionId: string }>;
}) {
  const ctx = await requireActiveRole(["faculty"]);
  const { submissionId } = await params;

  const submission = await getFacultySubmissionDetail(submissionId);
  if (!submission) notFound();

  const taskObj = Array.isArray(submission.task)
    ? submission.task[0]
    : submission.task;
  if (!taskObj) notFound();

  try {
    await assertCanManageOffering(taskObj.offering_id, ctx);
  } catch {
    notFound();
  }

  const studentObj = Array.isArray(submission.student)
    ? submission.student[0]
    : submission.student;
  const offObj = Array.isArray(taskObj.offering)
    ? taskObj.offering[0]
    : taskObj.offering;
  const subObj = Array.isArray(offObj?.subject)
    ? offObj?.subject[0]
    : offObj?.subject;
  const unitObj = Array.isArray(taskObj.unit) ? taskObj.unit[0] : taskObj.unit;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link
          href="/faculty/submissions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Submissions</span>
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {taskObj.title}
          </h1>
          <StatusBadge status={submission.status} />
        </div>
        <p className="text-sm text-slate-500 mt-1">
          {subObj?.code} — {subObj?.title} · Unit {unitObj?.unit_number}:{" "}
          {unitObj?.title}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Submission Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Student:</strong> {studentObj?.full_name} ({studentObj?.email})
            </p>
            <p>
              <strong>Attempt:</strong> #{submission.attempt_number} of{" "}
              {taskObj.max_attempts}
            </p>
            <p>
              <strong>Submitted At:</strong> {formatIST(submission.submitted_at)} IST
            </p>
            <p>
              <strong>Deadline:</strong> {formatIST(taskObj.due_at)} IST
            </p>
            {submission.notes && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 mt-2">
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                  Student Notes
                </p>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {submission.notes}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submitted Files ({(submission.files ?? []).length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(submission.files ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No files attached.</p>
            ) : (
              (submission.files ?? []).map(
                (file: {
                  id: string;
                  file_name: string;
                  file_size_bytes: number;
                }) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {file.file_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatFileSize(file.file_size_bytes)}
                        </p>
                      </div>
                    </div>
                    <SignedDownloadButton
                      bucket="student-submissions"
                      recordId={file.id}
                    />
                  </div>
                )
              )
            )}
          </CardContent>
        </Card>
      </div>

      <SubmissionReviewForm
        submissionId={submission.id}
        maxMarks={Number(taskObj.max_marks)}
      />

      {(submission.reviews ?? []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Evaluation History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(submission.reviews ?? []).map(
              (rev: {
                id: string;
                marks_awarded: number | null;
                feedback: string;
                decision: string;
                evaluated_at: string;
                evaluator?: { full_name?: string } | Array<{ full_name?: string }>;
              }) => {
                const evalObj = Array.isArray(rev.evaluator)
                  ? rev.evaluator[0]
                  : rev.evaluator;
                return (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-slate-200 p-4 space-y-1.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={rev.decision} />
                        {rev.marks_awarded !== null && (
                          <span className="font-semibold text-slate-900">
                            {rev.marks_awarded} / {taskObj.max_marks} marks
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">
                        {evalObj?.full_name ?? "Faculty"} ·{" "}
                        {formatIST(rev.evaluated_at)} IST
                      </span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-wrap">
                      {rev.feedback}
                    </p>
                  </div>
                );
              }
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
