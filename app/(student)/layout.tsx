import { Suspense } from "react";
import { requireActiveRole } from "@/lib/auth/session";
import { getUserNotifications } from "@/services/notifications/notifications.service";
import { PortalShell, type NavItem } from "@/components/layouts/portal-shell";

const STUDENT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/student/dashboard", icon: "dashboard" },
  { label: "My Subjects", href: "/student/subjects", icon: "subjects" },
  { label: "Syllabus", href: "/student/syllabus", icon: "syllabus" },
  { label: "Study Materials", href: "/student/materials", icon: "materials" },
  { label: "Practicals", href: "/student/practicals", icon: "practicals" },
  { label: "Submissions", href: "/student/submissions", icon: "submissions" },
  { label: "Announcements", href: "/student/announcements", icon: "announcements" },
  { label: "Profile", href: "/student/profile", icon: "profile" },
];

async function StudentLayoutInner({ children }: { children: React.ReactNode }) {
  const ctx = await requireActiveRole(["student"]);
  const { items, unreadCount } = await getUserNotifications(ctx.userId);

  return (
    <PortalShell
      role="student"
      userName={ctx.profile.full_name}
      userEmail={ctx.email}
      navItems={STUDENT_NAV}
      notifications={items}
      unreadCount={unreadCount}
    >
      {children}
    </PortalShell>
  );
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading student portal...
        </div>
      }
    >
      <StudentLayoutInner>{children}</StudentLayoutInner>
    </Suspense>
  );
}
