import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthSessionState, BranchSummary } from "@/types/domain";
import { fetchAuthSessionState } from "@/lib/auth/session";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";

const OWNER_BRANCH_KEY = "nehemiah.ownerSelectedBranchId";

type AuthContextValue = {
  isConfigured: boolean;
  isLoading: boolean;
  authError: string | null;
  supabaseUserId: string | null;
  session: AuthSessionState | null;
  branches: BranchSummary[];
  ownerSelectedBranchId: string | null;
  setOwnerSelectedBranchId: (branchId: string | null) => void;
  refreshSession: () => Promise<void>;
  signInWithPassword: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null; session: AuthSessionState | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const isConfigured = isSupabaseConfigured();
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSessionState | null>(null);
  const [branches, setBranches] = useState<BranchSummary[]>([]);
  const [ownerSelectedBranchId, setOwnerSelectedBranchIdState] = useState<
    string | null
  >(() => localStorage.getItem(OWNER_BRANCH_KEY));

  const setOwnerSelectedBranchId = useCallback((branchId: string | null) => {
    setOwnerSelectedBranchIdState(branchId);
    if (branchId) {
      localStorage.setItem(OWNER_BRANCH_KEY, branchId);
    } else {
      localStorage.removeItem(OWNER_BRANCH_KEY);
    }
  }, []);

  const refreshSession = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (!isConfigured) {
      setIsLoading(false);
      setAuthError(
        "Supabase environment variables are missing. Copy .env.example to .env.",
      );
      return;
    }

    if (!silent) {
      setIsLoading(true);
    }
    setAuthError(null);

    try {
      const supabase = getSupabaseClient();
      const {
        data: { session: authSession },
      } = await supabase.auth.getSession();

      if (!authSession?.user) {
        setSupabaseUserId(null);
        setSession(null);
        setBranches([]);
        return;
      }

      setSupabaseUserId(authSession.user.id);
      const nextSession = await fetchAuthSessionState(authSession.user.id);
      setSession(nextSession);

      const { data: branchRows, error: branchError } = await supabase
        .from("branches")
        .select("id, code, name")
        .eq("is_active", true)
        .order("name");

      if (branchError) {
        throw branchError;
      }

      const typedBranches = (branchRows ?? []) as BranchSummary[];
      setBranches(typedBranches);

    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load session.";
      setAuthError(message);
      setSession(null);
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, [isConfigured]);

  useEffect(() => {
    if (!session?.isOwner || !ownerSelectedBranchId) {
      return;
    }
    if (!branches.some((b) => b.id === ownerSelectedBranchId)) {
      setOwnerSelectedBranchId(null);
    }
  }, [session, branches, ownerSelectedBranchId, setOwnerSelectedBranchId]);

  useEffect(() => {
    if (!isConfigured) {
      setIsLoading(false);
      setAuthError(
        "Supabase environment variables are missing. Copy .env.example to .env.",
      );
      return;
    }

    const supabase = getSupabaseClient();
    void refreshSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      // Alt-tab / focus often triggers TOKEN_REFRESHED — do not remount the app.
      if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        void refreshSession({ silent: true });
        return;
      }
      if (event === "SIGNED_OUT") {
        setSupabaseUserId(null);
        setSession(null);
        setBranches([]);
        setIsLoading(false);
        return;
      }
      if (event === "SIGNED_IN") {
        void refreshSession({ silent: true });
        return;
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isConfigured, refreshSession]);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!isConfigured) {
        return {
          error: "Supabase is not configured. Copy .env.example to .env.",
          session: null,
        };
      }

      setAuthError(null);

      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          return { error: error.message, session: null };
        }

        if (!data.user) {
          return { error: "Sign-in did not return a user.", session: null };
        }

        const nextSession = await fetchAuthSessionState(data.user.id);
        setSupabaseUserId(data.user.id);
        setSession(nextSession);

        const { data: branchRows, error: branchError } = await supabase
          .from("branches")
          .select("id, code, name")
          .eq("is_active", true)
          .order("name");

        if (branchError) {
          throw branchError;
        }

        setBranches((branchRows ?? []) as BranchSummary[]);

        if (!nextSession.isOwner && nextSession.memberships.length === 0) {
          await supabase.auth.signOut();
          setSupabaseUserId(null);
          setSession(null);
          return {
            error:
              "This account has no active branch membership. Contact an administrator.",
            session: null,
          };
        }

        return { error: null, session: nextSession };
      } catch (signInError) {
        const message =
          signInError instanceof Error ? signInError.message : "Sign-in failed.";
        return { error: message, session: null };
      }
    },
    [isConfigured],
  );

  const signOut = useCallback(async () => {
    if (!isConfigured) {
      return;
    }
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    setSession(null);
    setSupabaseUserId(null);
  }, [isConfigured]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured,
      isLoading,
      authError,
      supabaseUserId,
      session,
      branches,
      ownerSelectedBranchId,
      setOwnerSelectedBranchId,
      refreshSession,
      signInWithPassword,
      signOut,
    }),
    [
      isConfigured,
      isLoading,
      authError,
      supabaseUserId,
      session,
      branches,
      ownerSelectedBranchId,
      setOwnerSelectedBranchId,
      refreshSession,
      signInWithPassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}