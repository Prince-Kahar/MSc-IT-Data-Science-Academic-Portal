import "server-only";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";

export interface PublicProgramSummary {
  id: string;
  code: string;
  name: string;
  duration_years: number;
  total_semesters: number;
  is_active: boolean;
  cohorts_count: number;
  subjects_count: number;
  offerings_count: number;
  subjects: Array<{
    id: string;
    code: string;
    title: string;
    semester_number: number;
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
      { data: facultyRoles },
      { data: studentRoles },
      { data: globalAnnouncements },
    ] = await Promise.all([
      admin
        .from("academic_years")
        .select("id, label")
        .eq("is_current", true)
        .maybeSingle(),
      admin
        .from("programs")
        .select("id, code, name, duration_years, total_semesters, is_active")
        .order("code", { ascending: true }),
      admin
        .from("cohorts")
        .select("id, program_id, is_active"),
      admin
        .from("subjects")
        .select("id, code, title, program_id, semester_number")
        .order("semester_number", { ascending: true })
        .order("code", { ascending: true }),
      admin
        .from("subject_offerings")
        .select("id, subject_id, status"),
      admin
        .from("user_roles")
        .select("user_id, profile:profiles!inner(account_status)")
        .eq("role", "faculty"),
      admin
        .from("user_roles")
        .select("user_id, profile:profiles!inner(account_status)")
        .eq("role", "student"),
      admin
        .from("announcements")
        .select("id, title, created_at")
        .eq("scope", "global")
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    const programRows = programs ?? [];
    const cohortRows = cohorts ?? [];
    const subjectRows = subjects ?? [];
    const offeringRows = offerings ?? [];

    const activeOfferingSubjectIds = new Set(
      offeringRows
        .filter((o) => o.status === "active")
        .map((o) => o.subject_id),
    );
    const subjectProgramMap = new Map(
      subjectRows.map((s) => [s.id, s.program_id]),
    );

    const summaries: PublicProgramSummary[] = programRows.map((program) => {
      const progCohorts = cohortRows.filter(
        (c) => c.program_id === program.id && c.is_active,
      );
      const progSubjects = subjectRows.filter(
        (s) => s.program_id === program.id,
      );
      const progOfferings = offeringRows.filter(
        (o) =>
          o.status === "active" &&
          subjectProgramMap.get(o.subject_id) === program.id,
      );

      return {
        id: program.id,
        code: program.code,
        name: program.name,
        duration_years: program.duration_years,
        total_semesters: program.total_semesters,
        is_active: program.is_active,
        cohorts_count: progCohorts.length,
        subjects_count: progSubjects.length,
        offerings_count: progOfferings.length,
        subjects: progSubjects.map((s) => ({
          id: s.id,
          code: s.code,
          title: s.title,
          semester_number: s.semester_number,
          has_active_offering: activeOfferingSubjectIds.has(s.id),
        })),
      };
    });

    const isActiveProfile = (row: {
      profile:
        | { account_status?: string }
        | Array<{ account_status?: string }>
        | null;
    }) => {
      const p = Array.isArray(row.profile) ? row.profile[0] : row.profile;
      return p?.account_status === "active";
    };

    const activeFacultyCount = (facultyRoles ?? []).filter(isActiveProfile).length;
    const activeStudentCount = (studentRoles ?? []).filter(isActiveProfile).length;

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
        offerings: offeringRows.filter((o) => o.status === "active").length,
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
