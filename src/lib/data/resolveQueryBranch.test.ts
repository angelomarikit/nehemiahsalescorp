import { describe, expect, it } from "vitest";
import { resolveQueryBranchId } from "@/lib/data/resolveQueryBranch";
import type { AuthSessionState } from "@/types/domain";

const ownerSession: AuthSessionState = {
  userId: "u1",
  email: "owner@test.com",
  isOwner: true,
  memberships: [],
};

const adminSession: AuthSessionState = {
  userId: "u2",
  email: "admin@test.com",
  isOwner: false,
  memberships: [{ branchId: "bay", role: "branch_admin", isActive: true, permissions: {} }],
};

describe("resolveQueryBranchId", () => {
  it("owner analytics routes see all branches", () => {
    expect(
      resolveQueryBranchId("/owner/dashboard", ownerSession, "bay", null),
    ).toBeNull();
  });

  it("owner on POS uses selected operational branch", () => {
    expect(resolveQueryBranchId("/pos", ownerSession, "bay", null)).toBe("bay");
  });

  it("branch admin always scoped", () => {
    expect(resolveQueryBranchId("/admin/inventory", adminSession, null, "bay")).toBe("bay");
  });
});