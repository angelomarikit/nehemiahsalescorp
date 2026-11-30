import { describe, expect, it } from "vitest";
import { resolvePostLoginRedirect, sanitizeReturnPath } from "./redirect";
import type { AuthSessionState } from "@/types/domain";

const owner: AuthSessionState = {
  userId: "1",
  email: "o@test.com",
  isOwner: true,
  memberships: [],
};

const staff: AuthSessionState = {
  userId: "2",
  email: "s@test.com",
  isOwner: false,
  memberships: [
    { branchId: "b1", role: "staff", isActive: true, permissions: {} },
  ],
};

describe("sanitizeReturnPath", () => {
  it("rejects external and login paths", () => {
    expect(sanitizeReturnPath("//evil.com")).toBeNull();
    expect(sanitizeReturnPath("/login")).toBeNull();
    expect(sanitizeReturnPath("/owner/dashboard")).toBe("/owner/dashboard");
  });
});

describe("resolvePostLoginRedirect", () => {
  it("sends owner to dashboard by default", () => {
    expect(resolvePostLoginRedirect(owner, null, null)).toBe("/owner/dashboard");
  });

  it("honors allowed deep link", () => {
    expect(resolvePostLoginRedirect(owner, "/owner/branches", null)).toBe(
      "/owner/branches",
    );
  });

  it("blocks disallowed deep link for staff", () => {
    expect(resolvePostLoginRedirect(staff, "/owner/dashboard", null)).toBe(
      "/staff/dashboard",
    );
  });
});