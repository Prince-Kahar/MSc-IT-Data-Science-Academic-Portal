import { requireActiveRole } from "@/lib/auth/session";
import { getAllPrograms, getAllSemesters } from "@/services/academics/academics.service";
import { SemestersManager } from "@/components/admin/semesters-manager";

export const metadata = {
  title: "Programme Semesters",
};

export default async function AdminSemestersPage() {
  await requireActiveRole(["admin"]);
  const [semesters, programs] = await Promise.all([getAllSemesters(), getAllPrograms()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Programme Semesters
        </h1>
        <p className="text-sm text-slate-500">
          Configure semester structures independently for MSc IT and MSc Data
          Science.
        </p>
      </div>
      <SemestersManager semesters={semesters} programs={programs} />
    </div>
  );
}
