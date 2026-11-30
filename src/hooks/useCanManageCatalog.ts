import { useAuth } from "@/app/context/AuthContext";

/** Owner, branch admin, or staff with `catalog` permission. */
export function useCanManageCatalog(): boolean {
  const { session } = useAuth();
  if (!session) return false;
  if (session.isOwner) return true;
  const active = session.memberships.filter((m) => m.isActive);
  if (active.some((m) => m.role === "branch_admin")) return true;
  return active.some((m) => m.role === "staff" && Boolean(m.permissions.catalog));
}