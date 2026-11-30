import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";

export function BranchWorkspaceHeader() {
  const { session, authError, isConfigured } = useAuth();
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
              ? "Data is consolidated across NVSU Bayombong and NVSU Bambang."
              : "Actions apply to this branch only."}
          </p>
        </div>
      </div>

      {!isConfigured ? (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Supabase is not configured. Add <code className="text-xs">.env.local</code> from{" "}
          <code className="text-xs">.env.example</code> before live auth.
        </p>
      ) : null}

      {authError ? (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{authError}</p>
      ) : null}
    </header>
  );
}