import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Clock } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { assertCanAccessOffering } from "@/lib/permissions/guards";
import { getStudentTaskDetail } from "@/services/student/student.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { SubmissionForm } from "@/components/student/submission-form";
import { formatFileSize, formatIST, isDeadlinePassed } from "@/lib/utils";

export const metadata = {
  title: "Practical Details & Submission",
};

export default async function StudentPracticalDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const ctx = await requireActiveRole(["student"]);
  const { taskId } = await params;

  const { task, submissions } = await getStudentTaskDetail(taskId, ctx.userId);
  if (!task) notFound();

  try {
    await assertCanAccessOffering(task.offering_id, ctx);
  } catch {
    notFound();
  }

  const off = Array.isArray(task.offering) ? task.offering[0] : task.offering;
  const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
  const unit = Array.isArray(task.unit) ? task.unit[0] : task.unit;

  const attemptCount = submissions.length;
  const nextAttempt = attemptCount + 1;
  const deadlinePassed = isDeadlinePassed(task.due_at);

  let canSubmit = true;
  let blockedReason: string | undefined;

  if (task.status !== "published") {
    canSubmit = false;
    blockedReason = "This practical has been closed by faculty.";
  } else if (nextAttempt > task.max_attempts) {
    canSubmit = false;
    blockedReason = `You have used all ${task.max_attempts} allowed submission attempt(s).`;
  } else if (deadlinePassed && !task.allow_late_submission) {
    canSubmit = false;
    blockedReason = "The submission deadline has passed and late submissions are not permitted.";
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link
          href="/student/practicals"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Practicals</span>
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {task.title}
          </h1>
          <StatusBadge status={task.status} />
        </div>
        <p className="text-sm text-slate-500 mt-1">
          {sub?.code} — {sub?.title} · Unit {unit?.unit_number}: {unit?.title}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assignment Brief &amp; Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div>
              <p className="text-slate-500">Deadline (IST)</p>
              <p className="font-semibold text-slate-900 flex items-center gap-1 mt-0.5">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                {formatIST(task.due_at)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Maximum Marks</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {task.max_marks}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Attempts Used</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {attemptCount} / {task.max_attempts}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Late Submission</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {task.allow_late_submission ? "Allowed (Flagged)" : "Not Allowed"}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">Description</h3>
            <p className="text-slate-700 whitespace-pre-wrap">{task.description}</p>
          </div>

          {task.instructions && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <h3 className="font-semibold text-slate-900">Instructions</h3>
              <p className="text-slate-700 whitespace-pre-wrap">
                {task.instructions}
              </p>
            </div>
          )}

          {(task.attachments ?? []).length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <h3 className="font-semibold text-slate-900">
                Question Paper &amp; Reference Files
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {(task.attachments ?? []).map(
                  (att: {
                    id: string;
                    file_name: string;
                    file_size_bytes: number;
                  }) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate">
                            {att.file_name}
                          </p>
                          <p className="text-slate-500">
                            {formatFileSize(att.file_size_bytes)}
                          </p>
                        </div>
                      </div>
                      <SignedDownloadButton
                        bucket="task-attachments"
                        recordId={att.id}
                      />
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <SubmissionForm
        taskId={task.id}
        offeringId={task.offering_id}
        nextAttemptNumber={nextAttempt}
        maxAttempts={task.max_attempts}
        allowedFormats={task.allowed_formats ?? ["pdf", "zip"]}
        canSubmit={canSubmit}
        blockedReason={blockedReason}
      />

      <Card>
        <CardHeader>
          <CardTitle>Submission History &amp; Faculty Feedback ({submissions.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500">
              You have not submitted any attempts for this practical yet.
            </p>
          ) : (
            submissions.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold bg-slate-100 px-2 py-0.5 rounded">
                      Attempt #{s.attempt_number}
                    </span>
                    <StatusBadge status={s.status} />
                  </div>
                  <span className="text-xs text-slate-500">
                    Submitted: {formatIST(s.submitted_at)} IST
                  </span>
                </div>

                {s.notes && (
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-lg p-2.5">
                    {s.notes}
                  </p>
                )}

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Uploaded Solution Files
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(s.files ?? []).map(
                      (f: { id: string; file_name: string }) => (
                        <SignedDownloadButton
                          key={f.id}
                          bucket="student-submissions"
                          recordId={f.id}
                          label={f.file_name}
                        />
                      )
                    )}
                  </div>
                </div>

                {(s.reviews ?? []).length > 0 && (
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Faculty Evaluation
                    </p>
                    {(s.reviews ?? []).map(
                      (r: {
                        id: string;
                        marks_awarded: number | null;
                        feedback: string;
                        decision: string;
                        evaluated_at: string;
                        evaluator?: { full_name?: string } | Array<{ full_name?: string }>;
                      }) => {
                        const evalObj = Array.isArray(r.evaluator)
                          ? r.evaluator[0]
                          : r.evaluator;
                        return (
                          <div
                            key={r.id}
                            className="rounded-lg border border-blue-100 bg-blue-50/40 p-3 text-sm space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <StatusBadge status={r.decision} />
                                {r.marks_awarded !== null && (
                                  <span className="font-semibold text-slate-900">
                                    Marks: {r.marks_awarded} / {task.max_marks}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-slate-500">
                                {evalObj?.full_name ?? "Faculty"} ·{" "}
                                {formatIST(r.evaluated_at)} IST
                              </span>
                            </div>
                            <p className="text-slate-700 whitespace-pre-wrap">
                              {r.feedback}
                            </p>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
