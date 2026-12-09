import { NextResponse } from "next/server";
import { z } from "zod";
import { assertApiAuth, AuthorizationError } from "@/lib/permissions/guards";
import { createClient } from "@/lib/supabase/server";

const markReadSchema = z.object({
  notificationId: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const ctx = await assertApiAuth();
    const json = await request.json();
    const parsed = markReadSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const supabase = await createClient();
    const now = new Date().toISOString();

    if (parsed.data.markAll) {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true, read_at: now })
        .eq("recipient_id", ctx.userId)
        .eq("is_read", false);

      if (error) throw error;
    } else if (parsed.data.notificationId) {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true, read_at: now })
        .eq("id", parsed.data.notificationId)
        .eq("recipient_id", ctx.userId);

      if (error) throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}
