import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/auth/session";
import type { AppRole, AuthContext } from "@/types/database";

export class AuthorizationError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export async function assertApiAuth(allowedRoles?: AppRole[]): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new AuthorizationError("Authentication required", 401);
  }
  if (!ctx.emailConfirmed) {
    throw new AuthorizationError("Email verification required", 403);
  }
  if (ctx.profile.account_status !== "active") {
    throw new AuthorizationError(
      `Account is ${ctx.profile.account_status.replace("_", " ")}`,
      403
    );
  }
  if (allowedRoles && !allowedRoles.includes(ctx.role)) {
    throw new AuthorizationError("Insufficient permissions for this action", 403);
  }
  return ctx;
}

export async function assertCanManageOffering(
  offeringId: string,
  ctx: AuthContext
): Promise<void> {
  if (ctx.role === "admin") return;
  if (ctx.role !== "faculty") {
    throw new AuthorizationError("Only assigned faculty or admin can manage this offering");
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("faculty_subject_assignments")
    .select("id")
    .eq("offering_id", offeringId)
    .eq("faculty_id", ctx.userId)
    .maybeSingle();

  if (!data) {
    throw new AuthorizationError("You are not assigned to this subject offering");
  }
}

export async function assertCanAccessOffering(
  offeringId: string,
  ctx: AuthContext
): Promise<void> {
  if (ctx.role === "admin") return;

  const supabase = await createClient();
  if (ctx.role === "faculty") {
    const { data } = await supabase
      .from("faculty_subject_assignments")
      .select("id")
      .eq("offering_id", offeringId)
      .eq("faculty_id", ctx.userId)
      .maybeSingle();
    if (!data) {
      throw new AuthorizationError("You are not assigned to this subject offering");
    }
    return;
  }

  const { data } = await supabase
    .from("student_subject_enrollments")
    .select("id")
    .eq("offering_id", offeringId)
    .eq("student_id", ctx.userId)
    .eq("status", "active")
    .maybeSingle();

  if (!data) {
    throw new AuthorizationError("You are not enrolled in this subject offering");
  }
}
