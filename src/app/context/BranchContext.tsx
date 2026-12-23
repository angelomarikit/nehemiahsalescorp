import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { isOperationalRoute, isOwnerAnalyticsRoute } from "@/lib/auth/branchScope";
import { displayBranchName } from "@/lib/data/branches";

type BranchContextValue = {
  activeBranchId: string | null;
  activeBranchLabel: string | null;
  scopeMode: "all_branches" | "single_branch";
};

const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { session, branches, ownerSelectedBranchId } = useAuth();

  const value = useMemo<BranchContextValue>(() => {
    if (!session) {
      return { activeBranchId: null, activeBranchLabel: null, scopeMode: "single_branch" };
    }

    if (session.isOwner) {
      const names = branches.map((b) => b.name).filter(Boolean);
      const allLabel =
        names.length > 0 ? `All branches (${names.join(" · ")})` : "All branches";

      if (isOwnerAnalyticsRoute(location.pathname)) {
        if (ownerSelectedBranchId) {
          const branch = branches.find((b) => b.id === ownerSelectedBranchId) ?? null;
          return {
            activeBranchId: branch?.id ?? ownerSelectedBranchId,
            activeBranchLabel: branch
              ? `Dashboard · ${displayBranchName(branch.name)}`
              : "Single branch",
            scopeMode: "single_branch",
          };
        }
        return {
          activeBranchId: null,
          activeBranchLabel: allLabel,
          scopeMode: "all_branches",
        };
      }

      if (isOperationalRoute(location.pathname) && ownerSelectedBranchId) {
        const branch = branches.find((b) => b.id === ownerSelectedBranchId) ?? null;
        return {
          activeBranchId: branch?.id ?? ownerSelectedBranchId,
          activeBranchLabel: branch ? `Acting as · ${displayBranchName(branch.name)}` : "Operational branch",
          scopeMode: "single_branch",
        };
      }

      return {
        activeBranchId: null,
        activeBranchLabel: allLabel,
        scopeMode: "all_branches",
      };
    }

    const membership =
      session.memberships.find((m) => m.isActive && m.role === "branch_admin") ??
      session.memberships.find((m) => m.isActive);
    const branch = branches.find((b) => b.id === membership?.branchId) ?? null;
    const role = membership?.role === "branch_admin" ? "Branch admin" : "Staff";

    return {
      activeBranchId: branch?.id ?? membership?.branchId ?? null,
      activeBranchLabel: branch ? `${role} · ${displayBranchName(branch.name)}` : role,
      scopeMode: "single_branch",
    };
  }, [session, branches, ownerSelectedBranchId, location.pathname]);

  return (
    <BranchContext.Provider value={value}>{children}</BranchContext.Provider>
  );
}

export function useBranch() {
  const ctx = useContext(BranchContext);
  if (!ctx) {
    throw new Error("useBranch must be used within BranchProvider");
  }
  return ctx;
}