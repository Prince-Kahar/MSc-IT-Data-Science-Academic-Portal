import { ClipboardCheck } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentEnrolledOfferings } from "@/services/student/student.service";
import { PracticalsBrowser } from "@/components/student/practicals-browser";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Practical Assignments",
};

export default async function StudentPracticalsPage() {
  const ctx = await requireActiveRole(["student"]);
  const enrollments = await getStudentEnrolledOfferings(ctx.userId);
  const offeringIds = enrollments.map((e) => e.offering_id);

  const supabase = await createClient();
  const [{ data: tasks }, { data: submissions }] = await Promise.all([
    offeringIds.length
      ? supabase
          .from("tasks")
          .select(
            `
            *,
            unit:subject_units(unit_number, title),
            offering:subject_offerings(subject:subjects(code, title))
            `
          )
          .in("offering_id", offeringIds)
          .in("status", ["published", "closed"])
          .order("due_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      .from("task_submissions")
      .select("id, task_id, attempt_number, status, reviews:submission_reviews(marks_awarded)")
      .eq("student_id", ctx.userId)
      .order("attempt_number", { ascending: false }),
  ]);

  const rows = (tasks ?? []).map((t) => {
    const unitObj = Array.isArray(t.unit) ? t.unit[0] : t.unit;
    const offObj = Array.isArray(t.offering) ? t.offering[0] : t.offering;
    const subObj = Array.isArray(offObj?.subject)
      ? offObj?.subject[0]
      : offObj?.subject;
    const mySubs = (submissions ?? []).filter((s) => s.task_id === t.id);
    const latest = mySubs[0];
    const latestReview = latest?.reviews?.[latest.reviews.length - 1];

    return {
      id: t.id,
      title: t.title,
      status: t.status,
      due_at: t.due_at,
      max_marks: t.max_marks,
      max_attempts: t.max_attempts,
      subjectCode: subObj?.code ?? "",
      subjectTitle: subObj?.title ?? "",
      unitNumber: unitObj?.unit_number ?? 1,
      unitTitle: unitObj?.title ?? "",
      latestSubmissionStatus: latest?.status ?? null,
      latestMarks: latestReview?.marks_awarded ?? null,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Practical Assignments
        </h1>
        <p className="text-sm text-slate-500">
          Track deadlines, download question papers, submit solutions, and review
          faculty grades.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No published practicals yet"
          description="Practicals appear here once your faculty completes a unit and publishes an assignment."
        />
      ) : (
        <PracticalsBrowser tasks={rows} />
      )}
    </div>
  );
}
