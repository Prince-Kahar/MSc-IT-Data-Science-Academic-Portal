import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/forms/login-form";
import { SignOutButton } from "@/components/shared/sign-out-button";
import {
  getAuthContext,
  getDashboardPathForRole,
  getIncompleteAuthUser,
  getStatusRedirectPath,
} from "@/lib/auth/session";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";

export const metadata = {
  title: "Sign In",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; setup?: string }>;
}) {
  const [{ error, setup }, ctx] = await Promise.all([
    searchParams,
    getAuthContext(),
  ]);

  if (ctx) {
    if (!ctx.emailConfirmed) redirect("/verify-email");
    const statusPath = getStatusRedirectPath(ctx.profile.account_status);
    if (statusPath) redirect(statusPath);
    redirect(getDashboardPathForRole(ctx.role));
  }

  const incompleteUser = await getIncompleteAuthUser();
  if (incompleteUser) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-semibold">Account setup is incomplete</p>
              <p className="text-xs text-amber-800 mt-1">
                You are signed in as <strong>{incompleteUser.email}</strong>,
                but your portal profile or role has not been assigned yet.
                Please contact your department administrator or sign out to use
                another account.
              </p>
            </div>
          </div>
        </div>
        <div className="flex justify-center">
          <SignOutButton />
        </div>
      </div>
    );
  }

  const setupRequired = !hasSupabasePublicEnv() || setup === "required";
  const callbackError =
    error === "auth_callback_failed"
      ? "Verification or password reset link expired or failed. Please sign in or request a new link."
      : error === "incomplete_profile"
        ? "Your account profile/role is not configured yet. Please contact your administrator."
        : null;

  return <LoginForm setupRequired={setupRequired} initialError={callbackError} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; setup?: string }>;
}) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">Sign in</CardTitle>
        <CardDescription>
          Enter your portal credentials to access your academic workspace.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-slate-100" />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
        <div className="border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          New MSc IT or Data Science student?{" "}
          <Link
            href="/register"
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Create student account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
