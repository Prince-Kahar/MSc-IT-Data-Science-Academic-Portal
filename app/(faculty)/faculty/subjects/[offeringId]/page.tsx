import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { assertCanManageOffering } from "@/lib/permissions/guards";
import { getFacultyOfferingDetail } from "@/services/faculty/faculty.service";
import { SubjectWorkspace } from "@/components/faculty/subject-workspace";

export const metadata = {
  title: "Subject Workspace",
};

export default async function FacultySubjectDetailPage({
  params,
}: {
  params: Promise<{ offeringId: string }>;
}) {
  const ctx = await requireActiveRole(["faculty"]);
  const { offeringId } = await params;

  try {
    await assertCanManageOffering(offeringId, ctx);
  } catch {
    notFound();
  }

  const detail = await getFacultyOfferingDetail(offeringId);
  if (!detail.offering) notFound();

  const subject = Array.isArray(detail.offering.subject)
    ? detail.offering.subject[0]
    : detail.offering.subject;
  const program = Array.isArray(detail.offering.program)
    ? detail.offering.program[0]
    : detail.offering.program;
  const cohort = Array.isArray(detail.offering.cohort)
    ? detail.offering.cohort[0]
    : detail.offering.cohort;
  const semester = Array.isArray(detail.offering.semester)
    ? detail.offering.semester[0]
    : detail.offering.semester;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/faculty/subjects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Assigned Subjects</span>
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {subject?.code} — {subject?.title}
        </h1>
        <p className="text-sm text-slate-500">
          {program?.name} · {cohort?.name} · {semester?.title} · Section{" "}
          {detail.offering.section}
        </p>
      </div>

      <SubjectWorkspace
        offeringId={offeringId}
        syllabus={detail.syllabus}
        units={detail.units}
        materials={detail.materials}
        tasks={detail.tasks}
        enrollments={detail.enrollments}
      />
    </div>
  );
}
