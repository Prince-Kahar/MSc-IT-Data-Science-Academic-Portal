import Link from "next/link";
import { BookOpen, Users, Layers, ArrowRight } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getFacultyAssignedOfferings } from "@/services/faculty/faculty.service";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Assigned Subjects",
};

export default async function FacultySubjectsPage() {
  const ctx = await requireActiveRole(["faculty"]);
  const assignments = await getFacultyAssignedOfferings(ctx.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          My Assigned Subjects
        </h1>
        <p className="text-sm text-slate-500">
          Manage units, study materials, syllabi, and unit-gated practicals for
          your assigned offerings.
        </p>
      </div>

      {assignments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No assigned subjects"
          description="An administrator must assign you to a subject offering before you can manage units and practicals."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {assignments.map((a) => {
            const off = Array.isArray(a.offering) ? a.offering[0] : a.offering;
            const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
            const prog = Array.isArray(off?.program) ? off?.program[0] : off?.program;
            const coh = Array.isArray(off?.cohort) ? off?.cohort[0] : off?.cohort;
            const sem = Array.isArray(off?.semester) ? off?.semester[0] : off?.semester;
            const units = off?.units ?? [];
            const completedUnits = units.filter(
              (u: { status: string }) => u.status === "completed"
            ).length;
            const studentCount = (off?.student_enrollments ?? []).filter(
              (e: { status: string }) => e.status === "active"
            ).length;

            return (
              <Card key={a.id} className="hover:border-blue-300 transition-colors">
                <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {sub?.code}
                      </span>
                      <span className="text-xs text-slate-500">
                        {prog?.name}
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {sub?.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {coh?.name} · {sem?.title} · Sec {off?.section}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        {completedUnits}/{units.length} units completed
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {studentCount} students
                      </span>
                    </div>

                    <Link
                      href={`/faculty/subjects/${a.offering_id}`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <span>Open Subject Workspace</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
