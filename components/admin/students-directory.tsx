"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldOff, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteUserAccountAction,
  toggleAccountStatusAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { StatusBadge } from "@/components/ui/badge";
import type { Cohort, Program } from "@/types/database";

interface StudentItem {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  account_status: string;
  program_enrollments?: Array<{
    program_id: string;
    cohort_id: string;
    roll_number: string | null;
    program?: { name?: string } | Array<{ name?: string }>;
    cohort?: { name?: string } | Array<{ name?: string }>;
  }>;
  subject_enrollments?: Array<{ id: string; status: string }>;
}

export function StudentsDirectory({
  students,
  programs,
  cohorts,
}: {
  students: StudentItem[];
  programs: Program[];
  cohorts: Cohort[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [cohortFilter, setCohortFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      const q = search.trim().toLowerCase();
      if (
        q &&
        !s.full_name.toLowerCase().includes(q) &&
        !s.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== "all" && s.account_status !== statusFilter) {
        return false;
      }
      if (
        programFilter &&
        !(s.program_enrollments ?? []).some((e) => e.program_id === programFilter)
      ) {
        return false;
      }
      if (
        cohortFilter &&
        !(s.program_enrollments ?? []).some((e) => e.cohort_id === cohortFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [students, search, statusFilter, programFilter, cohortFilter]);

  async function handleStatusToggle(userId: string, currentStatus: string) {
    const nextStatus = currentStatus === "suspended" ? "active" : "suspended";
    const reason =
      nextStatus === "suspended"
        ? window.prompt("Reason for suspending student account:") ?? undefined
        : undefined;
    if (nextStatus === "suspended" && reason === undefined) return;

    setBusyId(userId);
    const res = await toggleAccountStatusAction(userId, nextStatus, reason);
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(userId: string, name: string) {
    if (!window.confirm(`Delete student account "${name}"? This cannot be undone.`)) {
      return;
    }
    setBusyId(userId);
    const res = await deleteUserAccountAction(userId);
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search name or email..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={programFilter}
          onChange={(e) => {
            setProgramFilter(e.target.value);
            setCohortFilter("");
          }}
        >
          <option value="">All Programmes</option>
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select
          value={cohortFilter}
          onChange={(e) => setCohortFilter(e.target.value)}
        >
          <option value="">All Batches</option>
          {cohorts
            .filter((c) => !programFilter || c.program_id === programFilter)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.admission_year})
              </option>
            ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="suspended">Suspended</option>
          <option value="rejected">Rejected</option>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Programme / Batch</th>
              <th className="px-4 py-3">Roll No.</th>
              <th className="px-4 py-3">Subjects</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Account Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No matching students found.
                </td>
              </tr>
            ) : (
              filtered.map((s) => {
                const enr = s.program_enrollments?.[0];
                const prog = Array.isArray(enr?.program) ? enr?.program[0] : enr?.program;
                const coh = Array.isArray(enr?.cohort) ? enr?.cohort[0] : enr?.cohort;
                const subjCount = (s.subject_enrollments ?? []).filter(
                  (e) => e.status === "active"
                ).length;

                return (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{s.full_name}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{prog?.name ?? "—"}</p>
                      <p className="text-xs text-slate-500">{coh?.name ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {enr?.roll_number ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{subjCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.account_status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {(s.account_status === "active" ||
                          s.account_status === "suspended") && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === s.id}
                            onClick={() => handleStatusToggle(s.id, s.account_status)}
                          >
                            {s.account_status === "suspended" ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Reactivate</span>
                              </>
                            ) : (
                              <>
                                <ShieldOff className="h-3.5 w-3.5 text-red-600" />
                                <span>Suspend</span>
                              </>
                            )}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === s.id}
                          onClick={() => handleDelete(s.id, s.full_name)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          <span>Delete</span>
                        </Button>
                      </div>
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
