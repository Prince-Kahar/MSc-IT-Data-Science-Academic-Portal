"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "@/components/ui/form-controls";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

interface StudentSubmissionItem {
  id: string;
  task_id: string;
  attempt_number: number;
  status: string;
  submitted_at: string;
  taskTitle: string;
  maxMarks: number;
  offeringId: string;
  subjectCode: string;
  subjectTitle: string;
  latestMarks: number | null;
}

export function SubmissionsHistory({
  items,
}: {
  items: StudentSubmissionItem[];
}) {
  const [subjectFilter, setSubjectFilter] = useState("all");

  const subjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of items) {
      map.set(s.offeringId, `${s.subjectCode} — ${s.subjectTitle}`);
    }
    return Array.from(map.entries());
  }, [items]);

  const filtered = useMemo(
    () =>
      items.filter(
        (s) => subjectFilter === "all" || s.offeringId === subjectFilter
      ),
    [items, subjectFilter]
  );

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <Select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
        >
          <option value="all">All Subjects</option>
          {subjects.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Practical</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Attempt</th>
              <th className="px-4 py-3">Submitted (IST)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Marks</th>
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {s.taskTitle}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {s.subjectCode} — {s.subjectTitle}
                </td>
                <td className="px-4 py-3 font-mono text-xs">
                  #{s.attempt_number}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {formatIST(s.submitted_at)} IST
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {s.latestMarks !== null
                    ? `${s.latestMarks} / ${s.maxMarks}`
                    : "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/student/practicals/${s.task_id}`}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    View Feedback
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
