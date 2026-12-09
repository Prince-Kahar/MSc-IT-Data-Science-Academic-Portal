import Link from "next/link";
import {
  Users,
  GraduationCap,
  UserCheck,
  Layers,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  ArrowRight,
} from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getAdminDashboardStats } from "@/services/academics/academics.service";
import { StatCard } from "@/components/shared/stat-card";
import { QuickSetupCard } from "@/components/admin/quick-setup-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

export const metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const ctx = await requireActiveRole(["admin"]);
  const stats = await getAdminDashboardStats();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Administrator Overview
          </h1>
          <p className="text-sm text-slate-500">
            Welcome back, {ctx.profile.full_name}. Live metrics across MSc IT
            and MSc Data Science programmes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/students/approvals"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <UserCheck className="h-4 w-4" />
            <span>Approvals ({stats.pendingRegistrations})</span>
          </Link>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <span>View Reports</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <QuickSetupCard
        programsCount={stats.programsCount}
        academicYearsCount={stats.academicYearsCount}
        activeCohorts={stats.activeCohorts}
        semestersCount={stats.semestersCount}
        totalSubjects={stats.totalSubjects}
        offeringsCount={stats.offeringsCount}
        totalFaculty={stats.totalFaculty}
        facultyAssignmentsCount={stats.facultyAssignmentsCount}
        totalStudents={stats.totalStudents}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle={`MSc IT: ${stats.mscItStudents} · MSc DS: ${stats.mscDsStudents}`}
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Total Faculty"
          value={stats.totalFaculty}
          subtitle="Active instructors"
          icon={GraduationCap}
          accent="slate"
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingRegistrations}
          subtitle="Awaiting review"
          icon={Clock}
          accent={stats.pendingRegistrations > 0 ? "amber" : "green"}
        />
        <StatCard
          title="Active Batches"
          value={stats.activeCohorts}
          subtitle={`${stats.totalSubjects} catalogue subjects`}
          icon={Layers}
          accent="slate"
        />
        <StatCard
          title="Practicals & Reviews"
          value={stats.totalPracticals}
          subtitle={`${stats.pendingEvaluations} pending evaluation`}
          icon={ClipboardCheck}
          accent="blue"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="MSc IT Active Enrollments"
          value={stats.mscItStudents}
          subtitle="Approved programme students"
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          title="MSc Data Science Active Enrollments"
          value={stats.mscDsStudents}
          subtitle="Approved programme students"
          icon={FileSpreadsheet}
          accent="blue"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Registrations</CardTitle>
            <Link
              href="/admin/students/approvals"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Manage approvals
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {stats.recentRegistrations.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">
                No user registrations recorded yet.
              </p>
            ) : (
              stats.recentRegistrations.map((reg) => (
                <div
                  key={reg.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {reg.full_name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {reg.email} · {formatIST(reg.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={reg.account_status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Platform Activity</CardTitle>
            <Link
              href="/admin/settings"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Audit summary
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {stats.recentActivity.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">
                No audit events logged yet.
              </p>
            ) : (
              stats.recentActivity.map((log) => {
                const actor = Array.isArray(log.actor) ? log.actor[0] : log.actor;
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {log.action}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {actor?.full_name ?? "System"} · {log.entity_type}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">
                      {formatIST(log.created_at)}
                    </span>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
