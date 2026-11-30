import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { fetchOwnerUserDirectory, type OwnerUserRow } from "@/lib/data/users";

export type OwnerUsersLoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "empty" }
  | { status: "ready"; users: OwnerUserRow[] };

export function useOwnerUsersLive(): OwnerUsersLoadState & { refetch: () => void } {
  const { isConfigured, session } = useAuth();
  const [state, setState] = useState<OwnerUsersLoadState>({ status: "loading" });

  const load = useCallback(async () => {
    if (!isConfigured) {
      setState({
        status: "error",
        message: "Supabase is not configured. Add .env.local from .env.example.",
      });
      return;
    }
    if (!session?.isOwner) {
      setState({ status: "error", message: "Owner access required." });
      return;
    }

    setState({ status: "loading" });
    try {
      const users = await fetchOwnerUserDirectory();
      if (users.length === 0) {
        setState({ status: "empty" });
        return;
      }
      setState({ status: "ready", users });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load users.";
      setState({ status: "error", message });
    }
  }, [isConfigured, session?.isOwner]);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, refetch: () => void load() };
}