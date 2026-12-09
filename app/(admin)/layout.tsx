import { Suspense } from "react";
import { requireActiveRole } from "@/lib/auth/session";
import { getUserNotifications } from "@/services/notifications/notifications.service";
import { PortalShell, type NavItem } from "@/components/layouts/portal-shell";

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard", group: "Overview" },
  { label: "Approvals", href: "/admin/students/approvals", icon: "approvals", group: "Users & Access" },
  { label: "Students", href: "/admin/students", icon: "students", group: "Users & Access" },
  { label: "Faculty", href: "/admin/faculty", icon: "faculty", group: "Users & Access" },
  { label: "Programmes", href: "/admin/programmes", icon: "subjects", group: "Academic Setup" },
  { label: "Academic Years", href: "/admin/academic-years", icon: "years", group: "Academic Setup" },
  { label: "Batches / Cohorts", href: "/admin/cohorts", icon: "cohorts", group: "Academic Setup" },
  { label: "Semesters", href: "/admin/semesters", icon: "materials", group: "Academic Setup" },
  { label: "Subjects", href: "/admin/subjects", icon: "syllabus", group: "Academic Setup" },
  { label: "Subject Offerings", href: "/admin/subject-offerings", icon: "offerings", group: "Academic Setup" },
  { label: "Faculty Assignments", href: "/admin/faculty-assignments", icon: "practicals", group: "Enrollment" },
  { label: "Student Enrollments", href: "/admin/student-enrollments", icon: "submissions", group: "Enrollment" },
  { label: "Announcements", href: "/admin/announcements", icon: "announcements", group: "Operations" },
  { label: "Reports", href: "/admin/reports", icon: "reports", group: "Operations" },
  { label: "Settings", href: "/admin/settings", icon: "settings", group: "Operations" },
];

async function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const ctx = await requireActiveRole(["admin"]);
  const { items, unreadCount } = await getUserNotifications(ctx.userId);

  return (
    <PortalShell
      role="admin"
      userName={ctx.profile.full_name}
      userEmail={ctx.email}
      navItems={ADMIN_NAV}
      notifications={items}
      unreadCount={unreadCount}
    >
      {children}
    </PortalShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading administrator workspace...
        </div>
      }
    >
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Suspense>
  );
}
