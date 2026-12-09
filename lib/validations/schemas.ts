import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const studentRegistrationSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    email: z.string().trim().email("Enter a valid institutional or personal email"),
    phone: z
      .string()
      .trim()
      .min(7, "Enter a valid phone number")
      .max(20, "Phone number is too long"),
    programId: z.string().uuid("Select MSc IT or MSc Data Science"),
    cohortId: z.string().uuid("Select your admission batch"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
});

export const createFacultySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  temporaryPassword: z.string().min(8).max(128),
});

export const programSchema = z.object({
  code: z.string().trim().min(2).max(20).toUpperCase(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  durationSemesters: z.number().int().min(1).max(12),
});

export const academicYearSchema = z.object({
  label: z.string().trim().min(4).max(40),
  startsOn: z.string().min(1, "Start date is required"),
  endsOn: z.string().min(1, "End date is required"),
  isCurrent: z.boolean(),
});

export const cohortSchema = z.object({
  programId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  admissionYear: z.number().int().min(2000).max(2100),
});

export const semesterSchema = z.object({
  programId: z.string().uuid(),
  semesterNumber: z.number().int().min(1).max(12),
  title: z.string().trim().min(2).max(80),
});

export const subjectSchema = z.object({
  programId: z.string().uuid(),
  code: z.string().trim().min(2).max(30).toUpperCase(),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  credits: z.number().min(0.5).max(20),
});

export const subjectOfferingSchema = z.object({
  subjectId: z.string().uuid(),
  programId: z.string().uuid(),
  cohortId: z.string().uuid(),
  programSemesterId: z.string().uuid(),
  academicYearId: z.string().uuid(),
  section: z.string().trim().min(1).max(10).default("A"),
});

export const createUnitSchema = z.object({
  offeringId: z.string().uuid(),
  unitNumber: z.number().int().min(1).max(50),
  title: z.string().trim().min(2, "Unit title is required").max(160),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const createTaskSchema = z.object({
  offeringId: z.string().uuid(),
  unitId: z.string().uuid(),
  title: z.string().trim().min(3, "Practical title is required").max(180),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(4000),
  instructions: z.string().trim().max(8000).optional().or(z.literal("")),
  allowedFormats: z.array(z.string().min(1)).min(1, "Select at least one submission format"),
  maxMarks: z.number().positive("Maximum marks must be positive").max(1000),
  maxAttempts: z.number().int().min(1).max(20),
  allowLateSubmission: z.boolean(),
  dueAtLocal: z.string().min(1, "Submission deadline is required"),
  publishImmediately: z.boolean().optional(),
});

export const reviewSubmissionSchema = z.object({
  submissionId: z.string().uuid(),
  decision: z.enum(["under_review", "revision_requested", "reviewed", "graded"]),
  marksAwarded: z.number().min(0).nullable(),
  feedback: z.string().trim().min(3, "Written feedback is required").max(4000),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(180),
  body: z.string().trim().min(5).max(6000),
  scope: z.enum(["global", "program", "cohort", "offering"]),
  targetId: z.string().uuid().optional().or(z.literal("")),
  isPinned: z.boolean(),
});
