import type { AuthSessionState } from "@/types/domain";
import { isOwnerAnalyticsRoute } from "@/lib/auth/branchScope";

/**
 * Branch filter for Supabase reads/writes on operational pages.
 * Owner on /owner/* → null (all branches). Admin/staff → membership branch. Owner on POS → selected ops branch.
 */
export function resolveQueryBranchId(
  pathname: string,
  session: AuthSessionState | null,
  ownerSelectedBranchId: string | null,
  activeBranchId: string | null,
): string | null {
  if (!session) return null;
  if (session.isOwner && isOwnerAnalyticsRoute(pathname)) {
    return null;
  }
  if (session.isOwner) {
    return ownerSelectedBranchId ?? activeBranchId;
  }
  return activeBranchId;
}