import { requireActiveRole } from "@/lib/auth/session";
import { ProfileEditor } from "@/components/shared/profile-editor";

export const metadata = {
  title: "Faculty Profile",
};

export default async function FacultyProfilePage() {
  const ctx = await requireActiveRole(["faculty"]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          My Profile
        </h1>
        <p className="text-sm text-slate-500">
          Update your display name and contact phone number.
        </p>
      </div>
      <ProfileEditor
        email={ctx.email}
        role={ctx.role}
        initialFullName={ctx.profile.full_name}
        initialPhone={ctx.profile.phone ?? ""}
      />
    </div>
  );
}
