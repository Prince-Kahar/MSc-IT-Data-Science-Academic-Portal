import { requireActiveRole } from "@/lib/auth/session";
import { getStudentProfileAndProgram } from "@/services/student/student.service";
import { ProfileEditor } from "@/components/shared/profile-editor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";

export const metadata = {
  title: "Student Profile",
};

export default async function StudentProfilePage() {
  const ctx = await requireActiveRole(["student"]);
  const programEnrollment = await getStudentProfileAndProgram(ctx.userId);

  const prog = Array.isArray(programEnrollment?.program)
    ? programEnrollment?.program[0]
    : programEnrollment?.program;
  const cohort = Array.isArray(programEnrollment?.cohort)
    ? programEnrollment?.cohort[0]
    : programEnrollment?.cohort;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          My Academic Profile
        </h1>
        <p className="text-sm text-slate-500">
          Manage your contact details and review your verified programme
          enrollment.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileEditor
          email={ctx.email}
          role={ctx.role}
          initialFullName={ctx.profile.full_name}
          initialPhone={ctx.profile.phone ?? ""}
        />

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Programme Enrollment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Account Status</span>
              <StatusBadge status={ctx.profile.account_status} />
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Programme</span>
              <span className="font-medium text-slate-900">
                {prog?.name ?? "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Admission Batch</span>
              <span className="font-medium text-slate-900">
                {cohort ? `${cohort.name} (${cohort.admission_year})` : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Roll Number</span>
              <span className="font-mono text-slate-900">
                {programEnrollment?.roll_number ?? "Not assigned"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
