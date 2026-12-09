import { NextResponse } from "next/server";
import { connection } from "next/server";
import { assertApiAuth, AuthorizationError } from "@/lib/permissions/guards";
import { getAdminReportsData } from "@/services/academics/academics.service";
import { sanitizeCsvCell } from "@/lib/utils";

export async function GET() {
  await connection();
  try {
    await assertApiAuth(["admin"]);
    const rows = await getAdminReportsData();

    const headers = [
      "Subject Code",
      "Subject Title",
      "Programme",
      "Batch / Cohort",
      "Semester",
      "Academic Year",
      "Active Students",
      "Total Units",
      "Completed Units",
      "Published Practicals",
      "Total Submissions",
      "Graded Submissions",
      "Pending Evaluations",
    ];

    const lines = [
      headers.map(sanitizeCsvCell).join(","),
      ...rows.map((row) =>
        [
          row.subjectCode,
          row.subjectTitle,
          row.programName,
          row.cohortName,
          row.semesterTitle,
          row.academicYear,
          row.activeStudents,
          row.totalUnits,
          row.completedUnits,
          row.publishedTasks,
          row.totalSubmissions,
          row.gradedSubmissions,
          row.pendingEvaluations,
        ]
          .map(sanitizeCsvCell)
          .join(",")
      ),
    ];

    return new NextResponse(lines.join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="academic-portal-report-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("CSV export error:", error);
    return NextResponse.json({ error: "Failed to generate CSV report" }, { status: 500 });
  }
}
