"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createSubjectAction,
  deleteSubjectAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type {
  AcademicYear,
  Cohort,
  Program,
  ProgramSemester,
  Subject,
} from "@/types/database";

export function SubjectsManager({
  subjects,
  programs,
  cohorts,
  semesters,
  academicYears,
}: {
  subjects: Array<
    Subject & {
      program: { id: string; name: string; code: string } | null;
      offerings?: Array<{ id: string }>;
    }
  >;
  programs: Program[];
  cohorts: Cohort[];
  semesters: ProgramSemester[];
  academicYears: AcademicYear[];
}) {
  const router = useRouter();
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const effectiveProgramId = programs.some((p) => p.id === programId)
    ? programId
    : (programs[0]?.id ?? "");

  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [credits, setCredits] = useState(4);
  const [description, setDescription] = useState("");

  const [createOfferingToo, setCreateOfferingToo] = useState(false);
  const [cohortId, setCohortId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [academicYearId, setAcademicYearId] = useState(
    academicYears.find((y) => y.is_current)?.id ?? academicYears[0]?.id ?? ""
  );
  const [section, setSection] = useState("A");
  const [busy, setBusy] = useState(false);

  const filteredCohorts = useMemo(
    () => cohorts.filter((c) => c.program_id === effectiveProgramId && c.is_active),
    [cohorts, effectiveProgramId]
  );
  const filteredSemesters = useMemo(
    () => semesters.filter((s) => s.program_id === effectiveProgramId),
    [semesters, effectiveProgramId]
  );

  const effectiveCohortId = filteredCohorts.some((c) => c.id === cohortId)
    ? cohortId
    : (filteredCohorts[0]?.id ?? "");
  const effectiveSemesterId = filteredSemesters.some((s) => s.id === semesterId)
    ? semesterId
    : (filteredSemesters[0]?.id ?? "");
  const effectiveAcademicYearId = academicYears.some((y) => y.id === academicYearId)
    ? academicYearId
    : (academicYears.find((y) => y.is_current)?.id ?? academicYears[0]?.id ?? "");

  const canCreateOffering =
    Boolean(effectiveCohortId) &&
    Boolean(effectiveSemesterId) &&
    Boolean(effectiveAcademicYearId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createSubjectAction({
      programId: effectiveProgramId,
      code,
      title,
      credits: Number(credits),
      description,
      initialOffering:
        createOfferingToo && canCreateOffering
          ? {
              cohortId: effectiveCohortId,
              programSemesterId: effectiveSemesterId,
              academicYearId: effectiveAcademicYearId,
              section,
            }
          : undefined,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setCode("");
      setTitle("");
      setDescription("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, subjectTitle: string) {
    if (
      !window.confirm(
        `Delete subject "${subjectTitle}" and all of its offerings, units, and materials? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await deleteSubjectAction(id);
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
          <CardTitle>Add Catalogue Subject</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="sub-prog">Programme</Label>
              <Select
                id="sub-prog"
                required
                value={effectiveProgramId}
                onChange={(e) => {
                  setProgramId(e.target.value);
                  setCohortId("");
                  setSemesterId("");
                }}
              >
                <option value="">Select programme</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="sub-code">Subject Code</Label>
                <Input
                  id="sub-code"
                  required
                  placeholder="MSIT-101"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sub-credits">Credits</Label>
                <Input
                  id="sub-credits"
                  type="number"
                  step="0.5"
                  min={0.5}
                  required
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="sub-title">Subject Title</Label>
              <Input
                id="sub-title"
                required
                placeholder="Advanced Distributed Systems"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="sub-desc">Description</Label>
              <Textarea
                id="sub-desc"
                placeholder="Subject scope and objectives..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createOfferingToo && canCreateOffering}
                  disabled={!canCreateOffering}
                  onChange={(e) => setCreateOfferingToo(e.target.checked)}
                />
                <span>Also create Subject Offering now (optional)</span>
              </label>

              {createOfferingToo && !canCreateOffering && (
                <p className="text-[11px] text-amber-700">
                  Add a Batch, Semester, and Academic Year for this programme first
                  to create an offering.
                </p>
              )}

              {createOfferingToo && canCreateOffering && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Batch</Label>
                      <Select
                        value={effectiveCohortId}
                        onChange={(e) => setCohortId(e.target.value)}
                        className="h-8 text-xs"
                      >
                        {filteredCohorts.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Semester</Label>
                      <Select
                        value={effectiveSemesterId}
                        onChange={(e) => setSemesterId(e.target.value)}
                        className="h-8 text-xs"
                      >
                        {filteredSemesters.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Academic Year</Label>
                      <Select
                        value={effectiveAcademicYearId}
                        onChange={(e) => setAcademicYearId(e.target.value)}
                        className="h-8 text-xs"
                      >
                        {academicYears.map((y) => (
                          <option key={y.id} value={y.id}>
                            {y.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Section</Label>
                      <Input
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                )}
            </div>

            <Button type="submit" className="w-full" disabled={busy || !effectiveProgramId}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Add Subject</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Subject Title</th>
              <th className="px-4 py-3">Programme</th>
              <th className="px-4 py-3">Offerings</th>
              <th className="px-4 py-3">Credits</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subjects.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No subjects in catalogue yet.
                </td>
              </tr>
            ) : (
              subjects.map((sub) => {
                const offCount = (sub.offerings ?? []).length;
                return (
                  <tr key={sub.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">
                      {sub.code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{sub.title}</p>
                      {sub.description && (
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {sub.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {sub.program?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      {offCount > 0 ? (
                        <Badge tone="green">{offCount} offering(s)</Badge>
                      ) : (
                        <Link
                          href="/admin/subject-offerings"
                          className="text-xs font-medium text-amber-700 underline hover:text-amber-900"
                        >
                          Create offering →
                        </Link>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{sub.credits}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(sub.id, sub.title)}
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
