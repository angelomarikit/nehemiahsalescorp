import { describe, expect, it } from "vitest";
import {
  inventoryItemVisibleAtBranch,
  inventoryItemsBranchOrFilter,
} from "@/lib/catalog/inventoryBranchScope";

describe("inventoryBranchScope", () => {
  it("treats null branch_id as legacy shared catalog", () => {
    expect(inventoryItemVisibleAtBranch(null, "branch-a")).toBe(true);
  });

  it("hides other branches owned SKUs", () => {
    expect(inventoryItemVisibleAtBranch("branch-b", "branch-a")).toBe(false);
    expect(inventoryItemVisibleAtBranch("branch-a", "branch-a")).toBe(true);
  });

  it("builds PostgREST or filter", () => {
    expect(inventoryItemsBranchOrFilter("uuid-1")).toBe("branch_id.is.null,branch_id.eq.uuid-1");
  });
});