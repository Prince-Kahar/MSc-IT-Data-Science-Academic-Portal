import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getFacultyAssignedOfferings } from "@/services/faculty/faculty.service";
import { FacultyAnnouncementsManager } from "@/components/faculty/faculty-announcements-manager";
import type { Announcement } from "@/types/database";

export const metadata = {
  title: "Faculty Announcements",
};

export default async function FacultyAnnouncementsPage() {
  const ctx = await requireActiveRole(["faculty"]);
  const supabase = await createClient();

  const [assignments, { data: announcements }] = await Promise.all([
    getFacultyAssignedOfferings(ctx.userId),
    supabase
      .from("announcements")
      .select("*")
      .eq("is_published", true)
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false }),
  ]);

  const offeringOptions = assignments.map((a) => {
    const off = Array.isArray(a.offering) ? a.offering[0] : a.offering;
    const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
    const coh = Array.isArray(off?.cohort) ? off?.cohort[0] : off?.cohort;
    return {
      offeringId: a.offering_id,
      label: `${sub?.code ?? "SUB"} — ${sub?.title ?? ""} (${coh?.name ?? ""})`,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Announcements
        </h1>
        <p className="text-sm text-slate-500">
          Publish updates directly to students enrolled in your assigned
          subjects.
        </p>
      </div>
      <FacultyAnnouncementsManager
        offerings={offeringOptions}
        announcements={(announcements ?? []) as Announcement[]}
      />
    </div>
  );
}
