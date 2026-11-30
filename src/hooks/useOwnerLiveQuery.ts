import { useCallback, useEffect, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { MSG_LOAD_FAILED } from "@/lib/copy/userFacing";

export type OwnerLiveState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

export function useOwnerLiveQuery<T>(
  loader: () => Promise<T>,
  deps: unknown[] = [],
): OwnerLiveState<T> & { refetch: () => void } {
  const [state, setState] = useState<OwnerLiveState<T>>({ status: "loading" });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setState({
        status: "error",
        message: MSG_LOAD_FAILED,
      });
      return;
    }
    setState({ status: "loading" });
    try {
      const data = await loader();
      setState({ status: "ready", data });
    } catch (e) {
      setState({
        status: "error",
        message: e instanceof Error ? e.message : "Load failed",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loader identity from caller
  }, deps);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, refetch: () => void load() };
}