"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Users, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  bulkEnrollCohortInOfferingAction,
  enrollStudentInOfferingAction,
  removeStudentEnrollmentAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Cohort } from "@/types/database";

interface StudentOption {
  id: string;
  full_name: string;
  email: string;
}

interface OfferingOption {
  id: string;
  section: string;
  subject?: { code: string; title: string } | Array<{ code: string; title: string }>;
  cohort?: { id: string; name: string } | Array<{ id: string; name: string }>;
  semester?: { title: string } | Array<{ title: string }>;
  student_enrollments?: Array<{
    id: string;
    status: string;
    student?: { id: string; full_name: string; email: string } | Array<{ id: string; full_name: string; email: string }>;
  }>;
}

export function StudentEnrollmentsManager({
  students,
  cohorts,
  offerings,
}: {
  students: StudentOption[];
  cohorts: Cohort[];
  offerings: OfferingOption[];
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [singleOfferingId, setSingleOfferingId] = useState(offerings[0]?.id ?? "");
  const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [bulkOfferingId, setBulkOfferingId] = useState(offerings[0]?.id ?? "");
  const [busy, setBusy] = useState<"single" | "bulk" | null>(null);

  const effectiveStudentId = students.some((s) => s.id === studentId)
    ? studentId
    : (students[0]?.id ?? "");
  const effectiveSingleOfferingId = offerings.some((o) => o.id === singleOfferingId)
    ? singleOfferingId
    : (offerings[0]?.id ?? "");
  const effectiveCohortId = cohorts.some((c) => c.id === cohortId)
    ? cohortId
    : (cohorts[0]?.id ?? "");
  const effectiveBulkOfferingId = offerings.some((o) => o.id === bulkOfferingId)
    ? bulkOfferingId
    : (offerings[0]?.id ?? "");

  async function handleSingle(e: React.FormEvent) {
    e.preventDefault();
    setBusy("single");
    const res = await enrollStudentInOfferingAction(
      effectiveStudentId,
      effectiveSingleOfferingId,
    );
    setBusy(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleBulk(e: React.FormEvent) {
    e.preventDefault();
    setBusy("bulk");
    const res = await bulkEnrollCohortInOfferingAction(
      effectiveCohortId,
      effectiveBulkOfferingId,
    );
    setBusy(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleUnenroll(enrollmentId: string, studentName: string) {
    if (!window.confirm(`Remove "${studentName}" from this subject offering?`)) return;
    const res = await removeStudentEnrollmentAction(enrollmentId);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Enroll Individual Student</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSingle} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Active Student</Label>
                <Select
                  required
                  value={effectiveStudentId}
                  onChange={(e) => setStudentId(e.target.value)}
                >
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.email})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Subject Offering</Label>
                <Select
                  required
                  value={effectiveSingleOfferingId}
                  onChange={(e) => setSingleOfferingId(e.target.value)}
                >
                  <option value="">Select offering</option>
                  {offerings.map((o) => {
                    const sub = Array.isArray(o.subject) ? o.subject[0] : o.subject;
                    const coh = Array.isArray(o.cohort) ? o.cohort[0] : o.cohort;
                    return (
                      <option key={o.id} value={o.id}>
                        {sub?.code} — {sub?.title} ({coh?.name})
                      </option>
                    );
                  })}
                </Select>
              </div>
              <Button
                type="submit"
                disabled={busy !== null || !effectiveStudentId || !effectiveSingleOfferingId}
              >
                {busy === "single" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                <span>Enroll Student</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bulk Enroll Admission Batch</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBulk} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Admission Batch / Cohort</Label>
                <Select
                  required
                  value={effectiveCohortId}
                  onChange={(e) => setCohortId(e.target.value)}
                >
                  <option value="">Select batch</option>
                  {cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.admission_year})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Subject Offering</Label>
                <Select
                  required
                  value={effectiveBulkOfferingId}
                  onChange={(e) => setBulkOfferingId(e.target.value)}
                >
                  <option value="">Select offering</option>
                  {offerings.map((o) => {
                    const sub = Array.isArray(o.subject) ? o.subject[0] : o.subject;
                    const coh = Array.isArray(o.cohort) ? o.cohort[0] : o.cohort;
                    return (
                      <option key={o.id} value={o.id}>
                        {sub?.code} — {sub?.title} ({coh?.name})
                      </option>
                    );
                  })}
                </Select>
              </div>
              <Button
                type="submit"
                variant="secondary"
                disabled={busy !== null || !effectiveCohortId || !effectiveBulkOfferingId}
              >
                {busy === "bulk" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Users className="h-4 w-4" />
                )}
                <span>Enroll Entire Active Batch</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Subject Offering</th>
              <th className="px-4 py-3">Batch</th>
              <th className="px-4 py-3">Semester</th>
              <th className="px-4 py-3">Enrolled Students</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {offerings.map((o) => {
              const sub = Array.isArray(o.subject) ? o.subject[0] : o.subject;
              const coh = Array.isArray(o.cohort) ? o.cohort[0] : o.cohort;
              const sem = Array.isArray(o.semester) ? o.semester[0] : o.semester;
              const activeEnrollments = (o.student_enrollments ?? []).filter(
                (e) => e.status === "active"
              );

              return (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {sub?.code} — {sub?.title}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{coh?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{sem?.title ?? "—"}</td>
                  <td className="px-4 py-3">
                    {activeEnrollments.length === 0 ? (
                      <span className="text-xs text-slate-400">None</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {activeEnrollments.map((enr) => {
                          const st = Array.isArray(enr.student)
                            ? enr.student[0]
                            : enr.student;
                          return (
                            <span
                              key={enr.id}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-800"
                            >
                              <span>{st?.full_name ?? "Student"}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUnenroll(enr.id, st?.full_name ?? "Student")
                                }
                                className="text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Remove enrollment"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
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
