import { NextRequest, NextResponse, connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { studentRegistrationSchema } from "@/lib/validations/schemas";

export async function POST(req: NextRequest) {
  await connection();

  if (!hasSupabasePublicEnv() || !process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json(
      { ok: false, error: "Registration service is not configured yet." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = studentRegistrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid registration details.",
      },
      { status: 400 },
    );
  }

  const { fullName, email, phone, programId, cohortId, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  try {
    const admin = createAdminClient();

    // Verify selected programme and admission batch are active
    const { data: cohort } = await admin
      .from("cohorts")
      .select("id, is_active, program:programs!inner(id, is_active)")
      .eq("id", cohortId)
      .eq("program_id", programId)
      .maybeSingle();

    const prog = Array.isArray(cohort?.program)
      ? cohort?.program[0]
      : cohort?.program;

    if (!cohort || !cohort.is_active || !prog?.is_active) {
      return NextResponse.json(
        {
          ok: false,
          error: "Selected programme or admission batch is no longer active.",
        },
        { status: 400 },
      );
    }

    // Check existing profile to avoid duplicate account confusion
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (existingProfile) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "An account with this email is already registered. Please sign in to check your approval status.",
        },
        { status: 409 },
      );
    }

    // Create auth user via admin API with email_confirm: true so Supabase does NOT
    // send confirmation emails (eliminating email rate-limit errors).
    // Security invariant: raw_app_meta_data does NOT set created_by_admin, so
    // handle_new_auth_user() provisions role='student' and account_status='pending_approval'.
    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          phone,
          program_id: programId,
          cohort_id: cohortId,
        },
      });

    if (createError || !created.user) {
      const msg = createError?.message ?? "Unable to register student account.";
      const isDuplicate = msg.toLowerCase().includes("already");
      return NextResponse.json(
        {
          ok: false,
          error: isDuplicate
            ? "An account with this email is already registered. Please sign in or contact the administrator."
            : msg,
        },
        { status: isDuplicate ? 409 : 400 },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Registration submitted! Your account is awaiting administrator approval.",
      },
      { status: 201 },
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Registration failed.",
      },
      { status: 500 },
    );
  }
}
