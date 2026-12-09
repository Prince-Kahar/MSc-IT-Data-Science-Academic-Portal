import { FolderKanban } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentEnrolledOfferings } from "@/services/student/student.service";
import { MaterialsBrowser } from "@/components/student/materials-browser";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Study Materials",
};

export default async function StudentMaterialsPage() {
  const ctx = await requireActiveRole(["student"]);
  const enrollments = await getStudentEnrolledOfferings(ctx.userId);
  const offeringIds = enrollments.map((e) => e.offering_id);

  const supabase = await createClient();
  const { data: materials } = offeringIds.length
    ? await supabase
        .from("learning_materials")
        .select(
          `
          *,
          unit:subject_units(unit_number, title),
          offering:subject_offerings(subject:subjects(code, title))
          `
        )
        .in("offering_id", offeringIds)
        .eq("is_published", true)
        .order("created_at", { ascending: false })
    : { data: [] };

  const items = (materials ?? []).map((m) => {
    const unitObj = Array.isArray(m.unit) ? m.unit[0] : m.unit;
    const offObj = Array.isArray(m.offering) ? m.offering[0] : m.offering;
    const subObj = Array.isArray(offObj?.subject)
      ? offObj?.subject[0]
      : offObj?.subject;
    return {
      id: m.id,
      title: m.title,
      material_type: m.material_type,
      file_name: m.file_name,
      file_size_bytes: m.file_size_bytes,
      created_at: m.created_at,
      offering_id: m.offering_id,
      subjectCode: subObj?.code ?? "",
      subjectTitle: subObj?.title ?? "",
      unitNumber: unitObj?.unit_number ?? 1,
      unitTitle: unitObj?.title ?? "",
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Unit-wise Study Materials
        </h1>
        <p className="text-sm text-slate-500">
          Find lecture notes, slides, and reference documents organized by
          subject and unit.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No study materials available"
          description="Published study materials from your enrolled subjects will appear here."
        />
      ) : (
        <MaterialsBrowser items={items} />
      )}
    </div>
  );
}
