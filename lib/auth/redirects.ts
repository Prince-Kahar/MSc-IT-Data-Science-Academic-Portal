import type { AccountStatus, AppRole } from "@/types/database";

export function getDashboardPathForRole(role: AppRole): string {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "faculty":
      return "/faculty/dashboard";
    case "student":
      return "/student/dashboard";
  }
}

export function getStatusRedirectPath(status: AccountStatus): string | null {
  switch (status) {
    case "pending_approval":
    case "rejected":
      return "/pending-approval";
    case "suspended":
      return "/suspended";
    case "active":
      return null;
  }
}
