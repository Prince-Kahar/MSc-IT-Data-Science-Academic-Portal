import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getAllCohorts,
  getAllOfferings,
  getAllPrograms,
} from "@/services/academics/academics.service";
import { AnnouncementsManager } from "@/components/admin/announcements-manager";
import type { Announcement } from "@/types/database";

export const metadata = {
  title: "Admin Announcements",
};

export default async function AdminAnnouncementsPage() {
  await requireActiveRole(["admin"]);
  const supabase = await createClient();
  const [{ data: announcements }, programs, cohorts, offerings] = await Promise.all([
    supabase
      .from("announcements")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false }),
    getAllPrograms(),
    getAllCohorts(),
    getAllOfferings(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Academic Announcements
        </h1>
        <p className="text-sm text-slate-500">
          Broadcast notices globally or target specific programmes, batches, or
          subject offerings.
        </p>
      </div>
      <AnnouncementsManager
        announcements={(announcements ?? []) as Announcement[]}
        programs={programs}
        cohorts={cohorts}
        offerings={offerings}
      />
    </div>
  );
}
