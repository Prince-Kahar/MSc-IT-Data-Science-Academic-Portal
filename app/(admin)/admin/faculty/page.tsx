import { requireActiveRole } from "@/lib/auth/session";
import { getFacultyMembers } from "@/services/academics/academics.service";
import { FacultyManager } from "@/components/admin/faculty-manager";

export const metadata = {
  title: "Faculty Accounts",
};

export default async function AdminFacultyPage() {
  await requireActiveRole(["admin"]);
  const faculty = await getFacultyMembers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Faculty Management
        </h1>
        <p className="text-sm text-slate-500">
          Provision individual faculty accounts and monitor their assigned
          subject offerings.
        </p>
      </div>
      <FacultyManager faculty={faculty} />
    </div>
  );
}
