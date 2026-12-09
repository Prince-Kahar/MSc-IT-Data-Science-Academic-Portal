import { requireActiveRole } from "@/lib/auth/session";
import {
  getAllOfferings,
  getFacultyMembers,
} from "@/services/academics/academics.service";
import { FacultyAssignmentsManager } from "@/components/admin/faculty-assignments-manager";

export const metadata = {
  title: "Faculty Assignments",
};

export default async function AdminFacultyAssignmentsPage() {
  await requireActiveRole(["admin"]);
  const [faculty, offerings] = await Promise.all([
    getFacultyMembers(),
    getAllOfferings(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Faculty Subject Assignments
        </h1>
        <p className="text-sm text-slate-500">
          Assign approved faculty members to specific cohort subject offerings.
          Faculty can manage only their assigned offerings.
        </p>
      </div>
      <FacultyAssignmentsManager faculty={faculty} offerings={offerings} />
    </div>
  );
}
