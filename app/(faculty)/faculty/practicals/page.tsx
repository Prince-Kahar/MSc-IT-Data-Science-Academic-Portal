import Link from "next/link";
import { ClipboardCheck, Plus } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getFacultyAssignedOfferings } from "@/services/faculty/faculty.service";
import { PracticalsList } from "@/components/faculty/practicals-list";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Faculty Practicals",
};

export default async function FacultyPracticalsPage() {
  const ctx = await requireActiveRole(["faculty"]);
  const assignments = await getFacultyAssignedOfferings(ctx.userId);
  const offeringIds = assignments.map((a) => a.offering_id);

  const supabase = await createClient();
  const { data: tasks } = offeringIds.length
    ? await supabase
        .from("tasks")
        .select(
          `
          *,
          unit:subject_units(unit_number, title, status),
          offering:subject_offerings(subject:subjects(code, title), cohort:cohorts(name))
          `
        )
        .in("offering_id", offeringIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Practical Assignments
          </h1>
          <p className="text-sm text-slate-500">
            Draft, publish, and close practical tasks tied to completed academic
            units.
          </p>
        </div>
        <Link
          href="/faculty/practicals/create"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Create Practical</span>
        </Link>
      </div>

      {(tasks ?? []).length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No practical assignments yet"
          description="Complete an academic unit in one of your assigned subjects to create and publish a practical assignment."
        />
      ) : (
        <PracticalsList tasks={tasks ?? []} />
      )}
    </div>
  );
}
