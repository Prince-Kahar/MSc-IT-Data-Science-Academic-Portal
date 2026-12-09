import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import type { AppRole, AuthContext, Profile } from "@/types/database";
import { getDashboardPathForRole, getStatusRedirectPath } from "./redirects";

export { getDashboardPathForRole, getStatusRedirectPath };

export async function getAuthContext(): Promise<AuthContext | null> {
  if (!hasSupabasePublicEnv()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const [{ data: profile }, { data: roleRow }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!profile || !roleRow) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    emailConfirmed: Boolean(user.email_confirmed_at),
    profile: profile as Profile,
    role: roleRow.role as AppRole,
  };
}

export async function getIncompleteAuthUser(): Promise<{
  userId: string;
  email: string;
} | null> {
  if (!hasSupabasePublicEnv()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile }, { data: roleRow }] = await Promise.all([
    supabase.from("profiles").select("id").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
  ]);

  if (profile && roleRow) return null;
  return { userId: user.id, email: user.email ?? "your account" };
}

export async function requireAuthContext(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export async function requireActiveRole(allowedRoles: AppRole[]): Promise<AuthContext> {
  const ctx = await requireAuthContext();

  if (!ctx.emailConfirmed) {
    redirect("/verify-email");
  }

  const statusRedirect = getStatusRedirectPath(ctx.profile.account_status);
  if (statusRedirect) {
    redirect(statusRedirect);
  }

  if (!allowedRoles.includes(ctx.role)) {
    redirect(getDashboardPathForRole(ctx.role));
  }

  return ctx;
}
