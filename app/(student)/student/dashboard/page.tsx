import Link from "next/link";
import {
  BookOpen,
  ClipboardCheck,
  Clock,
  CheckCircle2,
  Award,
  ArrowRight,
  Megaphone,
  FileText,
} from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/services/student/student.service";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

export const metadata = {
  title: "Student Dashboard",
};

export default async function StudentDashboardPage() {
  const ctx = await requireActiveRole(["student"]);
  const data = await getStudentDashboardData(ctx.userId);

  const prog = Array.isArray(data.programEnrollment?.program)
    ? data.programEnrollment?.program[0]
    : data.programEnrollment?.program;
  const cohort = Array.isArray(data.programEnrollment?.cohort)
    ? data.programEnrollment?.cohort[0]
    : data.programEnrollment?.cohort;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Welcome, {ctx.profile.full_name}
          </h1>
          <p className="text-sm text-slate-500">
            {prog?.name ?? "MSc Programme"} · {cohort?.name ?? "Admission Batch"}
            {data.programEnrollment?.roll_number
              ? ` · Roll No: ${data.programEnrollment.roll_number}`
              : ""}
          </p>
        </div>
        <Link
          href="/student/practicals"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <span>View Practicals</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {data.pendingPracticals > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold text-amber-950">
              You have {data.pendingPracticals} pending practical assignment
              {data.pendingPracticals === 1 ? "" : "s"} to submit
            </p>
            <p className="text-xs text-amber-800 mt-0.5">
              Open your practicals list to review instructions and upload your
              solution before the IST deadline.
            </p>
          </div>
          <Link
            href="/student/practicals"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-amber-700 shrink-0"
          >
            <span>Submit Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Enrolled Subjects"
          value={data.totalSubjects}
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          title="Available Practicals"
          value={data.availablePracticals}
          icon={ClipboardCheck}
          accent="slate"
        />
        <StatCard
          title="Pending Practicals"
          value={data.pendingPracticals}
          icon={Clock}
          accent={data.pendingPracticals > 0 ? "amber" : "green"}
        />
        <StatCard
          title="Submitted"
          value={data.submittedPracticals}
          icon={CheckCircle2}
          accent="blue"
        />
        <StatCard
          title="Graded"
          value={data.gradedPracticals}
          icon={Award}
          accent="green"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Subject-wise Academic Progress</CardTitle>
            <Link
              href="/student/subjects"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              All subjects
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.subjectProgress.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                No subject enrollments active yet. Contact your administrator.
              </p>
            ) : (
              data.subjectProgress.map((sp) => {
                const pct =
                  sp.totalUnits > 0
                    ? Math.round((sp.completedUnits / sp.totalUnits) * 100)
                    : 0;
                return (
                  <Link
                    key={sp.offeringId}
                    href={`/student/subjects/${sp.offeringId}`}
                    className="block rounded-lg border border-slate-200 p-3.5 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {sp.subjectCode} — {sp.subjectTitle}
                        </p>
                        <p className="text-xs text-slate-500">
                          {sp.semesterTitle} · {sp.completedUnits}/{sp.totalUnits}{" "}
                          units completed · {sp.submittedTasks}/{sp.publishedTasks}{" "}
                          practicals submitted
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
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
            <CardHeader>
              <CardTitle>Upcoming Practical Deadlines</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {data.upcomingDeadlines.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">
                  No upcoming practical deadlines.
                </p>
              ) : (
                data.upcomingDeadlines.map((t) => (
                  <Link
                    key={t.id}
                    href={`/student/practicals/${t.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {t.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t.subjectCode} · {t.max_marks} marks
                      </p>
                    </div>
                    <span className="text-xs font-medium text-blue-700 shrink-0">
                      {formatIST(t.due_at)} IST
                    </span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Activity &amp; Submissions</CardTitle>
              <Link
                href="/student/submissions"
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                History
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {data.recentSubmissions.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">
                  No practical submissions yet.
                </p>
              ) : (
                data.recentSubmissions.map((sub) => {
                  const task = Array.isArray(sub.task) ? sub.task[0] : sub.task;
                  return (
                    <Link
                      key={sub.id}
                      href={`/student/practicals/${sub.task_id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {task?.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          Attempt #{sub.attempt_number} ·{" "}
                          {formatIST(sub.submitted_at)} IST
                        </p>
                      </div>
                      <StatusBadge status={sub.status} />
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span>Recently Uploaded Study Materials</span>
            </CardTitle>
            <Link
              href="/student/materials"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Browse all
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {data.recentMaterials.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">
                No study materials uploaded yet.
              </p>
            ) : (
              data.recentMaterials.map((m) => {
                const off = Array.isArray(m.offering) ? m.offering[0] : m.offering;
                const sub = Array.isArray(off?.subject)
                  ? off?.subject[0]
                  : off?.subject;
                return (
                  <Link
                    key={m.id}
                    href={`/student/subjects/${m.offering_id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {m.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {sub?.code} · {m.file_name}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">
                      {formatIST(m.created_at)}
                    </span>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-blue-600" />
              <span>Recent Announcements</span>
            </CardTitle>
            <Link
              href="/student/announcements"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {data.recentAnnouncements.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">
                No recent announcements.
              </p>
            ) : (
              data.recentAnnouncements.map((a) => (
                <div key={a.id} className="px-5 py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{a.title}</p>
                    <span className="text-xs text-slate-400 shrink-0">
                      {formatIST(a.published_at)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">{a.body}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
