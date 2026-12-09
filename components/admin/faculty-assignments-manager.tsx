"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Link2, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  assignFacultyToOfferingAction,
  removeFacultyAssignmentAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface FacultyMember {
  id: string;
  full_name: string;
  email: string;
}

interface OfferingWithFaculty {
  id: string;
  section: string;
  subject?: { code: string; title: string } | Array<{ code: string; title: string }>;
  cohort?: { name: string } | Array<{ name: string }>;
  semester?: { title: string } | Array<{ title: string }>;
  faculty_assignments?: Array<{
    id: string;
    is_primary: boolean;
    faculty?: { id: string; full_name: string; email: string } | Array<{ id: string; full_name: string; email: string }>;
  }>;
}

export function FacultyAssignmentsManager({
  faculty,
  offerings,
}: {
  faculty: FacultyMember[];
  offerings: OfferingWithFaculty[];
}) {
  const router = useRouter();
  const [facultyId, setFacultyId] = useState(faculty[0]?.id ?? "");
  const [offeringId, setOfferingId] = useState(offerings[0]?.id ?? "");
  const effectiveFacultyId = faculty.some((f) => f.id === facultyId)
    ? facultyId
    : (faculty[0]?.id ?? "");
  const effectiveOfferingId = offerings.some((o) => o.id === offeringId)
    ? offeringId
    : (offerings[0]?.id ?? "");
  const [busy, setBusy] = useState(false);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await assignFacultyToOfferingAction(
      effectiveFacultyId,
      effectiveOfferingId,
      true
    );
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleRemove(assignmentId: string) {
    const res = await removeFacultyAssignmentAction(assignmentId);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Assign Faculty to Offering</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAssign} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Faculty Member</Label>
              <Select
                required
                value={effectiveFacultyId}
                onChange={(e) => setFacultyId(e.target.value)}
              >
                <option value="">Select faculty</option>
                {faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.full_name} ({f.email})
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Subject Offering</Label>
              <Select
                required
                value={effectiveOfferingId}
                onChange={(e) => setOfferingId(e.target.value)}
              >
                <option value="">
                  {offerings.length === 0
                    ? "No subject offerings available"
                    : "Select offering"}
                </option>
                {offerings.map((o) => {
                  const sub = Array.isArray(o.subject) ? o.subject[0] : o.subject;
                  const coh = Array.isArray(o.cohort) ? o.cohort[0] : o.cohort;
                  const sem = Array.isArray(o.semester) ? o.semester[0] : o.semester;
                  return (
                    <option key={o.id} value={o.id}>
                      {sub?.code} · {sub?.title} ({coh?.name} / {sem?.title})
                    </option>
                  );
                })}
              </Select>
              {offerings.length === 0 && (
                <p className="text-[11px] text-amber-700">
                  <Link href="/admin/subject-offerings" className="underline font-medium">
                    Create a Subject Offering first →
                  </Link>
                </p>
              )}
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={busy || !effectiveFacultyId || !effectiveOfferingId}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              <span>Assign Subject</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-3">
        {offerings.map((off) => {
          const sub = Array.isArray(off.subject) ? off.subject[0] : off.subject;
          const coh = Array.isArray(off.cohort) ? off.cohort[0] : off.cohort;
          const sem = Array.isArray(off.semester) ? off.semester[0] : off.semester;
          const assignments = off.faculty_assignments ?? [];

          return (
            <Card key={off.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {sub?.code} — {sub?.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {coh?.name} · {sem?.title} · Section {off.section}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {assignments.length === 0 ? (
                    <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                      No faculty assigned
                    </span>
                  ) : (
                    assignments.map((a) => {
                      const fac = Array.isArray(a.faculty) ? a.faculty[0] : a.faculty;
                      return (
                        <div
                          key={a.id}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {fac?.full_name ?? "Faculty"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemove(a.id)}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Remove assignment"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
