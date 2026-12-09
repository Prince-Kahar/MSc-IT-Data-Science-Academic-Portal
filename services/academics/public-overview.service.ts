import "server-only";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";

export interface PublicProgramSummary {
  id: string;
  code: string;
  name: string;
  duration_semesters: number;
  is_active: boolean;
  cohorts_count: number;
  subjects_count: number;
  offerings_count: number;
  subjects: Array<{
    id: string;
    code: string;
    title: string;
    credits: number;
    has_active_offering: boolean;
  }>;
}

export interface PublicPortalOverview {
  configured: boolean;
  currentAcademicYear: { id: string; label: string } | null;
  counts: {
    programs: number;
    activePrograms: number;
    batches: number;
    subjects: number;
    offerings: number;
    faculty: number;
    students: number;
  };
  programs: PublicProgramSummary[];
  announcements: Array<{
    id: string;
    title: string;
    created_at: string;
  }>;
  fetchedAt: string;
}

function emptyOverview(configured: boolean): PublicPortalOverview {
  return {
    configured,
    currentAcademicYear: null,
    counts: {
      programs: 0,
      activePrograms: 0,
      batches: 0,
      subjects: 0,
      offerings: 0,
      faculty: 0,
      students: 0,
    },
    programs: [],
    announcements: [],
    fetchedAt: new Date().toISOString(),
  };
}

export async function getPublicPortalOverview(): Promise<PublicPortalOverview> {
  await connection();

  if (!hasSupabasePublicEnv() || !process.env.SUPABASE_SECRET_KEY) {
    return emptyOverview(false);
  }

  try {
    const admin = createAdminClient();

    const [
      { data: yearRow },
      { data: programs },
      { data: cohorts },
      { data: subjects },
      { data: offerings },
      { data: userRoles },
      { data: activeProfiles },
      { data: globalAnnouncements },
    ] = await Promise.all([
      admin
        .from("academic_years")
        .select("id, label")
        .eq("is_current", true)
        .maybeSingle(),
      admin
        .from("programs")
        .select("id, code, name, duration_semesters, is_active")
        .order("code", { ascending: true }),
      admin
        .from("cohorts")
        .select("id, program_id, is_active"),
      admin
        .from("subjects")
        .select("id, program_id, code, title, credits, is_active")
        .order("code", { ascending: true }),
      admin
        .from("subject_offerings")
        .select("id, subject_id, program_id, is_active"),
      admin
        .from("user_roles")
        .select("user_id, role")
        .in("role", ["faculty", "student"]),
      admin
        .from("profiles")
        .select("id")
        .eq("account_status", "active"),
      admin
        .from("announcements")
        .select("id, title, created_at")
        .eq("scope", "global")
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    const programRows = programs ?? [];
    const cohortRows = cohorts ?? [];
    const subjectRows = (subjects ?? []).filter((s) => s.is_active);
    const offeringRows = (offerings ?? []).filter((o) => o.is_active);

    const activeOfferingSubjectIds = new Set(
      offeringRows.map((o) => o.subject_id),
    );
    const activeProfileIds = new Set((activeProfiles ?? []).map((p) => p.id));

    const summaries: PublicProgramSummary[] = programRows.map((program) => {
      const progCohorts = cohortRows.filter(
        (c) => c.program_id === program.id && c.is_active,
      );
      const progSubjects = subjectRows.filter(
        (s) => s.program_id === program.id,
      );
      const progOfferings = offeringRows.filter(
        (o) => o.program_id === program.id,
      );

      return {
        id: program.id,
        code: program.code,
        name: program.name,
        duration_semesters: program.duration_semesters,
        is_active: program.is_active,
        cohorts_count: progCohorts.length,
        subjects_count: progSubjects.length,
        offerings_count: progOfferings.length,
        subjects: progSubjects.map((s) => ({
          id: s.id,
          code: s.code,
          title: s.title,
          credits: Number(s.credits ?? 4),
          has_active_offering: activeOfferingSubjectIds.has(s.id),
        })),
      };
    });

    const roleRows = userRoles ?? [];
    const activeFacultyCount = roleRows.filter(
      (r) => r.role === "faculty" && activeProfileIds.has(r.user_id),
    ).length;
    const activeStudentCount = roleRows.filter(
      (r) => r.role === "student" && activeProfileIds.has(r.user_id),
    ).length;

    return {
      configured: true,
      currentAcademicYear: yearRow
        ? { id: yearRow.id, label: yearRow.label }
        : null,
      counts: {
        programs: programRows.length,
        activePrograms: programRows.filter((p) => p.is_active).length,
        batches: cohortRows.filter((c) => c.is_active).length,
        subjects: subjectRows.length,
        offerings: offeringRows.length,
        faculty: activeFacultyCount,
        students: activeStudentCount,
      },
      programs: summaries,
      announcements: (globalAnnouncements ?? []).map((a) => ({
        id: a.id,
        title: a.title,
        created_at: a.created_at,
      })),
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return emptyOverview(false);
  }
}
