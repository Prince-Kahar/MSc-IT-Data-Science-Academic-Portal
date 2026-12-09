import { FileText } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentEnrolledOfferings } from "@/services/student/student.service";
import { Card, CardContent } from "@/components/ui/card";
import { SignedDownloadButton } from "@/components/shared/signed-download-button";
import { EmptyState } from "@/components/shared/empty-state";
import { formatFileSize, formatIST } from "@/lib/utils";

export const metadata = {
  title: "Subject Syllabi",
};

export default async function StudentSyllabusPage() {
  const ctx = await requireActiveRole(["student"]);
  const enrollments = await getStudentEnrolledOfferings(ctx.userId);
  const offeringIds = enrollments.map((e) => e.offering_id);

  const supabase = await createClient();
  const { data: docs } = offeringIds.length
    ? await supabase
        .from("syllabus_documents")
        .select(
          "*, offering:subject_offerings(subject:subjects(code, title), semester:program_semesters(title))"
        )
        .in("offering_id", offeringIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const rows = docs ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Course Syllabi
        </h1>
        <p className="text-sm text-slate-500">
          Download official syllabi for your enrolled subjects.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No syllabus documents available"
          description="Your faculty will upload official syllabus PDFs for your enrolled subjects."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((doc) => {
            const off = Array.isArray(doc.offering) ? doc.offering[0] : doc.offering;
            const sub = Array.isArray(off?.subject) ? off?.subject[0] : off?.subject;
            const sem = Array.isArray(off?.semester)
              ? off?.semester[0]
              : off?.semester;

            return (
              <Card key={doc.id}>
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {sub?.code}
                      </span>
                      <span className="text-xs text-slate-500">{sem?.title}</span>
                    </div>
                    <h3 className="font-semibold text-slate-900">
                      {sub?.title} — {doc.title} (v{doc.version})
                    </h3>
                    <p className="text-xs text-slate-500">
                      {doc.file_name} · {formatFileSize(doc.file_size_bytes)} ·
                      Uploaded {formatIST(doc.created_at)}
                    </p>
                  </div>
                  <SignedDownloadButton bucket="syllabus" recordId={doc.id} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
