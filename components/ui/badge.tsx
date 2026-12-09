import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeTone =
  | "neutral"
  | "blue"
  | "green"
  | "amber"
  | "red"
  | "slate";

const toneStyles: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  pending_approval: { label: "Pending Approval", tone: "amber" },
  pending: { label: "Pending", tone: "amber" },
  active: { label: "Active", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  suspended: { label: "Suspended", tone: "red" },
  not_started: { label: "Not Started", tone: "slate" },
  in_progress: { label: "In Progress", tone: "blue" },
  completed: { label: "Completed", tone: "green" },
  draft: { label: "Draft", tone: "slate" },
  published: { label: "Published", tone: "blue" },
  closed: { label: "Closed", tone: "amber" },
  archived: { label: "Archived", tone: "slate" },
  submitted: { label: "Submitted", tone: "blue" },
  under_review: { label: "Under Review", tone: "amber" },
  revision_requested: { label: "Revision Requested", tone: "red" },
  resubmitted: { label: "Resubmitted", tone: "blue" },
  reviewed: { label: "Reviewed", tone: "green" },
  graded: { label: "Graded", tone: "green" },
  late: { label: "Late", tone: "amber" },
};

export function StatusBadge({ status }: { status: string }) {
  const entry = STATUS_MAP[status] ?? {
    label: status.replace(/_/g, " "),
    tone: "neutral" as BadgeTone,
  };
  return <Badge tone={entry.tone}>{entry.label}</Badge>;
}
