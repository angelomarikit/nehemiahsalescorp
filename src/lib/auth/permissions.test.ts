import { describe, expect, it } from "vitest";
import {
  defaultRedirectForSession,
  evaluateRouteAccess,
  type RouteAccessInput,
} from "./permissions";
import type { AuthSessionState } from "@/types/domain";

const ownerSession: AuthSessionState = {
  userId: "owner-1",
  email: "owner@example.com",
  isOwner: true,
  memberships: [],
};

const adminSession: AuthSessionState = {
  userId: "admin-1",
  email: "admin@example.com",
  isOwner: false,
  memberships: [
    {
      branchId: "branch-bay",
      role: "branch_admin",
      isActive: true,
      permissions: {},
    },
  ],
};

const staffNoPos: AuthSessionState = {
  userId: "staff-1",
  email: "staff@example.com",
  isOwner: false,
  memberships: [
    {
      branchId: "branch-bay",
      role: "staff",
      isActive: true,
      permissions: {},
    },
  ],
};

const staffWithPos: AuthSessionState = {
  ...staffNoPos,
  memberships: [
    {
      branchId: "branch-bay",
      role: "staff",
      isActive: true,
      permissions: { pos: true },
    },
  ],
};

function check(
  pathname: string,
  session: AuthSessionState | null,
  ownerSelectedBranchId: string | null = null,
) {
  const input: RouteAccessInput = { pathname, session, ownerSelectedBranchId };
  return evaluateRouteAccess(input);
}

describe("evaluateRouteAccess", () => {
  it("denies protected routes when unauthenticated", () => {
    expect(check("/owner/dashboard", null)).toEqual({
      allowed: false,
      reason: "unauthenticated",
    });
  });

  it("allows owner on owner routes", () => {
    expect(check("/owner/dashboard", ownerSession)).toEqual({ allowed: true });
  });

  it("requires owner branch selection for admin and shared ops (except catalog)", () => {
    expect(check("/admin/dashboard", ownerSession)).toEqual({
      allowed: false,
      reason: "owner_branch_required",
    });
    expect(check("/pos", ownerSession)).toEqual({
      allowed: false,
      reason: "owner_branch_required",
    });
    expect(check("/pos", ownerSession, "branch-bay")).toEqual({ allowed: true });
    expect(check("/services", ownerSession)).toEqual({ allowed: true });
  });

  it("denies staff on owner and admin zones", () => {
    expect(check("/owner/dashboard", staffNoPos)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
    expect(check("/admin/inventory", staffNoPos)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
  });

  it("requires explicit staff permission for POS", () => {
    expect(check("/pos", staffNoPos)).toEqual({
      allowed: false,
      reason: "staff_permission_required",
    });
    expect(check("/pos", staffWithPos)).toEqual({ allowed: true });
  });

  it("allows full campus branch admin on admin and shared routes", () => {
    expect(check("/admin/dashboard", adminSession)).toEqual({ allowed: true });
    expect(check("/pos", adminSession)).toEqual({ allowed: true });
    expect(check("/services", adminSession)).toEqual({ allowed: true });
    expect(check("/admin/staff", adminSession)).toEqual({ allowed: true });
  });

  const suppliesAdmin: AuthSessionState = {
    userId: "supplies-1",
    email: "supplies@example.com",
    isOwner: false,
    memberships: [
      {
        branchId: "branch-supplies",
        role: "branch_admin",
        isActive: true,
        permissions: { adminNav: "supplies" },
      },
    ],
  };

  const productionAdmin: AuthSessionState = {
    userId: "production-1",
    email: "production@example.com",
    isOwner: false,
    memberships: [
      {
        branchId: "branch-production",
        role: "branch_admin",
        isActive: true,
        permissions: { adminNav: "production" },
      },
    ],
  };

  it("supplies main admin has trimmed routes", () => {
    expect(check("/admin/inventory", suppliesAdmin)).toEqual({ allowed: true });
    expect(check("/admin/products", suppliesAdmin)).toEqual({ allowed: true });
    expect(check("/admin/expenses", suppliesAdmin)).toEqual({ allowed: true });
    expect(check("/admin/transfers", suppliesAdmin)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
    expect(check("/services", suppliesAdmin)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
  });

  it("production main admin has services and transfers", () => {
    expect(check("/services", productionAdmin)).toEqual({ allowed: true });
    expect(check("/admin/transfers", productionAdmin)).toEqual({ allowed: true });
    expect(check("/admin/products", productionAdmin)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
  });

  it("allows all staff on services catalog", () => {
    expect(check("/services", staffNoPos)).toEqual({ allowed: true });
  });

  it("denies branch admin and staff from owner zone", () => {
    expect(check("/owner/dashboard", adminSession)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
    expect(check("/owner/branches", staffNoPos)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
  });

  it("denies owner from staff zone", () => {
    expect(check("/staff/dashboard", ownerSession)).toEqual({
      allowed: false,
      reason: "wrong_role",
    });
  });

  it("allows owner on admin routes when operational branch selected", () => {
    expect(check("/admin/dashboard", ownerSession, "branch-bay")).toEqual({ allowed: true });
    expect(check("/jobs", ownerSession, "branch-bambang")).toEqual({ allowed: true });
  });

  it("requires staff jobs permission", () => {
    expect(check("/jobs", staffNoPos)).toEqual({
      allowed: false,
      reason: "staff_permission_required",
    });
    const staffJobs = {
      ...staffNoPos,
      memberships: [{ ...staffNoPos.memberships[0], permissions: { jobs: true } }],
    };
    expect(check("/jobs", staffJobs)).toEqual({ allowed: true });
  });

  it("allows staff to open catalog links page", () => {
    expect(check("/staff/products", staffNoPos)).toEqual({ allowed: true });
  });
});

describe("defaultRedirectForSession", () => {
  it("sends each role to the correct home", () => {
    expect(defaultRedirectForSession(ownerSession)).toBe("/owner/dashboard");
    expect(defaultRedirectForSession(adminSession)).toBe("/admin/dashboard");
    expect(defaultRedirectForSession(staffNoPos)).toBe("/staff/dashboard");
  });
});