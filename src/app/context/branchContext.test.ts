import { describe, expect, it } from "vitest";
import { isOwnerAnalyticsRoute, isOperationalRoute } from "@/lib/auth/branchScope";

/** Documents expected BranchContext behavior (pathname-driven). */
describe("BranchContext rules", () => {
  it("owner analytics paths never use operational branch label logic", () => {
    expect(isOwnerAnalyticsRoute("/owner/inventory")).toBe(true);
    expect(isOperationalRoute("/owner/inventory")).toBe(false);
  });

  it("owner POS uses operational branch path", () => {
    expect(isOperationalRoute("/pos")).toBe(true);
    expect(isOwnerAnalyticsRoute("/pos")).toBe(false);
  });
});