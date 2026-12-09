import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StorageBucketName } from "./config";

export async function createSignedUpload(
  bucket: StorageBucketName,
  path: string
): Promise<{ signedUrl: string; token: string; path: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(path);

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to generate signed upload URL");
  }

  return {
    signedUrl: data.signedUrl,
    token: data.token,
    path: data.path,
  };
}

export async function createSignedDownload(
  bucket: StorageBucketName,
  path: string,
  downloadFileName?: string,
  expiresInSeconds = 300
): Promise<string> {
  // Uses server-only admin client ONLY after caller has verified authorization
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds, {
      download: downloadFileName ?? true,
    });

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to generate signed download URL");
  }

  return data.signedUrl;
}
