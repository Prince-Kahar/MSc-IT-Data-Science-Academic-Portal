"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createAcademicYearAction,
  deleteAcademicYearAction,
  setCurrentAcademicYearAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AcademicYear } from "@/types/database";

export function AcademicYearsManager({ years }: { years: AcademicYear[] }) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [isCurrent, setIsCurrent] = useState(true);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createAcademicYearAction({
      label,
      startsOn,
      endsOn,
      isCurrent,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setLabel("");
      setStartsOn("");
      setEndsOn("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleSetCurrent(id: string) {
    const res = await setCurrentAcademicYearAction(id);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, yearLabel: string) {
    if (!window.confirm(`Delete academic year "${yearLabel}"?`)) return;
    const res = await deleteAcademicYearAction(id);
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
          <CardTitle>Create Academic Year</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="ay-label">Academic Year Label</Label>
              <Input
                id="ay-label"
                required
                placeholder="2026-2027"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ay-start">Start Date</Label>
              <Input
                id="ay-start"
                type="date"
                required
                value={startsOn}
                onChange={(e) => setStartsOn(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ay-end">End Date</Label>
              <Input
                id="ay-end"
                type="date"
                required
                value={endsOn}
                onChange={(e) => setEndsOn(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isCurrent}
                onChange={(e) => setIsCurrent(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Set as current active academic year</span>
            </label>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Create Academic Year</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Academic Year</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {years.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No academic years configured yet.
                </td>
              </tr>
            ) : (
              years.map((y) => (
                <tr key={y.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{y.label}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {y.starts_on} to {y.ends_on}
                  </td>
                  <td className="px-4 py-3">
                    {y.is_current ? (
                      <Badge tone="green">Current</Badge>
                    ) : (
                      <Badge tone="slate">Archived / Upcoming</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {!y.is_current && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSetCurrent(y.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Mark Current</span>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(y.id, y.label)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        <span>Delete</span>
                      </Button>
                    </div>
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
