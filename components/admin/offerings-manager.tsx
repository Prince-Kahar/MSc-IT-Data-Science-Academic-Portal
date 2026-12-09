"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createSubjectOfferingAction,
  deleteSubjectOfferingAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AcademicYear,
  Cohort,
  Program,
  ProgramSemester,
  Subject,
} from "@/types/database";

interface OfferingRow {
  id: string;
  section: string;
  subject?: { code: string; title: string } | Array<{ code: string; title: string }>;
  program?: { name: string } | Array<{ name: string }>;
  cohort?: { name: string } | Array<{ name: string }>;
  semester?: { title: string } | Array<{ title: string }>;
  academic_year?: { label: string } | Array<{ label: string }>;
  faculty_assignments?: Array<{ id: string }>;
  student_enrollments?: Array<{ id: string; status: string }>;
}

export function OfferingsManager({
  offerings,
  programs,
  subjects,
  cohorts,
  semesters,
  academicYears,
}: {
  offerings: OfferingRow[];
  programs: Program[];
  subjects: Subject[];
  cohorts: Cohort[];
  semesters: ProgramSemester[];
  academicYears: AcademicYear[];
}) {
  const router = useRouter();
  const defaultProgramId =
    programs.find((p) => subjects.some((s) => s.program_id === p.id))?.id ??
    programs[0]?.id ??
    "";
  const [programId, setProgramId] = useState(defaultProgramId);
  const effectiveProgramId = programs.some((p) => p.id === programId)
    ? programId
    : defaultProgramId;

  const [subjectId, setSubjectId] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [academicYearId, setAcademicYearId] = useState(
    academicYears.find((y) => y.is_current)?.id ?? academicYears[0]?.id ?? ""
  );
  const effectiveAcademicYearId = academicYears.some((y) => y.id === academicYearId)
    ? academicYearId
    : (academicYears.find((y) => y.is_current)?.id ?? academicYears[0]?.id ?? "");
  const [section, setSection] = useState("A");
  const [busy, setBusy] = useState(false);

  const filteredSubjects = useMemo(
    () => subjects.filter((s) => s.program_id === effectiveProgramId),
    [subjects, effectiveProgramId]
  );
  const filteredCohorts = useMemo(
    () => cohorts.filter((c) => c.program_id === effectiveProgramId),
    [cohorts, effectiveProgramId]
  );
  const filteredSemesters = useMemo(
    () => semesters.filter((s) => s.program_id === effectiveProgramId),
    [semesters, effectiveProgramId]
  );

  const effectiveSubjectId = filteredSubjects.some((s) => s.id === subjectId)
    ? subjectId
    : (filteredSubjects[0]?.id ?? "");
  const effectiveCohortId = filteredCohorts.some((c) => c.id === cohortId)
    ? cohortId
    : (filteredCohorts[0]?.id ?? "");
  const effectiveSemesterId = filteredSemesters.some((s) => s.id === semesterId)
    ? semesterId
    : (filteredSemesters[0]?.id ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createSubjectOfferingAction({
      programId: effectiveProgramId,
      subjectId: effectiveSubjectId,
      cohortId: effectiveCohortId,
      programSemesterId: effectiveSemesterId,
      academicYearId: effectiveAcademicYearId,
      section,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!window.confirm(`Delete subject offering "${label}"?`)) return;
    const res = await deleteSubjectOfferingAction(id);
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
          <CardTitle>Create Subject Offering</CardTitle>
        </CardHeader>
        <CardContent>
          {(subjects.length === 0 ||
            cohorts.length === 0 ||
            semesters.length === 0 ||
            academicYears.length === 0) && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
              <p className="font-medium">Academic setup incomplete</p>
              <p className="text-amber-800">
                Ensure Programmes, Academic Years, Batches, Semesters, and
                Subjects exist first, or run{" "}
                <Link
                  href="/admin/dashboard"
                  className="font-semibold underline"
                >
                  1-Click Quick Setup on the Dashboard
                </Link>
                .
              </p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Programme</Label>
              <Select
                required
                value={effectiveProgramId}
                onChange={(e) => {
                  setProgramId(e.target.value);
                  setSubjectId("");
                  setCohortId("");
                  setSemesterId("");
                }}
              >
                <option value="">Select programme</option>
                {programs.map((p) => {
                  const subCount = subjects.filter((s) => s.program_id === p.id).length;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} ({subCount} subject{subCount === 1 ? "" : "s"})
                    </option>
                  );
                })}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Subject</Label>
              <Select
                required
                value={effectiveSubjectId}
                onChange={(e) => setSubjectId(e.target.value)}
              >
                <option value="">
                  {filteredSubjects.length === 0
                    ? "No subjects in this programme yet"
                    : "Select subject"}
                </option>
                {filteredSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </Select>
              {filteredSubjects.length === 0 && (
                <p className="text-[11px] text-amber-700">
                  <Link href="/admin/subjects" className="underline font-medium">
                    Add a subject for this programme first →
                  </Link>
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label>Admission Batch / Cohort</Label>
              <Select
                required
                value={effectiveCohortId}
                onChange={(e) => setCohortId(e.target.value)}
              >
                <option value="">
                  {filteredCohorts.length === 0 ? "No batches for this programme" : "Select batch"}
                </option>
                {filteredCohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Semester</Label>
              <Select
                required
                value={effectiveSemesterId}
                onChange={(e) => setSemesterId(e.target.value)}
              >
                <option value="">
                  {filteredSemesters.length === 0
                    ? "No semesters for this programme"
                    : "Select semester"}
                </option>
                {filteredSemesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Academic Year</Label>
                <Select
                  required
                  value={effectiveAcademicYearId}
                  onChange={(e) => setAcademicYearId(e.target.value)}
                >
                  <option value="">Select year</option>
                  {academicYears.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Section</Label>
                <Input
                  required
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Create Offering</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Programme / Batch</th>
              <th className="px-4 py-3">Semester / Year</th>
              <th className="px-4 py-3">Faculty</th>
              <th className="px-4 py-3">Students</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {offerings.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No subject offerings created yet.
                </td>
              </tr>
            ) : (
              offerings.map((off) => {
                const sub = Array.isArray(off.subject) ? off.subject[0] : off.subject;
                const prog = Array.isArray(off.program) ? off.program[0] : off.program;
                const coh = Array.isArray(off.cohort) ? off.cohort[0] : off.cohort;
                const sem = Array.isArray(off.semester) ? off.semester[0] : off.semester;
                const ay = Array.isArray(off.academic_year)
                  ? off.academic_year[0]
                  : off.academic_year;

                return (
                  <tr key={off.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-blue-700">
                        {sub?.code} (Sec {off.section})
                      </p>
                      <p className="font-medium text-slate-900">{sub?.title}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{prog?.name}</p>
                      <p className="text-xs text-slate-500">{coh?.name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p>{sem?.title}</p>
                      <p>{ay?.label}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {(off.faculty_assignments ?? []).length}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {(off.student_enrollments ?? []).filter((e) => e.status === "active").length}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleDelete(off.id, `${sub?.code ?? "Subject"} (${coh?.name ?? ""})`)
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        <span>Delete</span>
                      </Button>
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
