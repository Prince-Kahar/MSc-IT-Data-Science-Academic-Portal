"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createFacultyAnnouncementAction,
  deleteFacultyAnnouncementAction,
} from "@/app/(faculty)/faculty/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatIST } from "@/lib/utils";
import type { Announcement } from "@/types/database";

export function FacultyAnnouncementsManager({
  offerings,
  announcements,
}: {
  offerings: Array<{ offeringId: string; label: string }>;
  announcements: Announcement[];
}) {
  const router = useRouter();
  const [offeringId, setOfferingId] = useState(offerings[0]?.offeringId ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createFacultyAnnouncementAction({
      offeringId,
      title,
      body,
      isPinned,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setTitle("");
      setBody("");
      setIsPinned(false);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete(id: string, annTitle: string) {
    if (!window.confirm(`Delete announcement "${annTitle}"?`)) return;
    const res = await deleteFacultyAnnouncementAction(id);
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
          <CardTitle>Publish Subject Announcement</CardTitle>
        </CardHeader>
        <CardContent>
          {offerings.length === 0 ? (
            <p className="text-sm text-slate-500">
              No assigned subjects available.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Assigned Subject Offering</Label>
                <Select
                  required
                  value={offeringId}
                  onChange={(e) => setOfferingId(e.target.value)}
                >
                  {offerings.map((o) => (
                    <option key={o.offeringId} value={o.offeringId}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Title</Label>
                <Input
                  required
                  placeholder="Lab Session Timing Update"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Message</Label>
                <Textarea
                  required
                  placeholder="Announcement details for enrolled students..."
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
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Megaphone className="h-4 w-4" />
                )}
                <span>Publish to Students</span>
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-3">
        {announcements.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No announcements yet.
            </CardContent>
          </Card>
        ) : (
          announcements.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{a.title}</h3>
                    {a.is_pinned && <Badge tone="blue">Pinned</Badge>}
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
