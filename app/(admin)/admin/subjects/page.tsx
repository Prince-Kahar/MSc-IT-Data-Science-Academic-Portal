import { requireActiveRole } from "@/lib/auth/session";
import { getAllPrograms, getAllSubjects } from "@/services/academics/academics.service";
import { SubjectsManager } from "@/components/admin/subjects-manager";

export const metadata = {
  title: "Subject Catalogue",
};

export default async function AdminSubjectsPage() {
  await requireActiveRole(["admin"]);
  const [subjects, programs] = await Promise.all([getAllSubjects(), getAllPrograms()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Subject Catalogue
        </h1>
        <p className="text-sm text-slate-500">
          Define master subject entries separated from cohort-specific subject
          offerings.
        </p>
      </div>
      <SubjectsManager subjects={subjects} programs={programs} />
    </div>
  );
}
