import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import {
  adminNavProfileForSession,
  posCatalogModeForBranchCode,
  posCatalogModeFromAdminNav,
  type PosCatalogMode,
} from "@/lib/auth/adminNavProfile";

/** Services-only at Production Main; products + stock at Supplies Main; full at campus branches. */
export function usePosCatalogMode(): PosCatalogMode {
  const { session, branches } = useAuth();
  const { activeBranchId } = useBranch();

  if (session && !session.isOwner) {
    const fromProfile = posCatalogModeFromAdminNav(adminNavProfileForSession(session.memberships));
    if (fromProfile) return fromProfile;
  }

  const code = branches.find((b) => b.id === activeBranchId)?.code ?? null;
  return posCatalogModeForBranchCode(code);
}