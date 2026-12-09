import { BookOpen } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getStudentEnrolledOfferings } from "@/services/student/student.service";
import { SubjectsGrid } from "@/components/student/subjects-grid";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "My Subjects",
};

export default async function StudentSubjectsPage() {
  const ctx = await requireActiveRole(["student"]);
  const enrollments = await getStudentEnrolledOfferings(ctx.userId);

  const items = enrollments.map((enr) => {
    const off = Array.isArray(enr.offering) ? enr.offering[0] : enr.offering;
    const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
    const prog = Array.isArray(off?.program) ? off?.program[0] : off?.program;
    const sem = Array.isArray(off?.semester) ? off?.semester[0] : off?.semester;
    const units = off?.units ?? [];
    const tasks = off?.tasks ?? [];
    const facultyNames = (off?.faculty_assignments ?? [])
      .map((fa: { faculty?: { full_name?: string } | Array<{ full_name?: string }> }) => {
        const f = Array.isArray(fa.faculty) ? fa.faculty[0] : fa.faculty;
        return f?.full_name;
      })
      .filter(Boolean) as string[];

    return {
      offeringId: enr.offering_id,
      subjectCode: sub?.code ?? "SUB",
      subjectTitle: sub?.title ?? "Subject",
      programName: prog?.name ?? "",
      semesterTitle: sem?.title ?? "",
      facultyNames,
      completedUnits: units.filter((u: { status: string }) => u.status === "completed")
        .length,
      totalUnits: units.length,
      publishedTasks: tasks.filter((t: { status: string }) => t.status === "published")
        .length,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          My Enrolled Subjects
        </h1>
        <p className="text-sm text-slate-500">
          Access syllabi, unit-wise study materials, and published practical
          assignments.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No enrolled subjects yet"
          description="Your administrator has not enrolled you in subject offerings for this semester yet."
        />
      ) : (
        <SubjectsGrid items={items} />
      )}
    </div>
  );
}
