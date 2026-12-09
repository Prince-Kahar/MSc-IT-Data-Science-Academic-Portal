"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send, Archive, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteTaskAction,
  publishTaskAction,
  updateTaskStatusAction,
} from "@/app/(faculty)/faculty/actions";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";

interface TaskItem {
  id: string;
  title: string;
  max_marks: number;
  max_attempts: number;
  status: string;
  due_at: string;
  unit?: { unit_number: number; title: string; status: string } | Array<{ unit_number: number; title: string; status: string }>;
  offering?: { subject?: { code: string; title: string } | Array<{ code: string; title: string }>; cohort?: { name: string } | Array<{ name: string }> } | Array<{ subject?: { code: string; title: string } | Array<{ code: string; title: string }>; cohort?: { name: string } | Array<{ name: string }> }>;
}

export function PracticalsList({ tasks }: { tasks: TaskItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function onPublish(id: string) {
    setBusyId(id);
    const res = await publishTaskAction(id);
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function onStatus(id: string, next: "closed" | "archived") {
    setBusyId(id);
    const res = await updateTaskStatusAction(id, next);
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function onDelete(id: string, title: string) {
    if (!window.confirm(`Delete practical "${title}"?`)) return;
    setBusyId(id);
    const res = await deleteTaskAction(id);
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Practical Assignment</th>
            <th className="px-4 py-3">Subject &amp; Unit</th>
            <th className="px-4 py-3">Deadline (IST)</th>
            <th className="px-4 py-3">Marks</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => {
            const unitObj = Array.isArray(task.unit) ? task.unit[0] : task.unit;
            const offObj = Array.isArray(task.offering)
              ? task.offering[0]
              : task.offering;
            const subObj = Array.isArray(offObj?.subject)
              ? offObj?.subject[0]
              : offObj?.subject;
            const cohObj = Array.isArray(offObj?.cohort)
              ? offObj?.cohort[0]
              : offObj?.cohort;

            return (
              <tr key={task.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{task.title}</p>
                  <p className="text-xs text-slate-500">
                    Max {task.max_attempts} attempt(s)
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-700">
                  <p className="font-medium">
                    {subObj?.code} ({cohObj?.name})
                  </p>
                  <p className="text-slate-500">
                    Unit {unitObj?.unit_number}: {unitObj?.title}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {formatIST(task.due_at)} IST
                </td>
                <td className="px-4 py-3">{task.max_marks}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={task.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    {task.status === "draft" && (
                      <Button
                        size="sm"
                        disabled={busyId === task.id}
                        onClick={() => onPublish(task.id)}
                      >
                        {busyId === task.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        <span>Publish</span>
                      </Button>
                    )}
                    {task.status === "published" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === task.id}
                        onClick={() => onStatus(task.id, "closed")}
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span>Close</span>
                      </Button>
                    )}
                    <Link
                      href={`/faculty/submissions?taskId=${task.id}`}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Submissions
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === task.id}
                      onClick={() => onDelete(task.id, task.title)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
