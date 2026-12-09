import { describe, expect, it } from "vitest";
import {
  buildStoragePath,
  sanitizeFileName,
  validateFileMetadata,
} from "@/lib/storage/config";
import {
  createTaskSchema,
  reviewSubmissionSchema,
  studentRegistrationSchema,
} from "@/lib/validations/schemas";
import {
  formatIST,
  parseISTLocalToUTCISO,
  sanitizeCsvCell,
} from "@/lib/utils";
import {
  getDashboardPathForRole,
  getStatusRedirectPath,
} from "@/lib/auth/redirects";

describe("Security, Validation, Storage & Timezone Rules", () => {
  it("validates student registration schema and strips unexpected role fields", () => {
    const valid = studentRegistrationSchema.safeParse({
      fullName: "Priya Nair",
      email: "priya@example.edu",
      phone: "+91 9876543210",
      programId: "11111111-1111-4111-8111-111111111111",
      cohortId: "22222222-2222-4222-8222-222222222222",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "admin", // attacker attempt
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect("role" in valid.data).toBe(false);
    }
  });

  it("rejects mismatched registration passwords", () => {
    const invalid = studentRegistrationSchema.safeParse({
      fullName: "Priya Nair",
      email: "priya@example.edu",
      phone: "+91 9876543210",
      programId: "11111111-1111-4111-8111-111111111111",
      cohortId: "22222222-2222-4222-8222-222222222222",
      password: "Password@123",
      confirmPassword: "DifferentPassword",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates practical task creation bounds", () => {
    const valid = createTaskSchema.safeParse({
      offeringId: "11111111-1111-4111-8111-111111111111",
      unitId: "22222222-2222-4222-8222-222222222222",
      title: "Practical 1: Spark ETL",
      description: "Build an ETL pipeline using PySpark and save output.",
      allowedFormats: ["py", "ipynb", "pdf"],
      maxMarks: 25,
      maxAttempts: 2,
      allowLateSubmission: false,
      dueAtLocal: "2026-12-20T23:59",
    });
    expect(valid.success).toBe(true);

    const badMarks = createTaskSchema.safeParse({
      offeringId: "11111111-1111-4111-8111-111111111111",
      unitId: "22222222-2222-4222-8222-222222222222",
      title: "Practical 1",
      description: "Description longer than 10 chars",
      allowedFormats: ["pdf"],
      maxMarks: -5,
      maxAttempts: 1,
      allowLateSubmission: false,
      dueAtLocal: "2026-12-20T23:59",
    });
    expect(badMarks.success).toBe(false);
  });

  it("validates submission review decision and marks", () => {
    const res = reviewSubmissionSchema.safeParse({
      submissionId: "11111111-1111-4111-8111-111111111111",
      decision: "graded",
      marksAwarded: 22,
      feedback: "Clean implementation with proper edge case handling.",
    });
    expect(res.success).toBe(true);
  });

  it("blocks executable and disallowed file uploads while allowing academic source code", () => {
    const exeCheck = validateFileMetadata({
      bucket: "student-submissions",
      fileName: "malware.exe",
      mimeType: "application/x-msdownload",
      fileSizeBytes: 1024,
    });
    expect(exeCheck.valid).toBe(false);

    const pyCheck = validateFileMetadata({
      bucket: "student-submissions",
      fileName: "kmeans_clustering.py",
      mimeType: "",
      fileSizeBytes: 4096,
      requiredFormats: ["py", "ipynb", "pdf"],
    });
    expect(pyCheck.valid).toBe(true);

    const wrongFormatForTask = validateFileMetadata({
      bucket: "student-submissions",
      fileName: "report.docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      fileSizeBytes: 4096,
      requiredFormats: ["pdf", "zip"],
    });
    expect(wrongFormatForTask.valid).toBe(false);
  });

  it("enforces bucket file size limits and prevents path traversal in filenames", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFileName("folder\\evil<script>.pdf")).toBe(
      "evil_script_.pdf"
    );

    const oversized = validateFileMetadata({
      bucket: "profile-assets",
      fileName: "avatar.png",
      mimeType: "image/png",
      fileSizeBytes: 10 * 1024 * 1024,
    });
    expect(oversized.valid).toBe(false);

    const subPath = buildStoragePath({
      bucket: "student-submissions",
      offeringId: "off-1",
      taskId: "task-1",
      studentId: "stu-1",
      attemptNumber: 2,
      fileName: "../solution.zip",
    });
    expect(subPath.startsWith("off-1/task-1/stu-1/attempt-2/")).toBe(true);
    expect(subPath.endsWith("-solution.zip")).toBe(true);
  });

  it("converts Asia/Kolkata local input to UTC ISO and formats back to IST", () => {
    const utcIso = parseISTLocalToUTCISO("2026-12-15T18:30");
    expect(utcIso).toBe("2026-12-15T13:00:00.000Z");
    const formatted = formatIST(utcIso);
    expect(formatted).toContain("2026");
  });

  it("neutralizes CSV formula injection payloads", () => {
    expect(sanitizeCsvCell("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0");
    expect(sanitizeCsvCell("=SUM(A1,B1)")).toBe("\"'=SUM(A1,B1)\"");
    expect(sanitizeCsvCell("Normal, Text")).toBe('"Normal, Text"');
  });

  it("maps roles and account statuses to strict redirect routes", () => {
    expect(getDashboardPathForRole("admin")).toBe("/admin/dashboard");
    expect(getDashboardPathForRole("faculty")).toBe("/faculty/dashboard");
    expect(getDashboardPathForRole("student")).toBe("/student/dashboard");

    expect(getStatusRedirectPath("pending_approval")).toBe("/pending-approval");
    expect(getStatusRedirectPath("rejected")).toBe("/pending-approval");
    expect(getStatusRedirectPath("suspended")).toBe("/suspended");
    expect(getStatusRedirectPath("active")).toBeNull();
  });
});
