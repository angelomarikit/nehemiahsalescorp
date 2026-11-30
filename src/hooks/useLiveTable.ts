import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import type { Phase1Table } from "@/types/phase1Table";
import { fetchLiveTableForPage } from "@/lib/data/phase2/liveTables";
import { resolveQueryBranchId } from "@/lib/data/resolveQueryBranch";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";

export type LiveTableState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "empty" }
  | { status: "ready"; table: Phase1Table };

export function useLiveTable(pageId: string, enabled = true) {
  const location = useLocation();
  const { session, ownerSelectedBranchId } = useAuth();
  const { activeBranchId } = useBranch();
  const branchId = resolveQueryBranchId(
    location.pathname,
    session,
    ownerSelectedBranchId,
    activeBranchId,
  );

  const [state, setState] = useState<LiveTableState>({ status: "loading" });

  const load = useCallback(async () => {
    if (!enabled) {
      setState({ status: "error", message: "Sign in required." });
      return;
    }
    setState({ status: "loading" });
    const result = await fetchLiveTableForPage(pageId, branchId);
    if (result.status === "ready") {
      setState({ status: "ready", table: result.table });
      return;
    }
    setState(result);
  }, [pageId, enabled, branchId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, refetch: () => void load(), queryBranchId: branchId };
}