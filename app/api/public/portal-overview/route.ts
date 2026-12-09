import { NextResponse, connection } from "next/server";
import { getPublicPortalOverview } from "@/services/academics/public-overview.service";

export async function GET() {
  await connection();
  const overview = await getPublicPortalOverview();

  return NextResponse.json(overview, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}
