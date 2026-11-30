import { describe, expect, it } from "vitest";
import { isOperationalRoute, isOwnerAnalyticsRoute } from "@/lib/auth/branchScope";

describe("branchScope", () => {
  it("treats owner routes as consolidated analytics", () => {
    expect(isOwnerAnalyticsRoute("/owner/dashboard")).toBe(true);
    expect(isOwnerAnalyticsRoute("/owner/branches")).toBe(true);
    expect(isOwnerAnalyticsRoute("/pos")).toBe(false);
  });

  it("treats admin and shared ops as operational", () => {
    expect(isOperationalRoute("/admin/inventory")).toBe(true);
    expect(isOperationalRoute("/pos")).toBe(true);
    expect(isOperationalRoute("/jobs")).toBe(true);
    expect(isOperationalRoute("/owner/finance")).toBe(false);
  });
});