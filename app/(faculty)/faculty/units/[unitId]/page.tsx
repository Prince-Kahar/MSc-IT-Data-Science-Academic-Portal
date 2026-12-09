import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock, Plus } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { assertCanManageOffering } from "@/lib/permissions/guards";
import { getFacultyUnitDetail } from "@/services/faculty/faculty.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { DeleteMaterialButton } from "@/components/faculty/common-materials-uploader";
import { formatFileSize, formatIST } from "@/lib/utils";

export const metadata = {
  title: "Unit Details",
};

export default async function FacultyUnitDetailPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const ctx = await requireActiveRole(["faculty"]);
  const { unitId } = await params;

  const detail = await getFacultyUnitDetail(unitId);
  if (!detail) notFound();

  try {
    await assertCanManageOffering(detail.unit.offering_id, ctx);
  } catch {
    notFound();
  }

  const off = Array.isArray(detail.unit.offering)
    ? detail.unit.offering[0]
    : detail.unit.offering;
  const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={`/faculty/subjects/${detail.unit.offering_id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {sub?.code ?? "Subject"}</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Unit {detail.unit.unit_number}: {detail.unit.title}
            </h1>
            <StatusBadge status={detail.unit.status} />
          </div>
          {detail.unit.description && (
            <p className="mt-1 text-sm text-slate-600">{detail.unit.description}</p>
          )}
        </div>

        {detail.unit.status === "completed" ? (
          <Link
            href={`/faculty/practicals/create?offeringId=${detail.unit.offering_id}&unitId=${detail.unit.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            <span>Create Practical for Unit</span>
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-medium text-slate-600">
            <Lock className="h-4 w-4" />
            <span>Mark Unit Completed in Subject Workspace to Create Practical</span>
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Study Materials ({detail.materials.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {detail.materials.length === 0 ? (
              <p className="text-sm text-slate-500">
                No study materials uploaded for this unit yet.
              </p>
            ) : (
              detail.materials.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {m.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {m.file_name} · {formatFileSize(m.file_size_bytes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <SignedDownloadButton bucket="study-materials" recordId={m.id} />
                    <DeleteMaterialButton materialId={m.id} title={m.title} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Practicals Linked to Unit ({detail.tasks.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {detail.tasks.length === 0 ? (
              <p className="text-sm text-slate-500">
                No practicals created for this unit yet.
              </p>
            ) : (
              detail.tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {t.title}
                      </p>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      Due: {formatIST(t.due_at)} IST · {t.max_marks} marks
                    </p>
                  </div>
                  <Link
                    href={`/faculty/submissions?taskId=${t.id}`}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 shrink-0"
                  >
                    Submissions
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
