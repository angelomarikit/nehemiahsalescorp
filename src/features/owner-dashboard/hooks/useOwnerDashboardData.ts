import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { fetchOwnerDashboardLive } from "@/lib/data/owner/fetchOwnerAnalytics";
import { emptyOwnerDashboard } from "@/lib/data/owner/ownerDashboardDefaults";
import type { OwnerDashboardViewModel } from "@/types/ownerDashboard";

export type OwnerDashboardLoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: OwnerDashboardViewModel; branchesLive: boolean };

export function useOwnerDashboardData(displayName?: string): OwnerDashboardLoadState {
  const [state, setState] = useState<OwnerDashboardLoadState>({ status: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setState({
        status: "ready",
        data: emptyOwnerDashboard(displayName),
        branchesLive: false,
      });
      return;
    }

    void (async () => {
      try {
        const result = await fetchOwnerDashboardLive(displayName);
        setState({ status: "ready", data: result.data, branchesLive: result.branchesLive });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Dashboard load failed";
        setState({ status: "error", message });
      }
    })();
  }, [displayName]);

  return useMemo(() => state, [state]);
}