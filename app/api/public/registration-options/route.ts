import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";

export async function GET() {
  await connection();
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json({
      configured: false,
      programs: [],
      cohorts: [],
    });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_registration_options");
    if (error) {
      return NextResponse.json(
        { configured: true, programs: [], cohorts: [], error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      configured: true,
      programs: data?.programs ?? [],
      cohorts: data?.cohorts ?? [],
    });
  } catch {
    return NextResponse.json({ configured: false, programs: [], cohorts: [] });
  }
}
