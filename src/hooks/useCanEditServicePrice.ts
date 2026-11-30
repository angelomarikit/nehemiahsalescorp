import { useAuth } from "@/app/context/AuthContext";

/** Owner, branch admin, or any active staff — service list prices are global. */
export function useCanEditServicePrice(): boolean {
  const { session } = useAuth();
  if (!session) return false;
  if (session.isOwner) return true;
  return session.memberships.some(
    (m) => m.isActive && (m.role === "branch_admin" || m.role === "staff"),
  );
}