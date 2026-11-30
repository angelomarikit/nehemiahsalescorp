import { useLayoutEffect, useMemo } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { evaluateRouteAccess } from "@/lib/auth/permissions";
import { Phase1Loading } from "@/components/phase1/Phase1States";

function ownerNeedsOperationalBranch(pathname: string): boolean {
  return (
    pathname.startsWith("/admin") || pathname === "/pos" || pathname === "/jobs"
  );
}

export function RouteAccessGate({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { isLoading, session, ownerSelectedBranchId, branches, setOwnerSelectedBranchId } =
    useAuth();

  if (isLoading && !session) {
    return (
      <Phase1Loading
        variant="fullscreen"
        label="Starting session"
        sublabel="Connecting to Nehemiah…"
      />
    );
  }

  const effectiveBranchId = useMemo(() => {
    if (
      session?.isOwner &&
      !ownerSelectedBranchId &&
      branches.length > 0 &&
      ownerNeedsOperationalBranch(location.pathname)
    ) {
      return branches[0].id;
    }
    return ownerSelectedBranchId;
  }, [session, ownerSelectedBranchId, branches, location.pathname]);

  useLayoutEffect(() => {
    if (effectiveBranchId && effectiveBranchId !== ownerSelectedBranchId) {
      setOwnerSelectedBranchId(effectiveBranchId);
    }
  }, [effectiveBranchId, ownerSelectedBranchId, setOwnerSelectedBranchId]);

  const decision = evaluateRouteAccess({
    pathname: location.pathname,
    session,
    ownerSelectedBranchId: effectiveBranchId,
  });

  if (!decision.allowed) {
    if (decision.reason === "unauthenticated") {
      return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }
    return (
      <Navigate
        to="/forbidden"
        replace
        state={{ reason: decision.reason, from: location.pathname }}
      />
    );
  }

  return children;
}