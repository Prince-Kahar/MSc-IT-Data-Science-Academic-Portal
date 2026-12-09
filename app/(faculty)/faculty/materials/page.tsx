import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getFacultyAssignedOfferings } from "@/services/faculty/faculty.service";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { EmptyState } from "@/components/shared/empty-state";
import {
  CommonMaterialsUploader,
  DeleteMaterialButton,
  type FacultyOfferingOption,
} from "@/components/faculty/common-materials-uploader";
import { formatFileSize, formatIST } from "@/lib/utils";

export const metadata = {
  title: "Faculty Study Materials",
};

export default async function FacultyMaterialsPage() {
  const ctx = await requireActiveRole(["faculty"]);
  const assignments = await getFacultyAssignedOfferings(ctx.userId);
  const offeringIds = assignments.map((a) => a.offering_id);

  const supabase = await createClient();
  const { data: materials } = offeringIds.length
    ? await supabase
        .from("learning_materials")
        .select(
          `
          *,
          unit:subject_units(unit_number, title),
          offering:subject_offerings(subject:subjects(code, title), cohort:cohorts(name))
          `
        )
        .in("offering_id", offeringIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const rows = materials ?? [];

  const offeringOptions: FacultyOfferingOption[] = assignments.map((a) => {
    const off = Array.isArray(a.offering) ? a.offering[0] : a.offering;
    const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
    const coh = Array.isArray(off?.cohort) ? off?.cohort[0] : off?.cohort;
    const units = ((off?.units ?? []) as Array<{ id: string; unit_number: number; title: string }>)
      .slice()
      .sort((x, y) => x.unit_number - y.unit_number);
    return {
      offeringId: a.offering_id,
      subjectCode: sub?.code ?? "SUB",
      subjectTitle: sub?.title ?? "Subject",
      cohortName: coh?.name ?? "Batch",
      units,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Study Materials &amp; Common Notes
          </h1>
          <p className="text-sm text-slate-500">
            Upload notes for a single subject unit or share common notes across
            multiple or all assigned subjects.
          </p>
        </div>
        <Link
          href="/faculty/subjects"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Open Subject Workspaces
        </Link>
      </div>

      <CommonMaterialsUploader offerings={offeringOptions} />

      {rows.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No study materials uploaded yet"
          description="Open one of your assigned subjects to create a unit and upload study materials."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Material</th>
                <th className="px-4 py-3">Subject &amp; Unit</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((m) => {
                const unitObj = Array.isArray(m.unit) ? m.unit[0] : m.unit;
                const offObj = Array.isArray(m.offering) ? m.offering[0] : m.offering;
                const subObj = Array.isArray(offObj?.subject)
                  ? offObj?.subject[0]
                  : offObj?.subject;
                return (
                  <tr key={m.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{m.title}</p>
                      <p className="text-xs text-slate-500">
                        {m.file_name} ({formatFileSize(m.file_size_bytes)})
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      <p className="font-medium">{subObj?.code} — {subObj?.title}</p>
                      <p className="text-slate-500">
                        Unit {unitObj?.unit_number}: {unitObj?.title}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs uppercase text-slate-600">
                      {m.material_type.replace("_", " ")}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatIST(m.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <SignedDownloadButton
                          bucket="study-materials"
                          recordId={m.id}
                        />
                        <DeleteMaterialButton materialId={m.id} title={m.title} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
