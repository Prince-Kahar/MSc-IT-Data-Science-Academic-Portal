"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  FolderKanban,
  ClipboardCheck,
  FileSpreadsheet,
  Megaphone,
  UserCircle,
  Users,
  UserCheck,
  GraduationCap,
  CalendarDays,
  Layers,
  GitBranch,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  PlusCircle,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/shared/notification-bell";
import type { AppRole, NotificationItem } from "@/types/database";

const ICON_MAP = {
  dashboard: LayoutDashboard,
  subjects: BookOpen,
  syllabus: FileText,
  materials: FolderKanban,
  practicals: ClipboardCheck,
  submissions: FileSpreadsheet,
  announcements: Megaphone,
  profile: UserCircle,
  students: Users,
  approvals: UserCheck,
  faculty: GraduationCap,
  years: CalendarDays,
  cohorts: Layers,
  offerings: GitBranch,
  reports: BarChart3,
  settings: Settings,
  create: PlusCircle,
} as const;

export interface NavItem {
  label: string;
  href: string;
  icon: keyof typeof ICON_MAP;
  group?: string;
}

export function PortalShell({
  role,
  userName,
  userEmail,
  navItems,
  notifications,
  unreadCount,
  children,
}: {
  role: AppRole;
  userName: string;
  userEmail: string;
  navItems: NavItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const pathname = usePathname();
  const router = useRouter();

  const roleBadgeLabel =
    role === "admin"
      ? "Administrator"
      : role === "faculty"
        ? "Faculty"
        : "Student";

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between gap-2 px-2">
          <Link href={`/${role}/dashboard`} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-semibold text-sm">
              MSc
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-slate-900">
                Academic Portal
              </p>
              <p className="text-[11px] text-slate-500">IT &amp; Data Science</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 overflow-y-auto max-h-[calc(100vh-14rem)] pr-1">
          {navItems.map((item, idx) => {
            const Icon = ICON_MAP[item.icon];
            const active =
              pathname === item.href ||
              (item.href !== `/${role}/dashboard` &&
                pathname.startsWith(`${item.href}/`));
            const prevGroup = idx > 0 ? navItems[idx - 1]?.group : undefined;
            const showGroupHeading = item.group && item.group !== prevGroup;

            return (
              <div key={item.href}>
                {showGroupHeading && (
                  <p className="px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {item.group}
                  </p>
                )}
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4 space-y-3">
        <div className="px-2">
          <p className="text-xs font-medium uppercase tracking-wider text-blue-600">
            {roleBadgeLabel}
          </p>
          <p className="text-sm font-medium text-slate-900 truncate">{userName}</p>
          <p className="text-xs text-slate-500 truncate">{userEmail}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-full h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-slate-600 hidden sm:inline">
              MSc IT &amp; Data Science Academic Portal
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => startRefresh(() => router.refresh())}
              disabled={isRefreshing}
              title="Refresh live data"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin text-blue-600")}
              />
              <span className="hidden sm:inline">
                {isRefreshing ? "Syncing..." : "Sync"}
              </span>
            </button>
            <span className="hidden md:inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              IST (Asia/Kolkata)
            </span>
            <NotificationBell
              initialItems={notifications}
              initialUnreadCount={unreadCount}
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
