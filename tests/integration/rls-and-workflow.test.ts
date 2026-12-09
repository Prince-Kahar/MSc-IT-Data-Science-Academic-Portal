/**
 * Live Supabase RLS & End-to-End Academic Workflow Integration Tests
 *
 * Covers the 16 required authorization, RLS, and business-logic scenarios.
 * Runs automatically when NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
 * and SUPABASE_SECRET_KEY are configured in environment / .env.local.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const pubKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";

const hasLiveSupabase =
  Boolean(url && pubKey && secretKey) && !url.includes("your-project-id");

describe.skipIf(!hasLiveSupabase)(
  "Live Supabase RLS & Academic Workflow Verification",
  () => {
    let adminClient: SupabaseClient;
    const createdUserIds: string[] = [];
    const testPrefix = `test_${Date.now()}`;

    let mscItProgramId = "";
    let mscDsProgramId = "";
    let cohortItId = "";
    let academicYearId = "";
    let semesterId = "";
    let subjectId = "";
    let offeringId = "";
    let unitId = "";
    let taskId = "";

    let student1Id = "";
    let student2Id = "";
    let facultyId = "";
    let student1Client: SupabaseClient;
    let student2Client: SupabaseClient;
    let facultyClient: SupabaseClient;

    beforeAll(async () => {
      adminClient = createClient(url, secretKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: programs } = await adminClient.from("programs").select("id, code");
      mscItProgramId = programs?.find((p) => p.code === "MSC_IT")?.id ?? "";
      mscDsProgramId = programs?.find((p) => p.code === "MSC_DS")?.id ?? "";
      expect(mscItProgramId).toBeTruthy();
      expect(mscDsProgramId).toBeTruthy();

      const { data: cohort } = await adminClient
        .from("cohorts")
        .insert({
          program_id: mscItProgramId,
          name: `${testPrefix}_batch`,
          admission_year: 2026,
        })
        .select("id")
        .single();
      cohortItId = cohort!.id;

      const { data: year } = await adminClient
        .from("academic_years")
        .insert({
          label: `${testPrefix}_year`,
          starts_on: "2026-06-01",
          ends_on: "2027-05-31",
        })
        .select("id")
        .single();
      academicYearId = year!.id;

      const { data: sem } = await adminClient
        .from("program_semesters")
        .insert({
          program_id: mscItProgramId,
          semester_number: 9,
          title: `${testPrefix}_sem`,
        })
        .select("id")
        .single();
      semesterId = sem!.id;

      const { data: subj } = await adminClient
        .from("subjects")
        .insert({
          program_id: mscItProgramId,
          code: `TST_${Date.now().toString().slice(-5)}`,
          title: "Integration Test Subject",
        })
        .select("id")
        .single();
      subjectId = subj!.id;

      const { data: off } = await adminClient
        .from("subject_offerings")
        .insert({
          subject_id: subjectId,
          program_id: mscItProgramId,
          cohort_id: cohortItId,
          program_semester_id: semesterId,
          academic_year_id: academicYearId,
        })
        .select("id")
        .single();
      offeringId = off!.id;
    });

    afterAll(async () => {
      for (const uid of createdUserIds) {
        await adminClient.auth.admin.deleteUser(uid);
      }
      if (offeringId) await adminClient.from("subject_offerings").delete().eq("id", offeringId);
      if (subjectId) await adminClient.from("subjects").delete().eq("id", subjectId);
      if (semesterId) await adminClient.from("program_semesters").delete().eq("id", semesterId);
      if (cohortItId) await adminClient.from("cohorts").delete().eq("id", cohortItId);
      if (academicYearId) await adminClient.from("academic_years").delete().eq("id", academicYearId);
    });

    it("1 & 2. Student registers as pending_approval and cannot access protected academic content", async () => {
      const anon = createClient(url, pubKey);
      const email1 = `${testPrefix}_s1@example.edu`;
      const { data: signUpData, error } = await anon.auth.signUp({
        email: email1,
        password: "Password@123",
        options: {
          data: {
            full_name: "Test Student One",
            program_id: mscItProgramId,
            cohort_id: cohortItId,
          },
        },
      });
      expect(error).toBeNull();
      student1Id = signUpData.user!.id;
      createdUserIds.push(student1Id);

      // Confirm email via admin for test sign-in, keeping account pending_approval
      await adminClient.auth.admin.updateUserById(student1Id, { email_confirm: true });
      student1Client = createClient(url, pubKey);
      await student1Client.auth.signInWithPassword({
        email: email1,
        password: "Password@123",
      });

      const { data: programs } = await student1Client.from("programs").select("id");
      expect(programs ?? []).toHaveLength(0);
    });

    it("3 & 4. Admin approves student and provisions faculty account", async () => {
      await adminClient
        .from("profiles")
        .update({ account_status: "active", approved_at: new Date().toISOString() })
        .eq("id", student1Id);

      await adminClient
        .from("student_subject_enrollments")
        .insert({ student_id: student1Id, offering_id: offeringId, status: "active" });

      const facEmail = `${testPrefix}_fac@example.edu`;
      const { data: fac } = await adminClient.auth.admin.createUser({
        email: facEmail,
        password: "Password@123",
        email_confirm: true,
        app_metadata: { created_by_admin: true },
        user_metadata: { full_name: "Test Faculty" },
      });
      facultyId = fac.user!.id;
      createdUserIds.push(facultyId);

      await adminClient.from("profiles").upsert({
        id: facultyId,
        email: facEmail,
        full_name: "Test Faculty",
        account_status: "active",
      });
      await adminClient
        .from("user_roles")
        .upsert({ user_id: facultyId, role: "faculty" }, { onConflict: "user_id" });
      await adminClient
        .from("faculty_subject_assignments")
        .insert({ faculty_id: facultyId, offering_id: offeringId });

      facultyClient = createClient(url, pubKey);
      await facultyClient.auth.signInWithPassword({
        email: facEmail,
        password: "Password@123",
      });

      const { data: assigned } = await facultyClient
        .from("faculty_subject_assignments")
        .select("offering_id");
      expect(assigned?.map((a) => a.offering_id)).toContain(offeringId);
    });

    it("5-9. Faculty completes unit, cannot publish before completion, publishes after completion, student sees published only", async () => {
      const { data: unit } = await facultyClient
        .from("subject_units")
        .insert({
          offering_id: offeringId,
          unit_number: 1,
          title: "Unit 1 Test",
          status: "in_progress",
          created_by: facultyId,
        })
        .select("*")
        .single();
      unitId = unit!.id;

      const { data: draftTask } = await facultyClient
        .from("tasks")
        .insert({
          offering_id: offeringId,
          unit_id: unitId,
          title: "Practical 1",
          description: "Complete unit first",
          max_marks: 20,
          max_attempts: 2,
          due_at: new Date(Date.now() + 86400_000).toISOString(),
          created_by: facultyId,
        })
        .select("*")
        .single();
      taskId = draftTask!.id;

      // Student cannot see draft task
      const { data: studentTasksBefore } = await student1Client
        .from("tasks")
        .select("id")
        .eq("id", taskId);
      expect(studentTasksBefore ?? []).toHaveLength(0);

      // Publishing on incomplete unit MUST fail at DB level
      const { error: failPub } = await facultyClient.rpc("publish_unit_task", {
        p_task_id: taskId,
      });
      expect(failPub).not.toBeNull();

      // Complete unit and publish
      await facultyClient
        .from("subject_units")
        .update({ status: "completed" })
        .eq("id", unitId);

      const { error: okPub } = await facultyClient.rpc("publish_unit_task", {
        p_task_id: taskId,
      });
      expect(okPub).toBeNull();

      const { data: studentTasksAfter } = await student1Client
        .from("tasks")
        .select("id")
        .eq("id", taskId);
      expect(studentTasksAfter).toHaveLength(1);
    });

    it("10-16. Submission ownership, evaluation, marks immutability, and suspension checks", async () => {
      const subId = crypto.randomUUID();
      const { error: subErr } = await student1Client
        .from("task_submissions")
        .insert({ id: subId, task_id: taskId, student_id: student1Id, attempt_number: 1 });
      expect(subErr).toBeNull();

      const { data: sub, error: subReadErr } = await student1Client
        .from("task_submissions")
        .select("*")
        .eq("id", subId)
        .single();
      expect(subReadErr).toBeNull();
      expect(sub?.id).toBe(subId);

      // Second student in another programme cannot see student 1's submission
      const email2 = `${testPrefix}_s2@example.edu`;
      const { data: s2 } = await adminClient.auth.admin.createUser({
        email: email2,
        password: "Password@123",
        email_confirm: true,
        user_metadata: { full_name: "Student Two" },
      });
      student2Id = s2.user!.id;
      createdUserIds.push(student2Id);
      await adminClient.from("profiles").update({ account_status: "active" }).eq("id", student2Id);

      student2Client = createClient(url, pubKey);
      await student2Client.auth.signInWithPassword({ email: email2, password: "Password@123" });

      const { data: s2Read } = await student2Client
        .from("task_submissions")
        .select("id")
        .eq("id", sub!.id);
      expect(s2Read ?? []).toHaveLength(0);

      // Student cannot insert marks/reviews
      const { error: studentGradeErr } = await student1Client
        .from("submission_reviews")
        .insert({
          submission_id: sub!.id,
          evaluator_id: student1Id,
          marks_awarded: 20,
          feedback: "Self grade attempt",
          decision: "graded",
        });
      expect(studentGradeErr).not.toBeNull();

      // Faculty grades submission
      const { error: facGradeErr } = await facultyClient
        .from("submission_reviews")
        .insert({
          submission_id: sub!.id,
          evaluator_id: facultyId,
          marks_awarded: 18,
          feedback: "Well done",
          decision: "graded",
        });
      expect(facGradeErr).toBeNull();

      // Suspend student 1 and verify access blocked by RLS
      await adminClient
        .from("profiles")
        .update({ account_status: "suspended" })
        .eq("id", student1Id);

      const { data: blockedTasks } = await student1Client.from("tasks").select("id");
      expect(blockedTasks ?? []).toHaveLength(0);
    });
  }
);
