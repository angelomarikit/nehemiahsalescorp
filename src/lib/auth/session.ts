import { parseAdminNavProfile } from "@/lib/auth/adminNavProfile";
import type { StaffPermissions } from "@/types/domain";
import type { Database } from "@/types/database";
import { getSupabaseClient } from "@/lib/supabase/client";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type MembershipRow = Database["public"]["Tables"]["branch_memberships"]["Row"];

function parseStaffPermissions(value: unknown): StaffPermissions {
  if (!value || typeof value !== "object") {
    return {};
  }
  const record = value as Record<string, unknown>;
  const adminNav = parseAdminNavProfile(record.adminNav);
  return {
    pos: record.pos === true,
    jobs: record.jobs === true,
    catalog: record.catalog === true,
    adminNav: record.adminNav !== undefined ? adminNav : undefined,
  };
}

export async function fetchAuthSessionState(userId: string) {
  const supabase = getSupabaseClient();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, is_owner")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }

  const typedProfile = profile as Pick<ProfileRow, "id" | "full_name" | "is_owner"> | null;
  const isOwner = Boolean(typedProfile?.is_owner);

  let rows: Array<
    Pick<MembershipRow, "branch_id" | "role" | "is_active" | "permissions">
  > = [];

  if (!isOwner) {
    const { data: memberships, error: membershipError } = await supabase
      .from("branch_memberships")
      .select("branch_id, role, is_active, permissions")
      .eq("user_id", userId);

    if (membershipError) {
      throw membershipError;
    }

    rows = (memberships ?? []) as typeof rows;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return {
    userId,
    email: user?.email ?? null,
    isOwner,
    memberships: rows.map((row) => ({
      branchId: row.branch_id,
      role: row.role,
      isActive: row.is_active,
      permissions: parseStaffPermissions(row.permissions),
    })),
  };
}