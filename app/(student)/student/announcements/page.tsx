import { Megaphone } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatIST } from "@/lib/utils";
import type { Announcement } from "@/types/database";

export const metadata = {
  title: "Announcements",
};

export default async function StudentAnnouncementsPage() {
  await requireActiveRole(["student"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("announcements")
    .select("*")
    .eq("is_published", true)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });

  const items = (data ?? []) as Announcement[];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Academic Announcements
        </h1>
        <p className="text-sm text-slate-500">
          Departmental notices and subject updates from your faculty and
          administrators.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Updates relevant to your programme, batch, and subjects will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{a.title}</h3>
                    {a.is_pinned && <Badge tone="blue">Pinned</Badge>}
                    <Badge tone="slate">{a.scope}</Badge>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatIST(a.published_at)} IST
                  </span>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{a.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
