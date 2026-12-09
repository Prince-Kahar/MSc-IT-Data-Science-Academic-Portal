import { Download, FileText } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { getAdminReportsData } from "@/services/academics/academics.service";

export const metadata = {
  title: "Academic Reports",
};

export default async function AdminReportsPage() {
  await requireActiveRole(["admin"]);
  const rows = await getAdminReportsData();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Subject-wise Academic Reports
          </h1>
          <p className="text-sm text-slate-500">
            Unit completion, practical publication, submission volume, and
            evaluation status across all offerings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/admin/reports/pdf"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <FileText className="h-4 w-4" />
            <span>Export PDF Report</span>
          </a>
          <a
            href="/api/admin/reports/csv"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV Report</span>
          </a>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Programme / Batch</th>
              <th className="px-4 py-3">Students</th>
              <th className="px-4 py-3">Units Completed</th>
              <th className="px-4 py-3">Published Tasks</th>
              <th className="px-4 py-3">Submissions</th>
              <th className="px-4 py-3">Graded</th>
              <th className="px-4 py-3">Pending Review</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No subject offerings available for reporting yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.offeringId}>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold text-blue-700">
                      {row.subjectCode}
                    </p>
                    <p className="font-medium text-slate-900">{row.subjectTitle}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-800">{row.programName}</p>
                    <p className="text-xs text-slate-500">
                      {row.cohortName} · {row.semesterTitle}
                    </p>
                  </td>
                  <td className="px-4 py-3">{row.activeStudents}</td>
                  <td className="px-4 py-3">
                    {row.completedUnits} / {row.totalUnits}
                  </td>
                  <td className="px-4 py-3">{row.publishedTasks}</td>
                  <td className="px-4 py-3">{row.totalSubmissions}</td>
                  <td className="px-4 py-3 text-emerald-700 font-medium">
                    {row.gradedSubmissions}
                  </td>
                  <td className="px-4 py-3 text-amber-700 font-medium">
                    {row.pendingEvaluations}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
