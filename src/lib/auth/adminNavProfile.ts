import type { AdminNavProfile, BranchMembership } from "@/types/domain";

export type { AdminNavProfile };

const ADMIN_NAV_PROFILES: AdminNavProfile[] = ["full", "supplies", "production"];

export function parseAdminNavProfile(value: unknown): AdminNavProfile {
  if (typeof value === "string" && ADMIN_NAV_PROFILES.includes(value as AdminNavProfile)) {
    return value as AdminNavProfile;
  }
  return "full";
}

export function primaryBranchAdminMembership(
  memberships: BranchMembership[],
): BranchMembership | undefined {
  return (
    memberships.find((m) => m.isActive && m.role === "branch_admin") ??
    memberships.find((m) => m.isActive)
  );
}

export function adminNavProfileForSession(memberships: BranchMembership[]): AdminNavProfile {
  const primary = primaryBranchAdminMembership(memberships);
  if (!primary || primary.role !== "branch_admin") {
    return "full";
  }
  return primary.permissions.adminNav ?? "full";
}

/** Pathnames a branch admin with this profile may open (exact or prefix match). */
export function allowedPathsForAdminNav(profile: AdminNavProfile): string[] {
  switch (profile) {
    case "supplies":
      return [
        "/admin/dashboard",
        "/admin/inventory",
        "/pos",
        "/admin/expenses",
        "/admin/cash-closing",
      ];
    case "production":
      return [
        "/pos",
        "/services",
        "/admin/dashboard",
        "/admin/inventory",
        "/admin/expenses",
        "/admin/cash-closing",
        "/admin/transfers",
      ];
    default:
      return [
        "/admin",
        "/pos",
        "/services",
        "/jobs",
      ];
  }
}

export function branchAdminMayAccessPath(profile: AdminNavProfile, pathname: string): boolean {
  const allowed = allowedPathsForAdminNav(profile);
  return allowed.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}