import Link from "next/link";
import { requireActiveRole } from "@/lib/auth/session";
import {
  getAllCohorts,
  getAllPrograms,
  getStudentsWithDetails,
} from "@/services/academics/academics.service";
import { StudentsDirectory } from "@/components/admin/students-directory";

export const metadata = {
  title: "Manage Students",
};

export default async function AdminStudentsPage() {
  await requireActiveRole(["admin"]);
  const [students, programs, cohorts] = await Promise.all([
    getStudentsWithDetails(),
    getAllPrograms(),
    getAllCohorts(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Student Accounts
          </h1>
          <p className="text-sm text-slate-500">
            Search, filter, and manage student accounts across programmes and
            admission batches.
          </p>
        </div>
        <Link
          href="/admin/students/approvals"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Pending Approvals
        </Link>
      </div>

      <StudentsDirectory
        students={students}
        programs={programs}
        cohorts={cohorts}
      />
    </div>
  );
}
