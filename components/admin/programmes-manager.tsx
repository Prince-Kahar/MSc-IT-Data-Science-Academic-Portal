"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createProgramAction,
  deleteProgramAction,
  toggleProgramActiveAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Program } from "@/types/database";

export function ProgrammesManager({ programs }: { programs: Program[] }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [durationSemesters, setDurationSemesters] = useState(4);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createProgramAction({
      code,
      name,
      description,
      durationSemesters: Number(durationSemesters),
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setCode("");
      setName("");
      setDescription("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleToggle(program: Program) {
    const res = await toggleProgramActiveAction(program.id, !program.is_active);
    if (res.ok) {
      toast.success(program.is_active ? "Programme deactivated" : "Programme activated");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(program: Program) {
    if (
      !window.confirm(
        `Delete programme "${program.name}" and all of its batches, semesters, subjects, and offerings? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await deleteProgramAction(program.id);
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
          <CardTitle>Add Academic Programme</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="prog-code">Programme Code</Label>
              <Input
                id="prog-code"
                required
                placeholder="MSC_AI"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prog-name">Programme Name</Label>
              <Input
                id="prog-name"
                required
                placeholder="MSc Artificial Intelligence"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prog-sem">Total Semesters</Label>
              <Input
                id="prog-sem"
                type="number"
                min={1}
                max={12}
                required
                value={durationSemesters}
                onChange={(e) => setDurationSemesters(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prog-desc">Description</Label>
              <Textarea
                id="prog-desc"
                placeholder="Programme overview..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Add Programme</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-3">
        {programs.map((prog) => (
          <Card key={prog.id}>
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    {prog.code}
                  </span>
                  <h3 className="font-semibold text-slate-900">{prog.name}</h3>
                  <Badge tone={prog.is_active ? "green" : "slate"}>
                    {prog.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                {prog.description && (
                  <p className="text-sm text-slate-600">{prog.description}</p>
                )}
                <p className="text-xs text-slate-500">
                  Duration: {prog.duration_semesters} semesters
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggle(prog)}
                >
                  {prog.is_active ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(prog)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  <span>Delete</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
