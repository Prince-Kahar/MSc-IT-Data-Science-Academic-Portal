"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createAdminAnnouncementAction,
  deleteAnnouncementAction,
} from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";
import type { Announcement, Cohort, Program } from "@/types/database";

export function AnnouncementsManager({
  announcements,
  programs,
  cohorts,
  offerings,
}: {
  announcements: Announcement[];
  programs: Program[];
  cohorts: Cohort[];
  offerings: Array<{
    id: string;
    subject?: { code: string; title: string } | Array<{ code: string; title: string }>;
  }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [scope, setScope] = useState<"global" | "program" | "cohort" | "offering">("global");
  const [targetId, setTargetId] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createAdminAnnouncementAction({
      title,
      body,
      scope,
      targetId: scope === "global" ? undefined : targetId,
      isPinned,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setTitle("");
      setBody("");
      setTargetId("");
      setIsPinned(false);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, annTitle: string) {
    if (!window.confirm(`Delete announcement "${annTitle}"?`)) return;
    const res = await deleteAnnouncementAction(id);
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
          <CardTitle>Publish Announcement</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Title</Label>
              <Input
                required
                placeholder="Semester 1 Practical Schedule"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Audience Scope</Label>
              <Select
                value={scope}
                onChange={(e) => {
                  setScope(e.target.value as typeof scope);
                  setTargetId("");
                }}
              >
                <option value="global">All Active Portal Users</option>
                <option value="program">Specific Programme</option>
                <option value="cohort">Specific Admission Batch</option>
                <option value="offering">Specific Subject Offering</option>
              </Select>
            </div>

            {scope === "program" && (
              <div className="space-y-1">
                <Label>Select Programme</Label>
                <Select
                  required
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                >
                  <option value="">Choose programme</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {scope === "cohort" && (
              <div className="space-y-1">
                <Label>Select Batch</Label>
                <Select
                  required
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                >
                  <option value="">Choose batch</option>
                  {cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {scope === "offering" && (
              <div className="space-y-1">
                <Label>Select Subject Offering</Label>
                <Select
                  required
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                >
                  <option value="">Choose offering</option>
                  {offerings.map((o) => {
                    const sub = Array.isArray(o.subject) ? o.subject[0] : o.subject;
                    return (
                      <option key={o.id} value={o.id}>
                        {sub?.code} — {sub?.title}
                      </option>
                    );
                  })}
                </Select>
              </div>
            )}

            <div className="space-y-1">
              <Label>Message</Label>
              <Textarea
                required
                placeholder="Write clear academic announcement details..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
              />
              <span>Pin announcement</span>
            </label>

            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Megaphone className="h-4 w-4" />}
              <span>Publish Announcement</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-3">
        {announcements.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No announcements published yet.
            </CardContent>
          </Card>
        ) : (
          announcements.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{a.title}</h3>
                    {a.is_pinned && <Badge tone="blue">Pinned</Badge>}
                    <Badge tone="slate">{a.scope}</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">
                      {formatIST(a.published_at)} IST
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(a.id, a.title)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Delete announcement"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{a.body}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
