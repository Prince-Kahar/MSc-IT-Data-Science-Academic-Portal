/**
 * Secure Initial Administrator Bootstrap Script
 *
 * Usage:
 *   1. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local
 *   2. Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD, and BOOTSTRAP_ADMIN_NAME
 *      (or pass --email=... --password=... --name="...")
 *   3. Run: npm run bootstrap:admin
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    const value = rawValue.replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function getArg(flag: string): string | undefined {
  const match = process.argv.find((a) => a.startsWith(`--${flag}=`));
  return match ? match.slice(flag.length + 3) : undefined;
}

async function main() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local or environment variables."
    );
    process.exit(1);
  }

  const email = (getArg("email") ?? process.env.BOOTSTRAP_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = getArg("password") ?? process.env.BOOTSTRAP_ADMIN_PASSWORD ?? "";
  const fullName = (getArg("name") ?? process.env.BOOTSTRAP_ADMIN_NAME ?? "Portal Administrator").trim();

  if (!email || !password || password.length < 10) {
    console.error(
      "Error: Provide valid BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (min 10 chars) via env or --email= / --password=."
    );
    process.exit(1);
  }

  const adminClient = createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Check if an admin already exists
  const { data: existingAdmins, error: checkErr } = await adminClient
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin")
    .limit(5);

  if (checkErr) {
    console.error("Failed to query user_roles. Ensure SQL migrations have been applied:", checkErr.message);
    process.exit(1);
  }

  const allowMultiple = process.argv.includes("--allow-additional");
  if ((existingAdmins?.length ?? 0) > 0 && !allowMultiple) {
    console.error(
      "An administrator account already exists. Pass --allow-additional if you intentionally want to provision another administrator."
    );
    process.exit(1);
  }

  const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { created_by_admin: true },
  });

  if (createErr || !created.user) {
    console.error("Failed to create Auth user:", createErr?.message ?? "Unknown error");
    process.exit(1);
  }

  const userId = created.user.id;

  const { error: profileErr } = await adminClient.from("profiles").upsert({
    id: userId,
    email,
    full_name: fullName,
    account_status: "active",
    approved_at: new Date().toISOString(),
  });

  if (profileErr) {
    console.error("Failed to upsert profile:", profileErr.message);
    process.exit(1);
  }

  const { error: roleErr } = await adminClient.from("user_roles").upsert(
    {
      user_id: userId,
      role: "admin",
      assigned_by: userId,
    },
    { onConflict: "user_id" }
  );

  if (roleErr) {
    console.error("Failed to assign admin role:", roleErr.message);
    process.exit(1);
  }

  await adminClient.from("audit_logs").insert({
    actor_id: userId,
    action: "admin.bootstrapped",
    entity_type: "profiles",
    entity_id: userId,
    metadata: { email, full_name: fullName },
  });

  console.log(`Successfully provisioned administrator account: ${email} (${userId})`);
}

main().catch((err) => {
  console.error("Unexpected bootstrap error:", err);
  process.exit(1);
});
