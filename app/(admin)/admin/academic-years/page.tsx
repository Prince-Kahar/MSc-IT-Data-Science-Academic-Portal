import { requireActiveRole } from "@/lib/auth/session";
import { getAllAcademicYears } from "@/services/academics/academics.service";
import { AcademicYearsManager } from "@/components/admin/academic-years-manager";

export const metadata = {
  title: "Academic Years",
};

export default async function AdminAcademicYearsPage() {
  await requireActiveRole(["admin"]);
  const years = await getAllAcademicYears();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Academic Years
        </h1>
        <p className="text-sm text-slate-500">
          Configure academic sessions for subject offerings and historical
          records.
        </p>
      </div>
      <AcademicYearsManager years={years} />
    </div>
  );
}
