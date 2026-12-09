"use client";

import { useState } from "react";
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
import type { Program, Subject } from "@/types/database";

export function SubjectsManager({
  subjects,
  programs,
}: {
  subjects: Array<Subject & { program: { id: string; name: string; code: string } | null }>;
  programs: Program[];
}) {
  const router = useRouter();
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [credits, setCredits] = useState(4);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createSubjectAction({
      programId,
      code,
      title,
      credits: Number(credits),
      description,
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
    if (!window.confirm(`Delete subject "${subjectTitle}"?`)) return;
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
                value={programId}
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
            <Button type="submit" className="w-full" disabled={busy}>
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
              <th className="px-4 py-3">Credits</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subjects.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No subjects in catalogue yet.
                </td>
              </tr>
            ) : (
              subjects.map((sub) => (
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
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
