import { Suspense } from "react";
import { FileSpreadsheet } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getFacultySubmissions } from "@/services/faculty/faculty.service";
import { SubmissionsTable } from "@/components/faculty/submissions-table";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Review Submissions",
};

async function FacultySubmissionsInner({
  searchParams,
}: {
  searchParams: Promise<{ taskId?: string }>;
}) {
  const ctx = await requireActiveRole(["faculty"]);
  const [{ taskId }, submissions] = await Promise.all([
    searchParams,
    getFacultySubmissions(ctx.userId),
  ]);

  if (submissions.length === 0) {
    return (
      <EmptyState
        icon={FileSpreadsheet}
        title="No student submissions yet"
        description="Once enrolled students submit their practical solutions, they will appear here for evaluation."
      />
    );
  }

  return <SubmissionsTable submissions={submissions} initialTaskId={taskId} />;
}

export default function FacultySubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ taskId?: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Student Practical Submissions
        </h1>
        <p className="text-sm text-slate-500">
          Review submitted practical files, assign marks, provide feedback, or
          request resubmissions.
        </p>
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-white border border-slate-200" />}>
        <FacultySubmissionsInner searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
