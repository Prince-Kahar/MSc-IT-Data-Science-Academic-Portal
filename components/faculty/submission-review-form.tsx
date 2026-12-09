"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { reviewSubmissionAction } from "@/app/(faculty)/faculty/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SubmissionReviewForm({
  submissionId,
  maxMarks,
}: {
  submissionId: string;
  maxMarks: number;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState<
    "under_review" | "revision_requested" | "reviewed" | "graded"
  >("graded");
  const [marks, setMarks] = useState<string>("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedMarks = marks === "" ? null : Number(marks);
    if (
      parsedMarks !== null &&
      (Number.isNaN(parsedMarks) || parsedMarks < 0 || parsedMarks > maxMarks)
    ) {
      toast.error(`Marks must be between 0 and ${maxMarks}`);
      return;
    }

    if (decision === "graded" && parsedMarks === null) {
      toast.error("Please enter marks when marking a submission as Graded");
      return;
    }

    setBusy(true);
    const res = await reviewSubmissionAction({
      submissionId,
      decision,
      marksAwarded: parsedMarks,
      feedback,
    });
    setBusy(false);

    if (res.ok) {
      toast.success(res.message);
      setFeedback("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Evaluate Submission</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Evaluation Decision</Label>
              <Select
                value={decision}
                onChange={(e) => setDecision(e.target.value as typeof decision)}
              >
                <option value="graded">Graded</option>
                <option value="reviewed">Reviewed (No Score)</option>
                <option value="revision_requested">Request Resubmission</option>
                <option value="under_review">Mark Under Review</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Marks Awarded (Max {maxMarks})</Label>
              <Input
                type="number"
                step="0.5"
                min={0}
                max={maxMarks}
                placeholder={`0 - ${maxMarks}`}
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Faculty Feedback</Label>
            <Textarea
              required
              placeholder="Provide constructive evaluation feedback or revision instructions..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={busy}>
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>Submit Evaluation</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
