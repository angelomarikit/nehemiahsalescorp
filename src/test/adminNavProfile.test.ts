import { describe, expect, it } from "vitest";
import { adminNavForProfile } from "@/app/shell/nav";
import {
  branchAdminMayAccessPath,
  posCatalogModeForBranchCode,
  posCatalogModeFromAdminNav,
} from "@/lib/auth/adminNavProfile";

describe("adminNav profiles", () => {
  it("supplies nav order and routes", () => {
    const items = adminNavForProfile("supplies");
    expect(items.map((i) => i.to)).toEqual([
      "/admin/dashboard",
      "/admin/inventory",
      "/admin/products",
      "/pos",
      "/admin/expenses",
      "/admin/cash-closing",
    ]);
    expect(branchAdminMayAccessPath("supplies", "/admin/inventory")).toBe(true);
    expect(branchAdminMayAccessPath("supplies", "/admin/products")).toBe(true);
    expect(branchAdminMayAccessPath("supplies", "/admin/transfers")).toBe(false);
    expect(branchAdminMayAccessPath("supplies", "/services")).toBe(false);
  });

  it("production nav includes services and transfers", () => {
    expect(branchAdminMayAccessPath("production", "/services")).toBe(true);
    expect(branchAdminMayAccessPath("production", "/admin/transfers")).toBe(true);
    expect(branchAdminMayAccessPath("production", "/admin/products")).toBe(false);
  });

  it("full campus admin retains all admin routes", () => {
    expect(branchAdminMayAccessPath("full", "/admin/staff")).toBe(true);
    expect(branchAdminMayAccessPath("full", "/jobs")).toBe(true);
  });

  it("maps POS catalog mode per main hub", () => {
    expect(posCatalogModeForBranchCode("NEHEMIAH-PRODUCTION-MAIN")).toBe("services_only");
    expect(posCatalogModeForBranchCode("NEHEMIAH-SUPPLIES-MAIN")).toBe("supplies_retail");
    expect(posCatalogModeForBranchCode("NVSU-BAYOMBONG")).toBe("full");
    expect(posCatalogModeFromAdminNav("production")).toBe("services_only");
    expect(posCatalogModeFromAdminNav("supplies")).toBe("supplies_retail");
  });
});