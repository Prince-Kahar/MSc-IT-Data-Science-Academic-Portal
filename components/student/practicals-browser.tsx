"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/form-controls";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

interface StudentTaskRow {
  id: string;
  title: string;
  status: string;
  due_at: string;
  max_marks: number;
  max_attempts: number;
  subjectCode: string;
  subjectTitle: string;
  unitNumber: number;
  unitTitle: string;
  latestSubmissionStatus: string | null;
  latestMarks: number | null;
}

export function PracticalsBrowser({ tasks }: { tasks: StudentTaskRow[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.subjectCode.toLowerCase().includes(q) &&
        !t.subjectTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter === "pending" && t.latestSubmissionStatus !== null) {
        return false;
      }
      if (
        statusFilter !== "all" &&
        statusFilter !== "pending" &&
        t.latestSubmissionStatus !== statusFilter
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 max-w-2xl">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search practicals or subjects..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Practicals</option>
          <option value="pending">Not Submitted</option>
          <option value="submitted">Submitted</option>
          <option value="revision_requested">Revision Requested</option>
          <option value="resubmitted">Resubmitted</option>
          <option value="graded">Graded</option>
          <option value="late">Late</option>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Practical</th>
              <th className="px-4 py-3">Subject &amp; Unit</th>
              <th className="px-4 py-3">Deadline (IST)</th>
              <th className="px-4 py-3">Submission Status</th>
              <th className="px-4 py-3">Marks</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No matching practical assignments found.
                </td>
              </tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      Max Marks: {t.max_marks} · Max Attempts: {t.max_attempts}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    <p className="font-medium">
                      {t.subjectCode} — {t.subjectTitle}
                    </p>
                    <p className="text-slate-500">
                      Unit {t.unitNumber}: {t.unitTitle}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {formatIST(t.due_at)} IST
                  </td>
                  <td className="px-4 py-3">
                    {t.latestSubmissionStatus ? (
                      <StatusBadge status={t.latestSubmissionStatus} />
                    ) : (
                      <StatusBadge status="pending" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {t.latestMarks !== null
                      ? `${t.latestMarks} / ${t.max_marks}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/student/practicals/${t.id}`}
                      className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      {t.latestSubmissionStatus ? "View / Resubmit" : "Open & Submit"}
                    </Link>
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
