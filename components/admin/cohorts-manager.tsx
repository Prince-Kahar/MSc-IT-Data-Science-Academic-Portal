"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCohortAction,
  deleteCohortAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Cohort, Program } from "@/types/database";

export function CohortsManager({
  cohorts,
  programs,
}: {
  cohorts: Array<Cohort & { program: { id: string; name: string; code: string } | null }>;
  programs: Program[];
}) {
  const router = useRouter();
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const effectiveProgramId = programs.some((p) => p.id === programId)
    ? programId
    : (programs[0]?.id ?? "");
  const [name, setName] = useState("");
  const [admissionYear, setAdmissionYear] = useState(2026);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createCohortAction({
      programId: effectiveProgramId,
      name,
      admissionYear: Number(admissionYear),
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setName("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, cohortName: string) {
    if (!window.confirm(`Delete admission batch "${cohortName}"?`)) return;
    const res = await deleteCohortAction(id);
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
          <CardTitle>Create Admission Batch</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="coh-prog">Programme</Label>
              <Select
                id="coh-prog"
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
              <Label htmlFor="coh-name">Batch Name</Label>
              <Input
                id="coh-name"
                required
                placeholder="2026-2028 Batch"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="coh-year">Admission Year</Label>
              <Input
                id="coh-year"
                type="number"
                min={2000}
                max={2100}
                required
                value={admissionYear}
                onChange={(e) => setAdmissionYear(Number(e.target.value))}
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Create Batch</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Batch Name</th>
              <th className="px-4 py-3">Programme</th>
              <th className="px-4 py-3">Admission Year</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cohorts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No admission batches configured yet. Students need an active
                  batch during registration.
                </td>
              </tr>
            ) : (
              cohorts.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 text-slate-700">{c.program?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{c.admission_year}</td>
                  <td className="px-4 py-3">
                    <Badge tone={c.is_active ? "green" : "slate"}>
                      {c.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(c.id, c.name)}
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
