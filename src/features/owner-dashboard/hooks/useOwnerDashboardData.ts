import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { fetchOwnerDashboardLive } from "@/lib/data/owner/fetchOwnerAnalytics";
import { emptyOwnerDashboard } from "@/lib/data/owner/ownerDashboardDefaults";
import type { DashboardDateRange, OwnerDashboardViewModel } from "@/types/ownerDashboard";

export type OwnerDashboardLoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: OwnerDashboardViewModel; branchesLive: boolean };

export function useOwnerDashboardData(
  displayName?: string,
  dateRange?: DashboardDateRange,
): OwnerDashboardLoadState & { refetch: () => void } {
  const { ownerSelectedBranchId, branches } = useAuth();
  const [state, setState] = useState<OwnerDashboardLoadState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const branchScope = useMemo(() => {
    if (!ownerSelectedBranchId) return null;
    const branch = branches.find((b) => b.id === ownerSelectedBranchId);
    return {
      branchId: ownerSelectedBranchId,
      branchName: branch?.name ?? "Branch",
      branchCode: branch?.code ?? "",
    };
  }, [ownerSelectedBranchId, branches]);

  useEffect(() => {
    setState({ status: "loading" });
    if (!isSupabaseConfigured()) {
      setState({
        status: "ready",
        data: emptyOwnerDashboard(displayName, branchScope, dateRange),
        branchesLive: false,
      });
      return;
    }

    void (async () => {
      try {
        const result = await fetchOwnerDashboardLive(displayName, branchScope, dateRange);
        setState({ status: "ready", data: result.data, branchesLive: result.branchesLive });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Dashboard load failed";
        setState({ status: "error", message });
      }
    })();
  }, [
    displayName,
    ownerSelectedBranchId,
    branchScope?.branchId,
    branchScope?.branchName,
    dateRange?.start,
    dateRange?.end,
    dateRange?.preset,
    refreshKey,
  ]);

  const refetch = useCallback(() => setRefreshKey((n) => n + 1), []);

  return useMemo(() => ({ ...state, refetch }), [state, refetch]);
}