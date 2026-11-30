import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { evaluateRouteAccess } from "@/lib/auth/permissions";
import { Phase1Loading } from "@/components/phase1/Phase1States";

export function RouteAccessGate({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { isLoading, session, ownerSelectedBranchId } = useAuth();

  if (isLoading && !session) {
    return (
      <Phase1Loading
        variant="fullscreen"
        label="Starting session"
        sublabel="Connecting to Nehemiah…"
      />
    );
  }

  const decision = evaluateRouteAccess({
    pathname: location.pathname,
    session,
    ownerSelectedBranchId,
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