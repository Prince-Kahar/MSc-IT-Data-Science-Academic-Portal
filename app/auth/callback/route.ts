import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDashboardPathForRole, getStatusRedirectPath } from "@/lib/auth/session";
import type { AppRole, AccountStatus } from "@/types/database";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//") ? next : null;

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      if (safeNext) {
        return NextResponse.redirect(`${origin}${safeNext}`);
      }

      const [{ data: profile }, { data: roleRow }] = await Promise.all([
        supabase
          .from("profiles")
          .select("account_status")
          .eq("id", data.user.id)
          .maybeSingle(),
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id)
          .maybeSingle(),
      ]);

      const statusRedirect = profile
        ? getStatusRedirectPath(profile.account_status as AccountStatus)
        : "/pending-approval";
      if (statusRedirect) {
        return NextResponse.redirect(`${origin}${statusRedirect}`);
      }

      const role = (roleRow?.role ?? "student") as AppRole;
      return NextResponse.redirect(`${origin}${getDashboardPathForRole(role)}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
