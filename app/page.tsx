import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  getAuthContext,
  getDashboardPathForRole,
  getIncompleteAuthUser,
  getStatusRedirectPath,
} from "@/lib/auth/session";
import { getPublicPortalOverview } from "@/services/academics/public-overview.service";
import {
  LiveDepartmentOverview,
  LiveDepartmentSkeleton,
} from "@/components/home/live-department-overview";

async function LiveDepartmentSection() {
  const overview = await getPublicPortalOverview();
  return <LiveDepartmentOverview initialData={overview} />;
}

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

const CORE_MODULES = [
  {
    icon: BookOpen,
    accent: "bg-blue-50 text-blue-600 ring-blue-100",
    title: "Syllabus & Unit Notes",
    description:
      "Access official subject syllabi, unit-wise lecture notes, and multi-subject common study materials through secure signed links.",
  },
  {
    icon: ClipboardCheck,
    accent: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    title: "Unit-Gated Practicals",
    description:
      "Practical assignments publish automatically only after assigned faculty mark the corresponding syllabus unit as completed.",
  },
  {
    icon: FileText,
    accent: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    title: "Tracked Submissions",
    description:
      "Upload PDFs, source code, or archives with attempt tracking, resubmission support, IST deadline checks, and faculty evaluation.",
  },
  {
    icon: ShieldCheck,
    accent: "bg-amber-50 text-amber-600 ring-amber-100",
    title: "Verified Access & Reports",
    description:
      "Admin-approved student onboarding, role-isolated PostgreSQL Row-Level Security, and formatted PDF/CSV academic reporting.",
  },
] as const;

const PORTAL_ROLES = [
  {
    step: "01",
    role: "Administrator",
    badge: "Governance & Setup",
    title: "Structure Programmes, Faculty & Approvals",
    points: [
      "Configure programmes, admission batches, semesters, and subjects",
      "Provision faculty accounts and map subject offerings",
      "Verify and approve student registrations with instant notifications",
      "Export formatted PDF and CSV academic evaluation reports",
    ],
  },
  {
    step: "02",
    role: "Faculty",
    badge: "Teaching & Evaluation",
    title: "Manage Units, Common Notes & Grading",
    points: [
      "Publish unit materials or distribute common PDFs across multiple subjects",
      "Track syllabus progress and mark units completed to unlock practicals",
      "Create structured practical tasks with deadlines and max marks",
      "Review student submissions, award marks, and share feedback",
    ],
  },
  {
    step: "03",
    role: "Student",
    badge: "Learning & Submissions",
    title: "Study Materials & Track Progress",
    points: [
      "Browse enrolled subject offerings by semester and admission batch",
      "Download official syllabi and faculty-uploaded unit notes",
      "Submit practical solutions before IST deadlines and view attempt history",
      "Stay updated with department and subject-level announcements",
    ],
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Suspense fallback={null}>
        <AuthenticatedRedirect />
      </Suspense>

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm ring-1 ring-blue-700/20">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-900 group-hover:text-blue-700 transition-colors">
                MSc IT &amp; Data Science Portal
              </p>
              <p className="text-[11px] text-slate-500">
                Postgraduate Department Academic System
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#live-directory"
              className="hover:text-slate-900 transition-colors"
            >
              Live Directory
            </a>
            <a href="#modules" className="hover:text-slate-900 transition-colors">
              Modules
            </a>
            <a href="#workflow" className="hover:text-slate-900 transition-colors">
              Role Workflow
            </a>
            <a href="#security" className="hover:text-slate-900 transition-colors">
              Standards
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 hover:border-slate-300 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 transition-colors"
            >
              Register
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          {/* Subtle architectural background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-50/90 via-indigo-50/30 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-200 to-transparent"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              {/* Left Copy */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1.5 text-xs font-medium text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>MSc Information Technology &amp; MSc Data Science</span>
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.12]">
                  One structured workspace for{" "}
                  <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    postgraduate teaching
                  </span>{" "}
                  and evaluation.
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Built for postgraduate IT and Data Science departments to manage
                  programmes, batches, syllabi, unit-wise study materials,
                  unit-gated practicals, and faculty evaluations with full role
                  isolation.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-all"
                  >
                    <span>Sign in to Portal</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:border-slate-300 transition-all"
                  >
                    <span>Student Registration</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Admin-verified onboarding
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-blue-600" />
                    Private signed document delivery
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-indigo-600" />
                    IST submission deadlines
                  </span>
                </div>
              </div>

              {/* Right Visual Architecture Card */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-slate-100 shadow-xl ring-1 ring-slate-900/5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                        <Layers className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-white">
                          Academic Execution Pipeline
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Batch &amp; Semester Isolated
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      Live Portal
                    </span>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-blue-300">
                          1. Programme &amp; Offering Mapping
                        </span>
                        <span className="text-[11px] text-slate-400">Admin</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">
                        Dynamic programmes, cohorts, semesters, and faculty assignments
                        managed without hardcoded subjects.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-indigo-300">
                          2. Unit Notes &amp; Progress Gate
                        </span>
                        <span className="text-[11px] text-slate-400">Faculty</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">
                        Upload unit PDFs or multi-subject common notes; completing a unit
                        unlocks its practicals.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-emerald-300">
                          3. Submissions &amp; Gradebook
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Student &amp; Faculty
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">
                        Attempt tracking, faculty feedback, marks evaluation, and
                        formatted PDF/CSV reports.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-300" />
                      3 Role Portals
                    </span>
                    <span className="font-mono text-[11px] text-slate-300">
                      RLS Protected
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Real-Time Department Data (Streamed with Loader Fallback) */}
        <Suspense fallback={<LiveDepartmentSkeleton />}>
          <LiveDepartmentSection />
        </Suspense>

        {/* Core Modules */}
        <section id="modules" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Platform Capabilities
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Designed around real department workflows
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              Every module enforces batch isolation, clear unit progression, and
              auditable academic records.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Role Workflow */}
        <section
          id="workflow"
          className="border-y border-slate-200/80 bg-white py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Three Dedicated Workspaces
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Tailored dashboards for every academic role
              </h2>
              <p className="text-sm text-slate-600">
                Sign in once and the portal routes you directly to your verified
                Administrator, Faculty, or Student workspace.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {PORTAL_ROLES.map((item) => (
                <div
                  key={item.step}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {item.role}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>

                  <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                    {item.badge}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>

                  <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA & Standards */}
        <section id="security" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-8 text-white shadow-lg sm:p-12">
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Ready to begin the semester
                </span>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Access your academic dashboard or register as a student.
                </h2>
                <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                  Existing faculty and approved students can sign in immediately.
                  New students can register and select their programme and
                  admission batch for administrator verification.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  <span>Sign in</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  <span>Student Register</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-blue-600" />
            <span className="font-medium text-slate-700">
              MSc IT &amp; Data Science Academic Portal
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/login" className="hover:text-slate-900 transition-colors">
              Sign in
            </Link>
            <Link
              href="/register"
              className="hover:text-slate-900 transition-colors"
            >
              Student Registration
            </Link>
            <Link
              href="/forgot-password"
              className="hover:text-slate-900 transition-colors"
            >
              Reset Password
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
