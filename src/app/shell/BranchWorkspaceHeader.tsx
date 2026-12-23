import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";

export function BranchWorkspaceHeader() {
  const { session, authError } = useAuth();
  const { activeBranchLabel, scopeMode } = useBranch();

  const roleTitle = session?.isOwner
    ? "Super Admin"
    : session?.memberships.find((m) => m.isActive)?.role === "branch_admin"
      ? "Branch admin"
      : "Staff";

  return (
    <header className="border-b border-nehemiah-border bg-nehemiah-surface px-4 py-4 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-nehemiah-gold">
            {roleTitle} workspace
          </p>
          <p className="mt-1 font-medium text-nehemiah-text">
            {activeBranchLabel ?? "No branch context"}
          </p>
          <p className="mt-1 text-xs text-nehemiah-text-muted">
            {scopeMode === "all_branches"
              ? "Data is consolidated across NVSU BAYOMBONG and NVSU BAMBANG."
              : "Actions apply to this branch only."}
          </p>
        </div>
      </div>

      {authError ? (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{authError}</p>
      ) : null}
    </header>
  );
}