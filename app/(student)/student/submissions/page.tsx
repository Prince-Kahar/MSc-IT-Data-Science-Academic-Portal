import { FileSpreadsheet } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { SubmissionsHistory } from "@/components/student/submissions-history";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "My Submissions",
};

export default async function StudentSubmissionsPage() {
  const ctx = await requireActiveRole(["student"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("task_submissions")
    .select(
      `
      id, task_id, attempt_number, status, submitted_at,
      task:tasks(
        id, title, max_marks, offering_id,
        offering:subject_offerings(subject:subjects(code, title))
      ),
      reviews:submission_reviews(marks_awarded)
      `
    )
    .eq("student_id", ctx.userId)
    .order("submitted_at", { ascending: false });

  const items = (data ?? []).map((s) => {
    const taskObj = Array.isArray(s.task) ? s.task[0] : s.task;
    const offObj = Array.isArray(taskObj?.offering)
      ? taskObj?.offering[0]
      : taskObj?.offering;
    const subObj = Array.isArray(offObj?.subject)
      ? offObj?.subject[0]
      : offObj?.subject;
    const latestRev = s.reviews?.[s.reviews.length - 1];

    return {
      id: s.id,
      task_id: s.task_id,
      attempt_number: s.attempt_number,
      status: s.status,
      submitted_at: s.submitted_at,
      taskTitle: taskObj?.title ?? "Practical",
      maxMarks: taskObj?.max_marks ?? 0,
      offeringId: taskObj?.offering_id ?? "",
      subjectCode: subObj?.code ?? "",
      subjectTitle: subObj?.title ?? "",
      latestMarks: latestRev?.marks_awarded ?? null,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Submission History
        </h1>
        <p className="text-sm text-slate-500">
          Review all practical submission attempts, evaluation statuses, and
          awarded marks.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No submissions recorded yet"
          description="Open any published practical assignment to submit your work."
        />
      ) : (
        <SubmissionsHistory items={items} />
      )}
    </div>
  );
}
