import { requireActiveRole } from "@/lib/auth/session";
import {
  getAllAcademicYears,
  getAllCohorts,
  getAllOfferings,
  getAllPrograms,
  getAllSemesters,
  getAllSubjects,
} from "@/services/academics/academics.service";
import { OfferingsManager } from "@/components/admin/offerings-manager";

export const metadata = {
  title: "Subject Offerings",
};

export default async function AdminOfferingsPage() {
  await requireActiveRole(["admin"]);
  const [offerings, programs, subjects, cohorts, semesters, academicYears] =
    await Promise.all([
      getAllOfferings(),
      getAllPrograms(),
      getAllSubjects(),
      getAllCohorts(),
      getAllSemesters(),
      getAllAcademicYears(),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Subject Offerings
        </h1>
        <p className="text-sm text-slate-500">
          Deliver catalogue subjects to specific programmes, admission batches,
          semesters, and academic years.
        </p>
      </div>
      <OfferingsManager
        offerings={offerings}
        programs={programs}
        subjects={subjects}
        cohorts={cohorts}
        semesters={semesters}
        academicYears={academicYears}
      />
    </div>
  );
}
