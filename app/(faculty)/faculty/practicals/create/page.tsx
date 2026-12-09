import { Suspense } from "react";
import { BookOpen } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getFacultyAssignedOfferings } from "@/services/faculty/faculty.service";
import { CreatePracticalForm } from "@/components/faculty/create-practical-form";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Create Practical Assignment",
};

async function CreatePracticalInner({
  searchParams,
}: {
  searchParams: Promise<{ offeringId?: string; unitId?: string }>;
}) {
  const ctx = await requireActiveRole(["faculty"]);
  const [{ offeringId, unitId }, assignments] = await Promise.all([
    searchParams,
    getFacultyAssignedOfferings(ctx.userId),
  ]);

  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No assigned subjects"
        description="You must be assigned to a subject offering before creating practical assignments."
      />
    );
  }

  const offerings = assignments.map((a) => {
    const off = Array.isArray(a.offering) ? a.offering[0] : a.offering;
    const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
    const coh = Array.isArray(off?.cohort) ? off?.cohort[0] : off?.cohort;
    return {
      offeringId: a.offering_id,
      subjectCode: sub?.code ?? "SUB",
      subjectTitle: sub?.title ?? "Subject",
      cohortName: coh?.name ?? "Batch",
      units: (off?.units ?? []) as Array<{
        id: string;
        unit_number: number;
        title: string;
        status: string;
      }>,
    };
  });

  return (
    <CreatePracticalForm
      offerings={offerings}
      initialOfferingId={offeringId}
      initialUnitId={unitId}
    />
  );
}

export default function CreatePracticalPage({
  searchParams,
}: {
  searchParams: Promise<{ offeringId?: string; unitId?: string }>;
}) {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Create Practical Assignment
        </h1>
        <p className="text-sm text-slate-500">
          Practical tasks can be created and published only for completed
          academic units.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-white border border-slate-200" />}>
        <CreatePracticalInner searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
