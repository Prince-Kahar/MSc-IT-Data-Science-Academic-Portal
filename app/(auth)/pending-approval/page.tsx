import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Clock, XCircle } from "lucide-react";
import { getAuthContext, getDashboardPathForRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { SignOutButton } from "@/components/shared/sign-out-button";

export const metadata = {
  title: "Registration Status",
};

async function PendingApprovalContent() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  if (!ctx.emailConfirmed) redirect("/verify-email");
  if (ctx.profile.account_status === "active") {
    redirect(getDashboardPathForRole(ctx.role));
  }
  if (ctx.profile.account_status === "suspended") {
    redirect("/suspended");
  }

  const supabase = await createClient();
  const { data: enrollment } = await supabase
    .from("student_program_enrollments")
    .select("status, program:programs(name), cohort:cohorts(name, admission_year)")
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const programObj = Array.isArray(enrollment?.program)
    ? enrollment?.program[0]
    : enrollment?.program;
  const cohortObj = Array.isArray(enrollment?.cohort)
    ? enrollment?.cohort[0]
    : enrollment?.cohort;

  const isRejected = ctx.profile.account_status === "rejected";

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="text-center">
        <div
          className={`mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full ${
            isRejected ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
          }`}
        >
          {isRejected ? <XCircle className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
        </div>
        <CardTitle className="text-xl">
          {isRejected ? "Registration Not Approved" : "Awaiting Administrator Approval"}
        </CardTitle>
        <CardDescription>
          {ctx.profile.full_name} ({ctx.email})
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Account Status</span>
            <StatusBadge status={ctx.profile.account_status} />
          </div>
          {programObj && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Programme</span>
              <span className="font-medium text-slate-900">{programObj.name}</span>
            </div>
          )}
          {cohortObj && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Admission Batch</span>
              <span className="font-medium text-slate-900">
                {cohortObj.name} ({cohortObj.admission_year})
              </span>
            </div>
          )}
        </div>

        {isRejected ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <strong>Reason:</strong>{" "}
            {ctx.profile.rejection_reason ??
              "Please contact the academic administrator for clarification."}
          </div>
        ) : (
          <p className="text-sm text-slate-600 text-center">
            Your email is verified. Once an administrator approves your
            registration and assigns your semester subjects, your student
            dashboard will unlock automatically.
          </p>
        )}

        <div className="flex justify-center pt-2">
          <SignOutButton />
        </div>
      </CardContent>
    </Card>
  );
}

export default function PendingApprovalPage() {
  return (
    <Suspense fallback={<div className="h-64 w-full max-w-lg animate-pulse rounded-xl bg-white border border-slate-200" />}>
      <PendingApprovalContent />
    </Suspense>
  );
}
