"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createSemesterAction,
  deleteSemesterAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Program, ProgramSemester } from "@/types/database";

export function SemestersManager({
  semesters,
  programs,
}: {
  semesters: Array<ProgramSemester & { program: { id: string; name: string; code: string } | null }>;
  programs: Program[];
}) {
  const router = useRouter();
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const effectiveProgramId = programs.some((p) => p.id === programId)
    ? programId
    : (programs[0]?.id ?? "");
  const [semesterNumber, setSemesterNumber] = useState(1);
  const [title, setTitle] = useState("Semester 1");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createSemesterAction({
      programId: effectiveProgramId,
      semesterNumber: Number(semesterNumber),
      title,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, semTitle: string) {
    if (!window.confirm(`Delete "${semTitle}"?`)) return;
    const res = await deleteSemesterAction(id);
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
          <CardTitle>Configure Programme Semester</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="sem-prog">Programme</Label>
              <Select
                id="sem-prog"
                required
                value={effectiveProgramId}
                onChange={(e) => setProgramId(e.target.value)}
              >
                <option value="">Select programme</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="sem-num">Semester Number</Label>
              <Input
                id="sem-num"
                type="number"
                min={1}
                max={12}
                required
                value={semesterNumber}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setSemesterNumber(n);
                  setTitle(`Semester ${n}`);
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="sem-title">Display Title</Label>
              <Input
                id="sem-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Add Semester</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Programme</th>
              <th className="px-4 py-3">Semester #</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {semesters.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No semesters configured yet.
                </td>
              </tr>
            ) : (
              semesters.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {s.program?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">#{s.semester_number}</td>
                  <td className="px-4 py-3 text-slate-800">{s.title}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(s.id, s.title)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      <span>Delete</span>
                    </Button>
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
