import {
  adminNavProfileForSession,
  branchAdminMayAccessPath,
} from "@/lib/auth/adminNavProfile";
import type { AuthSessionState, StaffPermissions } from "@/types/domain";

export type RouteZone =
  | "public"
  | "owner"
  | "admin"
  | "staff"
  | "shared_ops";

export type AccessDenialReason =
  | "unauthenticated"
  | "wrong_role"
  | "owner_branch_required"
  | "staff_permission_required"
  | "no_active_membership";

export type RouteAccessInput = {
  pathname: string;
  session: AuthSessionState | null;
  ownerSelectedBranchId: string | null;
};

const OWNER_PREFIX = "/owner";
const ADMIN_PREFIX = "/admin";
const STAFF_PREFIX = "/staff";

export function getRouteZone(pathname: string): RouteZone {
  if (pathname === "/login" || pathname === "/forbidden") {
    return "public";
  }
  if (pathname.startsWith(OWNER_PREFIX)) {
    return "owner";
  }
  if (pathname.startsWith(ADMIN_PREFIX)) {
    return "admin";
  }
  if (pathname.startsWith(STAFF_PREFIX)) {
    return "staff";
  }
  if (pathname === "/pos" || pathname === "/jobs" || pathname === "/services") {
    return "shared_ops";
  }
  return "public";
}

function activeMemberships(session: AuthSessionState) {
  return session.memberships.filter((m) => m.isActive);
}

function staffHasPermission(
  session: AuthSessionState,
  branchId: string | null,
  key: keyof StaffPermissions,
): boolean {
  if (!branchId) {
    return false;
  }
  return activeMemberships(session).some(
    (m) =>
      m.branchId === branchId &&
      m.role === "staff" &&
      Boolean(m.permissions[key]),
  );
}

export function evaluateRouteAccess(input: RouteAccessInput): {
  allowed: boolean;
  reason?: AccessDenialReason;
} {
  const { pathname, session, ownerSelectedBranchId } = input;
  const zone = getRouteZone(pathname);

  if (zone === "public") {
    return { allowed: true };
  }

  if (!session) {
    return { allowed: false, reason: "unauthenticated" };
  }

  if (session.isOwner) {
    if (zone === "owner") {
      return { allowed: true };
    }
    if (zone === "admin" || zone === "shared_ops") {
      if (zone === "shared_ops" && pathname === "/services") {
        return { allowed: true };
      }
      if (!ownerSelectedBranchId) {
        return { allowed: false, reason: "owner_branch_required" };
      }
      return { allowed: true };
    }
    if (zone === "staff") {
      return { allowed: false, reason: "wrong_role" };
    }
  }

  const memberships = activeMemberships(session);
  if (memberships.length === 0) {
    return { allowed: false, reason: "no_active_membership" };
  }

  const roles = new Set(memberships.map((m) => m.role));
  const branchIds = new Set(memberships.map((m) => m.branchId));

  if (zone === "owner") {
    return { allowed: false, reason: "wrong_role" };
  }

  if (zone === "admin") {
    if (roles.has("branch_admin")) {
      const profile = adminNavProfileForSession(session.memberships);
      if (branchAdminMayAccessPath(profile, pathname)) {
        return { allowed: true };
      }
      return { allowed: false, reason: "wrong_role" };
    }
    return { allowed: false, reason: "wrong_role" };
  }

  if (zone === "staff") {
    if (roles.has("staff")) {
      return { allowed: true };
    }
    return { allowed: false, reason: "wrong_role" };
  }

  if (zone === "shared_ops") {
    if (roles.has("branch_admin")) {
      const profile = adminNavProfileForSession(session.memberships);
      if (branchAdminMayAccessPath(profile, pathname)) {
        return { allowed: true };
      }
      return { allowed: false, reason: "wrong_role" };
    }
    if (roles.has("staff")) {
      const branchId = memberships.find((m) => m.role === "staff")?.branchId ?? null;
      const needsPos = pathname === "/pos";
      const needsJobs = pathname === "/jobs";
      const servicesCatalog = pathname === "/services";
      if (needsPos && !staffHasPermission(session, branchId, "pos")) {
        return { allowed: false, reason: "staff_permission_required" };
      }
      if (needsJobs && !staffHasPermission(session, branchId, "jobs")) {
        return { allowed: false, reason: "staff_permission_required" };
      }
      if (needsPos || needsJobs || servicesCatalog) {
        return { allowed: true };
      }
    }
    if (session.isOwner && ownerSelectedBranchId && branchIds.has(ownerSelectedBranchId)) {
      return { allowed: true };
    }
    return { allowed: false, reason: "wrong_role" };
  }

  return { allowed: true };
}

export function defaultRedirectForSession(session: AuthSessionState): string {
  if (session.isOwner) {
    return "/owner/dashboard";
  }
  const primary = session.memberships.find((m) => m.isActive);
  if (!primary) {
    return "/forbidden";
  }
  if (primary.role === "branch_admin") {
    return "/admin/dashboard";
  }
  return "/staff/dashboard";
}
