import { Suspense } from "react";
import { requireActiveRole } from "@/lib/auth/session";
import { getUserNotifications } from "@/services/notifications/notifications.service";
import { PortalShell, type NavItem } from "@/components/layouts/portal-shell";

const FACULTY_NAV: NavItem[] = [
  { label: "Dashboard", href: "/faculty/dashboard", icon: "dashboard" },
  { label: "Assigned Subjects", href: "/faculty/subjects", icon: "subjects" },
  { label: "Study Materials", href: "/faculty/materials", icon: "materials" },
  { label: "Practicals", href: "/faculty/practicals", icon: "practicals" },
  { label: "Create Practical", href: "/faculty/practicals/create", icon: "create" },
  { label: "Submissions", href: "/faculty/submissions", icon: "submissions" },
  { label: "Announcements", href: "/faculty/announcements", icon: "announcements" },
  { label: "Profile", href: "/faculty/profile", icon: "profile" },
];

async function FacultyLayoutInner({ children }: { children: React.ReactNode }) {
  const ctx = await requireActiveRole(["faculty"]);
  const { items, unreadCount } = await getUserNotifications(ctx.userId);

  return (
    <PortalShell
      role="faculty"
      userName={ctx.profile.full_name}
      userEmail={ctx.email}
      navItems={FACULTY_NAV}
      notifications={items}
      unreadCount={unreadCount}
    >
      {children}
    </PortalShell>
  );
}

export default function FacultyLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading faculty workspace...
        </div>
      }
    >
      <FacultyLayoutInner>{children}</FacultyLayoutInner>
    </Suspense>
  );
}
