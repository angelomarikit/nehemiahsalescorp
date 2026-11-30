import {
  defaultRedirectForSession,
  evaluateRouteAccess,
} from "@/lib/auth/permissions";
import type { AuthSessionState } from "@/types/domain";

export function sanitizeReturnPath(path: unknown): string | null {
  if (typeof path !== "string" || path.length === 0) {
    return null;
  }
  if (!path.startsWith("/") || path.startsWith("//")) {
    return null;
  }
  if (path === "/login" || path.startsWith("/login?")) {
    return null;
  }
  return path;
}

export function resolvePostLoginRedirect(
  session: AuthSessionState,
  requestedPath: unknown,
  ownerSelectedBranchId: string | null,
): string {
  const safePath = sanitizeReturnPath(requestedPath);
  if (safePath) {
    const decision = evaluateRouteAccess({
      pathname: safePath,
      session,
      ownerSelectedBranchId,
    });
    if (decision.allowed) {
      return safePath;
    }
  }
  return defaultRedirectForSession(session);
}