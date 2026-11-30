import { useBranch } from "@/app/context/BranchContext";

/** Shows active operational branch on POS / jobs when scope is single-branch. */
export function OperationalBranchChip() {
  const { scopeMode, activeBranchLabel } = useBranch();

  if (scopeMode !== "single_branch" || !activeBranchLabel) {
    return null;
  }

  return (
    <p className="mb-3 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-nehemiah-text">
      {activeBranchLabel}
    </p>
  );
}