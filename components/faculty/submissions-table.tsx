"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/form-controls";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

interface SubmissionRow {
  id: string;
  attempt_number: number;
  status: string;
  is_late: boolean;
  submitted_at: string;
  student?: { id: string; full_name: string; email: string } | Array<{ id: string; full_name: string; email: string }>;
  task?: {
    id: string;
    title: string;
    max_marks: number;
    offering?: { subject?: { code: string; title: string } | Array<{ code: string; title: string }> } | Array<{ subject?: { code: string; title: string } | Array<{ code: string; title: string }> }>;
  } | Array<{
    id: string;
    title: string;
    max_marks: number;
    offering?: { subject?: { code: string; title: string } | Array<{ code: string; title: string }> } | Array<{ subject?: { code: string; title: string } | Array<{ code: string; title: string }> }>;
  }>;
  reviews?: Array<{ marks_awarded: number | null }>;
}

export function SubmissionsTable({
  submissions,
  initialTaskId,
}: {
  submissions: SubmissionRow[];
  initialTaskId?: string;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [taskFilter, setTaskFilter] = useState(initialTaskId ?? "all");

  const taskOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of submissions) {
      const taskObj = Array.isArray(s.task) ? s.task[0] : s.task;
      if (taskObj?.id && !map.has(taskObj.id)) {
        map.set(taskObj.id, taskObj.title);
      }
    }
    return Array.from(map.entries());
  }, [submissions]);

  const filtered = useMemo(() => {
    return submissions.filter((s) => {
      const studentObj = Array.isArray(s.student) ? s.student[0] : s.student;
      const taskObj = Array.isArray(s.task) ? s.task[0] : s.task;
      const q = search.trim().toLowerCase();

      if (
        q &&
        !(studentObj?.full_name ?? "").toLowerCase().includes(q) &&
        !(studentObj?.email ?? "").toLowerCase().includes(q) &&
        !(taskObj?.title ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (taskFilter !== "all" && taskObj?.id !== taskFilter) return false;
      return true;
    });
  }, [submissions, search, statusFilter, taskFilter]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search student or practical..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={taskFilter} onChange={(e) => setTaskFilter(e.target.value)}>
          <option value="all">All Practicals</option>
          {taskOptions.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="resubmitted">Resubmitted</option>
          <option value="under_review">Under Review</option>
          <option value="revision_requested">Revision Requested</option>
          <option value="reviewed">Reviewed</option>
          <option value="graded">Graded</option>
          <option value="late">Late</option>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Practical</th>
              <th className="px-4 py-3">Attempt</th>
              <th className="px-4 py-3">Submitted (IST)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Marks</th>
              <th className="px-4 py-3 text-right">Evaluate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No submissions match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((sub) => {
                const studentObj = Array.isArray(sub.student)
                  ? sub.student[0]
                  : sub.student;
                const taskObj = Array.isArray(sub.task) ? sub.task[0] : sub.task;
                const offObj = Array.isArray(taskObj?.offering)
                  ? taskObj?.offering[0]
                  : taskObj?.offering;
                const subObj = Array.isArray(offObj?.subject)
                  ? offObj?.subject[0]
                  : offObj?.subject;
                const latestReview = sub.reviews?.[sub.reviews.length - 1];

                return (
                  <tr key={sub.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {studentObj?.full_name ?? "Student"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {studentObj?.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">
                        {taskObj?.title}
                      </p>
                      <p className="text-xs text-slate-500">{subObj?.code}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      #{sub.attempt_number}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatIST(sub.submitted_at)} IST
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={sub.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {latestReview?.marks_awarded !== null &&
                      latestReview?.marks_awarded !== undefined
                        ? `${latestReview.marks_awarded} / ${taskObj?.max_marks}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/faculty/submissions/${sub.id}`}
                        className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
