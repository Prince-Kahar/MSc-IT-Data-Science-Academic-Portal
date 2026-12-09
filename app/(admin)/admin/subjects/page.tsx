import { requireActiveRole } from "@/lib/auth/session";
import {
  getAllAcademicYears,
  getAllCohorts,
  getAllPrograms,
  getAllSemesters,
  getAllSubjects,
} from "@/services/academics/academics.service";
import { SubjectsManager } from "@/components/admin/subjects-manager";

export const metadata = {
  title: "Subject Catalogue",
};

export default async function AdminSubjectsPage() {
  await requireActiveRole(["admin"]);
  const [subjects, programs, cohorts, semesters, academicYears] = await Promise.all([
    getAllSubjects(),
    getAllPrograms(),
    getAllCohorts(),
    getAllSemesters(),
    getAllAcademicYears(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Subject Catalogue
        </h1>
        <p className="text-sm text-slate-500">
          Add subjects for each programme and optionally create their active
          semester offering immediately for faculty assignment.
        </p>
      </div>
      <SubjectsManager
        subjects={subjects}
        programs={programs}
        cohorts={cohorts}
        semesters={semesters}
        academicYears={academicYears}
      />
    </div>
  );
}
