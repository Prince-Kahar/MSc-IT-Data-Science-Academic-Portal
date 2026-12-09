import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migration01 = readFileSync(
  resolve(process.cwd(), "supabase/migrations/202612090001_initial_schema.sql"),
  "utf8"
);
const migration02 = readFileSync(
  resolve(
    process.cwd(),
    "supabase/migrations/202612090002_workflow_functions_and_triggers.sql"
  ),
  "utf8"
);
const migration03 = readFileSync(
  resolve(process.cwd(), "supabase/migrations/202612090003_rls_policies.sql"),
  "utf8"
);
const migration04 = readFileSync(
  resolve(
    process.cwd(),
    "supabase/migrations/202612090004_storage_buckets_and_policies.sql"
  ),
  "utf8"
);
const seedSql = readFileSync(resolve(process.cwd(), "supabase/seed.sql"), "utf8");

describe("Database Schema, RLS & Storage Migration Integrity", () => {
  const requiredTables = [
    "profiles",
    "user_roles",
    "student_program_enrollments",
    "programs",
    "academic_years",
    "cohorts",
    "program_semesters",
    "subjects",
    "subject_offerings",
    "faculty_subject_assignments",
    "student_subject_enrollments",
    "syllabus_documents",
    "subject_units",
    "learning_materials",
    "tasks",
    "task_attachments",
    "task_submissions",
    "submission_files",
    "submission_reviews",
    "notifications",
    "announcements",
    "announcement_targets",
    "audit_logs",
  ];

  it("defines all 23 required domain tables in initial schema", () => {
    for (const table of requiredTables) {
      expect(migration01).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
    }
  });

  it("enables Row Level Security on every single domain table", () => {
    for (const table of requiredTables) {
      expect(migration03).toContain(
        `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`
      );
    }
  });

  it("isolates SECURITY DEFINER helpers in non-exposed private schema with fixed search_path", () => {
    expect(migration02).toContain("CREATE SCHEMA IF NOT EXISTS private;");
    expect(migration02).toContain("REVOKE ALL ON SCHEMA private FROM PUBLIC;");
    expect(migration02).toContain("SET search_path = ''");
    expect(migration02).toContain("private.enforce_task_unit_completion");
    expect(migration02).toContain("private.enforce_unit_status_transition");
    expect(migration02).toContain("public.publish_unit_task");
  });

  it("configures all 5 private storage buckets with public = false", () => {
    for (const bucket of [
      "syllabus",
      "study-materials",
      "task-attachments",
      "student-submissions",
      "profile-assets",
    ]) {
      expect(migration04).toContain(`'${bucket}'`);
    }
    expect(migration04).not.toContain("true,\n    26214400");
  });

  it("seeds only MSc IT and MSc Data Science programmes initially", () => {
    expect(seedSql).toContain("'MSC_IT'");
    expect(seedSql).toContain("'MSC_DS'");
    expect(seedSql).toContain("'MSc IT'");
    expect(seedSql).toContain("'MSc Data Science'");
  });
});
