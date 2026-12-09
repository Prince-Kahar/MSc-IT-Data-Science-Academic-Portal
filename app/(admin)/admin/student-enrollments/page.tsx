import { requireActiveRole } from "@/lib/auth/session";
import {
  getAllCohorts,
  getAllOfferings,
  getStudentsWithDetails,
} from "@/services/academics/academics.service";
import { StudentEnrollmentsManager } from "@/components/admin/student-enrollments-manager";

export const metadata = {
  title: "Student Subject Enrollments",
};

export default async function AdminStudentEnrollmentsPage() {
  await requireActiveRole(["admin"]);
  const [students, cohorts, offerings] = await Promise.all([
    getStudentsWithDetails({ status: "active" }),
    getAllCohorts(),
    getAllOfferings(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Student Subject Enrollments
        </h1>
        <p className="text-sm text-slate-500">
          Enroll approved students individually or by admission batch into
          semester subject offerings.
        </p>
      </div>
      <StudentEnrollmentsManager
        students={students}
        cohorts={cohorts}
        offerings={offerings}
      />
    </div>
  );
}
