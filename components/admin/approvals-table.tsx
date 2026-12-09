"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { approveStudentAction, rejectStudentAction } from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

interface PendingStudentRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  account_status: string;
  created_at: string;
  program_enrollments?: Array<{
    program?: { name?: string; code?: string } | Array<{ name?: string; code?: string }>;
    cohort?: { name?: string; admission_year?: number } | Array<{ name?: string; admission_year?: number }>;
  }>;
}

export function ApprovalsTable({ students }: { students: PendingStudentRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rollNumbers, setRollNumbers] = useState<Record<string, string>>({});
  const [autoEnroll, setAutoEnroll] = useState(true);

  async function handleApprove(studentId: string) {
    setBusyId(studentId);
    const res = await approveStudentAction(
      studentId,
      rollNumbers[studentId],
      autoEnroll
    );
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message ?? "Student approved");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleReject(studentId: string) {
    const reason = window.prompt("Enter reason for rejecting this registration:");
    if (!reason) return;
    setBusyId(studentId);
    const res = await rejectStudentAction(studentId, reason);
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message ?? "Registration rejected");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="space-y-3">
      <label className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-medium text-blue-900 cursor-pointer">
        <input
          type="checkbox"
          checked={autoEnroll}
          onChange={(e) => setAutoEnroll(e.target.checked)}
        />
        <span>
          Automatically enroll approved students into all active subjects of
          their selected batch
        </span>
      </label>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Student</th>
            <th className="px-4 py-3">Programme &amp; Batch</th>
            <th className="px-4 py-3">Registered</th>
            <th className="px-4 py-3">Roll Number (Optional)</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((student) => {
            const enr = student.program_enrollments?.[0];
            const program = Array.isArray(enr?.program) ? enr?.program[0] : enr?.program;
            const cohort = Array.isArray(enr?.cohort) ? enr?.cohort[0] : enr?.cohort;
            const isBusy = busyId === student.id;

            return (
              <tr key={student.id} className="hover:bg-slate-50/50">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{student.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {student.email} {student.phone ? `· ${student.phone}` : ""}
                  </p>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  <p className="font-medium">{program?.name ?? "Not selected"}</p>
                  <p className="text-xs text-slate-500">
                    {cohort ? `${cohort.name} (${cohort.admission_year})` : "—"}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {formatIST(student.created_at)}
                </td>
                <td className="px-4 py-3">
                  <Input
                    placeholder="e.g., MSCIT26-001"
                    className="h-8 w-36 text-xs"
                    value={rollNumbers[student.id] ?? ""}
                    onChange={(e) =>
                      setRollNumbers((prev) => ({
                        ...prev,
                        [student.id]: e.target.value,
                      }))
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={student.account_status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleApprove(student.id)}
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Approve</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleReject(student.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}
