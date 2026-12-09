import Link from "next/link";
import {
  BookOpen,
  Users,
  CheckCircle2,
  Clock,
  ClipboardCheck,
  FileSpreadsheet,
  PlusCircle,
  Upload,
  ArrowRight,
} from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getFacultyDashboardStats } from "@/services/faculty/faculty.service";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

export const metadata = {
  title: "Faculty Dashboard",
};

export default async function FacultyDashboardPage() {
  const ctx = await requireActiveRole(["faculty"]);
  const stats = await getFacultyDashboardStats(ctx.userId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Faculty Workspace
          </h1>
          <p className="text-sm text-slate-500">
            Welcome, {ctx.profile.full_name}. Manage units, study materials,
            practical assignments, and student evaluations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/faculty/subjects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Open Subject</span>
          </Link>
          <Link
            href="/faculty/materials"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Material</span>
          </Link>
          <Link
            href="/faculty/practicals/create"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Create Practical</span>
          </Link>
          <Link
            href="/faculty/submissions"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Review Submissions</span>
          </Link>
        </div>
      </div>

      {stats.assignedSubjectsCount > 0 && stats.totalUnitsCount === 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold text-slate-900">
              Getting Started: Create &amp; Complete Your First Unit
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              1. Open an assigned subject → 2. Add a unit and upload study
              materials → 3. Mark the unit Completed to unlock practical
              assignments.
            </p>
          </div>
          <Link
            href="/faculty/subjects"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 shrink-0"
          >
            <span>Open Assigned Subjects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Assigned Subjects"
          value={stats.assignedSubjectsCount}
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          title="Active Students"
          value={stats.activeStudentsCount}
          icon={Users}
          accent="slate"
        />
        <StatCard
          title="Completed Units"
          value={stats.completedUnitsCount}
          subtitle={`of ${stats.totalUnitsCount} total units`}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Units In Progress"
          value={stats.inProgressUnitsCount}
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title="Published Practicals"
          value={stats.publishedTasksCount}
          icon={ClipboardCheck}
          accent="slate"
        />
        <StatCard
          title="Pending Reviews"
          value={stats.pendingSubmissionsCount}
          icon={FileSpreadsheet}
          accent={stats.pendingSubmissionsCount > 0 ? "amber" : "green"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Subject-wise Unit Progress</CardTitle>
            <Link
              href="/faculty/subjects"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.offerings.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                No subjects assigned yet. Contact an administrator.
              </p>
            ) : (
              stats.offerings.map((item) => {
                const off = Array.isArray(item.offering)
                  ? item.offering[0]
                  : item.offering;
                const sub = Array.isArray(off?.subject)
                  ? off?.subject[0]
                  : off?.subject;
                const coh = Array.isArray(off?.cohort)
                  ? off?.cohort[0]
                  : off?.cohort;
                const units = off?.units ?? [];
                const completed = units.filter(
                  (u: { status: string }) => u.status === "completed"
                ).length;
                const pct =
                  units.length > 0
                    ? Math.round((completed / units.length) * 100)
                    : 0;

                return (
                  <Link
                    key={item.id}
                    href={`/faculty/subjects/${item.offering_id}`}
                    className="block rounded-lg border border-slate-200 p-3.5 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {sub?.code} — {sub?.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {coh?.name} · {completed}/{units.length} units completed
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </div>
                    <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Student Submissions</CardTitle>
              <Link
                href="/faculty/submissions"
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Review queue
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {stats.recentSubmissions.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">
                  No submissions received yet.
                </p>
              ) : (
                stats.recentSubmissions.map((sub) => {
                  const student = Array.isArray(sub.student)
                    ? sub.student[0]
                    : sub.student;
                  const task = Array.isArray(sub.task) ? sub.task[0] : sub.task;

                  return (
                    <Link
                      key={sub.id}
                      href={`/faculty/submissions/${sub.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {student?.full_name ?? "Student"} · Attempt #{sub.attempt_number}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {task?.title} · {formatIST(sub.submitted_at)} IST
                        </p>
                      </div>
                      <StatusBadge status={sub.status} />
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upcoming Practical Deadlines</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {stats.upcomingDeadlines.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">
                  No upcoming practical deadlines.
                </p>
              ) : (
                stats.upcomingDeadlines.map((t) => {
                  const off = Array.isArray(t.offering) ? t.offering[0] : t.offering;
                  const sub = Array.isArray(off?.subject)
                    ? off?.subject[0]
                    : off?.subject;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-500">{sub?.code}</p>
                      </div>
                      <span className="text-xs font-medium text-slate-600 shrink-0">
                        {formatIST(t.due_at)} IST
                      </span>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
