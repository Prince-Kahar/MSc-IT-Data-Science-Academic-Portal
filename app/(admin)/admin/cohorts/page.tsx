import { requireActiveRole } from "@/lib/auth/session";
import { getAllCohorts, getAllPrograms } from "@/services/academics/academics.service";
import { CohortsManager } from "@/components/admin/cohorts-manager";

export const metadata = {
  title: "Batches & Cohorts",
};

export default async function AdminCohortsPage() {
  await requireActiveRole(["admin"]);
  const [cohorts, programs] = await Promise.all([getAllCohorts(), getAllPrograms()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Admission Batches / Cohorts
        </h1>
        <p className="text-sm text-slate-500">
          Create independent admission batches for MSc IT and MSc Data Science.
          Each cohort maintains isolated academic progress.
        </p>
      </div>
      <CohortsManager cohorts={cohorts} programs={programs} />
    </div>
  );
}
