import { UserCheck } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getStudentsWithDetails } from "@/services/academics/academics.service";
import { ApprovalsTable } from "@/components/admin/approvals-table";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Student Approvals",
};

export default async function AdminApprovalsPage() {
  await requireActiveRole(["admin"]);
  const pendingStudents = await getStudentsWithDetails({ status: "pending_approval" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Student Registration Approvals
        </h1>
        <p className="text-sm text-slate-500">
          Review student self-registrations and approve access to their selected
          MSc programme and admission batch.
        </p>
      </div>

      {pendingStudents.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No pending registrations"
          description="All student registrations have been reviewed."
        />
      ) : (
        <ApprovalsTable students={pendingStudents} />
      )}
    </div>
  );
}
