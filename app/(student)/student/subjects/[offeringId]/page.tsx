import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, ClipboardCheck } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { assertCanAccessOffering } from "@/lib/permissions/guards";
import { getStudentOfferingDetail } from "@/services/student/student.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { formatFileSize, formatIST } from "@/lib/utils";

export const metadata = {
  title: "Subject Details",
};

export default async function StudentSubjectDetailPage({
  params,
}: {
  params: Promise<{ offeringId: string }>;
}) {
  const ctx = await requireActiveRole(["student"]);
  const { offeringId } = await params;

  try {
    await assertCanAccessOffering(offeringId, ctx);
  } catch {
    notFound();
  }

  const detail = await getStudentOfferingDetail(offeringId, ctx.userId);
  if (!detail.offering) notFound();

  const sub = Array.isArray(detail.offering.subject)
    ? detail.offering.subject[0]
    : detail.offering.subject;
  const sem = Array.isArray(detail.offering.semester)
    ? detail.offering.semester[0]
    : detail.offering.semester;
  const cohort = Array.isArray(detail.offering.cohort)
    ? detail.offering.cohort[0]
    : detail.offering.cohort;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/student/subjects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Subjects</span>
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {sub?.code} — {sub?.title}
        </h1>
        <p className="text-sm text-slate-500">
          {cohort?.name} · {sem?.title} · Credits: {sub?.credits}
        </p>
      </div>

      {detail.syllabus.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span>Course Syllabus</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {detail.syllabus.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {doc.title} (v{doc.version})
                  </p>
                  <p className="text-xs text-slate-500">
                    {doc.file_name} · {formatFileSize(doc.file_size_bytes)}
                  </p>
                </div>
                <SignedDownloadButton bucket="syllabus" recordId={doc.id} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Academic Units, Materials &amp; Practicals
        </h2>
        {detail.units.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No academic units have been added to this subject yet.
            </CardContent>
          </Card>
        ) : (
          detail.units.map((unit) => {
            const unitMaterials = detail.materials.filter(
              (m) => m.unit_id === unit.id
            );
            const unitTasks = detail.tasks.filter((t) => t.unit_id === unit.id);

            return (
              <Card key={unit.id}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        UNIT {unit.unit_number}
                      </span>
                      <h3 className="text-base font-semibold text-slate-900">
                        {unit.title}
                      </h3>
                    </div>
                    <StatusBadge status={unit.status} />
                  </div>
                  {unit.description && (
                    <p className="text-sm text-slate-600">{unit.description}</p>
                  )}

                  {unitMaterials.length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Study Materials ({unitMaterials.length})
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {unitMaterials.map((mat) => (
                          <div
                            key={mat.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">
                                {mat.title}
                              </p>
                              <p className="text-slate-500 truncate">
                                {mat.file_name} · {formatFileSize(mat.file_size_bytes)}
                              </p>
                            </div>
                            <SignedDownloadButton
                              bucket="study-materials"
                              recordId={mat.id}
                              label="Download"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {unitTasks.length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Published Practicals ({unitTasks.length})
                      </p>
                      <div className="space-y-2">
                        {unitTasks.map((task) => {
                          const mySubs = detail.submissions.filter(
                            (s) => s.task_id === task.id
                          );
                          const latestSub = mySubs[0];

                          return (
                            <div
                              key={task.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <ClipboardCheck className="h-4 w-4 text-blue-600" />
                                  <span className="font-medium text-slate-900">
                                    {task.title}
                                  </span>
                                  <StatusBadge status={task.status} />
                                  {latestSub && (
                                    <StatusBadge status={latestSub.status} />
                                  )}
                                </div>
                                <p className="text-xs text-slate-500">
                                  Due: {formatIST(task.due_at)} IST · Max Marks:{" "}
                                  {task.max_marks}
                                </p>
                              </div>
                              <Link
                                href={`/student/practicals/${task.id}`}
                                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 shrink-0"
                              >
                                {latestSub ? "View / Resubmit" : "Open & Submit"}
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
