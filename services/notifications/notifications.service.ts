import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { NotificationItem } from "@/types/database";

export async function getUserNotifications(
  userId: string,
  limit = 20
): Promise<{ items: NotificationItem[]; unreadCount: number }> {
  const supabase = await createClient();

  const [{ data: items }, { count }] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .eq("is_read", false),
  ]);

  return {
    items: (items ?? []) as NotificationItem[],
    unreadCount: count ?? 0,
  };
}

export async function createNotificationsForUsers(
  recipientIds: string[],
  payload: {
    title: string;
    message: string;
    category: string;
    linkUrl?: string | null;
  }
): Promise<void> {
  if (recipientIds.length === 0) return;
  const uniqueIds = Array.from(new Set(recipientIds));
  const admin = createAdminClient();

  await admin.from("notifications").insert(
    uniqueIds.map((recipientId) => ({
      recipient_id: recipientId,
      title: payload.title,
      message: payload.message,
      category: payload.category,
      link_url: payload.linkUrl ?? null,
    }))
  );
}
