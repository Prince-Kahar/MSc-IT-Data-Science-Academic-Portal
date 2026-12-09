import { NextResponse } from "next/server";
import { connection } from "next/server";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { assertApiAuth, AuthorizationError } from "@/lib/permissions/guards";
import { getAdminReportsData } from "@/services/academics/academics.service";
import { formatIST } from "@/lib/utils";

export async function GET() {
  await connection();
  try {
    const ctx = await assertApiAuth(["admin"]);
    const rows = await getAdminReportsData();

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const generatedAt = `${formatIST(new Date())} IST`;

    // Header band
    doc.setFillColor(29, 78, 216); // blue-700
    doc.rect(0, 0, pageWidth, 24, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("MSc IT & Data Science Academic Portal", 14, 11);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Subject-wise Academic Progress, Practical & Evaluation Report", 14, 18);

    doc.setFontSize(8.5);
    doc.text(`Generated: ${generatedAt}`, pageWidth - 14, 11, { align: "right" });
    doc.text(`Prepared by: ${ctx.profile.full_name}`, pageWidth - 14, 17, {
      align: "right",
    });

    // Aggregate summary metrics
    const totalStudents = rows.reduce((sum, r) => sum + r.activeStudents, 0);
    const totalUnits = rows.reduce((sum, r) => sum + r.totalUnits, 0);
    const completedUnits = rows.reduce((sum, r) => sum + r.completedUnits, 0);
    const publishedTasks = rows.reduce((sum, r) => sum + r.publishedTasks, 0);
    const totalSubs = rows.reduce((sum, r) => sum + r.totalSubmissions, 0);
    const gradedSubs = rows.reduce((sum, r) => sum + r.gradedSubmissions, 0);
    const pendingSubs = rows.reduce((sum, r) => sum + r.pendingEvaluations, 0);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, 29, pageWidth - 28, 16, 2, 2, "FD");

    const summaryItems = [
      { label: "Subject Offerings", value: String(rows.length) },
      { label: "Total Enrollments", value: String(totalStudents) },
      { label: "Units Completed", value: `${completedUnits} / ${totalUnits}` },
      { label: "Published Practicals", value: String(publishedTasks) },
      { label: "Total Submissions", value: String(totalSubs) },
      { label: "Graded", value: String(gradedSubs) },
      { label: "Pending Review", value: String(pendingSubs) },
    ];

    const slotWidth = (pageWidth - 28) / summaryItems.length;
    summaryItems.forEach((item, idx) => {
      const x = 14 + idx * slotWidth + 4;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(item.label, x, 35);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(item.value, x, 41.5);
    });

    if (rows.length === 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(71, 85, 105);
      doc.text("No subject offerings available for reporting yet.", 14, 58);
    } else {
      autoTable(doc, {
        startY: 50,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [
          [
            "Code",
            "Subject Title",
            "Programme",
            "Batch / Cohort",
            "Semester / Year",
            "Students",
            "Units Done",
            "Practicals",
            "Submissions",
            "Graded",
            "Pending",
          ],
        ],
        body: rows.map((r) => [
          r.subjectCode,
          r.subjectTitle,
          r.programName,
          r.cohortName,
          `${r.semesterTitle}\n${r.academicYear}`,
          String(r.activeStudents),
          `${r.completedUnits} / ${r.totalUnits}`,
          String(r.publishedTasks),
          String(r.totalSubmissions),
          String(r.gradedSubmissions),
          String(r.pendingEvaluations),
        ]),
        theme: "grid",
        styles: {
          font: "helvetica",
          fontSize: 8.5,
          cellPadding: 3,
          textColor: [30, 41, 59],
          lineColor: [226, 232, 240],
          lineWidth: 0.2,
          valign: "middle",
        },
        headStyles: {
          fillColor: [29, 78, 216],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8.5,
          halign: "left",
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        columnStyles: {
          0: { cellWidth: 22, fontStyle: "bold", textColor: [29, 78, 216] },
          1: { cellWidth: 52 },
          2: { cellWidth: 32 },
          3: { cellWidth: 30 },
          4: { cellWidth: 34 },
          5: { halign: "center", cellWidth: 18 },
          6: { halign: "center", cellWidth: 20 },
          7: { halign: "center", cellWidth: 19 },
          8: { halign: "center", cellWidth: 22 },
          9: { halign: "center", cellWidth: 16, textColor: [4, 120, 87], fontStyle: "bold" },
          10: { halign: "center", cellWidth: 16, textColor: [180, 83, 9], fontStyle: "bold" },
        },
      });
    }

    // Add page numbers & footer on every page
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i += 1) {
      doc.setPage(i);
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        "MSc IT & Data Science Academic Portal — Official Academic Report",
        14,
        pageHeight - 8
      );
      doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 8, {
        align: "right",
      });
    }

    const arrayBuffer = doc.output("arraybuffer");
    const dateStamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(Buffer.from(arrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="academic-portal-report-${dateStamp}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("PDF export error:", error);
    return NextResponse.json({ error: "Failed to generate PDF report" }, { status: 500 });
  }
}
