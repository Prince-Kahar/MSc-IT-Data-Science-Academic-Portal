import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import {
  getAuthContext,
  getDashboardPathForRole,
  getIncompleteAuthUser,
  getStatusRedirectPath,
} from "@/lib/auth/session";

async function AuthenticatedRedirect() {
  const ctx = await getAuthContext();
  if (!ctx) {
    const incomplete = await getIncompleteAuthUser();
    if (incomplete) {
      redirect("/login?error=incomplete_profile");
    }
    return null;
  }

  if (!ctx.emailConfirmed) {
    redirect("/verify-email");
  }
  const statusPath = getStatusRedirectPath(ctx.profile.account_status);
  if (statusPath) {
    redirect(statusPath);
  }
  redirect(getDashboardPathForRole(ctx.role));
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Suspense fallback={null}>
        <AuthenticatedRedirect />
      </Suspense>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-semibold text-sm">
              MSc
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                MSc IT &amp; Data Science Academic Portal
              </p>
              <p className="text-xs text-slate-500">
                Postgraduate Department Management System
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Student Register
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              MSc Information Technology &amp; MSc Data Science
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Centralized academic workflow for syllabus, units, practicals, and evaluations.
            </h1>
            <p className="text-base text-slate-600 sm:text-lg leading-relaxed">
              A structured postgraduate academic portal connecting administrators,
              subject faculty, and enrolled students across independent admission
              batches, semesters, and academic years.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                <span>Access Portal</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <span>New Student Registration</span>
              </Link>
            </div>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="inline-flex rounded-lg bg-blue-50 p-2 text-blue-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900">
                Syllabus &amp; Unit Materials
              </h2>
              <p className="text-sm text-slate-600">
                Access approved subject syllabi, unit-wise lecture notes, slides,
                and reference materials securely.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="inline-flex rounded-lg bg-blue-50 p-2 text-blue-600">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900">
                Unit-Gated Practicals
              </h2>
              <p className="text-sm text-slate-600">
                Practicals unlock and publish strictly after faculty mark the
                corresponding academic unit as completed.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="inline-flex rounded-lg bg-blue-50 p-2 text-blue-600">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900">
                Tracked Submissions
              </h2>
              <p className="text-sm text-slate-600">
                Submit documents, archives, or source code with attempt history,
                resubmission tracking, and faculty feedback.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="inline-flex rounded-lg bg-blue-50 p-2 text-blue-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900">
                Verified Academic Access
              </h2>
              <p className="text-sm text-slate-600">
                Role-isolated access with admin registration approval, private
                storage URLs, and PostgreSQL row-level security.
              </p>
            </div>
          </div>

          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              How the Portal Works (3 Simple Steps)
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Step 1 · Administrator
                </p>
                <p className="font-medium text-slate-900">
                  1-Click Setup &amp; Approvals
                </p>
                <p className="text-xs text-slate-600">
                  Initialize batches, semesters, and subjects with Quick Setup,
                  assign faculty, and approve student registrations.
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Step 2 · Faculty
                </p>
                <p className="font-medium text-slate-900">
                  Units, Materials &amp; Practicals
                </p>
                <p className="text-xs text-slate-600">
                  Share unit lecture notes, mark completed units to unlock
                  practicals, and evaluate student submissions.
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Step 3 · Students
                </p>
                <p className="font-medium text-slate-900">
                  Study &amp; Submit Solutions
                </p>
                <p className="text-xs text-slate-600">
                  Download syllabi &amp; materials, submit practical attempts
                  before IST deadlines, and review marks and feedback.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
