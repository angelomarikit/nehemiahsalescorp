import { Navigate } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { defaultRedirectForSession } from "@/lib/auth/permissions";

export function HomeRedirect() {
  const { isLoading, session, supabaseUserId } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-nehemiah-text-muted">
        Loading…
      </div>
    );
  }

  if (!supabaseUserId || !session) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={defaultRedirectForSession(session)} replace />;
}