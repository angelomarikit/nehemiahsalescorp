/** Whether an inventory master row is visible at the given operational branch. */
export function inventoryItemVisibleAtBranch(
  branchIdOnItem: string | null | undefined,
  activeBranchId: string | null,
): boolean {
  if (branchIdOnItem == null) {
    return true;
  }
  if (!activeBranchId) {
    return false;
  }
  return branchIdOnItem === activeBranchId;
}

/** Supabase PostgREST filter for inventory_items at one branch (includes legacy null). */
export function inventoryItemsBranchOrFilter(activeBranchId: string): string {
  return `branch_id.is.null,branch_id.eq.${activeBranchId}`;
}