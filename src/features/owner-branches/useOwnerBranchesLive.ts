import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { fetchActiveBranchesWithCounts, type LiveBranchRow } from "@/lib/data/branches";

export type OwnerBranchesLoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "empty" }
  | { status: "ready"; branches: LiveBranchRow[] };

export function useOwnerBranchesLive(): OwnerBranchesLoadState & { refetch: () => void } {
  const { isConfigured, session } = useAuth();
  const [state, setState] = useState<OwnerBranchesLoadState>({ status: "loading" });

  const load = useCallback(async () => {
    if (!isConfigured) {
      setState({
        status: "error",
        message: "We couldn't load branches. Please try again.",
      });
      return;
    }
    if (!session?.isOwner) {
      setState({
        status: "error",
        message: "Owner access required.",
      });
      return;
    }

    setState({ status: "loading" });
    try {
      const branches = await fetchActiveBranchesWithCounts();
      if (branches.length === 0) {
        setState({ status: "empty" });
        return;
      }
      setState({ status: "ready", branches });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load branches.";
      setState({ status: "error", message });
    }
  }, [isConfigured, session?.isOwner]);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, refetch: () => void load() };
}