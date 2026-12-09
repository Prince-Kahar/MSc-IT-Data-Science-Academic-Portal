import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getAuthContext, getDashboardPathForRole } from "@/lib/auth/session";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SignOutButton } from "@/components/shared/sign-out-button";

export const metadata = {
  title: "Account Suspended",
};

async function SuspendedContent() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (ctx.profile.account_status === "active") {
    redirect(getDashboardPathForRole(ctx.role));
  }
  if (ctx.profile.account_status === "pending_approval") {
    redirect("/pending-approval");
  }

  return (
    <Card className="w-full max-w-md text-center">
      <CardHeader>
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <CardTitle className="text-xl">Account Suspended</CardTitle>
        <CardDescription>{ctx.email}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-slate-600">
          Your access to the MSc IT &amp; Data Science Academic Portal has been
          temporarily suspended by an administrator.
        </p>
        {ctx.profile.suspended_reason && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 text-left">
            <strong>Reason:</strong> {ctx.profile.suspended_reason}
          </div>
        )}
        <div className="pt-2">
          <SignOutButton />
        </div>
      </CardContent>
    </Card>
  );
}

export default function SuspendedPage() {
  return (
    <Suspense fallback={<div className="h-56 w-full max-w-md animate-pulse rounded-xl bg-white border border-slate-200" />}>
      <SuspendedContent />
    </Suspense>
  );
}
