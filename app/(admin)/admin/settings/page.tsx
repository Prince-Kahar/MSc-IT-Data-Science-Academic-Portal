import { ShieldCheck, Database, Clock, HardDrive } from "lucide-react";
import { requireActiveRole } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Portal Settings",
};

export default async function AdminSettingsPage() {
  const ctx = await requireActiveRole(["admin"]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Platform Settings &amp; Security Configuration
        </h1>
        <p className="text-sm text-slate-500">
          Environment, storage, timezone, and administrative security posture.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              <span>Academic Timezone</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 space-y-2">
            <p>
              <strong>Display Timezone:</strong>{" "}
              <code className="font-mono text-slate-900">Asia/Kolkata (IST)</code>
            </p>
            <p>
              <strong>Database Storage:</strong> All deadlines and timestamps
              are stored in UTC (`timestamptz`) and formatted in IST across
              dashboards.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-blue-600" />
              <span>Private Storage Buckets</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 space-y-1.5">
            <p>All buckets are private with signed download URLs:</p>
            <ul className="list-disc pl-5 font-mono text-xs text-slate-700 space-y-1">
              <li>syllabus (25 MB limit)</li>
              <li>study-materials (50 MB limit)</li>
              <li>task-attachments (25 MB limit)</li>
              <li>student-submissions (50 MB limit)</li>
              <li>profile-assets (5 MB limit)</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-600" />
              <span>Database Security</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 space-y-1.5">
            <p>
              PostgreSQL Row Level Security (RLS) is enforced on all 23 domain
              tables.
            </p>
            <p>
              Unit completion gating and submission rules are enforced via
              database triggers and transactional RPCs.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <span>Administrator Identity</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 space-y-1.5">
            <p>
              <strong>Signed in as:</strong> {ctx.profile.full_name} ({ctx.email})
            </p>
            <p>
              Additional administrators can only be provisioned via the
              server-side <code className="font-mono">npm run bootstrap:admin -- --allow-additional</code>{" "}
              CLI workflow.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
