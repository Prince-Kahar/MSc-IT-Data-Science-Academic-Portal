"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Loader2, Send, Save } from "lucide-react";
import { toast } from "sonner";
import { createTaskAction } from "@/app/(faculty)/faculty/actions";
import { SUBMISSION_FORMAT_OPTIONS } from "@/lib/storage/config";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DirectFileUploader,
  type UploadedFileMetadata,
} from "@/components/shared/direct-file-uploader";

interface OfferingWithUnits {
  offeringId: string;
  subjectCode: string;
  subjectTitle: string;
  cohortName: string;
  units: Array<{
    id: string;
    unit_number: number;
    title: string;
    status: string;
  }>;
}

export function CreatePracticalForm({
  offerings,
  initialOfferingId,
  initialUnitId,
}: {
  offerings: OfferingWithUnits[];
  initialOfferingId?: string;
  initialUnitId?: string;
}) {
  const router = useRouter();
  const [offeringId, setOfferingId] = useState(
    initialOfferingId || offerings[0]?.offeringId || ""
  );
  const selectedOffering = useMemo(
    () => offerings.find((o) => o.offeringId === offeringId),
    [offerings, offeringId]
  );

  const completedUnits = useMemo(
    () => (selectedOffering?.units ?? []).filter((u) => u.status === "completed"),
    [selectedOffering]
  );

  const [unitId, setUnitId] = useState(() => {
    if (
      initialUnitId &&
      completedUnits.some((u) => u.id === initialUnitId)
    ) {
      return initialUnitId;
    }
    return completedUnits[0]?.id ?? "";
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [allowedFormats, setAllowedFormats] = useState<string[]>([
    "pdf",
    "zip",
    "py",
    "ipynb",
  ]);
  const [maxMarks, setMaxMarks] = useState(25);
  const [maxAttempts, setMaxAttempts] = useState(2);
  const [allowLateSubmission, setAllowLateSubmission] = useState(false);
  const [dueAtLocal, setDueAtLocal] = useState("");
  const [attachments, setAttachments] = useState<UploadedFileMetadata[]>([]);
  const [submitting, setSubmitting] = useState<"draft" | "publish" | null>(null);

  function toggleFormat(fmt: string) {
    setAllowedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
    );
  }

  async function handleSubmit(publishImmediately: boolean) {
    if (!unitId) {
      toast.error("Only completed units can have practical assignments created");
      return;
    }
    setSubmitting(publishImmediately ? "publish" : "draft");
    const res = await createTaskAction({
      offeringId,
      unitId,
      title,
      description,
      instructions,
      allowedFormats,
      maxMarks: Number(maxMarks),
      maxAttempts: Number(maxAttempts),
      allowLateSubmission,
      dueAtLocal,
      publishImmediately,
      attachments,
    });
    setSubmitting(null);

    if (res.ok) {
      toast.success(res.message);
      router.push("/faculty/practicals");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Practical Assignment Configuration</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Subject Offering</Label>
            <Select
              value={offeringId}
              onChange={(e) => {
                const nextOffId = e.target.value;
                setOfferingId(nextOffId);
                const nextOff = offerings.find((o) => o.offeringId === nextOffId);
                const nextCompleted = (nextOff?.units ?? []).filter(
                  (u) => u.status === "completed"
                );
                setUnitId(nextCompleted[0]?.id ?? "");
              }}
            >
              {offerings.map((o) => (
                <option key={o.offeringId} value={o.offeringId}>
                  {o.subjectCode} — {o.subjectTitle} ({o.cohortName})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Completed Academic Unit</Label>
            <Select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              disabled={completedUnits.length === 0}
            >
              {completedUnits.length === 0 ? (
                <option value="">No completed units in this subject</option>
              ) : (
                completedUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.unit_number}: {u.title} (Completed)
                  </option>
                ))
              )}
            </Select>
          </div>
        </div>

        {completedUnits.length === 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 flex items-start gap-3">
            <Lock className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">
                Unit completion required before creating a practical
              </p>
              <p className="text-xs">
                By academic policy, practical assignments can only be created
                and published after marking the corresponding unit as{" "}
                <strong>Completed</strong>.{" "}
                {offeringId && (
                  <Link
                    href={`/faculty/subjects/${offeringId}`}
                    className="underline font-medium"
                  >
                    Open subject units
                  </Link>
                )}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label>Practical Title</Label>
          <Input
            required
            placeholder="Practical 1: Distributed Consensus Simulation"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Description &amp; Objectives</Label>
          <Textarea
            required
            placeholder="Describe the problem statement and learning outcomes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Detailed Practical Instructions</Label>
          <Textarea
            placeholder="Step-by-step instructions, evaluation rubric, and submission guidelines..."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Maximum Marks</Label>
            <Input
              type="number"
              min={1}
              max={1000}
              required
              value={maxMarks}
              onChange={(e) => setMaxMarks(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Max Submission Attempts</Label>
            <Input
              type="number"
              min={1}
              max={20}
              required
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Submission Deadline (IST)</Label>
            <Input
              type="datetime-local"
              required
              value={dueAtLocal}
              onChange={(e) => setDueAtLocal(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Permitted Submission File Formats</Label>
          <div className="flex flex-wrap gap-2">
            {SUBMISSION_FORMAT_OPTIONS.map((opt) => {
              const selected = allowedFormats.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleFormat(opt.value)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                    selected
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={allowLateSubmission}
            onChange={(e) => setAllowLateSubmission(e.target.checked)}
          />
          <span>Allow late submissions after deadline (flagged as Late)</span>
        </label>

        {offeringId && (
          <div className="space-y-2">
            <Label>Question Paper &amp; Reference Attachments (Optional)</Label>
            <DirectFileUploader
              bucket="task-attachments"
              offeringId={offeringId}
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt,.csv"
              label="Upload question paper or reference datasets"
              helperText="Max 25 MB per file"
              onUploaded={setAttachments}
            />
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            disabled={submitting !== null || !unitId}
            onClick={() => handleSubmit(false)}
          >
            {submitting === "draft" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save as Draft</span>
          </Button>
          <Button
            type="button"
            disabled={submitting !== null || !unitId}
            onClick={() => handleSubmit(true)}
          >
            {submitting === "publish" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>Publish Practical Now</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
