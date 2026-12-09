import { requireActiveRole } from "@/lib/auth/session";
import { getAllPrograms } from "@/services/academics/academics.service";
import { ProgrammesManager } from "@/components/admin/programmes-manager";

export const metadata = {
  title: "Academic Programmes",
};

export default async function AdminProgrammesPage() {
  await requireActiveRole(["admin"]);
  const programs = await getAllPrograms();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Academic Programmes
        </h1>
        <p className="text-sm text-slate-500">
          Manage postgraduate programmes. MSc IT and MSc Data Science are
          pre-seeded; configure additional programmes as required.
        </p>
      </div>
      <ProgrammesManager programs={programs} />
    </div>
  );
}
